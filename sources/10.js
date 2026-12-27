'use strict'

const { EVENT_NAMES, request, on, send, env, version } = globalThis.lx

const TIMEOUT = 5000

const HYW_CARD_KEY = '6C1F-53W0-GRKI-EVFG' 
const HUIBQ_KEY = 'share-v3' 
const OIAPI_QQ_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575' 

const MUSIC_QUALITY = {
  kw: ['128k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '320k', 'flac', 'flac24bit'],
  tx: ['128k', '320k', 'flac', 'flac24bit'],
  wy: ['128k', '320k', 'flac', 'flac24bit'],
  mg: ['128k', '320k', 'flac', 'flac24bit'],
  qs: ['128k', '320k', 'flac'],
}

const PLATFORM_NAMES = {
  kw: '\u9177\u6211\u97f3\u4e50',
  kg: '\u9177\u72d7\u97f3\u4e50',
  tx: 'QQ\u97f3\u4e50',
  wy: '\u7f51\u6613\u4e91\u97f3\u4e50',
  mg: '\u54aa\u5495\u97f3\u4e50',
  qs: '\u6c7d\u6c34\u97f3\u4e50',
}

const musicSources = {}
Object.keys(MUSIC_QUALITY).forEach((item) => {
  musicSources[item] = {
    name: PLATFORM_NAMES[item],
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

const isUrl = (v) => typeof v === 'string' && /^https?:\/\//i.test(v.trim())

const parseBody = (body) => {
  if (typeof body !== 'string') return body
  const trimmed = body.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try { return JSON.parse(trimmed) } catch (e) {  }
  }
  return body
}

const getPath = (obj, path) => {
  if (obj == null || !path) return undefined
  return path.split('.').reduce((val, key) => {
    if (val == null) return undefined
    if (Array.isArray(val)) {
      if (/^\d+$/.test(key)) return val[Number(key)]
      return val.map((v) => (v == null ? undefined : v[key])).find((v) => v != null)
    }
    return val[key]
  }, obj)
}

const extractUrl = (body, paths) => {
  if (isUrl(body)) return body.trim()
  if (body == null || typeof body !== 'object') return null
  for (const p of paths) {
    const v = getPath(body, p)
    if (isUrl(v)) return v.trim()
  }
  return null
}

const httpFetch = (url, options = {}) => new Promise((resolve, reject) => {
  let done = false
  const timeout = options.timeout || TIMEOUT
  const timer = setTimeout(() => {
    if (!done) { done = true; reject(new Error('\u8bf7\u6c42\u8d85\u65f6(' + timeout + 'ms)')) }
  }, timeout)
  const reqOptions = { method: 'GET', timeout, ...options }
  request(url, reqOptions, (err, resp, bodyArg) => {
    if (done) return
    done = true
    clearTimeout(timer)
    if (err) return reject(err instanceof Error ? err : new Error(String(err)))
    const respBody = (resp && resp.body !== undefined && resp.body !== null) ? resp.body : bodyArg
    resolve({
      statusCode: resp ? resp.statusCode : undefined,
      body: parseBody(respBody),
      rawBody: respBody,
    })
  })
})

const httpFetchWithFallbackChain = async (urls, options) => {
  let lastErr = null
  for (let i = 0; i < urls.length; i++) {
    try {
      const res = await httpFetch(urls[i], options)
      if (res.statusCode !== undefined && res.statusCode >= 500 && i + 1 < urls.length) continue
      return res
    } catch (e) {
      lastErr = e
      if (i + 1 >= urls.length) throw e
    }
  }
  throw lastErr || new Error('\u5168\u90e8\u5907\u7528\u5730\u5740\u5931\u8d25')
}

const httpGetJson = async (url, headers) => {
  const res = await httpFetch(url, { method: 'GET', headers })
  if (res.statusCode !== undefined && res.statusCode >= 400) {
    throw new Error('HTTP ' + res.statusCode)
  }
  return res.body
}

const httpPostJson = async (url, body, headers) => {
  const res = await httpFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  if (res.statusCode !== undefined && res.statusCode >= 400) {
    throw new Error('HTTP ' + res.statusCode)
  }
  return res.body
}

const getSongId = (info) => {
  if (!info) return ''
  const v = info.songmid ?? info.hash ?? info.id ?? info.mid ?? info.rid
  return v === undefined || v === null ? '' : String(v)
}

const getIdByFields = (info, fields) => {
  if (!info) return ''
  for (const f of fields) {
    const v = info[f]
    if (v !== undefined && v !== null && v !== '') return String(v)
  }
  return ''
}

const getKwRid = (info) => getIdByFields(info, ['hash', 'songmid', 'rid', 'id'])
const getKgId = (info) => getIdByFields(info, ['hash', 'songmid', 'id', 'rid'])

const getPlatformSongId = (platform, info) => {
  if (!info) return ''
  if (platform === 'kg') return getIdByFields(info, ['hash', 'songmid', 'id', 'rid', 'mid'])
  if (platform === 'tx') {
    const qq = getQQSongId(info)
    if (qq) return String(qq.value)
  }
  return getIdByFields(info, ['songmid', 'id', 'songId', 'rid', 'hash'])
}

const getQQSongId = (info) => {
  if (!info) return null
  const mid = (info.meta && (info.meta.qq && info.meta.qq.mid)) || (info.meta && info.meta.mid)
    || info.songmid || (typeof info.id === 'string' && !/^\d+$/.test(info.id) ? info.id : null)
  if (mid) return { type: 'mid', value: mid }
  const songid = (info.meta && (info.meta.qq && info.meta.qq.songid)) || (info.meta && info.meta.songid)
    || (typeof info.id === 'number' ? info.id
      : (typeof info.id === 'string' && /^\d+$/.test(info.id) ? Number(info.id) : null))
  if (songid) return { type: 'songid', value: songid }
  return null
}

const qualityToLevel = (quality) => {
  const q = String(quality || '128k').toLowerCase()
  if (q === 'flac' || q === 'flac24bit' || q === 'hires' || q === 'master' || q === 'atmos') return 'lossless'
  if (q === '320k' || q === '192k') return 'exhigh'
  return 'standard'
}

const GD_BR_MAP = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999' }
const GD_SOURCE_MAP = { wy: 'netease', tx: 'tencent', kw: 'kuwo', kg: 'kugou', mg: 'migu' }

const cleanKeyword = (text) => {
  if (!text) return ''
  return String(text)
    .replace(/\(\s*Live\s*\)/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .trim()
}

const normalizeKeyword = (keyword) => {
  if (!keyword) return ''
  return String(keyword)
    .replace(/\(\s*Live\s*\)/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .replace(/[^\w\u4e00-\u9fa5]/g, '')
    .trim()
    .toLowerCase()
}

const titleMatch = (a, b) => {
  const na = normalizeKeyword(a)
  const nb = normalizeKeyword(b)
  if (!na || !nb) return true
  return na.includes(nb) || nb.includes(na)
}

const buildSearchKeywords = (info) => {
  const keywords = []
  const name = info?.name || ''
  const album = info?.albumName || info?.album || ''
  const singer = info?.singer || ''
  if (name && album) {
    const kw = normalizeKeyword(name + album)
    if (kw) keywords.push({ keyword: kw, strict: true })
  }
  if (name && singer) {
    const kw = normalizeKeyword(name + singer)
    if (kw) keywords.push({ keyword: kw, strict: true })
  }
  if (name) {
    const kw = normalizeKeyword(name)
    if (kw) keywords.push({ keyword: kw, strict: false })
  }
  return keywords
}

const checkMatch = (apiData, musicInfo) => {
  const apiTitle = (apiData.title || '').toLowerCase()
  const apiArtist = (apiData.artist || '').toLowerCase()
  const apiAlbum = (apiData.album || '').toLowerCase()
  const songName = (musicInfo.name || '').toLowerCase()
  const singer = (musicInfo.singer || '').toLowerCase()
  const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
  if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) return false
  if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) return false
  if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) return false
  return true
}

const songInfoMatch = (responseData, musicInfo) => {
  const song = responseData?.song || responseData?.data?.song || ''
  const singer = responseData?.singer || responseData?.data?.singer || ''
  const album = responseData?.album || responseData?.data?.album || ''
  if (!titleMatch(song, musicInfo?.name || '')) return false
  if (musicInfo?.singer && singer && !titleMatch(singer, musicInfo.singer)) return false
  if ((musicInfo?.albumName || musicInfo?.album) && album
    && !titleMatch(album, musicInfo.albumName || musicInfo.album)) return false
  return true
}

const parseMessageSongInfo = (message) => {
  if (!message) return null
  const result = {}
  for (const line of String(message).split('\n')) {
    if (line.startsWith('\u6b4c\u540d\uff1a')) result.song = line.replace('\u6b4c\u540d\uff1a', '').trim()
    if (line.startsWith('\u6b4c\u624b\uff1a')) result.singer = line.replace('\u6b4c\u624b\uff1a', '').trim()
    if (line.startsWith('\u4e13\u8f91\uff1a')) result.album = line.replace('\u4e13\u8f91\uff1a', '').trim()
  }
  return result.song ? result : null
}

const XINGHAI_TOKEN_TTL = 4 * 60 * 1000
let xinghaiDeviceId = ''
let xinghaiToken = ''
let xinghaiTokenTs = 0
let xinghaiTokenPromise = null
const getXinghaiDeviceId = () => {
  if (!xinghaiDeviceId) {
    xinghaiDeviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4)
  }
  return xinghaiDeviceId
}
const fetchXinghaiServerToken = async () => {
  const deviceId = encodeURIComponent(getXinghaiDeviceId())
  const headers = { 'User-Agent': 'lx-\u006dusic', 'X-Client': 'YYMusicSource/v1.0.0 (Android)' }
  const takeToken = (res) => {
    const tk = res.body && res.body.data && res.body.data.token
    return typeof tk === 'string' ? tk : ''
  }
  try {
    const res = await httpFetchWithFallbackChain([
      'https://yy.kxwa.top/lx/api/token.php?device_id=' + deviceId,
    ], { method: 'GET', headers })
    return takeToken(res)
  } catch (e) {
    return ''
  }
}
const ensureXinghaiToken = async (force) => {
  if (!force && xinghaiToken && (Date.now() - xinghaiTokenTs) <= XINGHAI_TOKEN_TTL) return xinghaiToken
  if (!xinghaiTokenPromise) xinghaiTokenPromise = fetchXinghaiServerToken()
  let tk = ''
  try { tk = await xinghaiTokenPromise } catch (e) { tk = '' }
  xinghaiTokenPromise = null
  if (tk) {
    xinghaiToken = tk
    xinghaiTokenTs = Date.now()
  }
  return xinghaiToken
}

const xinghaiTokenStale = (body) => {
  const a = body && body.auth
  if (!a) return false
  if (a.tk_mismatch === true) return true
  if (a.device_id === 'untrusted-token' || a.tk_error) return true
  return false
}

const HYW_QUALITY = {
  kw: ['128k', '320k', 'flac', 'flac24bit'],
  tx: ['128k', '320k', 'flac', 'flac24bit'],
  wy: ['128k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '320k', 'flac', 'flac24bit'],
  mg: ['128k', '320k'],
  qs: ['128k', '320k'],
}
const hywMusicUrl = async (source, musicInfo, quality) => {
  if (!HYW_QUALITY[source] || !HYW_QUALITY[source].includes(quality)) {
    throw new Error('HYWmusic \u4e0d\u652f\u6301 ' + source + '/' + quality)
  }
  const songId = getSongId(musicInfo)
  if (!songId) throw new Error('HYWmusic \u7f3a\u5c11 songId')
  const params = {
    source,
    platform: source,
    songId,
    songmid: musicInfo.songmid || '',
    hash: musicInfo.hash || '',
    name: musicInfo.name || '',
    singer: musicInfo.singer || '',
    albumName: musicInfo.albumName || musicInfo.album || '',
    quality,
    key: HYW_CARD_KEY,
  }
  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
    .join('&')
  const headers = { 'User-Agent': env ? 'lx-\u006dusic-' + env + '/' + version : 'lx-\u006dusic-request/' + (version || '1.0.0') }
  if (/^[\x20-\x7E]*$/.test(HYW_CARD_KEY)) headers['X-Card-Key'] = HYW_CARD_KEY
  const body = await httpGetJson('https://103.79.184.97/api/music/url?' + query, headers)
  if (!body || typeof body !== 'object') throw new Error('HYWmusic \u7a7a\u54cd\u5e94')
  switch (body.code) {
    case 200: {
      const url = body.url || body.data || body
      if (isUrl(url)) return url.trim()
      throw new Error('HYWmusic \u672a\u8fd4\u56de\u53ef\u7528 URL')
    }
    case 401:
    case 403:
      throw new Error(body.message || 'HYWmusic \u9274\u6743\u5931\u8d25')
    case 429:
      throw new Error('HYWmusic \u8bf7\u6c42\u8fc7\u901f')
    case 500:
      throw new Error(body.message || 'HYWmusic \u670d\u52a1\u5668\u9519\u8bef')
    default:
      throw new Error(body.message || ('HYWmusic \u672a\u77e5\u9519\u8bef code=' + body.code))
  }
}

const RESOLVE_LEVEL = {
  kw: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' },
  kg: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' },
  tx: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' },
  wy: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' },
}
const makeHaitangResolve = (host) => async (source, musicInfo, quality) => {
  const levelMap = RESOLVE_LEVEL[source]
  if (!levelMap || !levelMap[quality]) throw new Error('\u6d77\u68e0 resolve-url \u4e0d\u652f\u6301 ' + source + '/' + quality)
  const rid = source === 'kw' ? getKwRid(musicInfo) : getIdByFields(musicInfo, ['hash', 'songmid', 'rid', 'id'])
  if (!rid) throw new Error('\u6d77\u68e0 resolve-url \u7f3a\u5c11 rid')
  const body = await httpPostJson('https://' + host + '/v1/music/resolve-url',
    { source, rid, level: levelMap[quality] },
    { 'User-Agent': 'Mozilla/5.0' })
  const url = extractUrl(body, ['data.url', 'url'])
  if (url) return url
  throw new Error('\u6d77\u68e0 resolve-url \u672a\u8fd4\u56de\u53ef\u7528 URL')
}

const haitangResolveUrl = makeHaitangResolve('musicserver.haitangw.cc')
const haitangResolveQtUrl = makeHaitangResolve('qt.haitangw.net')

const XINGHAI_SOURCE_MAP = { tx: 'qq', mg: 'migu', kw: 'kw', kg: 'kg', qs: 'qs' }
const XINGHAI_API_HOSTS = ['yy.kxwa.top']
const makeXinghaiAgg = (hosts, path) => async (source, musicInfo, quality) => {
  const backendSource = XINGHAI_SOURCE_MAP[source] || source
  const params = {}
  if (backendSource === 'kg') {
    params.source = 'kg'
    params.quality = quality
    params.songmid = musicInfo.songmid || musicInfo.id || ''
    params.albumId = musicInfo.albumId || ''
    params.mainHash = musicInfo.hash || ''
  } else {
    params.source = backendSource
    params.name = musicInfo.name || ''
    params.singer = musicInfo.singer || ''
    params.songmid = musicInfo.songmid || musicInfo.id || ''
    params.interval = musicInfo.interval || ''
    params.albumName = musicInfo.albumName || musicInfo.album || ''
    params.quality = quality
  }
  const query = Object.keys(params)
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
    .join('&')
  const token = await ensureXinghaiToken()
  if (!token) throw new Error('\u661f\u6d77\u805a\u5408 \u83b7\u53d6\u670d\u52a1\u5668\u4ee4\u724c\u5931\u8d25')
  const doFetch = async (tk) => {
    const headers = {
      'User-Agent': 'Mozilla/5.0',
      'X-Token': tk,
      'X-Client': 'YYMusicSource/v1.0.0 (Android)',
    }
    const urls = hosts.map((h) => 'https://' + h + path + '?' + query)
    return httpFetchWithFallbackChain(urls, { method: 'GET', headers })
  }
  let res = await doFetch(token)
  if (xinghaiTokenStale(res.body)) {
    xinghaiToken = ''
    xinghaiTokenTs = 0
    const fresh = await ensureXinghaiToken(true)
    if (!fresh) throw new Error('\u661f\u6d77\u805a\u5408 \u4ee4\u724c\u5237\u65b0\u5931\u8d25')
    res = await doFetch(fresh)
  }
  if (res.statusCode === 403) throw new Error('\u661f\u6d77\u805a\u5408 403')
  if (res.statusCode !== undefined && res.statusCode !== 200) {
    throw new Error('\u661f\u6d77\u805a\u5408 HTTP ' + res.statusCode)
  }
  const body = res.body
  if (!body || typeof body !== 'object' || body.code !== 200) {
    throw new Error('\u661f\u6d77\u805a\u5408\uff1a' + ((body && body.msg) || '\u65e0\u6570\u636e'))
  }
  if (isUrl(body.url)) return body.url.trim()
  if (body.data && typeof body.data === 'object') {
    let dataUrl = body.data.url
    if (isUrl(dataUrl)) {
      if (body.data.key && !/[?&]key=/.test(dataUrl)) {
        dataUrl += (dataUrl.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(body.data.key)
      }
      return dataUrl.trim()
    }
    if (isUrl(body.data.source_url)) return body.data.source_url.trim()
  }
  throw new Error('\u661f\u6d77\u805a\u5408\uff1a' + ((body && body.msg) || '\u65e0\u6570\u636e'))
}
const xinghaiAggUrl = makeXinghaiAgg(XINGHAI_API_HOSTS, '/lx/api/')

const gdStudioUrl = async (source, musicInfo, quality) => {
  const gdSource = GD_SOURCE_MAP[source]
  const br = GD_BR_MAP[quality]
  if (!gdSource || !br) throw new Error('GDStudio \u4e0d\u652f\u6301 ' + source + '/' + quality)
  const id = getSongId(musicInfo)
  if (!id) throw new Error('GDStudio \u7f3a\u5c11 songId')
  const url = 'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest'
    + '&need_sec_link=1&sec_link_scene=im&theme=light&types=url'
    + '&source=' + encodeURIComponent(gdSource)
    + '&id=' + encodeURIComponent(id) + '&br=' + br
  const body = await httpGetJson(url, { 'User-Agent': 'lx-\u006dusic-Mobile', Accept: 'application/json' })
  if (body && body.url) return body.url
  throw new Error('GDStudio\uff1a' + ((body && body.message) || '\u65e0\u6570\u636e'))
}

const huibqUrl = async (source, musicInfo, quality) => {
  if (quality !== '128k' && quality !== '320k') {
    throw new Error('Huibq \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  }
  const songId = musicInfo.hash ?? musicInfo.songmid
  if (!songId) throw new Error('Huibq \u7f3a\u5c11 hash/songmid')
  const body = await httpGetJson(
    'https://lx\u006dusicapi.onrender.com/url/' + source + '/' + encodeURIComponent(String(songId)) + '/' + quality,
    {
      'Content-Type': 'application/json',
      'User-Agent': env ? 'lx-\u006dusic-' + env + '/' + version : 'lx-\u006dusic-request/' + version,
      'X-Request-Key': HUIBQ_KEY,
    })
  if (!body || isNaN(Number(body.code))) throw new Error('Huibq \u8fd4\u56de\u65e0\u6548')
  switch (Number(body.code)) {
    case 0:
      if (body.url) return body.url
      throw new Error('Huibq \u8fd4\u56de\u7a7a URL')
    case 1: throw new Error('Huibq block ip')
    case 2: throw new Error('Huibq get music url failed')
    case 4: throw new Error('Huibq internal server error')
    case 5: throw new Error('Huibq too many requests')
    case 6: throw new Error('Huibq param error')
    default: throw new Error(body.msg || 'Huibq unknown error')
  }
}

const LERD_API = 'https://api.music.lerd.dpdns.org'
let lerdInitOk = false
const getNested = (obj, keys) => {
  if (!Array.isArray(keys)) return undefined
  let cur = obj
  for (const k of keys) {
    if (cur == null) return undefined
    cur = cur[k]
  }
  return cur
}
const lerdUrl = async (source, musicInfo, quality) => {
  const body = await httpPostJson(LERD_API + '/' + source, { musicInfo, type: quality })
  if (!body || typeof body !== 'object') throw new Error('\u805a\u5408API \u7a7a\u54cd\u5e94')
  if (body.code === 200) {
    const url = getPath(body, 'data.url')
    if (isUrl(url)) return url.trim()
    throw new Error('\u805a\u5408API \u672a\u8fd4\u56de\u53ef\u7528 URL')
  }
  if (body.code === 303) {
    const data = body.data || {}
    const req2 = data.request || {}
    const resp2 = data.response || {}
    if (!req2.url || !resp2.check || !resp2.url) throw new Error('\u805a\u5408API 303 \u6570\u636e\u4e0d\u5b8c\u6574')
    const res2 = await httpFetch(encodeURI(req2.url), req2.options || { method: 'GET' })
    const checked = getNested(res2.body, resp2.check.key)
    if (checked === resp2.check.value) {
      const url = getNested(res2.body, resp2.url)
      if (isUrl(url)) return url.trim()
    }
    throw new Error('\u805a\u5408API 303 \u4e8c\u6b21\u6821\u9a8c\u5931\u8d25')
  }
  throw new Error(body.msg || '\u805a\u5408API\u5931\u8d25')
}

const SAYQZ_SOURCE_MAP = { tx: 'qq', kw: 'kuwo', wy: 'netease' }
const sayqzUrl = async (source, musicInfo, quality) => {
  const platform = SAYQZ_SOURCE_MAP[source]
  if (!platform) throw new Error('sayqz \u4e0d\u652f\u6301 ' + source)
  const songId = musicInfo.songmid || musicInfo.id || musicInfo.mid
  if (!songId) throw new Error('sayqz \u7f3a\u5c11 songId')
  return 'https://music-dl.sayqz.com/api/?source=' + platform
    + '&id=' + encodeURIComponent(String(songId))
    + '&type=url&br=' + encodeURIComponent(quality)
}

const lingchuanUrl = async (source, musicInfo, quality) => {
  if (quality !== '128k' && quality !== '320k') {
    throw new Error('\u8046\u5ddd \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  }
  const songId = musicInfo.hash ?? musicInfo.songmid
  if (!songId) throw new Error('\u8046\u5ddd \u7f3a\u5c11 hash/songmid')
  const body = await httpGetJson(
    'https://api.lingchuan.com/v1/url?source=' + source
    + '&songId=' + encodeURIComponent(String(songId))
    + '&quality=' + encodeURIComponent(quality),
    { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-Mobile' })
  if (!body || isNaN(Number(body.code))) throw new Error('\u8046\u5ddd \u8fd4\u56de\u65e0\u6548')
  switch (Number(body.code)) {
    case 200:
      if (body.url) return body.url
      throw new Error('\u8046\u5ddd \u8fd4\u56de\u7a7a URL')
    case 403: throw new Error('\u8046\u5ddd 403 forbidden')
    case 429: throw new Error('\u8046\u5ddd 429 rate limit')
    case 500: throw new Error('\u8046\u5ddd 500 ' + (body.message || 'server error'))
    default: throw new Error(body.message || '\u8046\u5ddd \u672a\u77e5\u9519\u8bef')
  }
}

const wwwwebUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy' && source !== 'kw' && source !== 'kg') throw new Error('wwwweb \u53ea\u652f\u6301 wy/kw/kg')
  const id = getIdByFields(musicInfo, ['hash', 'songmid'])
  if (!id) throw new Error('wwwweb \u7f3a\u5c11 id')
  const body = await httpPostJson('https://c.wwwweb.top/music/url',
    { source, musicId: id, quality },
    { 'User-Agent': 'lx-\u006dusic-desktop/2.10.1' })
  if (body && body.code === 200 && body.url) return body.url
  throw new Error((body && body.message) || 'wwwweb \u65e0\u6570\u636e')
}

const TANG_FIELD = {
  '128k': 'song_play_url_standard',
  '320k': 'song_play_url_hq',
  flac: 'song_play_url_sq',
  flac24bit: 'song_play_url_pq',
}
const tangUrl = async (source, musicInfo, quality) => {
  if (source !== 'tx') throw new Error('tang \u53ea\u652f\u6301 tx')
  const field = TANG_FIELD[quality]
  if (!field) throw new Error('tang \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'id', 'hash'])
  if (!id) throw new Error('tang \u7f3a\u5c11 songmid')
  const body = await httpGetJson(
    'https://tang.api.s01s.cn/music_open_api.php?mid=' + encodeURIComponent(id),
    { 'User-Agent': 'Mozilla/5.0' })
  if (!body || typeof body !== 'object') throw new Error('tang \u65e0\u54cd\u5e94')
  const fields = [field, 'song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq',
    'song_play_url_standard', 'song_play_url', 'song_play_url_fq']
  for (const f of fields) {
    if (isUrl(body[f])) return body[f].trim()
  }
  throw new Error('tang \u65e0\u94fe\u63a5')
}

const AACAB_TYPE = { '128k': '0', '320k': '1', flac: '4' }
const aaCabUrl = async (source, musicInfo, quality) => {
  if (source !== 'tx') throw new Error('a.aa.cab \u53ea\u652f\u6301 tx')
  const type = AACAB_TYPE[quality]
  if (type === undefined) throw new Error('a.aa.cab \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const keyword = musicInfo.name || musicInfo.songname || ''
  if (!keyword) throw new Error('a.aa.cab \u7f3a\u5c11\u6b4c\u66f2\u540d')
  const body = await httpGetJson(
    'https://a.aa.cab/qq.music?msg=' + encodeURIComponent(keyword) + '&n=1&type=' + type,
    { 'User-Agent': 'Mozilla/5.0' })
  const url = extractUrl(body, ['data.music', 'playUrl', 'url', 'data.url'])
  if (url) return url
  throw new Error('a.aa.cab \u65e0\u6570\u636e')
}

const MCP_LEVEL = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
const mcpUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('mcp \u53ea\u652f\u6301 wy')
  const level = MCP_LEVEL[quality]
  if (!level) throw new Error('mcp \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['hash', 'songmid', 'id'])
  if (!id) throw new Error('mcp \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://mcp.nianxinxz.com/share/ceshi/wy.php?id=' + encodeURIComponent(id)
    + '&level=' + level,
    { 'User-Agent': 'Mozilla/5.0' })
  if (body && body.code === 200 && body.url) return body.url
  throw new Error((body && body.message) || 'mcp \u65e0\u6570\u636e')
}

const KUWO_BR_MAP = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
const kuwoOfficialUrl = async (source, musicInfo, quality) => {
  if (source !== 'kw') throw new Error('\u9177\u6211\u5b98\u65b9 \u53ea\u652f\u6301 kw')
  const br = KUWO_BR_MAP[quality]
  if (!br) throw new Error('\u9177\u6211\u5b98\u65b9 \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const rid = getKwRid(musicInfo)
  if (!rid) throw new Error('\u9177\u6211\u5b98\u65b9 \u7f3a\u5c11 rid')
  const url = 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0'
    + '&source=kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk'
    + '&type=convert_url_with_sign&rid=' + encodeURIComponent(rid) + '&br=' + br
  const body = await httpGetJson(url, { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' })
  const result = extractUrl(body, ['data.surl', 'data.url', 'url'])
  if (result) return result
  throw new Error('\u9177\u6211\u5b98\u65b9 \u672a\u8fd4\u56de\u53ef\u7528 URL')
}

const OIAPI_QQ_BR = { '128k': 7, '320k': 5, flac: 4, hires: 3, atmos: 2, master: 1, '24bit': 1 }
const qualityToSuyinQQBr = (quality) => {
  const q = String(quality || '128k').toLowerCase()
  if (q === 'flac24bit') return OIAPI_QQ_BR.hires
  return OIAPI_QQ_BR[q] || OIAPI_QQ_BR['128k']
}
const oiapiQQUrl = async (source, musicInfo, quality) => {
  if (source !== 'tx') throw new Error('\u6eaf\u97f3 QQ \u53ea\u652f\u6301 tx')
  const qqId = getQQSongId(musicInfo)
  if (!qqId) throw new Error('\u6eaf\u97f3 QQ \u7f3a\u5c11 songmid/id')
  const startBr = qualityToSuyinQQBr(quality)
  const brList = [startBr, 4, 5, 7]
    .filter((val, idx, arr) => arr.indexOf(val) === idx && val >= startBr)
    .sort((a, b) => a - b)
  let lastError = null
  for (const br of brList) {
    try {
      const params = { key: OIAPI_QQ_KEY, type: 'json', br, n: 1 }
      if (qqId.type === 'mid') params.mid = qqId.value
      else params.songid = qqId.value
      const query = Object.entries(params)
        .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v))).join('&')
      const body = await httpGetJson('https://oiapi.net/api/QQ_Music?' + query,
        { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
      if (body) {
        if (body.music) return body.music
        if (body.url) return body.url
        const fromData = extractUrl(body, ['data.music', 'data.url'])
        if (fromData) return fromData
        if (body.message) {
          const match = String(body.message).match(/\u97f3\u9891\u94fe\u63a5[\uff1a:](.+?)(?:\n|$)/)
          if (match && match[1]) return match[1].trim()
        }
      }
      throw new Error('\u6eaf\u97f3 QQ \u672a\u627e\u5230\u97f3\u9891\u94fe\u63a5')
    } catch (e) {
      lastError = e
    }
  }
  throw new Error('\u6eaf\u97f3 QQ \u5168\u90e8\u97f3\u8d28\u5c1d\u8bd5\u5931\u8d25: ' + ((lastError && lastError.message) || 'unknown'))
}

const oiapi163Url = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('\u6eaf\u97f3 163 \u53ea\u652f\u6301 wy')
  const id = musicInfo.songmid || musicInfo.id
  if (!id) throw new Error('\u6eaf\u97f3 163 \u7f3a\u5c11 songmid/id')
  const body = await httpGetJson(
    'https://oiapi.net/api/Music_163?id=' + encodeURIComponent(String(id)) + '&type=json',
    { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
  if (body && body.code === 0 && body.data) {
    const item = Array.isArray(body.data) ? body.data[0] : body.data
    if (item && item.url) return item.url
  }
  const url = extractUrl(body, ['url', 'data.url'])
  if (url) return url
  throw new Error('\u6eaf\u97f3 163 \u83b7\u53d6\u5931\u8d25')
}

const OIAPI_KUWO_BR = { '128k': 7, '320k': 5, flac: 1, flac24bit: 1 }
const oiapiKuwoUrl = async (source, musicInfo, quality) => {
  if (source !== 'kw') throw new Error('\u6eaf\u97f3\u9177\u6211 \u53ea\u652f\u6301 kw')
  if (!musicInfo.name) throw new Error('\u6eaf\u97f3\u9177\u6211 \u9700\u8981\u6b4c\u66f2\u540d')
  const br = OIAPI_KUWO_BR[quality]
  if (br === undefined) throw new Error('\u6eaf\u97f3\u9177\u6211 \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const keywords = buildSearchKeywords(musicInfo)
  let lastError = null
  for (const item of keywords) {
    try {
      const body = await httpGetJson(
        'https://oiapi.net/api/Kuwo?msg=' + encodeURIComponent(item.keyword) + '&n=1&br=' + br,
        { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
      if (body && body.data && body.data.url) {
        if (item.strict && !songInfoMatch(body, musicInfo)) throw new Error('\u6eaf\u97f3\u9177\u6211 \u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d')
        return body.data.url
      }
      if (body && body.url) {
        if (item.strict && !songInfoMatch(body, musicInfo)) throw new Error('\u6eaf\u97f3\u9177\u6211 \u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d')
        return body.url
      }
      if (body && body.message) {
        const match = String(body.message).match(/\u97f3\u4e50\u94fe\u63a5[\uff1a:](\S+)/)
        if (match && match[1]) {
          if (item.strict) {
            const parsed = parseMessageSongInfo(body.message)
            if (parsed && !songInfoMatch(parsed, musicInfo)) throw new Error('\u6eaf\u97f3\u9177\u6211 \u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d')
          }
          return match[1]
        }
      }
      throw new Error('\u6eaf\u97f3\u9177\u6211 \u672a\u627e\u5230\u94fe\u63a5')
    } catch (e) {
      lastError = e
    }
  }
  throw new Error('\u6eaf\u97f3\u9177\u6211 \u5931\u8d25: ' + ((lastError && lastError.message) || 'unknown'))
}

const OIAPI_MIGU_BR = { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'SQ' }
const oiapiMiguUrl = async (source, musicInfo, quality) => {
  if (source !== 'mg') throw new Error('\u6eaf\u97f3\u54aa\u5495 \u53ea\u652f\u6301 mg')
  const br = OIAPI_MIGU_BR[quality]
  if (!br) throw new Error('\u6eaf\u97f3\u54aa\u5495 \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const keyword = musicInfo.name || ''
  if (!keyword) throw new Error('\u6eaf\u97f3\u54aa\u5495 \u7f3a\u5c11\u6b4c\u66f2\u540d')
  const body = await httpGetJson(
    'https://oiapi.net/api/MiGu_Music?msg=' + encodeURIComponent(keyword) + '&br=' + br + '&n=1',
    { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
  const url = extractUrl(body, ['data.url', 'url'])
  if (url) return url
  throw new Error('\u6eaf\u97f3\u54aa\u5495 \u65e0\u6570\u636e')
}

const xcvtsMiguUrl = async (source, musicInfo, quality) => {
  if (source !== 'mg') throw new Error('xcvts \u54aa\u5495 \u53ea\u652f\u6301 mg')
  if (!musicInfo.name) throw new Error('xcvts \u54aa\u5495 \u9700\u8981\u6b4c\u66f2\u540d')
  const songName = musicInfo.name
  const singer = musicInfo.singer || ''
  const album = musicInfo.albumName || musicInfo.album || ''
  const matches = []
  if (album) matches.push({ keyword: cleanKeyword(songName + album), strict: true })
  if (singer) matches.push({ keyword: cleanKeyword(songName + singer), strict: true })
  matches.push({ keyword: cleanKeyword(songName), strict: false })
  let lastError = null
  for (const match of matches) {
    try {
      const body = await httpGetJson(
        'https://api.xcvts.cn/api/music/migu?gm=' + encodeURIComponent(match.keyword)
        + '&n=1&num=1&type=json',
        { 'User-Agent': 'Mozilla/5.0' })
      if (body && body.code === 200 && body.music_url) {
        if (match.strict && !checkMatch(body, musicInfo)) throw new Error('xcvts \u54aa\u5495 \u4fe1\u606f\u4e0d\u5bf9')
        return body.music_url
      }
      throw new Error('xcvts \u54aa\u5495 \u6ca1\u94fe\u63a5')
    } catch (e) {
      lastError = e
    }
  }
  throw new Error('xcvts \u54aa\u5495 \u5931\u8d25: ' + ((lastError && lastError.message) || 'unknown'))
}

const DIRECT_TEMPLATES = {
  yinyue: {
    tx: 'http://yinyue.haitangw.net/qq/qq_kw.php?type=mp3&id={id}&level={level}',
    wy: 'http://yinyue.haitangw.net/wy/wy.php?type=mp3&id={id}&level={level}',
    kw: 'http://yinyue.haitangw.net/kw/kw.php?type=mp3&id={id}&level={level}',
    kg: 'http://yinyue.haitangw.net/kg/kg_song_kw.php?type=mp3&id={id}&level={level}',
    mg: 'http://yinyue.haitangw.net/mg/migu.php?type=mp3&id={id}&level={level}',
  },
  ip175: {
    tx: 'http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}',
    wy: 'http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}',
  },
  haitangCc: {
    kg: 'https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}',
    mg: 'https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}',
  },
  haitangNet: {
    kw: 'https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}',
  },
  nianxin: {
    tx: 'https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3',
    wy: 'http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3',
    kw: 'http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3',
    kg: 'https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3',
    mg: 'http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3',
  },
}
const makeDirect = (family) => async (source, musicInfo, quality) => {
  const template = DIRECT_TEMPLATES[family] && DIRECT_TEMPLATES[family][source]
  if (!template) throw new Error('\u76f4\u94fe ' + family + ' \u4e0d\u652f\u6301 ' + source)
  const id = getPlatformSongId(source, musicInfo)
  if (!id) throw new Error('\u76f4\u94fe ' + family + ' \u7f3a\u5c11 songId')
  return template
    .replace('{id}', encodeURIComponent(String(id)))
    .replace('{level}', encodeURIComponent(qualityToLevel(quality)))
}

const CHKSZ_LEVEL = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'jymaster' }
const chkszUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('ChKsZ \u53ea\u652f\u6301 wy')
  const level = CHKSZ_LEVEL[quality]
  if (!level) throw new Error('ChKsZ \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['hash', 'songmid', 'id', 'rid', 'songId'])
  if (!id) throw new Error('ChKsZ \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://api.chksz.top/api/163_music?id=' + encodeURIComponent(id) + '&level=' + level,
    { Referer: 'https://cp.chksz.top/' })
  if (body && body.code === 200 && body.data && body.data.url) return body.data.url
  throw new Error('ChKsZ \u65e0\u6570\u636e')
}

const qishuiH5Url = async (source, musicInfo, quality) => {
  if (source !== 'qs' || quality !== '128k') throw new Error('\u6c7d\u6c34H5 \u53ea\u652f\u6301 qs/128k')
  const id = getIdByFields(musicInfo, ['hash', 'songmid', 'id', 'rid', 'songId'])
  if (!id) throw new Error('\u6c7d\u6c34H5 \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://api.qishui.com/luna/h5/track?track_id=' + encodeURIComponent(id),
    { Accept: 'application/json' })
  let videoModel = null
  try { videoModel = JSON.parse((body && body.track_player && body.track_player.video_model) || '') } catch (e) { videoModel = null }
  const url = videoModel && videoModel.video_list && videoModel.video_list[0] && videoModel.video_list[0].main_url
  if (isUrl(url)) return url.trim()
  throw new Error('\u6c7d\u6c34H5 \u65e0\u94fe\u63a5')
}

const xunhuisiUrl = async (source, musicInfo, quality) => {
  if (source !== 'tx' || quality !== '128k') throw new Error('\u8fc5\u56deQQ \u53ea\u652f\u6301 tx/128k')
  const id = getIdByFields(musicInfo, ['songmid', 'mid', 'id', 'hash'])
  if (!id) throw new Error('\u8fc5\u56deQQ \u7f3a\u5c11 mid')
  const body = await httpGetJson(
    'https://api.xunhuisi.store/API/QQMusic/Song.php?mid=' + encodeURIComponent(id) + '&type=json',
    { 'User-Agent': 'Mozilla/5.0' })
  if (body && Number(body.code) === 200 && typeof body.music_url === 'string' && isUrl(body.music_url)) {
    return body.music_url.trim()
  }
  throw new Error('\u8fc5\u56deQQ \u65e0\u6570\u636e')
}

const httpPostForm = async (url, values, headers) => {
  const body = Object.keys(values)
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(values[k]))
    .join('&')
  const res = await httpFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...(headers || {}) },
    body,
  })
  if (res.statusCode !== undefined && res.statusCode >= 400) {
    throw new Error('HTTP ' + res.statusCode)
  }
  return res.body
}

const lzmUrl = async (source, musicInfo, quality) => {
  const type = source === 'tx' ? 'qq' : source === 'wy' ? 'wy' : null
  if (!type) throw new Error('lzm \u4e0d\u652f\u6301 ' + source)
  if (source === 'wy' && quality !== '320k') throw new Error('lzm wy \u53ea\u652f\u6301 320k')
  if (source === 'tx' && quality !== '128k' && quality !== '320k') throw new Error('lzm tx \u53ea\u652f\u6301 128k/320k')
  const id = getIdByFields(musicInfo, ['songmid', 'mid', 'id', 'hash'])
  if (!id) throw new Error('lzm \u7f3a\u5c11 id')
  const body = await httpPostForm('https://music.lzmhhh.com/api/music/url',
    { id, type }, { Referer: 'https://music.lzmhhh.com/' })
  const url = extractUrl(body, ['data.url', 'data', 'url'])
  if (url) return url
  throw new Error('lzm \u65e0\u6570\u636e')
}

const WY_EXTRA_LEVEL = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless' }
const yutangUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('yutang \u53ea\u652f\u6301 wy')
  const level = WY_EXTRA_LEVEL[quality]
  if (!level) throw new Error('yutang \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'mid', 'id', 'hash'])
  if (!id) throw new Error('yutang \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://api.yutangxiaowu.cn/api/music/Song_V1?url=' + encodeURIComponent(id)
    + '&level=' + level + '&type=json',
    { 'User-Agent': 'Mozilla/5.0' })
  const url = extractUrl(body, ['url', 'data.url'])
  if (url) return url
  throw new Error('yutang \u65e0\u6570\u636e')
}
const kangqiUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('kangqi \u53ea\u652f\u6301 wy')
  const level = WY_EXTRA_LEVEL[quality]
  if (!level) throw new Error('kangqi \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'mid', 'id', 'hash'])
  if (!id) throw new Error('kangqi \u7f3a\u5c11 id')
  const body = await httpPostForm('https://ncm.kangqiovo.com/Song_V1',
    { url: id, level, type: 'json' }, { Referer: 'https://ncm.kangqiovo.com/' })
  const url = extractUrl(body, ['data.url', 'url'])
  if (url) return url
  throw new Error('kangqi \u65e0\u6570\u636e')
}
const qjqqUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('qjqq \u53ea\u652f\u6301 wy')
  const level = WY_EXTRA_LEVEL[quality]
  if (!level) throw new Error('qjqq \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'mid', 'id', 'hash'])
  if (!id) throw new Error('qjqq \u7f3a\u5c11 id')
  const body = await httpPostForm('https://metings.qjqq.cn/Song_V1',
    { url: id, level, type: 'json' })
  const url = extractUrl(body, ['data.url', 'url'])
  if (url) return url
  throw new Error('qjqq \u65e0\u6570\u636e')
}

const kgMobileUrl = async (source, musicInfo, quality) => {
  if (source !== 'kg') throw new Error('\u9177\u72d7\u624b\u673a\u7248 \u53ea\u652f\u6301 kg')
  const hash = getIdByFields(musicInfo, ['hash', 'songmid', 'id'])
  if (!hash) throw new Error('\u9177\u72d7\u624b\u673a\u7248 \u7f3a\u5c11 hash')
  const body = await httpGetJson(
    'https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=' + encodeURIComponent(hash),
    { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36', Referer: 'https://m.kugou.com/' })
  const url = extractUrl(body, ['url', 'data.url'])
  if (url) return url
  throw new Error('\u9177\u72d7\u624b\u673a\u7248 \u65e0\u6570\u636e')
}
const kgWebApiUrl = async (source, musicInfo, quality) => {
  if (source !== 'kg') throw new Error('\u9177\u72d7Web\u7248 \u53ea\u652f\u6301 kg')
  const hash = getIdByFields(musicInfo, ['hash', 'songmid', 'id'])
  if (!hash) throw new Error('\u9177\u72d7Web\u7248 \u7f3a\u5c11 hash')
  const albumId = musicInfo.albumId || musicInfo.album_id || musicInfo.albumid || ''
  const body = await httpGetJson(
    'https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + encodeURIComponent(hash)
    + '&platid=4&album_id=' + encodeURIComponent(String(albumId))
    + '&mid=00000000000000000000000000000000',
    { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/' })
  if (body && body.status === 1 && body.data) {
    const url = extractUrl(body, ['data.play_backup_url', 'data.play_url'])
    if (url) return url
  }
  throw new Error('\u9177\u72d7Web\u7248 \u65e0\u6570\u636e')
}

const neteaseFreeUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy' || quality !== '128k') throw new Error('\u7f51\u6613\u514d\u8d39\u5916\u94fe \u53ea\u652f\u6301 wy/128k')
  const id = getIdByFields(musicInfo, ['songmid', 'mid', 'id', 'hash'])
  if (!id) throw new Error('\u7f51\u6613\u514d\u8d39\u5916\u94fe \u7f3a\u5c11 id')
  return 'https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(id) + '.mp3'
}

const LUOYUE_QUALITY = { '128k': '6', '320k': '8', flac: '10', flac24bit: '10' }
const luoyueUrl = async (source, musicInfo, quality) => {
  if (source !== 'tx') throw new Error('\u843d\u6708QQ \u53ea\u652f\u6301 tx')
  const q = LUOYUE_QUALITY[quality]
  if (!q) throw new Error('\u843d\u6708QQ \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const mid = getIdByFields(musicInfo, ['songmid', 'strMediaMid', 'mediaMid', 'id'])
  if (!mid) throw new Error('\u843d\u6708QQ \u7f3a\u5c11 mid')
  const paths = [
    'https://api.vkeys.cn/v2/music/tencent/geturl?mid=' + encodeURIComponent(mid) + '&quality=' + q,
    'https://api.vkeys.cn/music/tencent/song/link?mid=' + encodeURIComponent(mid) + '&quality=' + q,
  ]
  let lastError = null
  for (const url of paths) {
    try {
      const body = await httpGetJson(url, { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
      const result = extractUrl(body, ['data.url', 'data', 'url'])
      if (result) return result
      throw new Error('\u843d\u6708QQ \u672a\u8fd4\u56de\u6709\u6548 URL')
    } catch (e) {
      lastError = e
    }
  }
  throw new Error('\u843d\u6708QQ \u4e24\u7ebf\u8def\u5747\u5931\u8d25: ' + ((lastError && lastError.message) || 'unknown'))
}

const AK317_BR = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7' }
const ak317Url = async (source, musicInfo, quality) => {
  if (source !== 'tx') throw new Error('317ak \u53ea\u652f\u6301 tx')
  const br = AK317_BR[quality]
  if (!br) throw new Error('317ak \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'id', 'hash'])
  if (!id) throw new Error('317ak \u7f3a\u5c11 songmid')
  const body = await httpGetJson(
    'https://api.317ak.cn/api/yinyue/qqyinyue?ckey=ZK76QJCIH5PPICJOOXUH&i=' + encodeURIComponent(id)
    + '&br=' + br + '&type=json&lrc=1',
    { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
  const url = extractUrl(body, ['url', 'data.url'])
  if (url) return url
  throw new Error('317ak \u65e0\u6570\u636e')
}

const YGKING_QUALITY = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'hires' }
const ygkingUrl = async (source, musicInfo, quality) => {
  if (source !== 'tx') throw new Error('ygking \u53ea\u652f\u6301 tx')
  const q = YGKING_QUALITY[quality]
  if (!q) throw new Error('ygking \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const mid = getIdByFields(musicInfo, ['songmid', 'strMediaMid', 'mediaMid', 'id'])
  if (!mid) throw new Error('ygking \u7f3a\u5c11 mid')
  const body = await httpGetJson(
    'https://api.ygking.cn/api/song/url?mid=' + encodeURIComponent(mid) + '&quality=' + q,
    { 'User-Agent': 'Mozilla/5.0' })
  if (body && body.code === 0 && body.data && isUrl(body.data[mid])) return body.data[mid].trim()
  throw new Error('ygking \u5931\u8d25')
}

const CANXIANG_TYPE = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'hires' }
const canxiangUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('\u6b8b\u50cf \u53ea\u652f\u6301 wy')
  const type = CANXIANG_TYPE[quality]
  if (!type) throw new Error('\u6b8b\u50cf \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const params = { token: 'canxiang_token_2026', type }
  const id = getIdByFields(musicInfo, ['songId', 'id', 'songmid'])
  if (id) params.id = id
  else {
    const name = musicInfo.name || musicInfo.songName || ''
    const singer = musicInfo.singer || ''
    if (!name) throw new Error('\u6b8b\u50cf \u7f3a\u5c11 id \u6216\u6b4c\u540d')
    params.msg = singer ? name + ' ' + singer : name
    params.n = 1
  }
  const query = Object.keys(params)
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&')
  const body = await httpGetJson('https://api.canxiang.cn/api/wyymusic?' + query,
    { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
  if (body && body.code === 200 && body.data && body.data.url) return body.data.url
  throw new Error('\u6b8b\u50cf \u5931\u8d25')
}

const cenguiguiUrl = async (source, musicInfo, quality) => {
  if (source !== 'wy') throw new Error('\u7b12\u9b3c\u9b3c \u53ea\u652f\u6301 wy')
  const level = WY_EXTRA_LEVEL[quality] || (quality === 'flac24bit' ? 'hires' : null)
  if (!level) throw new Error('\u7b12\u9b3c\u9b3c \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'id', 'hash'])
  if (!id) throw new Error('\u7b12\u9b3c\u9b3c \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://api.cenguigui.cn/api/netease/music_v1.php?id=' + encodeURIComponent(id)
    + '&type=json&level=' + level,
    { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' })
  const url = extractUrl(body, ['data.url', 'url'])
  if (url) return url
  throw new Error('\u7b12\u9b3c\u9b3c \u65e0\u6570\u636e')
}

const XINGHAI_API_SOURCE_MAP = { kw: 'kw', kg: 'kg', mg: 'migu' }
const XINGHAI_API_QUALITY = { '128k': '128kmp3', '320k': '320kmp3', flac: 'flac', flac24bit: 'hires' }
const xinghaiApiUrl = async (source, musicInfo, quality) => {
  const backendSource = XINGHAI_API_SOURCE_MAP[source]
  const qualityParam = XINGHAI_API_QUALITY[quality]
  if (!backendSource || !qualityParam) throw new Error('\u661f\u6d77api.xinghai.com \u4e0d\u652f\u6301 ' + source + '/' + quality)
  const id = source === 'kg'
    ? getIdByFields(musicInfo, ['hash', 'songmid', 'id'])
    : getIdByFields(musicInfo, ['songmid', 'rid', 'id', 'hash'])
  if (!id) throw new Error('\u661f\u6d77api.xinghai.com \u7f3a\u5c11 id')
  const name = ((musicInfo.name || '') + ' ' + (musicInfo.singer || '')).trim()
  const url = 'https://api.xinghai.com/lx/api/?source=' + backendSource
    + '&name=' + encodeURIComponent(name)
    + '&songmid=' + encodeURIComponent(id)
    + '&quality=' + qualityParam
  const body = await httpGetJson(url, { 'User-Agent': 'Mozilla/5.0' })
  if (body && body.code === 200 && body.url) return body.url
  throw new Error('\u661f\u6d77api.xinghai.com \u5931\u8d25')
}

const KWSTREAM_LEVEL = { '128k': '128k', '320k': '320k', flac: 'flac' }
const kwstreamUrl = async (source, musicInfo, quality) => {
  if (source !== 'kw') throw new Error('\u9177\u6211\u6d41\u5a92\u4f53 \u53ea\u652f\u6301 kw')
  const level = KWSTREAM_LEVEL[quality]
  if (!level) throw new Error('\u9177\u6211\u6d41\u5a92\u4f53 \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getIdByFields(musicInfo, ['songmid', 'id', 'hash', 'songId', 'musicId'])
  if (!id) throw new Error('\u9177\u6211\u6d41\u5a92\u4f53 \u7f3a\u5c11 id')
  return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(id)
    + '&level=' + level + '&stream=1'
}

const kuwoMobileUrl = async (source, musicInfo, quality) => {
  if (source !== 'kw') throw new Error('\u9177\u6211\u624b\u673a\u7248 \u53ea\u652f\u6301 kw')
  const br = KUWO_BR_MAP[quality]
  if (!br) throw new Error('\u9177\u6211\u624b\u673a\u7248 \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const rid = getIdByFields(musicInfo, ['songmid', 'rid', 'hash', 'id'])
  if (!rid) throw new Error('\u9177\u6211\u624b\u673a\u7248 \u7f3a\u5c11 rid')
  const body = await httpGetJson(
    'https://mobi.kuwo.cn/mobi.s?f=web&rid=' + encodeURIComponent(rid) + '&br=' + br,
    { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' })
  const url = extractUrl(body, ['data.url', 'data.surl'])
  if (url) return url
  throw new Error('\u9177\u6211\u624b\u673a\u7248 \u65e0\u6570\u636e')
}

const NIANXIN_KG_LEVEL = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
const nianxinKgUrl = async (source, musicInfo, quality) => {
  if (source !== 'kg') throw new Error('\u5ff5\u5fc3\u9177\u72d7 \u53ea\u652f\u6301 kg')
  const level = NIANXIN_KG_LEVEL[quality]
  if (!level) throw new Error('\u5ff5\u5fc3\u9177\u72d7 \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const hash = getIdByFields(musicInfo, ['hash', 'songmid', 'id'])
  if (!hash) throw new Error('\u5ff5\u5fc3\u9177\u72d7 \u7f3a\u5c11 hash')
  const res = await httpFetch(
    'https://mcp.nianxinxz.com/kgqq/kg.php?id=' + encodeURIComponent(hash)
    + '&level=' + level + '&type=mp3',
    { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0' } })
  const body = res.body
  if (typeof body === 'string' && isUrl(body)) return body.trim()
  if (body && body.code === 200 && body.url) return body.url
  throw new Error('\u5ff5\u5fc3\u9177\u72d7 \u5931\u8d25')
}

const getMiguId = (musicInfo) => getIdByFields(musicInfo, ['copyrightId', 'songmid', 'id', 'hash'])
const miguDirectUrl = async (source, musicInfo, quality) => {
  if (source !== 'mg') throw new Error('Migu\u76f4\u63a5\u6e90 \u53ea\u652f\u6301 mg')
  const level = qualityToLevel(quality)
  const id = getMiguId(musicInfo)
  if (!id) throw new Error('Migu\u76f4\u63a5\u6e90 \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(id)
    + '&level=' + level,
    { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Referer: 'https://music.migu.cn/' })
  const url = extractUrl(body, ['data.playUrl', 'url', 'playUrl'])
  if (url) return url
  throw new Error('Migu\u76f4\u63a5\u6e90 \u65e0\u6570\u636e')
}
const MIGU_API_QUALITY = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }
const miguApiUrl = async (source, musicInfo, quality) => {
  if (source !== 'mg') throw new Error('Migu API \u53ea\u652f\u6301 mg')
  const level = MIGU_API_QUALITY[quality]
  if (!level) throw new Error('Migu API \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
  const id = getMiguId(musicInfo)
  if (!id) throw new Error('Migu API \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2?copyrightId=' + encodeURIComponent(id)
    + '&quality=' + level,
    { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', Referer: 'https://app.c.nf.migu.cn/' })
  const url = extractUrl(body, ['data.url', 'url', 'data.playUrl'])
  if (url) return url
  throw new Error('Migu API \u65e0\u6570\u636e')
}

const FISH_DOMAIN = 'music.gdstudio.xyz'
const FISH_VERSION = '20260510'
const FISH_BR_MAP = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
const cleanFishUrl = (url) => String(url || '')
  .replace(/\\?u0026/gi, '&')
  .replace(/\\&/g, '&')
  .replace(/\\$/, '&')
const fishSign = async (secret) => {
  const md5 = globalThis.lx && globalThis.lx.utils && globalThis.lx.utils.crypto && globalThis.lx.utils.crypto.md5
  if (typeof md5 !== 'function') throw new Error('FishAPI \u9700\u8981 lx.utils.crypto.md5')
  let timeStr = ''
  try {
    const res = await httpFetch('https://' + FISH_DOMAIN + '/time', { method: 'GET' })
    timeStr = String(Number(res.body) || Date.now()).slice(0, 9)
  } catch (e) {
    timeStr = String(Date.now()).slice(0, 9)
  }
  const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret
  return md5(signInput).slice(-8).toUpperCase()
}
const fishApiUrl = async (source, musicInfo, quality) => {
  const fishSource = source === 'tx' ? 'qq' : source === 'wy' ? 'netease' : null
  const br = FISH_BR_MAP[quality]
  if (!fishSource || !br) throw new Error('FishAPI \u4e0d\u652f\u6301 ' + source + '/' + quality)
  const songmid = getIdByFields(musicInfo, ['songmid', 'id', 'hash'])
  if (!songmid) throw new Error('FishAPI \u7f3a\u5c11 songmid')
  const sign = await fishSign(encodeURIComponent(songmid))
  const body = await httpPostForm('https://' + FISH_DOMAIN + '/api.php',
    { types: 'url', id: songmid, source: fishSource, br, s: sign },
    {
      Origin: 'https://' + FISH_DOMAIN,
      Referer: 'https://' + FISH_DOMAIN + '/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'X-Requested-With': 'XMLHttpRequest',
    })
  const url = body && body.url ? cleanFishUrl(body.url) : ''
  if (isUrl(url)) return url.trim()
  throw new Error('FishAPI \u65e0\u6570\u636e')
}

const FFAPI_PAGE = {
  tx: (id) => 'https://y.qq.com/n/ryqq/songDetail/' + id,
  wy: (id) => 'https://music.163.com/song?id=' + id,
  kw: (id) => 'https://www.kuwo.cn/play_detail/' + id,
  kg: (id) => 'https://www.kugou.com/song/#hash=' + id,
  mg: (id) => 'https://music.migu.cn/v3/music/song/' + id,
}
const ffapiUrl = async (source, musicInfo, quality) => {
  const page = FFAPI_PAGE[source]
  if (!page) throw new Error('FFAPI \u4e0d\u652f\u6301 ' + source)
  const id = source === 'kw' ? getKwRid(musicInfo)
    : source === 'kg' ? getKgId(musicInfo)
    : getSongId(musicInfo)
  if (!id) throw new Error('FFAPI \u7f3a\u5c11 id')
  const body = await httpGetJson(
    'https://ffapi.cn/int/v2/songurl?url=' + encodeURIComponent(page(id)),
    { 'User-Agent': 'Mozilla/5.0' })
  const data = typeof body === 'string' ? parseBody(body) : body
  const url = extractUrl(data, ['url', 'data.url', 'data.play_url', 'data.vipmusic.url'])
  if (url) return url
  if (data && Array.isArray(data.data) && data.data[0]) {
    if (isUrl(data.data[0])) return data.data[0].trim()
    if (isUrl(data.data[0].url)) return data.data[0].url.trim()
  }
  if (typeof data === 'string' && isUrl(data)) return data.trim()
  if (data && typeof data.data === 'string' && isUrl(data.data)) return data.data.trim()
  throw new Error('FFAPI \u65e0\u6570\u636e')
}

const BACKENDS = {
  hyw: { name: 'HYWmusic', run: hywMusicUrl },
  haitangResolve: { name: '\u6d77\u68e0resolve-url', run: haitangResolveUrl },
  haitangResolveQt: { name: '\u6d77\u68e0resolve-url-qt', run: haitangResolveQtUrl },
  xinghaiAgg: { name: '\u661f\u6d77\u805a\u5408\u4e3b', run: xinghaiAggUrl },
  xinghaiApi: { name: '\u661f\u6d77api.xinghai.com', run: xinghaiApiUrl },
  gd: { name: 'GDStudio', run: gdStudioUrl },
  huibq: { name: 'Huibq', run: huibqUrl },
  lerd: { name: '\u805a\u5408API', run: lerdUrl },
  sayqz: { name: 'sayqz\u76f4\u94fe', run: sayqzUrl },
  lingchuan: { name: '\u8046\u5ddd', run: lingchuanUrl },
  wwwweb: { name: 'wwwweb', run: wwwwebUrl },
  tang: { name: 'tang', run: tangUrl },
  aaCab: { name: 'a.aa.cab', run: aaCabUrl },
  mcp: { name: 'mcp\u5ff5\u5fc3', run: mcpUrl },
  kuwoOfficial: { name: '\u9177\u6211\u5b98\u65b9', run: kuwoOfficialUrl },
  kuwoMobile: { name: '\u9177\u6211\u624b\u673a\u7248', run: kuwoMobileUrl },
  kwstream: { name: '\u9177\u6211\u6d41\u5a92\u4f53', run: kwstreamUrl },
  oiapiQQ: { name: '\u6eaf\u97f3QQ', run: oiapiQQUrl },
  oiapi163: { name: '\u6eaf\u97f3163', run: oiapi163Url },
  oiapiKuwo: { name: '\u6eaf\u97f3\u9177\u6211', run: oiapiKuwoUrl },
  oiapiMigu: { name: '\u6eaf\u97f3\u54aa\u5495', run: oiapiMiguUrl },
  xcvtsMigu: { name: 'xcvts\u54aa\u5495', run: xcvtsMiguUrl },
  chksz: { name: 'ChKsZ', run: chkszUrl },
  canxiang: { name: '\u6b8b\u50cf', run: canxiangUrl },
  cenguigui: { name: '\u7b12\u9b3c\u9b3c', run: cenguiguiUrl },
  yutang: { name: 'yutang', run: yutangUrl },
  kangqi: { name: 'kangqi', run: kangqiUrl },
  qjqq: { name: 'qjqq', run: qjqqUrl },
  lzm: { name: 'lzm', run: lzmUrl },
  neteaseFree: { name: '\u7f51\u6613\u514d\u8d39\u5916\u94fe', run: neteaseFreeUrl },
  luoyue: { name: '\u843d\u6708QQ', run: luoyueUrl },
  ak317: { name: '317ak', run: ak317Url },
  ygking: { name: 'ygking', run: ygkingUrl },
  xunhuisi: { name: '\u8fc5\u56deQQ', run: xunhuisiUrl },
  kgMobile: { name: '\u9177\u72d7\u624b\u673a\u7248', run: kgMobileUrl },
  kgWebApi: { name: '\u9177\u72d7Web\u7248', run: kgWebApiUrl },
  nianxinKg: { name: '\u5ff5\u5fc3\u9177\u72d7', run: nianxinKgUrl },
  miguDirect: { name: 'Migu\u76f4\u63a5\u6e90', run: miguDirectUrl },
  miguApi: { name: 'Migu API', run: miguApiUrl },
  fishApi: { name: 'FishAPI', run: fishApiUrl },
  ffapi: { name: 'FFAPI', run: ffapiUrl },
  qishuiH5: { name: '\u6c7d\u6c34H5', run: qishuiH5Url },
  directYinyue: { name: '\u957f\u9752\u76f4\u94feyinyue', run: makeDirect('yinyue') },
  direct175: { name: '\u957f\u9752\u76f4\u94fe175', run: makeDirect('ip175') },
  directHaitangCc: { name: '\u6d77\u68e0\u76f4\u94fecc', run: makeDirect('haitangCc') },
  directHaitangNet: { name: '\u6d77\u68e0\u76f4\u94fenet', run: makeDirect('haitangNet') },
  directNianxin: { name: '\u5ff5\u5fc3\u76f4\u94fe', run: makeDirect('nianxin') },
}

const CHAINS = {
  kw: ['hyw', 'haitangResolve', 'haitangResolveQt', 'xinghaiAgg', 'xinghaiApi',
    'gd', 'sayqz', 'huibq', 'lingchuan', 'wwwweb', 'kuwoOfficial', 'kuwoMobile',
    'oiapiKuwo', 'ffapi',
    'directYinyue', 'directHaitangNet', 'directNianxin', 'kwstream'],
  kg: ['hyw', 'haitangResolve', 'haitangResolveQt', 'xinghaiAgg', 'xinghaiApi',
    'huibq', 'lingchuan', 'wwwweb', 'ffapi', 'nianxinKg', 'kgMobile', 'kgWebApi',
    'directYinyue', 'directHaitangCc', 'directNianxin'],
  tx: ['hyw', 'haitangResolve', 'haitangResolveQt', 'xinghaiAgg', 'gd', 'sayqz',
    'huibq', 'lingchuan', 'luoyue', 'ak317', 'ygking', 'fishApi', 'ffapi', 'xunhuisi', 'lzm',
    'tang', 'oiapiQQ', 'aaCab',
    'directYinyue', 'direct175', 'directNianxin'],
  wy: ['hyw', 'wwwweb', 'haitangResolve', 'haitangResolveQt', 'xinghaiAgg',
    'gd', 'huibq', 'lingchuan', 'oiapi163', 'chksz', 'canxiang', 'cenguigui',
    'yutang', 'kangqi', 'qjqq', 'lzm', 'fishApi', 'ffapi', 'mcp',
    'directYinyue', 'direct175', 'directNianxin', 'neteaseFree'],
  mg: ['hyw', 'xinghaiAgg', 'xinghaiApi', 'gd', 'huibq', 'lingchuan',
    'miguDirect', 'miguApi', 'ffapi', 'xcvtsMigu', 'oiapiMigu',
    'directYinyue', 'directHaitangCc', 'directNianxin'],
  qs: ['hyw', 'xinghaiAgg', 'qishuiH5'],
}

const getMusicUrl = async (source, musicInfo, quality) => {
  const chain = CHAINS[source] || []
  const errors = []
  for (const key of chain) {
    const backend = BACKENDS[key]
    if (!backend) continue
    try {
      const url = await backend.run(source, musicInfo, quality)
      if (isUrl(url)) return url.trim()
      throw new Error(backend.name + ' \u8fd4\u56de\u7a7a\u94fe\u63a5')
    } catch (e) {
      const msg = (e && e.message) || String(e)
      errors.push(backend.name + ': ' + msg)
      try { console.warn('[\u97f3\u4e50\u6e90]', backend.name, '\u5931\u8d25:', msg) } catch (err) {  }
    }
  }
  throw new Error('\u5168\u90e8\u540e\u7aef\u5931\u8d25(' + source + '/' + quality + '): ' + errors.join(' | '))
}

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== 'musicUrl') return Promise.reject(new Error('\u4e0d\u652f\u6301\u7684\u64cd\u4f5c: ' + action))
  if (!musicSources[source]) return Promise.reject(new Error('\u4e0d\u652f\u6301\u7684\u5e73\u53f0: ' + source))
  const quality = info && info.type
  if (!quality || MUSIC_QUALITY[source].indexOf(quality) < 0) {
    return Promise.reject(new Error('\u4e0d\u652f\u6301\u7684\u97f3\u8d28: ' + quality))
  }
  if (!info || !info.musicInfo) return Promise.reject(new Error('\u7f3a\u5c11 musicInfo'))
  return getMusicUrl(source, info.musicInfo, quality)
})

send(EVENT_NAMES.inited, { status: true, sources: musicSources })

httpFetch(LERD_API + '/init.conf', { method: 'GET' })
  .then((res) => {
    if (res.body && res.body.code === 200) lerdInitOk = true
  })
  .catch(() => {  })

ensureXinghaiToken().catch(() => {  })
