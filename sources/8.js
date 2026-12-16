const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx

const httpFetch = (url, options = {}) => new Promise((resolve, reject) => {
  request(url, options, (err, resp) => {
    if (err) return reject(err)
    let body = resp.body
    if (typeof body === 'string') {
      try { body = JSON.parse(body) } catch (e) {  }
    }
    resolve({ body, statusCode: resp.statusCode, headers: resp.headers || {} })
  })
})

const md5 = (str) => utils.crypto.md5(str)

const randomGuid = () => {
  const hex = '0123456789abcdef'
  let guid = ''
  for (let i = 0; i < 32; i++) guid += hex[Math.floor(Math.random() * 16)]
  return guid
}

const objToForm = (obj) => Object.keys(obj || {})
  .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]))
  .join('&')

const VAULT_SEED = 'StellarWave@2026#vault'
const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

const b64Decode = (str) => {
  const clean = String(str || '').replace(/=+$/, '')
  const bytes = []
  let bits = 0
  let acc = 0
  for (let i = 0; i < clean.length; i++) {
    const idx = B64_ALPHABET.indexOf(clean.charAt(i))
    if (idx < 0) continue
    acc = (acc << 6) | idx
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((acc >> bits) & 0xff)
    }
  }
  return bytes
}

const unlockKey = (packed) => {
  const bytes = b64Decode(packed)
  let out = ''
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i] ^ VAULT_SEED.charCodeAt(i % VAULT_SEED.length))
  }
  return out
}

const KEY_VAULT = {
  wanfeng: 'ZRdXXFhXR29YTwd0BgMFVxFOVBAOTGZEVl1eBRE0BEc=',     
  yunmge: 'MgQMQVwHRjRYTlJ0AFVRUxNGAkMPQmsWVQ4NB0M0UkRVcQZTUFUWFQVHXhVgQVVeCgRLbg==', 
  miguToken: 'GBsLCQcOOzsOAAA5XUVyBBNEV1tCWn1aXFVBPg==',       
  miguKoneko: 'GhgKGgkYHSI=',                                   
  miguYnx: 'GhgKGgkYHSI=',                                      
  miguDes: 'YURXWiUNHSEEDwo1e0dTWFdPWDwYUyAnKiMjLj0kERMGKVNc',  
  miguWen: 'ZUQHXFhQQTJSE1VwU1VRVEdDV0dZQzVCVQlUUUEyUUQ=',       
  canxiang: 'MBULFAUAHDA+AgorV15tBBNEVw==',                     
  miguAppToken: 'a0BdWFxQQmdRR1Z0AgICBhZOVEdYQGZNVlhYJEdjVUdWcAcCBHcXT1JHWUVkNVBZX1VGE1Y3UHYGAwZzFkNVQF9GZ0RTVFtVRWNWRlYBAHYAcBRGV0RbR2RHUlxaJ0VlVkJXBQR0BA8VQVZAXjFlR1MpXidEElJGVnABAAEHETBVRVpGYE1WWlpTQWBXQFZ0AQIEBRBAUkdaQGBAVlxfWEFiUk9WcwQGBAAVQlJGX0JlQFZYX1BBblJPVnkBAAEFEEZRRlxEY0BVXlVZNxYnNFV0AgACABBEUkdfRGBEVl5fVUJiUUZUdgZ0BgEWT1JAWTVnQFNfW1lGE1JEUQUECAZzF0JVTF9GZzJQW1lXRBVVM1BxdHYCBhFGVkxZRmVHJ1UtUkFkIEJQeAJ1AwVnMlYzXkxrRlUtVCNLYFlOI3MCAAQEZUBRR1kyEkRdLipQQhQiQyR4c3ECAg==', 
  miguAversionid: 'FzJcWFRYSm5YRSR1cwIKdxVCWENUNWoyIVwtJTNnVkJccwsHCgEbNCJGVTAXQycvWlkxYllCJHFwcXNwYE9XMC9BakddKFQlShIlRyR0CwALAho3WTNVMRFCXVxVWEVlWEAhBnYAdgUaRyVDLTYRN1NVVVNKFiVGJ3UFdAsPFEFYNi9MEUxdLyglNxQkM115BAIKcBtPIERURmQxXFRaJ0tjWEFdAXYDCwRiQSBHVUVlNVxeVCAzY1lBXXELCQUBGjU=', 
}

const currentScript = currentScriptInfo
  ? currentScriptInfo.rawScript
  : (typeof document !== 'undefined' ? (document.currentScript ? document.currentScript.textContent : '') : '')

const parseHeader = (str) => {
  const comment = /^\/\*\*(?:.|\n)+?\*\//.exec(str)
  const source = comment ? comment[0] : String(str || '')
  const result = {}
  const pairs = [
    { key: 'tx_cookie', regex: /\*\s*@tx_cookie\s+(.+)/ },
    { key: 'wy_cookie', regex: /\*\s*@wy_cookie\s+(.+)/ },
    { key: 'hyw_key', regex: /\*\s*@hyw_key\s+(.+)/ },
    { key: 'canxiang_token', regex: /\*\s*@canxiang_token\s+(.+)/ },
    { key: 'wanfeng_key', regex: /\*\s*@wanfeng_key\s+(.+)/ },
    { key: 'yunmge_token', regex: /\*\s*@yunmge_token\s+(.+)/ },
    { key: 'apizero_key', regex: /\*\s*@apizero_key\s+(.+)/ },
    { key: 'migu_wen_key', regex: /\*\s*@migu_wen_key\s+(.+)/ },
  ]
  for (const { key, regex } of pairs) {
    const match = regex.exec(source)
    const val = match ? match[1].trim() : ''
    result[key] = (!val || val === 'null') ? '' : val
  }
  return result
}

const config = parseHeader(currentScript)

const TX_COOKIE = config.tx_cookie
const WY_COOKIE = config.wy_cookie
const HAS_TX_COOKIE = !!TX_COOKIE
const HAS_WY_COOKIE = !!WY_COOKIE

const WANFENG_KEY = config.wanfeng_key || unlockKey(KEY_VAULT.wanfeng)
const YUNMGE_TOKEN = config.yunmge_token || unlockKey(KEY_VAULT.yunmge)
const APIZERO_KEY = config.apizero_key || ''
const MIGU_WEN_KEY = config.migu_wen_key || unlockKey(KEY_VAULT.miguWen)

const MIGU_H5V24_BASE = 'http://111.170.163.118:3037/migu/url/h5v2.4'
const MIGU_H5V24_TOKEN = unlockKey(KEY_VAULT.miguToken)
const MIGU_H5V24_KONEKO = unlockKey(KEY_VAULT.miguKoneko)
const MIGU_H5V24_YNX = unlockKey(KEY_VAULT.miguYnx)
const MIGU_H5V24_DES = unlockKey(KEY_VAULT.miguDes)

const MIGU_APP_V24 = 'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4'
const MIGU_APP_V22 = 'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2'
const MIGU_APP_TOKEN = unlockKey(KEY_VAULT.miguAppToken)
const MIGU_AVERSIONID = unlockKey(KEY_VAULT.miguAversionid)

const HYW_CARD_KEY = config.hyw_key || ''
const CANXIANG_TOKEN = config.canxiang_token || unlockKey(KEY_VAULT.canxiang)
const HYW_API_BASE = 'http://103.79.184.97'

const LOG_BUFFER_MAX = 300
const LOG_LEVEL_PAD = { debug: 'DEBUG', info: 'INFO ', warn: 'WARN ', error: 'ERROR' }
const logBuffer = []

const logStamp = () => {
  const d = new Date()
  const p2 = (n) => (n < 10 ? '0' + n : '' + n)
  const p3 = (n) => (n < 10 ? '00' + n : n < 100 ? '0' + n : '' + n)
  return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + '.' + p3(d.getMilliseconds())
}

