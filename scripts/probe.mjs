import { CONFIG } from './config.mjs'

const UA = 'lx-music/2.0.0'

const AUDIO_MAGIC = ['ID3', 'fLaC', 'OggS', 'ftyp', 'RIFF']
const HEAD_BYTES = 65536
const TAIL_BYTES = 8192

/**
 * 拿真实 HTTP 请求验证一条播放链接：状态码、内容类型、字节数要像音频，
 * 并且解析音频时长，短于 minDurationSec 的视为「音源过期提醒音频」判不通过。
 * 只读开头 64KB（必要时补读尾部/ID3 标签后的元数据），不整首下载。
 */
export async function probeAudio (url, { timeoutMs = 12_000, minDurationSec = CONFIG.minDurationSec } = {}) {
  if (!/^https?:\/\//i.test(String(url || ''))) {
    return { ok: false, reason: '返回的不是 http 链接' }
  }

  let res
  try {
    res = await fetch(url, {
      headers: { range: `bytes=0-${HEAD_BYTES - 1}`, 'user-agent': UA },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch (err) {
    const reason = err.name === 'TimeoutError' ? '探测超时' : `请求失败：${err.message}`
    return { ok: false, reason }
  }

  if (!res.ok && res.status !== 206) {
    return { ok: false, reason: `HTTP ${res.status}` }
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase()
  const totalBytes = parseTotalBytes(res)
  let buf
  try {
    buf = Buffer.from(await readHead(res, HEAD_BYTES))
  } catch (err) {
    return { ok: false, reason: `读取响应失败：${err.message}` }
  }

  if (buf.length < 4096) return { ok: false, reason: `内容过小（${buf.length}B）` }

  const head = buf.subarray(0, 4).toString('latin1')
  const firstChar = buf.subarray(0, 1).toString('latin1')
  if (firstChar === '{' || firstChar === '<' || firstChar === '[') {
    return { ok: false, reason: '返回的是文本/网页，不是音频' }
  }
  if (/text\/html|application\/json/.test(contentType)) {
    return { ok: false, reason: `content-type 为 ${contentType}` }
  }

  const mp3Frame = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0
  const looksAudio = /audio|video|octet-stream|mpegurl|mp4|m4a/.test(contentType) ||
    AUDIO_MAGIC.some((magic) => head.includes(magic)) ||
    mp3Frame ||
    buf.subarray(0, 7).toString('latin1') === '#EXTM3U'

  if (!looksAudio) return { ok: false, reason: `content-type 可疑：${contentType || '空'}` }

  let info = { duration: null, format: '' }
  try {
    info = await detectDuration(url, buf, totalBytes, timeoutMs, contentType)
  } catch {
    // 时长解析失败不影响「能播」这个结论，后面还有文件体积兜底
  }
  const duration = Number.isFinite(info.duration) && info.duration > 0 ? info.duration : null

  if (minDurationSec > 0 && duration !== null && duration < minDurationSec) {
    return {
      ok: false,
      reason: `音频时长过短（${formatDuration(duration)}，疑似过期提示音）`,
      contentType,
      totalBytes,
      duration,
      format: info.format,
      status: res.status
    }
  }
  if (duration === null && info.format !== 'm3u8' && totalBytes !== null && totalBytes < CONFIG.minAudioBytesFallback) {
    return {
      ok: false,
      reason: `音频文件过小（${totalBytes}B，${info.format || '未知格式'} 且解析不出时长，疑似提示音）`,
      contentType,
      totalBytes,
      duration: null,
      format: info.format,
      status: res.status
    }
  }

  return {
    ok: true,
    contentType,
    bytes: buf.length,
    totalBytes,
    duration,
    format: info.format,
    status: res.status
  }
}

function formatDuration (seconds) {
  if (!Number.isFinite(seconds)) return '未知'
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds - m * 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function parseTotalBytes (res) {
  const cr = res.headers.get('content-range')
  if (cr) {
    const m = cr.match(/\/(\d+)\s*$/)
    if (m) return Number(m[1])
  }
  if (res.status === 200) {
    const cl = res.headers.get('content-length')
    if (cl && /^\d+$/.test(cl)) return Number(cl)
  }
  return null
}

async function readHead (res, limit) {
  if (!res.body) return new Uint8Array(await res.arrayBuffer()).slice(0, limit)
  const reader = res.body.getReader()
  const chunks = []
  let total = 0
  try {
    while (total < limit) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      total += value.length
    }
  } finally {
    try { await reader.cancel() } catch {}
  }
  return Buffer.concat(chunks).subarray(0, limit)
}

async function fetchSlice (url, start, end, timeoutMs) {
  const res = await fetch(url, {
    headers: { range: `bytes=${start}-${end}`, 'user-agent': UA },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs)
  })
  if (!res.ok && res.status !== 206) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(await readHead(res, end - start + 1))
}

// ── 各格式时长解析 ─────────────────────────────────────────────

function parseFlacDuration (buf) {
  if (buf.length < 42) return null
  if (buf.subarray(0, 4).toString('latin1') !== 'fLaC') return null
  if ((buf[4] & 0x7f) !== 0) return null // 第一个 metadata block 应是 STREAMINFO
  const p = 8
  const sampleRate = (buf[p + 10] << 12) | (buf[p + 11] << 4) | (buf[p + 12] >> 4)
  const totalHigh = buf[p + 13] & 0x0f
  const totalLow = ((buf[p + 14] << 24) | (buf[p + 15] << 16) | (buf[p + 16] << 8) | buf[p + 17]) >>> 0
  const totalSamples = totalHigh * 4294967296 + totalLow
  if (!sampleRate || !totalSamples) return null
  return totalSamples / sampleRate
}

function parseWavDuration (buf, totalBytes) {
  if (buf.length < 44) return null
  if (buf.subarray(0, 4).toString('latin1') !== 'RIFF') return null
  if (buf.subarray(8, 12).toString('latin1') !== 'WAVE') return null
  let pos = 12
  let byteRate = 0
  let dataSize = 0
  while (pos + 8 <= buf.length) {
    const id = buf.subarray(pos, pos + 4).toString('latin1')
    const size = buf.readUInt32LE(pos + 4)
    if (id === 'fmt ' && pos + 24 <= buf.length) {
      byteRate = buf.readUInt32LE(pos + 16)
    }
    if (id === 'data') {
      dataSize = size === 0xffffffff && totalBytes ? Math.max(0, totalBytes - pos - 8) : size
      break
    }
    pos += 8 + size + (size % 2)
  }
  if (!byteRate || !dataSize) return null
  return dataSize / byteRate
}

const MP3_BITRATES = {
  '1-1': [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448],
  '1-2': [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
  '1-3': [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  '2-1': [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256],
  '2-2': [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
  '2-3': [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
}
const MP3_RATES = {
  3: [44100, 48000, 32000],
  2: [22050, 24000, 16000],
  0: [11025, 12000, 8000]
}

function id3v2Offset (buf) {
  if (buf.length < 10) return 0
  if (buf.subarray(0, 3).toString('latin1') !== 'ID3') return 0
  const size = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f)
  return 10 + size + ((buf[5] & 0x10) ? 10 : 0)
}

function parseMp3Frame (buf, pos) {
  if (pos + 4 > buf.length) return null
  const b1 = buf[pos + 1]
  const b2 = buf[pos + 2]
  const b3 = buf[pos + 3]
  const versionBits = (b1 >> 3) & 3
  if (versionBits === 1) return null
  const layerBits = (b1 >> 1) & 3
  if (layerBits === 0) return null
  const bitrateIndex = (b2 >> 4) & 0x0f
  if (bitrateIndex === 0 || bitrateIndex === 15) return null
  const rateIndex = (b2 >> 2) & 3
  if (rateIndex === 3) return null
  const versionGroup = versionBits === 3 ? '1' : '2'
  const layerNum = 4 - layerBits // 1、2、3
  const bitrateKbps = MP3_BITRATES[`${versionGroup}-${layerNum}`]?.[bitrateIndex]
  const sampleRate = MP3_RATES[versionBits]?.[rateIndex]
  if (!bitrateKbps || !sampleRate) return null
  const channelMode = (b3 >> 6) & 3
  let samplesPerFrame = 1152
  if (layerNum === 1) samplesPerFrame = 384
  else if (layerNum === 3) samplesPerFrame = versionBits === 3 ? 1152 : 576
  return { versionBits, layerNum, bitrateKbps, sampleRate, channelMode, samplesPerFrame }
}

function mp3DurationFromXing (buf, framePos, info) {
  const sideInfo = info.versionBits === 3
    ? (info.channelMode === 3 ? 17 : 32)
    : (info.channelMode === 3 ? 9 : 17)
  const pos = framePos + 4 + sideInfo
  if (pos + 12 > buf.length) return null
  const tag = buf.subarray(pos, pos + 4).toString('latin1')
  if (tag !== 'Xing' && tag !== 'Info') return null
  const flags = buf.readUInt32BE(pos + 4)
  if (!(flags & 1)) return null
  const frames = buf.readUInt32BE(pos + 8)
  if (!frames) return null
  return (frames * info.samplesPerFrame) / info.sampleRate
}

function parseMp3Duration (buf, totalBytes, baseOffset = 0) {
  let start = 0
  if (baseOffset === 0) {
    const tagEnd = id3v2Offset(buf)
    if (tagEnd > 0) {
      if (tagEnd >= buf.length) return null
      start = tagEnd
    }
  }
  for (let i = start; i + 4 <= buf.length; i++) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) continue
    const info = parseMp3Frame(buf, i)
    if (!info) continue
    const xing = mp3DurationFromXing(buf, i, info)
    if (xing) return xing
    const audioStart = baseOffset + i
    if (totalBytes && totalBytes > audioStart) {
      return ((totalBytes - audioStart) * 8) / (info.bitrateKbps * 1000)
    }
    return null
  }
  return null
}

function parseMp4Duration (buf) {
  const moovPos = buf.indexOf('moov')
  if (moovPos < 0) return null
  const mvhdPos = buf.indexOf('mvhd', moovPos)
  if (mvhdPos < 0) return null
  const p = mvhdPos + 4
  if (p + 20 > buf.length) return null
  const version = buf[p]
  let timescale
  let duration
  if (version === 1) {
    if (p + 32 > buf.length) return null
    timescale = buf.readUInt32BE(p + 20)
    duration = Number(buf.readBigUInt64BE(p + 24))
  } else {
    timescale = buf.readUInt32BE(p + 12)
    duration = buf.readUInt32BE(p + 16)
  }
  if (!timescale || !duration || duration === 0xffffffff) return null
  return duration / timescale
}

function oggSampleRate (buf) {
  const vorbis = buf.indexOf('\x01vorbis')
  if (vorbis >= 0 && vorbis + 16 <= buf.length) {
    const rate = buf.readUInt32LE(vorbis + 12)
    if (rate > 0) return rate
  }
  if (buf.includes('OpusHead')) return 48000
  return null
}

function oggTailDuration (tailBuf, rate) {
  const pos = tailBuf.lastIndexOf('OggS')
  if (pos < 0 || pos + 14 > tailBuf.length) return null
  const granule = tailBuf.readBigUInt64LE(pos + 6)
  if (granule <= 0n) return null
  return Number(granule) / rate
}

function parseM3u8Duration (buf) {
  const text = buf.toString('utf8')
  if (!text.includes('#EXTM3U')) return null
  let total = 0
  let found = false
  for (const m of text.matchAll(/#EXTINF:\s*([\d.]+)/g)) {
    total += Number(m[1])
    found = true
  }
  return found ? total : null
}

async function detectDuration (url, buf, totalBytes, timeoutMs, contentType) {
  const magic4 = buf.subarray(0, 4).toString('latin1')

  if (magic4 === 'fLaC') {
    return { duration: parseFlacDuration(buf), format: 'flac' }
  }

  if (magic4 === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WAVE') {
    return { duration: parseWavDuration(buf, totalBytes), format: 'wav' }
  }

  const looksMp3 = buf.subarray(0, 3).toString('latin1') === 'ID3' ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  if (looksMp3) {
    const tagEnd = id3v2Offset(buf)
    if (tagEnd > 0 && tagEnd + 4 > buf.length && (totalBytes === null || tagEnd < totalBytes)) {
      // ID3 标签（封面图）比 64KB 还长，补读标签后的第一个音频帧
      try {
        const end = Math.min(tagEnd + 4095, totalBytes ? totalBytes - 1 : tagEnd + 4095)
        const slice = await fetchSlice(url, tagEnd, end, timeoutMs)
        return { duration: parseMp3Duration(slice, totalBytes, tagEnd), format: 'mp3' }
      } catch {
        return { duration: null, format: 'mp3' }
      }
    }
    return { duration: parseMp3Duration(buf, totalBytes, 0), format: 'mp3' }
  }

  if (buf.length >= 8 && buf.subarray(4, 8).toString('latin1') === 'ftyp') {
    let duration = parseMp4Duration(buf)
    if (!duration && totalBytes && totalBytes > buf.length) {
      try {
        const tail = await fetchSlice(url, Math.max(0, totalBytes - 262144), totalBytes - 1, timeoutMs)
        duration = parseMp4Duration(tail)
      } catch {}
    }
    return { duration, format: 'mp4' }
  }

  if (magic4 === 'OggS') {
    const rate = oggSampleRate(buf)
    if (!rate) return { duration: null, format: 'ogg' }
    if (totalBytes) {
      try {
        const tail = await fetchSlice(url, Math.max(0, totalBytes - TAIL_BYTES), totalBytes - 1, timeoutMs)
        return { duration: oggTailDuration(tail, rate), format: 'ogg' }
      } catch {}
    }
    return { duration: null, format: 'ogg' }
  }

  if (buf.subarray(0, 7).toString('latin1') === '#EXTM3U' || /mpegurl/i.test(contentType)) {
    return { duration: parseM3u8Duration(buf), format: 'm3u8' }
  }

  return { duration: null, format: '' }
}