const { EVENT_NAMES, request, on, send } = globalThis.lx

const QUALITYS = ['128k', '320k', 'flac', 'flac24bit']

const QUALITY_FALLBACK = {
  '128k': ['128k'],
  '320k': ['320k', '128k'],
  flac: ['flac', '320k', '128k'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
}

const httpRequest = (url, options) => new Promise((resolve, reject) => {
  request(url, options, (err, resp) => {
    if (err) return reject(err)
    resolve(resp)
  })
})

const fillTemplate = (tpl, vars) => {
  if (typeof tpl === 'string') {
    return tpl.replace(/\{(\w+)\}/g, (m, k) => {
      const v = vars[k]
      return v === undefined || v === null ? '' : String(v)
    })
  }
  if (Array.isArray(tpl)) return tpl.map(v => fillTemplate(v, vars))
  if (tpl && typeof tpl === 'object') {
    const o = {}
    for (const k of Object.keys(tpl)) o[k] = fillTemplate(tpl[k], vars)
    return o
  }
  return tpl
}

const hasPlaceholder = (obj, name) => {
  const needle = '{' + name + '}'
  if (typeof obj === 'string') return obj.includes(needle)
  if (obj && typeof obj === 'object') {
    for (const k of Object.keys(obj)) {
      if (hasPlaceholder(obj[k], name)) return true
    }
  }
  return false
}

const getByPath = (obj, path) => {
  if (obj === null || obj === undefined) return undefined
  let cur = obj
  for (const part of String(path).split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined
    cur = cur[part]
  }
  return cur
}

const normalizeUrl = (val) => {
  if (typeof val !== 'string') return null
  const s = val.trim()
  if (!s) return null
  if (/^https?:\/\//i.test(s)) return s
  if (/^\/\//.test(s)) return 'https:' + s
  return null
}

const pickUrl = (obj, fields) => {
  if (obj === null || obj === undefined) return null
  const direct = normalizeUrl(obj)
  if (direct) return direct
  if (typeof obj !== 'object') return null
  for (const f of (fields && fields.length ? fields : ['url', 'data.url', 'playUrl'])) {
    const u = normalizeUrl(getByPath(obj, f))
    if (u) return u
  }
  return null
}

const randomString = (len) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)]
  return s
}

const b64 = (str) => {
  const bytes = []
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i)
    if (c < 0x80) bytes.push(c)
    else if (c < 0x800) bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63))
    else bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = bytes[i + 1]
    const b2 = bytes[i + 2]
    out += chars[b0 >> 2]
    out += chars[((b0 & 3) << 4) | (b1 === undefined ? 0 : b1 >> 4)]
    out += b1 === undefined ? '=' : chars[((b1 & 15) << 2) | (b2 === undefined ? 0 : b2 >> 6)]
    out += b2 === undefined ? '=' : chars[b2 & 63]
  }
  return out
}

let yyDeviceId = ''
let yyToken = ''
let yyTokenTime = 0
const yyBefore = (req) => {
  const now = Date.now()
  if (!yyDeviceId) yyDeviceId = 'lx-online-' + randomString(6) + String(Math.floor(now / 1000))
  if (!yyToken || now - yyTokenTime > 300000) {
    const payload = JSON.stringify({
      device_id: yyDeviceId,
      ip: '0.0.0.0',
      timestamp: Math.floor(now / 1000),
      random: randomString(10),
    })
    yyToken = b64(payload)
    yyTokenTime = now
  }
  req.headers = Object.assign({}, req.headers || {}, {
    'X-Token': yyToken,
    'X-Client': 'YYMusicSource/v1.0.0 (Android)',
  })
  return req
}