const pushLog = (level, tag, msg) => {
  const line = '[\u6930\u5b50 ' + logStamp() + ' ' + LOG_LEVEL_PAD[level] + '][' + tag + '] ' + String(msg)
  logBuffer.push(line)
  if (logBuffer.length > LOG_BUFFER_MAX) logBuffer.shift()
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

const Logger = {
  debug: (tag, msg) => pushLog('debug', tag, msg),
  info: (tag, msg) => pushLog('info', tag, msg),
  warn: (tag, msg) => pushLog('warn', tag, msg),
  error: (tag, msg) => pushLog('error', tag, msg),
  dump: () => logBuffer.join('\n'),
  last: (n) => logBuffer.slice(-(Number(n) || 20)).join('\n'),
}

globalThis.__coconutLog = { dump: Logger.dump, last: Logger.last }

const BACKEND_COOLDOWN_MS = 600000
const backendCooldown = new Map()

const cooldownKey = (source, name) => source + '/' + name

const markBackendFail = (source, name, reason) => {
  backendCooldown.set(cooldownKey(source, name), { at: Date.now(), reason: String(reason).slice(0, 120) })
}

const clearBackendCooldown = (source, name) => {
  backendCooldown.delete(cooldownKey(source, name))
}

const inBackendCooldown = (source, name) => {
  const hit = backendCooldown.get(cooldownKey(source, name))
  if (!hit) return false
  if (Date.now() - hit.at > BACKEND_COOLDOWN_MS) {
    backendCooldown.delete(cooldownKey(source, name))
    return false
  }
  return true
}

const MUSIC_QUALITY = {
  wy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
  kw: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
  tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
  kg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
  mg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
}
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)
const LOWEST_QUALITY = '128k'

const TX_FILE_CONFIG = {
  '128k': { s: 'M500', e: '.mp3' },
  '320k': { s: 'M800', e: '.mp3' },
  flac: { s: 'F000', e: '.flac' },
  flac24bit: { s: 'AI00', e: '.flac' },
}

const WY_LEVEL_CANDIDATES = {
  '128k': ['standard'],
  '320k': ['exhigh'],
  flac: ['lossless'],
  flac24bit: ['jymaster', 'hires', 'lossless'],
}

const KW_BR_MAP = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
const KW_APIZERO_Q_MAP = { '128k': 'h', '320k': 'p', flac: 'ff', flac24bit: 'ff' }

const KG_LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }

const MG_TONE_FLAG_MAP = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }

const WY_FISH_BR_MAP = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }

const CACHE_TTL_MS = 900000
const CACHE_MAX_SIZE = 300
const urlCache = new Map()

const getCachedUrl = (key) => {
  const entry = urlCache.get(key)
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    urlCache.delete(key)
    return null
  }
  urlCache.delete(key)
  urlCache.set(key, entry) 
  return entry.url
}

const setCachedUrl = (key, url) => {
  if (urlCache.has(key)) urlCache.delete(key)
  urlCache.set(key, { url, timestamp: Date.now() })
  if (urlCache.size > CACHE_MAX_SIZE) {
    const firstKey = urlCache.keys().next().value
    urlCache.delete(firstKey)
  }
}

const buildCacheKey = (source, songId, quality) => source + '_' + songId + '_' + quality

const normalizeUrl = (url) => (typeof url === 'string' ? url.trim().replace(/\\u0026/g, '&') : '')

const getUrlHost = (url) => {
  const m = /^https?:\/\/([^/\s?#]+)/i.exec(String(url || ''))
  return m ? m[1].toLowerCase() : ''
}

const extractUrl = (d, paths) => {
  if (!d) return ''
  for (const path of paths) {
    let cur = d
    let ok = true
    for (const seg of path) {
      if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg]
      else { ok = false; break }
    }
    if (ok && typeof cur === 'string' && cur.startsWith('http')) return cur
  }
  return ''
}

const extractAnyPlayableUrl = (d) => extractUrl(d, [
  ['url'], ['play_url'], ['playUrl'], ['music_url'],
  ['data'], ['data', 'url'], ['data', 'play_url'], ['data', 'playUrl'], ['data', 'music_url'],
  ['data', 'data', 'url'], ['data', 'data', 'play_url'],
  ['result', 'url'], ['result', 'play_url'],
])

const isKuwoHotlinkRiskUrl = (url) => {
  const u = normalizeUrl(url)
  const host = getUrlHost(u)
  if (!host) return true
  if (host === 'www.kuwo.cn' || host === 'kuwo.cn' || host === 'mobi.kuwo.cn' || host === 'nmobi.kuwo.cn' || host === 'antiserver.kuwo.cn') return true
  if (u.includes('/url?') || u.includes('/mobi.s') || u.includes('/anti.s')) return true
  
  if (u.includes('bitrate$1') || u.includes('bitrate$0')) return true
  if (/\u9632\u76d7\u94fe|\u76d7\u94fe|forbidden|unauthorized/i.test(u)) return true
  return false
}

const isMiguInvalidUrl = (url) => {
  const u = normalizeUrl(url)
  if (!u) return true
  if (/\u9632\u76d7\u94fe|\u76d7\u94fe|forbidden|unauthorized|\u65e0\u6743\u9650|\u4f1a\u5458|vip/i.test(u)) return true
  return false
}

const isTxTrialUrl = (url) => {
  const u = normalizeUrl(url)
  if (!u) return false
  return /\/(RS\d{2})[0-9A-Za-z]+\.(?:mp3|flac|m4a|aac)/i.test(u)
}

const isPlayableUrl = (url, source = '') => {
  const u = normalizeUrl(url)
  if (!(u.startsWith('http://') || u.startsWith('https://'))) return false
  
  if (isTxTrialUrl(u)) return false
  if (source === 'kw' && isKuwoHotlinkRiskUrl(u)) return false
  if (source === 'mg' && isMiguInvalidUrl(u)) return false
  return true
}

const aesEncrypt = (data, key, iv, mode) => {
  if (!version) mode = mode.split('-').pop()
  return utils.crypto.aesEncrypt(data, mode, key, iv)
}

const buf2hex = (buffer) => {
  if (version) return utils.buffer.bufToString(buffer, 'hex')
  return [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('')
}

const wyEapi = (url, object) => {
  const eapiKey = 'e82ckenh8dichen8'
  const text = typeof object === 'object' ? JSON.stringify(object) : object
  const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt')
  const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest
  return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() }
}

const gdstudioNetease = async (songmid, quality) => {
  const br = WY_FISH_BR_MAP[quality]
  if (!br) throw new Error('gdstudio \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
  const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=' + encodeURIComponent(songmid) + '&br=' + br, {
    method: 'GET', timeout: 5000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: 'application/json' },
  })
  const url = normalizeUrl(res.body && res.body.url)
  if (!url.startsWith('http')) throw new Error('gdstudio: \u65e0\u6570\u636e')
  return url
}

const getHywUrl = async (source, songId, quality) => {
  if (!HYW_CARD_KEY) throw new Error('\u672a\u914d\u7f6e @hyw_key\uff08HYW \u5361\u5bc6\uff09\uff0c\u5df2\u8df3\u8fc7')
  const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=' + source + '&songId=' + encodeURIComponent(songId) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_CARD_KEY), {
    method: 'GET', timeout: 5000,
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
  })
  const d = res.body
  if (d && d.code === 200) {
    if (d.url) return d.url
    if (d.data && d.data.url) return d.data.url
  }
  throw new Error('HYWmusic: ' + ((d && (d.message || d.msg)) || '\u65e0\u6570\u636e'))
}

const contentError = (message) => {
  const error = new Error(message)
  error.noCooldown = true
  return error
}

