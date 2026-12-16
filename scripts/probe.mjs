const UA = 'lx-music/2.0.0'

const AUDIO_MAGIC = ['ID3', 'fLaC', 'OggS', 'ftyp', 'RIFF']
const HEAD_BYTES = 8192

/**
 * 拿真实 HTTP 请求验证一条播放链接：状态码、内容类型、字节数都要像音频。
 * 只读开头 8KB 就断开，服务器即使不支持 Range 也不会把整首歌拖下来。
 */
export async function probeAudio (url, { timeoutMs = 12_000 } = {}) {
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
    mp3Frame

  if (!looksAudio) return { ok: false, reason: `content-type 可疑：${contentType || '空'}` }

  return { ok: true, contentType, bytes: buf.length, status: res.status }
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
