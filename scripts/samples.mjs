import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CONFIG } from './config.mjs'
import { log, uniq } from './log.mjs'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const ENABLE_LIVE = process.env.LIVE_SAMPLES !== '0'

async function readJson (file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'))
  } catch {
    return null
  }
}

async function fetchJson (url, headers = {}) {
  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', ...headers },
    signal: AbortSignal.timeout(12_000)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const text = await res.text()
  // 有些接口返回的其实是 JSONP 或者带 BOM 的文本，截出中间那段 JSON
  try {
    return JSON.parse(text)
  } catch {
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start < 0 || end <= start) throw new Error('返回内容不是 JSON')
    return JSON.parse(text.slice(start, end + 1))
  }
}

async function firstNonEmpty (tasks) {
  for (const task of tasks) {
    try {
      const list = await task()
      if (list?.length) return list
    } catch {
      // 换下一个接口
    }
  }
  return []
}

/**
 * 在线取几条「当前真实存在」的歌曲当测试样本。
 * 平台接口随时会变，所以每一步都当可能失败处理，失败就退回 samples.json 里的静态样本。
 */
const LIVE_RESOLVERS = {
  async kg () {
    return firstNonEmpty([
      async () => {
        const data = await fetchJson('https://mobilecdn.kugou.com/api/v3/search/song?format=json&keyword=%E6%B5%B7%E9%98%94%E5%A4%A9%E7%A9%BA&page=1&pagesize=6')
        return (data?.data?.info || []).map((item) => ({
          source: 'kg',
          hash: item.hash,
          albumId: item.album_id ? String(item.album_id) : '',
          name: item.songname || '',
          singer: item.singername || ''
        }))
      },
      async () => {
        const data = await fetchJson('https://songsearch.kugou.com/song_search_v2?keyword=%E6%B5%B7%E9%98%94%E5%A4%A9%E7%A9%BA&page=1&pagesize=6&platform=WebFilter&userid=0&clientver=2000&iscorrection=1&privilege_filter=0')
        return (data?.data?.lists || []).map((item) => ({
          source: 'kg',
          hash: item.FileHash || item.Hash,
          albumId: item.AlbumID ? String(item.AlbumID) : '',
          name: item.SongName || '',
          singer: item.SingerName || ''
        }))
      }
    ])
  },
  async tx () {
    const data = await fetchJson('https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&w=%E6%B5%B7%E9%98%94%E5%A4%A9%E7%A9%BA&n=6&p=1&cr=1&new_json=1', {
      referer: 'https://y.qq.com/'
    })
    return (data?.data?.song?.list || []).map((item) => ({
      source: 'tx',
      songmid: item.mid || item.songmid,
      albumMid: item.album?.mid || item.albummid || '',
      name: item.name || item.songname || '',
      singer: (item.singer || []).map((s) => s.name).join('/')
    }))
  },
  async wy () {
    const data = await fetchJson('https://music.163.com/api/search/get/web?s=%E6%B5%B7%E9%98%94%E5%A4%A9%E7%A9%BA&type=1&limit=6&offset=0', {
      referer: 'https://music.163.com/'
    })
    return (data?.result?.songs || []).map((item) => ({
      source: 'wy',
      songmid: String(item.id),
      name: item.name || '',
      singer: (item.artists || []).map((a) => a.name).join('/')
    }))
  },
  async kw () {
    const data = await fetchJson('https://search.kuwo.cn/r.s?all=%E6%B5%B7%E9%98%94%E5%A4%A9%E7%A9%BA&ft=music&itemset=web_2013&client=kt&pn=0&rn=6&rformat=json&encoding=utf8')
    return (data?.abslist || []).map((item) => ({
      source: 'kw',
      songmid: String(item.MUSICRID || '').replace(/^MUSIC_/, ''),
      name: item.SONGNAME || '',
      singer: item.ARTIST || ''
    }))
  }
}

const PLATFORMS = ['kw', 'kg', 'tx', 'wy', 'mg']

/**
 * 返回 { kw: [{ label, origin, musicInfo }], ... }
 */
export async function loadSamples () {
  const base = (await readJson(path.join(ROOT, 'samples.json'))) || {}
  const local = (await readJson(path.join(ROOT, 'samples.local.json'))) || {}

  const result = {}
  for (const platform of PLATFORMS) {
    const list = []

    // 先用静态的精选样本（主流歌、版权稳定），在线取的只作兜底
    for (const entry of [...(base[platform] || []), ...(local[platform] || [])]) {
      const musicInfo = entry.musicInfo || entry
      if (!musicInfo) continue
      list.push({ label: entry.label || '静态样本', origin: 'static', musicInfo: { source: platform, ...musicInfo } })
    }

    if (ENABLE_LIVE && LIVE_RESOLVERS[platform] && list.length < CONFIG.maxSamplesPerPlatform) {
      try {
        const live = await LIVE_RESOLVERS[platform]()
        for (const musicInfo of live) {
          if (!musicInfo || !musicInfo.source) continue
          list.push({ label: '在线样本', origin: 'live', musicInfo })
        }
        if (live.length) log.info(`平台 ${platform}：在线取到 ${live.length} 条测试样本（兜底）`)
      } catch (err) {
        log.warn(`平台 ${platform} 在线取样本失败：${err.message}`)
      }
    }

    // 按 id 去重，最多留几条，避免单个条目把时间都耗在同一平台上
    const seen = new Set()
    result[platform] = list.filter((item) => {
      const key = JSON.stringify(item.musicInfo)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    }).slice(0, CONFIG.maxSamplesPerPlatform)
  }

  const summary = PLATFORMS.map((p) => `${p}:${result[p].length}`).join(' ')
  log.info(`测试样本数量 ${summary}（可用 samples.local.json 覆盖）`)
  return result
}

export { PLATFORMS, uniq }