const QQ_META_CACHE = new Map()
const resolveQQMeta = async (songmid, musicInfo = {}) => {
  const input = String(songmid || '').replace(/^tx[_-]/i, '').trim()
  const nested = musicInfo.meta || {}
  const directMid = String(musicInfo.songmid || nested.songmid || (!/^\d+$/.test(input) ? input : '')).replace(/^tx[_-]/i, '').trim()
  const mediaMid = String(musicInfo.strMediaMid || musicInfo.mediaMid || musicInfo.mediaId || nested.strMediaMid || '').trim()
  if (directMid && !/^\d+$/.test(directMid)) return { songmid: directMid, mediaMid }

  const numericId = String(musicInfo.songId || musicInfo.id || nested.songId || nested.id || input).replace(/^tx[_-]/i, '').trim()
  if (!/^\d+$/.test(numericId)) throw contentError('QQ: \u7f3a\u5c11\u6709\u6548\u7684 songmid \u6216\u6570\u5b57 songId')
  if (QQ_META_CACHE.has(numericId)) return QQ_META_CACHE.get(numericId)
  const title = String(musicInfo.name || musicInfo.title || '').trim()
  if (!title) throw contentError('QQ: \u6570\u5b57 songId \u9700\u8981\u6b4c\u66f2\u540d\u79f0\u7528\u4e8e\u8f6c\u6362')

  const params = { path: 'search', key: title, pageNo: 1, pageSize: 10, t: 0 }
  const res = await httpFetch('https://ws.suol.cc/qq/qq_php.php?' + objToForm(params), {
    method: 'GET', timeout: 4500,
    headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/', Accept: 'application/json' },
  })
  const data = res.body && res.body.data
  const rows = data && (data.list || data.songlist || data.songList)
  if (!res.body || Number(res.body.result) !== 100 || !Array.isArray(rows) || !rows.length) {
    throw contentError('QQ: \u6570\u5b57 songId \u8f6c\u6362\u65e0\u7ed3\u679c')
  }
  const matched = rows.find(row => String(row.songid || row.songId || '') === numericId) || rows[0]
  const result = {
    songmid: String(matched.songmid || matched.mid || ''),
    mediaMid: String(matched.strMediaMid || matched.media_mid || (matched.file && matched.file.media_mid) || ''),
  }
  if (!result.songmid) throw contentError('QQ: \u641c\u7d22\u7ed3\u679c\u7f3a\u5c11 songmid')
  Logger.info('tx', '\u6570\u5b57ID\u8f6c\u6362 ' + numericId + ' -> ' + result.songmid + (result.mediaMid ? ' / mediaMid \u5df2\u83b7\u53d6' : ''))
  if (QQ_META_CACHE.size >= 200) QQ_META_CACHE.delete(QQ_META_CACHE.keys().next().value)
  QQ_META_CACHE.set(numericId, result)
  return result
}