const SOURCE_APIS = {
  kw: [
    {
      api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: { source: 'kw', rid: '{id}', level: '{quality}' },
      idField: ['hash', 'songmid', 'rid', 'id'],
      urlField: ['data.url'],
      quality: { atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' },
    },
    {
      api: 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid={id}&br={quality}',
      idField: ['rid', 'hash', 'songId', 'id', 'songmid'],
      urlField: ['data.url'],
      quality: {
        '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac',
        hires: '4000kflac', atmos: '20201kmflac', atmos_plus: '20501kmflac', master: '20900kmflac',
      },
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' },
    },
    {
      
      api: 'https://antiserver.kuwo.cn/anti.s?type=convert_url&rid={id}&format=mp3&response=url',
      idField: ['rid', 'songmid', 'id', 'hash'],
      headers: { 'User-Agent': 'Mozilla/5.0' },
      urlField: [],
    },
  ],
  kg: [
    {
      api: 'http://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
      idField: ['hash', 'songmid', 'id', 'rid'],
      headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' },
      urlField: ['url', 'data.url'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac' },
    },
    {
      api: 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}',
      idField: ['hash', 'songmid', 'id', 'rid'],
      urlField: ['url'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
      before: yyBefore,
    },
    {
      api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: { source: 'kg', rid: '{id}', level: '{quality}' },
      idField: ['hash', 'songmid', 'id', 'rid'],
      urlField: ['data.url'],
      quality: {
        '128k': 'standard', '320k': 'exhigh', flac: 'lossless', hires: 'hires', atmos: 'atmos', master: 'clear',
      },
    },
    {
      
      api: 'https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash={id}',
      idField: ['hash', 'songmid', 'id', 'rid'],
      headers: { 'User-Agent': 'Mozilla/5.0' },
      urlField: ['url'],
    },
  ],
  tx: [
    {
      api: 'http://103.79.184.97/api/music/url?source=tx&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
      idField: ['songmid', 'id', 'hash'],
      headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' },
      urlField: ['url', 'data.url'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' },
    },
    {
      api: 'https://yy.zddyr.top/lx/api/?source=tx&songmid={id}&quality={quality}',
      idField: ['songmid', 'id', 'hash'],
      urlField: ['url'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
      before: yyBefore,
    },
    {
      api: 'https://tang.api.s01s.cn/music_open_api.php?mid={id}',
      idField: ['songmid', 'id', 'hash'],
      quality: {
        '128k': 'song_play_url_standard', '320k': 'song_play_url_hq', flac: 'song_play_url_sq',
        flac24bit: 'song_play_url_pq', atmos: 'song_play_url_pq',
      },
      after: (data) => {
        if (!data || typeof data !== 'object') return null
        for (const f of ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url_fq', 'song_play_url']) {
          const v = data[f]
          if (typeof v === 'string' && v.trim()) return v
        }
        return null
      },
    },
    {
      api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: { source: 'tx', rid: '{id}', level: '{quality}' },
      idField: ['songmid', 'id', 'hash'],
      urlField: ['data.url'],
      quality: {
        '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires',
        atmos: '1999', atmos_plus: '2999', master: 'jymaster',
      },
    },
  ],
  wy: [
    {
      api: 'https://c.wwwweb.top/music/url',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-desktop/2.10.1' },
      body: { source: 'wy', musicId: '{id}', quality: '{quality}' },
      idField: ['hash', 'songmid'],
      urlField: ['url'],
      quality: {
        '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires',
        atmos: 'atmos', master: 'master',
      },
      after: (data) => {
        if (data && data.code === 200 && typeof data.url === 'string' && data.url) return data.url
        return null
      },
    },
    {
      api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: { source: 'wy', rid: '{id}', level: '{quality}' },
      idField: ['songmid', 'id', 'hash'],
      urlField: ['data.url'],
      quality: {
        '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires',
        atmos: 'jyeffect', master: 'jymaster',
      },
    },
    {
      api: 'https://yy.zddyr.top/lx/api/?source=wy&songmid={id}&quality={quality}',
      idField: ['hash', 'songmid', 'id'],
      urlField: ['url', 'data.url'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
      before: yyBefore,
    },
    {
      api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}',
      idField: ['hash', 'songmid', 'id'],
      urlField: ['url'],
      quality: {
        '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires',
        master: 'jymaster', atmos: 'jyeffect',
      },
      after: (data) => {
        if (data && data.code === 200 && typeof data.url === 'string' && data.url) return data.url
        return null
      },
    },
    {
      api: 'http://103.79.184.97/api/music/url?platform=wy&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
      idField: ['songmid', 'songId', 'id', 'hash'],
      headers: { 'User-Agent': 'lx-\u006dusic-mobile/2.0.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' },
      urlField: ['url', 'data.url', 'data'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires' },
    },
    {
      
      api: 'https://node.api.xfabe.com/api/wangyi/music?type=mp3&id={id}',
      idField: ['songmid', 'id', 'hash'],
      direct: true,
    },
  ],
  mg: [
    {
      api: 'https://yy.zddyr.top/lx/api/?source=migu&songmid={id}&quality={quality}',
      idField: ['songmid', 'id', 'hash'],
      urlField: ['url', 'data.url'],
      quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
      before: yyBefore,
    },
    {
      api: 'https://oiapi.net/api/MiGu_Music?msg={keyword}&br={quality}&n=1',
      idField: ['songmid', 'id', 'hash'],
      urlField: ['data.url', 'url'],
      quality: { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', hires: 'SQ' },
    },
  ],
}

const SOURCE_NAMES = { kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', tx: 'QQ\u97f3\u4e50', wy: '\u7f51\u6613\u4e91\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50' }

const pickId = (source, api, musicInfo, quality) => {
  for (const field of api.idField || []) {
    let v = musicInfo[field]
    
    if (source === 'kg' && field === 'hash' && Array.isArray(musicInfo.types)) {
      const hit = musicInfo.types.find(t => t && t.type === quality && t.hash)
      if (hit) v = hit.hash
    }
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

const keywordOf = (musicInfo) => {
  const n = musicInfo.name || musicInfo.songname || ''
  return String(n).trim()
}

const tryApi = async (source, api, musicInfo, quality, deadline) => {
  const q = (api.quality && api.quality[quality]) || quality
  const vars = { id: pickId(source, api, musicInfo, quality), keyword: keywordOf(musicInfo), quality: q }
  if (hasPlaceholder([api.api, api.body, api.headers], 'id') && !vars.id) throw new Error('\u7f3a\u5c11id\u5b57\u6bb5')
  if (hasPlaceholder([api.api, api.body, api.headers], 'keyword') && !vars.keyword) throw new Error('\u7f3a\u5c11\u6b4c\u66f2\u540d')
  if (Date.now() > deadline) throw new Error('\u8d85\u65f6')

  let req = {
    url: fillTemplate(api.api, vars),
    method: api.method || 'GET',
    headers: fillTemplate(api.headers, vars),
    body: fillTemplate(api.body, vars),
  }
  if (api.before) req = api.before(req) || req

  
  if (api.direct) return normalizeUrl(req.url)

  const timeout = Math.max(1, Math.min(8000, deadline - Date.now()))
  const resp = await httpRequest(req.url, {
    method: req.method,
    headers: req.headers,
    body: req.body,
    timeout,
  }).catch(err => { throw err })

  let data = resp && resp.body !== undefined ? resp.body : resp
  if (typeof data === 'string') {
    const t = data.trim()
    if (/^https?:\/\//i.test(t)) return normalizeUrl(t)
    try { data = JSON.parse(t) } catch (_) {}
  }
  if (api.after) {
    const r = api.after(data)
    if (r) return normalizeUrl(r) || (typeof r === 'string' ? r : null)
    throw new Error('\u89e3\u6790\u5931\u8d25')
  }
  return pickUrl(data, api.urlField)
}

const getMusicUrl = async (source, musicInfo, quality) => {
  const apis = SOURCE_APIS[source]
  if (!apis || !apis.length) throw new Error('\u4e0d\u652f\u6301\u7684\u97f3\u6e90: ' + source)
  const qualitys = QUALITY_FALLBACK[quality] || [quality]
  const deadline = Date.now() + 20000
  const errors = []
  for (const q of qualitys) {
    for (const api of apis) {
      try {
        const url = await tryApi(source, api, musicInfo, q, deadline)
        if (url) return url
        errors.push('empty')
      } catch (err) {
        errors.push((err && err.message) || String(err))
      }
    }
  }
  throw new Error('\u5168\u90e8\u7ebf\u8def\u5931\u8d25: ' + errors.slice(0, 8).join(' | '))
}

on(EVENT_NAMES.request, ({ source, action, info }) => {
  switch (action) {
    case 'musicUrl':
      return getMusicUrl(source, info.musicInfo, info.type).catch(err => {
        console.log(err)
        return Promise.reject(err)
      })
    default:
      return Promise.reject(new Error('\u4e0d\u652f\u6301\u7684 action: ' + action))
  }
})

const sources = {}
for (const key of Object.keys(SOURCE_APIS)) {
  sources[key] = {
    name: SOURCE_NAMES[key] || key,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: QUALITYS,
  }
}

send(EVENT_NAMES.inited, { openDevTools: false, sources })