const MF_Z_QQ_QUALITY = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'flac' }
const mfZQQ = async (songmid, quality, musicInfo = {}) => {
  const type = MF_Z_QQ_QUALITY[quality]
  if (!type) throw contentError('Z\u00b7QQ: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
  const meta = await resolveQQMeta(songmid, musicInfo)
  const params = { path: 'song/url', id: meta.songmid, type }
  if (meta.mediaMid && meta.mediaMid !== meta.songmid) params.mediaId = meta.mediaMid
  const res = await httpFetch('https://ws.suol.cc/qq/qq_php.php?' + objToForm(params), {
    method: 'GET', timeout: 4500,
    headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/', Accept: 'application/json' },
  })
  const d = res.body
  const url = d && (typeof d.data === 'string' ? d.data : d.data && d.data.url)
  if (d && Number(d.result) === 100 && url) return normalizeUrl(url).replace(/^http:\/\//, 'https://')
  throw contentError('Z\u00b7QQ: ' + ((d && (d.errMsg || d.message || d.msg)) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
}

const MF_THOMAS_LEVELS = {
  '128k': ['standard'],
  '320k': ['exhigh'],
  flac: ['lossless'],
  flac24bit: ['jymaster', 'hires', 'lossless'],
}
const mfThomas = async (source, songId, quality) => {
  const id = String(songId || '').trim()
  const levels = MF_THOMAS_LEVELS[quality]
  if (!id) throw contentError('Thomas: \u7f3a\u5c11\u6b4c\u66f2 ID')
  if (!levels) throw contentError('Thomas: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
  const endpoint = source === 'kw' ? 'kw.php' : source === 'wy' ? 'wy_song_kw.php' : 'kg_song_kw.php'
  let lastError = '\u65e0\u53ef\u7528\u76f4\u94fe'
  for (const level of levels) {
    const query = objToForm({ id, type: 'json', level })
    const res = await httpFetch('https://musicapi.haitangw.net/music/' + endpoint + '?' + query, {
      method: 'GET', timeout: 4500,
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
    })
    const d = res.body
    const url = d && d.data && (d.data.url || d.data.music_url)
    if (!d || Number(d.code) !== 200 || !url || url === 'None') {
      lastError = (d && (d.msg || d.message)) || lastError
      continue
    }
    
    if ((quality === 'flac' || quality === 'flac24bit') && /\/(?:M500|M800|C2000|C4000|C6000|O6000)/i.test(url)) {
      lastError = level + ' \u4ec5\u8fd4\u56de\u6709\u635f\u97f3\u9891'
      continue
    }
    return url
  }
  throw contentError('Thomas: ' + lastError)
}

const VKEYS_QUALITY = { '128k': '6', '320k': '8', flac: '11', flac24bit: '14' }
const getTxLoginInfo = () => {
  if (!HAS_TX_COOKIE) return { uin: '0', loginType: 0 }
  const readCookie = (name) => {
    const match = new RegExp('(?:^|;\\s*)' + name + '=([^;]*)').exec(TX_COOKIE)
    return match ? decodeURIComponent(match[1]) : ''
  }
  const rawUin = readCookie('uin') || readCookie('p_uin') || readCookie('wxuin')
  const uin = rawUin.replace(/\D/g, '') || '0'
  const loginType = !readCookie('uin') && !readCookie('p_uin') && readCookie('wxuin') ? 2 : 1
  return { uin, loginType }
}
const vkeysQQ = async (songmid, quality, musicInfo = {}) => {
  const q = VKEYS_QUALITY[quality]
  if (!q) throw contentError('vkeys: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
  const meta = await resolveQQMeta(songmid, musicInfo)
  const params = { mid: meta.songmid, quality: q }
  if (meta.mediaMid) params.mediaMid = meta.mediaMid
  const query = objToForm(params)
  const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?' + query, {
    method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
  })
  const d = res.body
  if (d && d.code === 200 && d.data && d.data.url) {
    if (d.data.quality && /\u6d88\u97f3|\u4f34\u594f/.test(d.data.quality)) throw contentError('vkeys: \u975e\u539f\u66f2\u9ad8\u97f3\u8d28')
    if (isTxTrialUrl(d.data.url)) throw contentError('vkeys: \u4ec5\u8bd5\u542c\u7247\u6bb5\uff08RS\uff09')
    return normalizeUrl(d.data.url).replace(/^http:\/\//, 'https://')
  }
  throw contentError('vkeys: ' + ((d && d.message) || '\u65e0\u6570\u636e'))
}
const TX_BACKENDS = [
  {
    name: 'vkeys\u00b7VIP\u9ad8\u97f3\u8d28',
    fetch: vkeysQQ,
  },
  {
    name: 'QQ\u5b98\u65b9vkey',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const fileInfo = TX_FILE_CONFIG[quality]
      if (!fileInfo) throw contentError('QQ\u5b98\u65b9vkey: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      
      const meta = await resolveQQMeta(songmid, musicInfo)
      const mediaMid = meta.mediaMid || meta.songmid
      const file = fileInfo.s + mediaMid + fileInfo.e
      const loginInfo = getTxLoginInfo()
      const reqData = {
        req_0: {
          module: 'vkey.GetVkeyServer', method: 'CgiGetVkey',
          param: {
            filename: [file], guid: randomGuid(), songmid: [meta.songmid], songtype: [0],
            uin: loginInfo.uin, loginflag: HAS_TX_COOKIE ? 1 : 0, loginType: loginInfo.loginType, platform: '20',
          },
        },
        loginUin: loginInfo.uin,
        comm: { uin: loginInfo.uin, format: 'json', ct: 24, cv: 0 },
      }
      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/' }
      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE
      const res = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', { method: 'POST', timeout: 5000, headers, body: JSON.stringify(reqData) })
      const d = res.body
      if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {
        const sip = (d.req_0.data.sip && d.req_0.data.sip.length) ? d.req_0.data.sip : ['https://dl.stream.qqmusic.qq.com/']
        const full = sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl
        if (isTxTrialUrl(full)) throw contentError('QQ\u5b98\u65b9vkey: \u4ec5\u8bd5\u542c\u7247\u6bb5\uff08RS\uff09\uff0c\u914d\u7f6e @tx_cookie \u53ef\u6309\u8d26\u53f7\u6743\u9650\u83b7\u53d6')
        return normalizeUrl(full).replace(/^http:\/\//, 'https://')
      }
      throw contentError('QQ\u5b98\u65b9vkey: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'MF\u00b7Z QQ',
    fetch: mfZQQ,
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('tx', songmid, quality),
  },
]

const WY_BACKENDS = [
  {
    name: 'MF\u00b7Thomas \u7f51\u6613\u6bcd\u5e26',
    fetch: async (songmid, quality) => mfThomas('wy', songmid, quality),
  },
  {
    name: '\u7f51\u6613\u4e91\u5b98\u65b9',
    fetch: async (songmid, quality) => {
      const levels = WY_LEVEL_CANDIDATES[quality] || ['standard']
      const eapiUrl = '/api/song/enhance/player/url/v1'
      let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!'
      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue
      let lastError = '\u65e0\u6570\u636e'
      for (const level of levels) {
        const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' }
        const encrypted = wyEapi(eapiUrl, payload)
        const res = await httpFetch('https://interface3.music.163.com/eapi/song/enhance/player/url/v1', {
          method: 'POST', timeout: 5000,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
            Referer: 'https://music.163.com/',
            Cookie: cookieValue,
          },
          body: 'params=' + encrypted.params,
        })
        const d = res.body
        const song = d && d.data && d.data[0]
        if (song && song.url && !song.freeTrialInfo) return song.url
        lastError = song && song.freeTrialInfo ? 'VIP\u6b4c\u66f2\u4ec5\u8bd5\u542c\uff08\u914d\u7f6e @wy_cookie \u540e\u6309\u8d26\u53f7\u6743\u9650\u83b7\u53d6\uff09' : level + ' \u65e0\u6570\u636e'
      }
      throw contentError('\u7f51\u6613\u4e91\u5b98\u65b9: ' + lastError)
    },
  },
  {
    name: 'gdstudio\u7f51\u6613',
    fetch: async (songmid, quality) => gdstudioNetease(songmid, quality),
  },
  {
    name: 'ikun\u7f51\u6613\u4e91',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const songId = (musicInfo.hash != null) ? musicInfo.hash : songmid
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 5000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-request/2.9.0' },
        body: JSON.stringify({ source: 'wy', musicId: songId, quality }),
        follow_max: 5,
      })
      const d = res.body
      if (!d || isNaN(Number(d.code))) throw new Error('ikun\u7f51\u6613\u4e91: \u672a\u77e5\u9519\u8bef')
      if (d.code === 200 && d.url) return d.url
      if (d.code === 403) throw new Error('ikun\u7f51\u6613\u4e91: \u9274\u6743\u5931\u8d25')
      if (d.code === 429) throw new Error('ikun\u7f51\u6613\u4e91: \u8bf7\u6c42\u8fc7\u901f')
      throw new Error('ikun\u7f51\u6613\u4e91: ' + (d.message || '\u83b7\u53d6URL\u5931\u8d25'))
    },
  },
  {
    name: '\u6b8b\u50cfWY',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.canxiang.cn/api/wyymusic?token=' + encodeURIComponent(CANXIANG_TOKEN) + '&type=' + encodeURIComponent(quality) + '&id=' + encodeURIComponent(songmid), {
        method: 'GET', timeout: 4500, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const url = extractAnyPlayableUrl(res.body)
      if (url) return url
      throw new Error('\u6b8b\u50cfWY: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('wy', songmid, quality),
  },
]

const getKwKeyword = (musicInfo = {}, songmid = '') => {
  const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''
  const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''
  return ((name + ' ' + singer).trim()) || String(songmid || '')
}

const getKwRid = (musicInfo = {}, songmid = '') => {
  const rid = musicInfo.rid || musicInfo.musicrid || musicInfo.songmid || musicInfo.id || musicInfo.hash || songmid || ''
  return String(rid).replace(/^MUSIC_/, '').trim()
}

const KW_BACKENDS = [
  {
    name: 'MF\u00b7Thomas \u9177\u6211',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const rid = getKwRid(musicInfo, songmid)
      if (!rid) throw contentError('Thomas \u9177\u6211: \u7f3a\u5c11 rid')
      return mfThomas('kw', rid, quality)
    },
  },
  {
    name: '\u9177\u6211\u624b\u673a\u7248',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const br = KW_BR_MAP[quality]
      if (!br) throw new Error('\u9177\u6211\u624b\u673a\u7248: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const rid = getKwRid(musicInfo, songmid)
      if (!rid) throw new Error('\u9177\u6211\u624b\u673a\u7248: \u7f3a\u5c11 rid')
      const res = await httpFetch('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + encodeURIComponent(rid) + '&br=' + br, {
        method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('\u9177\u6211\u624b\u673a\u7248: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u9177\u6211\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const br = KW_BR_MAP[quality]
      if (!br) throw new Error('\u9177\u6211\u5b98\u65b9: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const rid = getKwRid(musicInfo, songmid)
      if (!rid) throw new Error('\u9177\u6211\u5b98\u65b9: \u7f3a\u5c11 rid')
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + encodeURIComponent(rid) + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', {
        method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u9177\u6211\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'ikun\u9177\u6211',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const songId = getKwRid(musicInfo, songmid)
      if (!songId) throw new Error('ikun\u9177\u6211: \u7f3a\u5c11 rid')
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 5000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-request/2.9.0' },
        body: JSON.stringify({ source: 'kw', musicId: songId, quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.url && !isKuwoHotlinkRiskUrl(d.url)) return d.url
      throw new Error('ikun\u9177\u6211: ' + ((d && (d.message || d.msg)) || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u6781\u6570\u672c\u6e90\u9177\u6211',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const q = KW_APIZERO_Q_MAP[quality]
      if (!q) throw new Error('\u6781\u6570\u672c\u6e90\u9177\u6211: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const keyword = getKwKeyword(musicInfo, songmid)
      if (!keyword) throw new Error('\u6781\u6570\u672c\u6e90\u9177\u6211: \u7f3a\u5c11\u5173\u952e\u8bcd')
      const headers = { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }
      if (APIZERO_KEY) headers['X-Api-Key'] = APIZERO_KEY
      let musicId = String(musicInfo.rid || musicInfo.musicrid || '').replace(/^MUSIC_/, '').trim()
      if (!musicId || !/^\d+$/.test(musicId)) {
        const searchUrl = 'https://apione.apibyte.cn/kwmusic?action=search&type=music&page=0&size=5&quality=' + encodeURIComponent(q) + '&keyword=' + encodeURIComponent(keyword)
        const searchRes = await httpFetch(searchUrl, { method: 'GET', timeout: 5000, headers })
        const rows = (searchRes.body && Array.isArray(searchRes.body.data)) ? searchRes.body.data : []
        musicId = (rows[0] && (rows[0].rid || rows[0].music_id || rows[0].id)) || ''
      }
      if (!musicId) throw new Error('\u6781\u6570\u672c\u6e90\u9177\u6211: \u7f3a\u5c11 music_id')
      const res = await httpFetch('https://apione.apibyte.cn/kwmusic?action=music_url&music_id=' + encodeURIComponent(musicId) + '&quality=' + encodeURIComponent(q), {
        method: 'GET', timeout: 5000, headers,
      })
      const play = extractAnyPlayableUrl(res.body)
      if (play && !isKuwoHotlinkRiskUrl(play)) return play
      throw new Error('\u6781\u6570\u672c\u6e90\u9177\u6211: \u65e0\u53ef\u7528\u76f4\u94fe')
    },
  },
  {
    name: '\u4e91\u840c\u9601\u9177\u6211',
    fetch: async (songmid, quality, musicInfo = {}) => {
      if (!YUNMGE_TOKEN) throw new Error('\u4e91\u840c\u9601\u9177\u6211: \u672a\u914d\u7f6e token')
      const keyword = getKwKeyword(musicInfo, songmid)
      if (!keyword) throw new Error('\u4e91\u840c\u9601\u9177\u6211: \u7f3a\u5c11\u6b4c\u66f2\u540d')
      const res = await httpFetch('https://api.yunmge.com/api/song_kuwo?token=' + encodeURIComponent(YUNMGE_TOKEN) + '&name=' + encodeURIComponent(keyword) + '&n=1&num=10', {
        method: 'GET', timeout: 5000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const list = (d && d.data && d.data.all_bitrates) || (d && d.all_bitrates) || []
      const prefer = quality === '128k' ? [128, '128', '128kmp3']
        : quality === '320k' ? [320, '320', '320kmp3', 128, '128kmp3']
          : [128, '128', '128kmp3', 320, '320kmp3', 2000, 'flac']
      let picked = ''
      if (Array.isArray(list)) {
        for (const p of prefer) {
          const item = list.find(x => x && (x.bitrate === p || x.label === p) && x.play_url)
          if (item) { picked = item.play_url; break }
        }
        if (!picked) {
          const first = list.find(x => x && x.play_url)
          if (first) picked = first.play_url
        }
      }
      const play = picked || extractAnyPlayableUrl(d)
      if (play && !isKuwoHotlinkRiskUrl(play)) return play
      throw new Error('\u4e91\u840c\u9601\u9177\u6211: ' + ((d && d.msg) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
    },
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('kw', songmid, quality),
  },
]

const KG_V5_SIGN_A = 'OIlwieks28dk2k092lksi2UIkp'
const KG_V5_KEY_SEED = '57ae12eb6890223e355ccfcb74edf70d'

const sortedParams = (obj, sep) => {
  const keys = Object.keys(obj).sort()
  return keys.map((k, i) => k + '=' + obj[k] + (i !== keys.length - 1 ? sep : '')).join('')
}

const kgV5Url = async (hash, albumId, albumAudioId, quality) => {
  const qMap = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'high' }
  const normalizedHash = String(hash || '').toLowerCase()
  const mid = randomGuid()
  const appid = '1005'
  const userid = '0'
  
  const key = md5(normalizedHash + KG_V5_KEY_SEED + appid + mid + userid)
  const params = {
    quality: qMap[quality] || '128', hash: normalizedHash, mid, appid, userid, key,
    album_id: albumId || '0', album_audio_id: albumAudioId || '0',
    clienttime: Math.floor(Date.now() / 1000), token: '', area_code: 1, module: '',
    ssa_flag: 'is_fromtrack', clientver: '12029', vipType: 6, ptype: 0,
    auth: '', mtype: 0, behavior: 'play', pid: 2, dfid: '-', pidversion: 3001,
    secret: randomGuid(),
  }
  const signature = md5(KG_V5_SIGN_A + sortedParams(params, '') + KG_V5_SIGN_A)
  const api = 'https://gateway.kugou.com/v5/url?' + sortedParams(params, '&') + '&signature=' + signature
  const res = await httpFetch(api, {
    method: 'GET', timeout: 4500,
    headers: {
      'User-Agent': 'Android800-AndroidPhone-12029-56-0-starlive-ctnet(13)',
      'KG-THash': '595ff94', 'KG-FAKE': userid, 'KG-Rec': '1', 'KG-RC': '1',
      'x-router': 'tracker.kugou.com',
    },
  })
  const d = res.body
  if (d && d.status === 1 && Array.isArray(d.url) && d.url[0]) return d.url[0]
  if (d && d.status === 2) throw contentError('\u9177\u72d7v5: \u9700\u8981\u4f1a\u5458/\u4ed8\u8d39\uff08\u65e0\u767b\u5f55\u6001\u4ec5\u8bd5\u542c\uff09')
  throw new Error('\u9177\u72d7v5: ' + ((d && (d.err_code || d.status)) || '\u65e0\u6570\u636e'))
}

const KG_BACKENDS = [
  {
    name: 'MF\u00b7Thomas \u9177\u72d7',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const hash = musicInfo.hash || musicInfo.songmid || songmid
      if (!hash) throw contentError('Thomas \u9177\u72d7: \u7f3a\u5c11 hash')
      return mfThomas('kg', hash, quality)
    },
  },
  {
    name: '\u9177\u72d7v5\u7b7e\u540d',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const hash = musicInfo.hash || musicInfo.songmid || songmid
      if (!hash) throw new Error('\u9177\u72d7v5: \u7f3a\u5c11 hash')
      return kgV5Url(
        hash,
        musicInfo.albumId || musicInfo.album_id || '',
        musicInfo.albumAudioId || musicInfo.album_audio_id || '',
        quality,
      )
    },
  },
  {
    name: '\u9177\u72d7\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const hash = musicInfo.hash || musicInfo.songmid || songmid
      if (!hash) throw new Error('\u9177\u72d7\u5b98\u65b9: \u7f3a\u5c11 hash')
      const albumId = musicInfo.albumId || ''
      const mid = randomGuid()
      const res = await httpFetch('https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + encodeURIComponent(hash) + '&dfid=-&appid=1014&platid=4&album_id=' + encodeURIComponent(albumId) + '&ctype=51&mid=' + mid + '&clientver=10000', {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/', Cookie: 'kg_mid=' + mid },
      })
      const d = res.body
      if (d && d.status === 1 && d.data && d.data.play_backup_url) return d.data.play_backup_url
      if (d && d.status === 1 && d.data && d.data.play_url) return d.data.play_url
      throw new Error('\u9177\u72d7\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('kg', songmid, quality),
  },
]

const extractMiguUrl = (d) => extractUrl(d, [
  ['url'], ['playUrl'], ['play_url'],
  ['data'], ['data', 'url'], ['data', 'playUrl'], ['data', 'play_url'],
  ['data', 'data', 'url'], ['data', 'data', 'playUrl'],
  ['data', 'walkmanInfo', 'playUrl'], ['walkmanInfo', 'playUrl'],
  ['result', 'url'], ['result', 'playUrl'],
])

const getMiguContentIds = (musicInfo = {}, fallback = '') => {
  const contentId = musicInfo.contentId || musicInfo.content_id || musicInfo.contentid || musicInfo.songId || musicInfo.songid || musicInfo.id || fallback
  const copyrightId = musicInfo.copyrightId || musicInfo.copyright_id || musicInfo.copyrightid || musicInfo.songmid || musicInfo.hash || fallback
  return { contentId: String(contentId || '').trim(), copyrightId: String(copyrightId || '').trim() }
}

const MIGU_ID_CACHE_TTL_MS = 21600000 
const miguIdCache = new Map()

const fetchMiguSearch = async (keyword) => {
  const url = 'https://app.c.nf.migu.cn/MIGUM2.0/v1.0/content/search_all.do?text='
    + encodeURIComponent(keyword)
    + '&pageNo=1&pageSize=10&searchSwitch=' + encodeURIComponent('{"song":1}')
  const res = await httpFetch(url, {
    method: 'GET', timeout: 5000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36',
      Accept: 'application/json',
      Referer: 'https://m.music.migu.cn/',
    },
  })
  const d = res.body
  const rows = (d && d.songResultData && d.songResultData.result) || []
  return Array.isArray(rows) ? rows : []
}

const normalizeCn = (s) => String(s || '').toLowerCase().replace(/\s+/g, '').replace(/[(\uff08].*?[)\uff09]/g, '')

const resolveMiguIds = async (musicInfo = {}, songmid = '') => {
  const cacheKey = 'mgid_' + songmid
  const cached = miguIdCache.get(cacheKey)
  if (cached && Date.now() - cached.timestamp < MIGU_ID_CACHE_TTL_MS) return cached.ids

  
  const supplied = getMiguContentIds(musicInfo, songmid)
  const hasSuppliedContentId = !!(musicInfo.contentId || musicInfo.content_id || musicInfo.contentid)
  if (hasSuppliedContentId && supplied.contentId && supplied.copyrightId) {
    miguIdCache.set(cacheKey, { ids: supplied, timestamp: Date.now() })
    return supplied
  }

  
  const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''
  const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''
  const candidates = []
  if (name && singer) candidates.push((name + ' ' + singer).trim())
  if (name) candidates.push(name)

  const normName = normalizeCn(name)
  const normSinger = normalizeCn(singer)
  for (const keyword of candidates) {
    let rows = []
    try { rows = await fetchMiguSearch(keyword) } catch (e) { rows = [] }
    let hit = null
    for (const row of rows) {
      if (!row || !row.contentId || !row.copyrightId) continue
      const rowName = normalizeCn(row.name)
      const rowSinger = normalizeCn((row.singers || []).map(x => x && x.name).join(','))
      const nameOk = normName ? (rowName === normName || rowName.indexOf(normName) >= 0) : true
      const singerOk = normSinger ? rowSinger.indexOf(normSinger) >= 0 : true
      if (nameOk && singerOk) { hit = row; break }
    }
    if (!hit) continue
    const ids = { contentId: String(hit.contentId).trim(), copyrightId: String(hit.copyrightId).trim() }
    miguIdCache.set(cacheKey, { ids, timestamp: Date.now() })
    return ids
  }

  
  const guess = getMiguContentIds(musicInfo, songmid)
  const hasRealContentId = !!(musicInfo.contentId || musicInfo.content_id || musicInfo.contentid)
  if (hasRealContentId && guess.contentId && guess.copyrightId) {
    miguIdCache.set(cacheKey, { ids: guess, timestamp: Date.now() })
    return guess
  }
  throw new Error('\u54aa\u5495\u641c\u7d22\u89e3\u6790: \u672a\u5339\u914d\u5230\u6b4c\u66f2\uff08' + String(name || songmid || '').slice(0, 40) + '\uff09')
}

const miguFetchH5v24 = async (ids, toneFlag) => {
  const api = MIGU_H5V24_BASE
    + '?token=' + encodeURIComponent(MIGU_H5V24_TOKEN)
    + '&contentId=' + encodeURIComponent(ids.contentId)
    + '&copyrightId=' + encodeURIComponent(ids.copyrightId)
    + '&toneFlag=' + encodeURIComponent(toneFlag)
  const res = await httpFetch(api, {
    method: 'GET', timeout: 4000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android)',
      Koneko: MIGU_H5V24_KONEKO,
      ynx: MIGU_H5V24_YNX,
      des: MIGU_H5V24_DES,
      Accept: 'application/json',
    },
  })
  const d = res.body
  const play = extractMiguUrl(d)
  if (play && !isMiguInvalidUrl(play)) return play
  throw new Error('\u81ea\u5efa\u54aa\u5495H5v2.4: ' + ((d && (d.msg || d.message)) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
}

const miguAppV24 = async (copyrightId, toneFlag) => {
  const api = MIGU_APP_V24 + '?netType=01&resourceType=E&songId=' + encodeURIComponent(copyrightId) + '&toneFlag=' + encodeURIComponent(toneFlag)
  const res = await httpFetch(api, {
    method: 'GET', timeout: 5000,
    headers: {
      channel: '014000D',
      token: MIGU_APP_TOKEN,
      aversionid: MIGU_AVERSIONID,
      'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36',
    },
  })
  const d = res.body
  const list = (d && d.data) || []
  const url = (Array.isArray(list) ? list[0] : list) && (Array.isArray(list) ? list[0].url : list.url)
  const play = normalizeUrl(url || '')
  if (play && !isMiguInvalidUrl(play)) return play
  throw new Error('\u54aa\u5495\u5b98\u65b9v2.4: ' + ((d && d.info) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
}

const miguAppV22 = async (copyrightId, toneFlag) => {
  const api = MIGU_APP_V22 + '?netType=01&resourceType=E&songId=' + encodeURIComponent(copyrightId) + '&toneFlag=' + encodeURIComponent(toneFlag)
  const res = await httpFetch(api, {
    method: 'GET', timeout: 5000,
    headers: { channel: '0146951', uid: '0', 'User-Agent': 'Mozilla/5.0 (Linux; Android 12)' },
  })
  const d = res.body
  let play = normalizeUrl((d && d.data && (d.data.url || d.data.playUrl)) || '')
  if (play.startsWith('//')) play = 'https:' + play
  if (play && !isMiguInvalidUrl(play)) return play
  throw new Error('\u54aa\u5495\u5b98\u65b9v2.2: ' + ((d && d.info) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
}

const MIGU_MF_QUALITY = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ24' }
const MIGU_MF_PATH = {
  LQ: encodeURI('\u5168\u66f2\u8bd5\u542c/Mp3_64_22_16'),
  PQ: encodeURI('\u6807\u6e05\u9ad8\u6e05/MP3_128_16_Stero'),
  HQ: encodeURI('\u6807\u6e05\u9ad8\u6e05/MP3_320_16_Stero'),
  SQ: encodeURI('\u6b4c\u66f2\u4e0b\u8f7d/flac'),
  ZQ24: encodeURI('\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit'),
}
const MIGU_MF_EXT = { LQ: '.mp3', PQ: '.mp3', HQ: '.mp3', SQ: '.flac', ZQ24: '.flac' }

const convertMiguQualityUrl = (url, quality) => {
  const target = MIGU_MF_QUALITY[quality]
  if (!target) throw contentError('\u54aa\u5495PC: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
  const clean = normalizeUrl(url).split('?')[0]
  const from = Object.keys(MIGU_MF_PATH).find(key => clean.includes(MIGU_MF_PATH[key]))
  if (!from) throw contentError('\u54aa\u5495PC: \u65e0\u6cd5\u8bc6\u522b\u97f3\u8d28\u76ee\u5f55')
  let converted = clean.replace(MIGU_MF_PATH[from], MIGU_MF_PATH[target])
  const fromExt = MIGU_MF_EXT[from]
  if (fromExt && converted.toLowerCase().endsWith(fromExt)) {
    converted = converted.slice(0, -fromExt.length) + MIGU_MF_EXT[target]
  }
  return converted
}

const miguPcV1 = async (songmid, quality, musicInfo = {}) => {
  const ids = await resolveMiguIds(musicInfo, songmid)
  const query = objToForm({
    contentId: ids.contentId, copyrightId: ids.copyrightId,
    resourceType: String(musicInfo.resourceType || musicInfo.resource_type || '2'), toneFlag: 'PQ',
  })
  const res = await httpFetch('https://app.c.vip.migu.cn/MIGUM3.0/strategy/pc/listen/v1.0?' + query, {
    method: 'GET', timeout: 4500,
    headers: { Channel: '014X031', 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
  })
  const d = res.body
  if (d && String(d.code) === '000000' && d.data && d.data.url) {
    return convertMiguQualityUrl(d.data.url, quality)
  }
  throw contentError('\u54aa\u5495PC: ' + ((d && d.info) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
}

const miguWen = async (songmid, quality, musicInfo = {}) => {
  if (!MIGU_WEN_KEY) throw contentError('\u6e29\u00b7\u54aa\u5495: \u672a\u914d\u7f6e @migu_wen_key')
  const ids = await resolveMiguIds(musicInfo, songmid)
  const toneFlag = quality === '320k' ? 'HQ' : (quality === 'flac' || quality === 'flac24bit') ? 'SQ' : 'PQ'
  const query = objToForm({
    key: MIGU_WEN_KEY, action: 'musicSource', id: ids.contentId,
    copyright_id: ids.copyrightId, resource_type: '2', quality: toneFlag,
  })
  const res = await httpFetch('http://101.200.224.166/musicfree/index.php?' + query, {
    method: 'GET', timeout: 4500,
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
  })
  const d = res.body
  if (d && d.url) return d.url
  throw contentError('\u6e29\u00b7\u54aa\u5495: ' + ((d && (d.message || d.msg || d.error)) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
}

const MG_BACKENDS = [
  {
    name: 'MF\u00b7\u54aa\u5495 PC',
    fetch: miguPcV1,
  },
  {
    name: 'MF\u00b7\u6e29 \u54aa\u5495',
    fetch: miguWen,
  },
  {
    name: '\u54aa\u5495\u5b98\u65b9v2.2',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const ids = getMiguContentIds(musicInfo, songmid)
      const copyrightId = ids.copyrightId || songmid
      if (!copyrightId) throw new Error('\u54aa\u5495\u5b98\u65b9v2.2: \u7f3a\u5c11 copyrightId')
      return miguAppV22(copyrightId, MG_TONE_FLAG_MAP[quality] || 'PQ')
    },
  },
  {
    name: 'Migu\u76f4\u63a5\u6e90',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const level = MG_TONE_FLAG_MAP[quality] || 'PQ'
      const ids = getMiguContentIds(musicInfo, songmid)
      const copyrightId = ids.copyrightId || songmid
      const res = await httpFetch('https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(copyrightId) + '&type=1&level=' + level, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://music.migu.cn/' },
      })
      const d = res.body
      const play = extractMiguUrl(d)
      if (play && !isMiguInvalidUrl(play)) return play
      throw new Error('Migu\u76f4\u63a5\u6e90: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'Migu API',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const qualityParam = MG_TONE_FLAG_MAP[quality] || 'PQ'
      const ids = getMiguContentIds(musicInfo, songmid)
      const copyrightId = ids.copyrightId || songmid
      const res = await httpFetch('https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2?copyrightId=' + encodeURIComponent(copyrightId) + '&quality=' + qualityParam, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'https://app.c.nf.migu.cn/' },
      })
      const d = res.body
      const play = extractMiguUrl(d)
      if (play && !isMiguInvalidUrl(play)) return play
      throw new Error('Migu API: ' + ((d && (d.info || d.msg)) || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u81ea\u5efa\u54aa\u5495H5v2.4',
    fetch: async (songmid, quality, musicInfo = {}) => {
      if (!MIGU_H5V24_BASE || !MIGU_H5V24_TOKEN) throw new Error('\u81ea\u5efa\u54aa\u5495H5v2.4: \u672a\u914d\u7f6e\u63a5\u53e3')
      const toneFlag = MG_TONE_FLAG_MAP[quality] || 'PQ'
      
      const guess = getMiguContentIds(musicInfo, songmid)
      const hasRealContentId = !!(musicInfo.contentId || musicInfo.content_id || musicInfo.contentid)
      if (hasRealContentId && guess.contentId && guess.copyrightId) {
        try { return await miguFetchH5v24(guess, toneFlag) } catch (e) {  }
      }
      const ids = await resolveMiguIds(musicInfo, songmid)
      return miguFetchH5v24(ids, toneFlag)
    },
  },
  {
    name: '\u54aa\u5495\u5b98\u65b9v2.4',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const ids = getMiguContentIds(musicInfo, songmid)
      const copyrightId = ids.copyrightId || songmid
      if (!copyrightId) throw new Error('\u54aa\u5495\u5b98\u65b9v2.4: \u7f3a\u5c11 copyrightId')
      return miguAppV24(copyrightId, MG_TONE_FLAG_MAP[quality] || 'PQ')
    },
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('mg', songmid, quality),
  },
]

const SOURCE_CONFIG = {
  wy: { name: '\u7f51\u6613\u4e91\u97f3\u4e50', qualitys: MUSIC_QUALITY.wy, backends: WY_BACKENDS },
  kw: { name: '\u9177\u6211\u97f3\u4e50', qualitys: MUSIC_QUALITY.kw, backends: KW_BACKENDS },
  tx: { name: 'QQ\u97f3\u4e50', qualitys: MUSIC_QUALITY.tx, backends: TX_BACKENDS },
  kg: { name: '\u9177\u72d7\u97f3\u4e50', qualitys: MUSIC_QUALITY.kg, backends: KG_BACKENDS },
  mg: { name: '\u54aa\u5495\u97f3\u4e50', qualitys: MUSIC_QUALITY.mg, backends: MG_BACKENDS },
}

const getSongIdBySource = (source, musicInfo = {}) => {
  if (source === 'kw') return getKwRid(musicInfo)
  if (source === 'kg') return musicInfo.hash || musicInfo.songmid || musicInfo.id || musicInfo.albumAudioId || ''
  if (source === 'mg') return musicInfo.copyrightId || musicInfo.copyright_id || musicInfo.contentId || musicInfo.songmid || musicInfo.id || musicInfo.hash || ''
  if (source === 'tx') return musicInfo.songmid || musicInfo.mediaMid || musicInfo.strMediaMid || musicInfo.id || musicInfo.hash || ''
  if (source === 'wy') return musicInfo.hash || musicInfo.songmid || musicInfo.id || '' 
  return musicInfo.hash || musicInfo.songmid || musicInfo.id || ''
}

const uniq = (arr) => {
  const list = []
  for (const item of arr) {
    if (item && !list.includes(item)) list.push(item)
  }
  return list
}

const QUALITY_ORDER = ['flac24bit', 'flac', '320k', '128k']
const WALNUT_QUALITY_ALIAS = { master: 'flac24bit', atmos_plus: 'flac24bit', atmos: 'flac24bit', hires: 'flac24bit' }
const getQualityCandidates = (source, requestedQuality) => {
  const supported = MUSIC_QUALITY[source] || [LOWEST_QUALITY]
  const normalized = WALNUT_QUALITY_ALIAS[requestedQuality] || requestedQuality
  const requested = supported.includes(normalized) ? normalized : LOWEST_QUALITY
  const start = QUALITY_ORDER.indexOf(requested)
  const candidates = uniq(QUALITY_ORDER.slice(start < 0 ? QUALITY_ORDER.length - 1 : start))
    .filter(q => supported.includes(q))
  return candidates.length ? candidates : [LOWEST_QUALITY]
}

const REQUEST_BUDGET_MS = 7000
const MIN_ATTEMPT_BUDGET_MS = 1200
const BACKEND_TIMEOUT_MS = 4500
const CONTENT_ERROR_PATTERN = /\u7f3a\u5c11|\u4e0d\u652f\u6301|\u672a\u914d\u7f6e|\u4f1a\u5458|\u4ed8\u8d39|\u8bd5\u542c|\u65e0\u6743\u9650|\u65e0\u6570\u636e|\u6b4c\u66f2\u4e0b\u7ebf|\u672a\u5339\u914d|\u6682\u65e0\u97f3\u6e90|\u9274\u6743\u5931\u8d25|\u65e0\u53ef\u7528\u76f4\u94fe/

const shouldCooldown = (error) => {
  const reason = (error && error.message) || String(error)
  return !(error && error.noCooldown) && !CONTENT_ERROR_PATTERN.test(reason)
}

const withTimeout = (promise, timeout, name) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(name + ': \u540e\u7aef\u786c\u8d85\u65f6')), timeout)
  Promise.resolve(promise).then((value) => {
    clearTimeout(timer)
    resolve(value)
  }, (error) => {
    clearTimeout(timer)
    reject(error)
  })
})

const handleGetMusicUrl = async (source, musicInfo = {}, quality = LOWEST_QUALITY) => {
  const t0 = Date.now()
  let songId = getSongIdBySource(source, musicInfo)
  if (!songId && source === 'mg') {
    
    const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''
    const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''
    if ((name + singer).trim()) songId = 'search:' + name + ' ' + singer
  }
  if (!songId) {
    Logger.error(source, '\u65e0\u6cd5\u83b7\u53d6\u6b4c\u66f2ID\uff08musicInfo \u7f3a\u5c11 id/hash/rid/copyrightId \u7b49\u5b57\u6bb5\uff09')
    throw new Error('\u65e0\u6cd5\u83b7\u53d6\u6b4c\u66f2ID')
  }

  const sourceConfig = SOURCE_CONFIG[source]
  const backends = sourceConfig && sourceConfig.backends
  if (!backends || !backends.length) {
    Logger.error(source, '\u672a\u77e5\u97f3\u6e90\u6216\u6ca1\u6709\u53ef\u7528\u540e\u7aef: ' + source)
    throw new Error('\u672a\u77e5\u97f3\u6e90\u6216\u6ca1\u6709\u53ef\u7528\u540e\u7aef: ' + source)
  }

  const qualityCandidates = getQualityCandidates(source, quality)
  const deadline = t0 + REQUEST_BUDGET_MS

  
  const cooling = backends.filter(b => inBackendCooldown(source, b.name))
  const hot = backends.filter(b => !inBackendCooldown(source, b.name))
  const tryList = hot.length ? hot : backends
  if (cooling.length && hot.length) {
    Logger.info(source, '\u51b7\u5374\u8df3\u8fc7 ' + cooling.length + ' \u4e2a\u540e\u7aef: ' + cooling.map(b => b.name).join(', '))
  }
  Logger.info(source, '\u53d6\u94fe\u5f00\u59cb songId=' + songId + ' \u8bf7\u6c42\u97f3\u8d28=' + quality
    + ' \u5019\u9009\u97f3\u8d28=' + qualityCandidates.join('/')
    + ' \u540e\u7aef=' + tryList.length + '/' + backends.length
    + (hot.length ? '' : '\uff08\u5168\u90e8\u51b7\u5374\u4e2d\uff0c\u5ffd\u7565\u51b7\u5374\u7167\u5e38\u5c1d\u8bd5\uff09'))

  const errors = []
  const attemptedQualities = []
  const failedRoutes = new Set()
  let budgetExhausted = false

  outer:
  for (const targetQuality of qualityCandidates) {
    attemptedQualities.push(targetQuality)
    const cacheKey = buildCacheKey(source, songId, targetQuality)
    const cached = getCachedUrl(cacheKey)
    if (cached) {
      Logger.info(source, '\u7f13\u5b58\u547d\u4e2d ' + songId + ' ' + targetQuality + '\uff08\u603b\u8017\u65f6 ' + (Date.now() - t0) + 'ms\uff09')
      return cached
    }

    for (const backend of tryList) {
      const routeKey = cooldownKey(source, backend.name)
      
      if (failedRoutes.has(routeKey)) continue
      const remaining = deadline - Date.now()
      if (remaining < MIN_ATTEMPT_BUDGET_MS) {
        budgetExhausted = true
        Logger.warn(source, '\u65f6\u95f4\u9884\u7b97\u7528\u5c3d\uff08' + REQUEST_BUDGET_MS + 'ms\uff09\uff0c\u505c\u6b62\u540e\u7eed\u5c1d\u8bd5')
        break outer
      }
      const at = Date.now()
      try {
        const url = await withTimeout(
          backend.fetch(songId, targetQuality, musicInfo),
          Math.min(BACKEND_TIMEOUT_MS, remaining),
          backend.name,
        )
        const ms = Date.now() - at
        if (isPlayableUrl(url, source)) {
          const clean = normalizeUrl(url)
          setCachedUrl(cacheKey, clean)
          clearBackendCooldown(source, backend.name)
          Logger.info(source, backend.name + ' \u6210\u529f ' + targetQuality + ' ' + ms + 'ms -> ' + clean.slice(0, 80))
          Logger.info(source, '\u53d6\u94fe\u5b8c\u6210 \u603b\u8017\u65f6 ' + (Date.now() - t0) + 'ms\uff08\u540e\u7aef ' + backend.name + '\uff0c\u97f3\u8d28 ' + targetQuality + '\uff09')
          return clean
        }
        markBackendFail(source, backend.name, '\u8fd4\u56de\u65e0\u6548URL')
        failedRoutes.add(routeKey)
        Logger.warn(source, backend.name + ' \u8fd4\u56de\u65e0\u6548URL ' + ms + 'ms\uff08\u51b7\u5374 ' + Math.round(BACKEND_COOLDOWN_MS / 60000) + ' \u5206\u949f\uff09')
        errors.push(targetQuality + ' ' + backend.name + ': \u8fd4\u56de\u65e0\u6548URL')
      } catch (e) {
        const ms = Date.now() - at
        const reason = (e && e.message) || String(e)
        const cool = shouldCooldown(e)
        if (cool) {
          markBackendFail(source, backend.name, reason)
          failedRoutes.add(routeKey)
        }
        Logger.warn(source, backend.name + ' \u5931\u8d25 ' + ms + 'ms ' + reason + (cool ? '' : '\uff08\u5185\u5bb9\u9519\u8bef\uff0c\u4e0d\u51b7\u5374\uff09'))
        errors.push(targetQuality + ' ' + backend.name + ': ' + reason)
      }
    }
  }

  const head = budgetExhausted
    ? '\u65f6\u95f4\u9884\u7b97\u7528\u5c3d\uff0c\u90e8\u5206\u540e\u7aef\u672a\u53ca\u5c1d\u8bd5\uff08\u8017\u65f6 ' + (Date.now() - t0) + 'ms\uff0c\u5df2\u5c1d\u8bd5\u97f3\u8d28\uff1a' + attemptedQualities.join(', ') + '\uff09'
    : '\u6240\u6709\u540e\u7aef\u5747\u5931\u8d25\uff08\u8017\u65f6 ' + (Date.now() - t0) + 'ms\uff0c\u5df2\u5c1d\u8bd5\u97f3\u8d28\uff1a' + attemptedQualities.join(', ') + '\uff09'
  const summary = head + '\n' + errors.join('\n')
  Logger.error(source, '\u53d6\u94fe\u5931\u8d25 ' + songId + ' \u2014\u2014 ' + summary.replace(/\n/g, ' | '))
  throw new Error(summary)
}

on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then(url => Promise.resolve(url))
        .catch(err => Promise.reject(err))
    default:
      return Promise.reject(new Error('action not support: ' + action))
  }
})

const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  const source = SOURCE_CONFIG[item]
  musicSources[item] = {
    name: source.name,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: source.qualitys,
  }
})

send(EVENT_NAMES.inited, { openDevTools: false, sources: musicSources })

Logger.info('INIT', '\u6930\u5b50\u97f3\u6e90 \u6625\u00b7\u6e05\u660e \u5df2\u52a0\u8f7d\u5b8c\u6210 (' + (env || 'unknown') + (version ? '\uff0cLX ' + version : '') + ')')
Logger.info('INIT', '\u5e73\u53f0\u987a\u5e8f: ' + MUSIC_SOURCE.join(' -> '))
Logger.info('INIT', '\u540e\u7aef\u6570: ' + MUSIC_SOURCE.map(key => SOURCE_CONFIG[key].name + '=' + SOURCE_CONFIG[key].backends.length).join(' | '))
Logger.info('INIT', '\u515c\u5e95\u7b56\u7565: MF/LX \u987a\u5e8f\u515c\u5e95 + \u8def\u7531\u51b7\u5374 ' + Math.round(BACKEND_COOLDOWN_MS / 60000) + ' \u5206\u949f + \u5355\u540e\u7aef ' + BACKEND_TIMEOUT_MS + 'ms + \u603b\u9884\u7b97 ' + REQUEST_BUDGET_MS + 'ms')
Logger.info('INIT', '\u53ef\u9009\u914d\u7f6e: @tx_cookie ' + (HAS_TX_COOKIE ? '\u5df2\u586b\u5199' : '\u672a\u586b')
  + ' | @wy_cookie ' + (HAS_WY_COOKIE ? '\u5df2\u586b\u5199' : '\u672a\u586b')
  + ' | @hyw_key ' + (HYW_CARD_KEY ? '\u5df2\u586b\u5199' : '\u672a\u586b')
  + ' | @canxiang_token ' + (config.canxiang_token ? '\u5df2\u586b\u5199' : '\u4f7f\u7528\u5185\u7f6e')
  + ' | @wanfeng_key/@yunmge_token/@apizero_key ' + ((config.wanfeng_key || config.yunmge_token || config.apizero_key) ? '\u90e8\u5206\u5df2\u586b' : '\u672a\u586b\uff08\u7528\u5185\u7f6e\u9ed8\u8ba4\u503c\uff09')
  + ' | @migu_wen_key ' + (config.migu_wen_key ? '\u5df2\u586b\u5199' : '\u4f7f\u7528\u516c\u5171\u9ed8\u8ba4\u503c'))
