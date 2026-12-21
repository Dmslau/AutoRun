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

const promiseAny = (promises) => new Promise((resolve, reject) => {
  const list = promises || []
  let pending = list.length
  const errors = new Array(pending)
  if (!pending) return reject(new Error('\u65e0\u53ef\u7528\u540e\u7aef'))
  list.forEach((p, i) => {
    Promise.resolve(p).then(resolve, (e) => {
      errors[i] = e
      pending -= 1
      if (!pending) reject(new Error(errors.map(x => (x && x.message) || String(x)).join('; ')))
    })
  })
})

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
  hyw: 'HjspLSJMMBYoPCw=',                                      
  ak317: 'CT9SWj0rMR4pQzUQe3N4eWwuND0=',                        
  canxiang: 'MBULFAUAHDA+AgorV15tBBNEVw==',                     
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
    { key: 'wanfeng_key', regex: /\*\s*@wanfeng_key\s+(.+)/ },
    { key: 'yunmge_token', regex: /\*\s*@yunmge_token\s+(.+)/ },
    { key: 'apizero_key', regex: /\*\s*@apizero_key\s+(.+)/ },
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

const MIGU_H5V24_BASE = 'http://111.170.163.118:3037/migu/url/h5v2.4'
const MIGU_H5V24_TOKEN = unlockKey(KEY_VAULT.miguToken)
const MIGU_H5V24_KONEKO = unlockKey(KEY_VAULT.miguKoneko)
const MIGU_H5V24_YNX = unlockKey(KEY_VAULT.miguYnx)
const MIGU_H5V24_DES = unlockKey(KEY_VAULT.miguDes)

const HYW_CARD_KEY = unlockKey(KEY_VAULT.hyw)
const AK317_CKEY = unlockKey(KEY_VAULT.ak317)
const CANXIANG_TOKEN = unlockKey(KEY_VAULT.canxiang)
const HYW_API_BASE = 'http://103.79.184.97'

const MUSIC_QUALITY = {
  tx: ['128k', '320k', 'flac', 'flac24bit'],
  wy: ['128k', '320k', 'flac', 'flac24bit'],
  kw: ['128k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '320k', 'flac', 'flac24bit'],
  mg: ['128k', '320k', 'flac', 'flac24bit'],
}
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)
const LOWEST_QUALITY = '128k'

const TX_FILE_CONFIG = {
  '128k': { s: 'M500', e: '.mp3' },
  '320k': { s: 'M800', e: '.mp3' },
  flac: { s: 'F000', e: '.flac' },
  flac24bit: { s: 'AI00', e: '.flac' },
}

const WY_LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }

const KW_BR_MAP = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
const KW_STREAM_LEVEL_MAP = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac' }
const KW_MMP_BR_MAP = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'hires' }
const KW_APIZERO_Q_MAP = { '128k': 'h', '320k': 'p', flac: 'ff', flac24bit: 'ff' }

const KG_LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }

const MG_TONE_FLAG_MAP = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }

const WY_FISH_BR_MAP = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }

const CACHE_TTL_MS = 21600000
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
  if (/\u9632\u76d7\u94fe|\u76d7\u94fe|forbidden|unauthorized/i.test(u)) return true
  return false
}

const isMiguInvalidUrl = (url) => {
  const u = normalizeUrl(url)
  if (!u) return true
  if (/\u9632\u76d7\u94fe|\u76d7\u94fe|forbidden|unauthorized|\u65e0\u6743\u9650|\u4f1a\u5458|vip/i.test(u)) return true
  return false
}

const isPlayableUrl = (url, source = '') => {
  const u = normalizeUrl(url)
  if (!(u.startsWith('http://') || u.startsWith('https://'))) return false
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
    method: 'GET', timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: 'application/json' },
  })
  const url = normalizeUrl(res.body && res.body.url)
  if (!url.startsWith('http')) throw new Error('gdstudio: \u65e0\u6570\u636e')
  return url
}

const FISH_DOMAIN = 'music.gdstudio.xyz'
const FISH_VERSION = '20260510'
const fishSign = async (secret) => {
  const timeRes = await httpFetch('https://' + FISH_DOMAIN + '/time', { method: 'GET', timeout: 6000 })
  const timeStr = String(Number(timeRes.body) || Date.now()).slice(0, 9)
  const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret
  return md5(signInput).slice(-8).toUpperCase()
}
const fishPost = async (params, secret) => {
  const sign = await fishSign(secret)
  params.s = sign
  const res = await httpFetch('https://' + FISH_DOMAIN + '/api.php', {
    method: 'POST', timeout: 6000,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: 'https://' + FISH_DOMAIN,
      Referer: 'https://' + FISH_DOMAIN + '/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: objToForm(params),
  })
  return res.body
}

const getHywUrl = async (source, songId, quality) => {
  const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=' + source + '&songId=' + encodeURIComponent(songId) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_CARD_KEY), {
    method: 'GET', timeout: 8000,
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
  })
  const d = res.body
  if (d && d.code === 200) {
    if (d.url) return d.url
    if (d.data && d.data.url) return d.data.url
  }
  throw new Error('HYWmusic: ' + ((d && (d.message || d.msg)) || '\u65e0\u6570\u636e'))
}

const getXinghaiUrl = async (source, params) => {
  const query = objToForm(Object.assign({ source }, params))
  const res = await httpFetch('https://yy.zddyr.top/lx/api/?' + query, {
    method: 'GET', timeout: 6000,
    headers: { 'User-Agent': 'Mozilla/5.0' },
  })
  const d = res.body
  if (d && d.code === 200 && d.url) return d.url
  throw new Error('\u661f\u6d77\u540e\u7aef: ' + ((d && d.msg) || '\u65e0\u6570\u636e'))
}

const TX_BACKENDS = [
  {
    name: 'QQ\u5b98\u65b9vkey',
    fetch: async (songmid, quality) => {
      const fileInfo = TX_FILE_CONFIG[quality]
      if (!fileInfo) throw new Error('QQ\u5b98\u65b9vkey: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const file = fileInfo.s + songmid + fileInfo.e
      const reqData = {
        req_0: {
          module: 'vkey.GetVkeyServer', method: 'CgiGetVkey',
          param: {
            filename: [file], guid: randomGuid(), songmid: [songmid], songtype: [0],
            uin: '0', loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20',
          },
        },
        loginUin: '0',
        comm: { uin: '0', format: 'json', ct: 24, cv: 0 },
      }
      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/' }
      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE
      const res = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', { method: 'POST', timeout: 10000, headers, body: JSON.stringify(reqData) })
      const d = res.body
      if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {
        const sip = (d.req_0.data.sip && d.req_0.data.sip.length) ? d.req_0.data.sip : ['https://dl.stream.qqmusic.qq.com/']
        return sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl
      }
      throw new Error('QQ\u5b98\u65b9vkey: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'vkeys',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?mid=' + encodeURIComponent(songmid) + '&quality=' + q, {
        method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('vkeys: ' + ((d && d.message) || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: 'HelloWorld',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const name = musicInfo.name || musicInfo.songName || ''
      const singer = musicInfo.singer || ''
      const keywordText = (name + ' ' + singer).trim()
      if (!keywordText) throw new Error('HelloWorld: \u7f3a\u5c11\u6b4c\u66f2\u540d')
      const keyword = encodeURIComponent(keywordText)
      const qMap = { '128k': '0', '320k': '1', flac: '4', flac24bit: '4' }
      const type = qMap[quality] || '1'
      const res = await httpFetch('https://a.aa.cab/qq.music?msg=' + keyword + '&n=1&type=' + type, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'music'], ['playUrl'], ['url'], ['data', 'url']])
      if (url) return url
      throw new Error('HelloWorld: \u65e0\u6709\u6548\u94fe\u63a5')
    },
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('tx', songmid, quality),
  },
  {
    name: '\u5ff5\u5fc3TX',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://music.nxinxz.com/kgqq/tx.php?id=' + encodeURIComponent(songmid) + '&level=' + encodeURIComponent(quality) + '&type=mp3', {
        method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u5ff5\u5fc3TX: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'ygking',
    fetch: async (songmid, quality) => {
      const qMap = { '128k': '128', '320k': '320', flac: 'flac', flac24bit: 'flac24bit' }
      const res = await httpFetch('https://api.ygking.cn/api/song/url?mid=' + encodeURIComponent(songmid) + '&quality=' + (qMap[quality] || '128'), {
        method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const url = extractAnyPlayableUrl(res.body)
      if (url) return url
      throw new Error('ygking: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'FishAPI\u65e7\u7248',
    fetch: async (songmid, quality) => {
      const br = WY_FISH_BR_MAP[quality]
      if (!br) throw new Error('FishAPI\u65e7\u7248: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br }, encodeURIComponent(songmid))
      const url = result && result.url ? normalizeUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI\u65e7\u7248: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u661f\u6d77TX',
    fetch: async (songmid, quality) => getXinghaiUrl('qq', { songmid, quality }),
  },
]

const WY_BACKENDS = [
  {
    name: '\u7f51\u6613\u4e91\u5b98\u65b9',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const eapiUrl = '/api/song/enhance/player/url/v1'
      const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' }
      const encrypted = wyEapi(eapiUrl, payload)
      let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!'
      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue
      const res = await httpFetch('https://interface3.music.163.com/eapi/song/enhance/player/url/v1', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
          Referer: 'https://music.163.com/',
          Cookie: cookieValue,
        },
        body: 'params=' + encrypted.params,
      })
      const d = res.body
      if (d && d.data && d.data[0] && d.data[0].url && !d.data[0].freeTrialInfo) return d.data[0].url
      if (d && d.data && d.data[0] && d.data[0].freeTrialInfo) throw new Error('VIP\u6b4c\u66f2\u4ec5\u8bd5\u542c\uff08\u914d\u7f6e @wy_cookie \u540e\u6309\u8d26\u53f7\u6743\u9650\u83b7\u53d6\uff09')
      throw new Error('\u7f51\u6613\u4e91\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'ikun\u7f51\u6613\u4e91',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const songId = (musicInfo.hash != null) ? musicInfo.hash : songmid
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 10000,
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
    name: 'gdstudio\u7f51\u6613',
    fetch: async (songmid, quality) => gdstudioNetease(songmid, quality),
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('wy', songmid, quality),
  },
  {
    name: '\u7b12\u9b3c\u9b3c',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.cenguigui.cn/api/netease/music_v1.php?id=' + encodeURIComponent(songmid) + '&type=json&level=' + level, {
        method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('\u7b12\u9b3c\u9b3c: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u6b8b\u50cfWY',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.canxiang.cn/api/wyymusic?token=' + encodeURIComponent(CANXIANG_TOKEN) + '&type=' + encodeURIComponent(quality) + '&id=' + encodeURIComponent(songmid), {
        method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const url = extractAnyPlayableUrl(res.body)
      if (url) return url
      throw new Error('\u6b8b\u50cfWY: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u5ff5\u5fc3WY',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://music.nxinxz.com/wy.php?id=' + encodeURIComponent(songmid) + '&level=' + encodeURIComponent(quality) + '&type=mp3', {
        method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u5ff5\u5fc3WY: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u661f\u6d77WY',
    fetch: async (songmid, quality) => getXinghaiUrl('netease', { songmid, quality }),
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
    name: '\u9177\u6211\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const br = KW_BR_MAP[quality]
      if (!br) throw new Error('\u9177\u6211\u5b98\u65b9: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const rid = getKwRid(musicInfo, songmid)
      if (!rid) throw new Error('\u9177\u6211\u5b98\u65b9: \u7f3a\u5c11 rid')
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + encodeURIComponent(rid) + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', {
        method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u9177\u6211\u5b98\u65b9: \u65e0\u6570\u636e')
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
        method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('\u9177\u6211\u624b\u673a\u7248: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u9177\u6211\u6d41\u5a92\u4f53',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const level = KW_STREAM_LEVEL_MAP[quality]
      if (!level) throw new Error('\u9177\u6211\u6d41\u5a92\u4f53: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const songId = getKwRid(musicInfo, songmid)
      if (!songId) throw new Error('\u9177\u6211\u6d41\u5a92\u4f53: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(songId) + '&level=' + level + '&stream=1'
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
        const searchRes = await httpFetch(searchUrl, { method: 'GET', timeout: 8000, headers })
        const rows = (searchRes.body && Array.isArray(searchRes.body.data)) ? searchRes.body.data : []
        musicId = (rows[0] && (rows[0].rid || rows[0].music_id || rows[0].id)) || ''
      }
      if (!musicId) throw new Error('\u6781\u6570\u672c\u6e90\u9177\u6211: \u7f3a\u5c11 music_id')
      const res = await httpFetch('https://apione.apibyte.cn/kwmusic?action=music_url&music_id=' + encodeURIComponent(musicId) + '&quality=' + encodeURIComponent(q), {
        method: 'GET', timeout: 8000, headers,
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
        method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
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
  {
    name: '\u665a\u98ce\u9177\u6211',
    fetch: async (songmid, quality, musicInfo = {}) => {
      if (!WANFENG_KEY) throw new Error('\u665a\u98ce\u9177\u6211: \u672a\u914d\u7f6e\u5bc6\u94a5')
      const rid = getKwRid(musicInfo, songmid)
      const keyword = getKwKeyword(musicInfo, songmid)
      const q = KW_APIZERO_Q_MAP[quality] || 'h'
      const key = encodeURIComponent(WANFENG_KEY)
      const candidates = [
        'https://api.nonebot.top/api/v1/kuwo?key=' + key + '&id=' + encodeURIComponent(rid) + '&quality=' + encodeURIComponent(q),
        'https://api.nonebot.top/api/v1/music/kuwo?key=' + key + '&id=' + encodeURIComponent(rid) + '&quality=' + encodeURIComponent(q),
        'https://api.nonebot.top/api/v1/music/url?key=' + key + '&source=kw&songId=' + encodeURIComponent(rid) + '&quality=' + encodeURIComponent(quality),
        'https://api.nonebot.top/api/v1/kuwo?key=' + key + '&name=' + encodeURIComponent(keyword) + '&quality=' + encodeURIComponent(q),
      ]
      const errors = []
      for (const api of candidates) {
        try {
          const res = await httpFetch(api, { method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
          const play = extractAnyPlayableUrl(res.body)
          if (play && !isKuwoHotlinkRiskUrl(play)) return play
          errors.push('\u65e0\u76f4\u94fe')
        } catch (e) {
          errors.push((e && e.message) || String(e))
        }
      }
      throw new Error('\u665a\u98ce\u9177\u6211: ' + errors.join('; '))
    },
  },
  {
    name: '\u8fdc\u68a6\u9177\u6211(mmp)',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const br = KW_MMP_BR_MAP[quality]
      if (!br) throw new Error('\u8fdc\u68a6\u9177\u6211: \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const keyword = getKwKeyword(musicInfo, songmid)
      if (!keyword) throw new Error('\u8fdc\u68a6\u9177\u6211: \u7f3a\u5c11\u5173\u952e\u8bcd')
      const res = await httpFetch('https://api.mmp.cc/api/kuwo?action=search_song&msg=' + encodeURIComponent(keyword) + '&pageSize=5&br=' + encodeURIComponent(br), {
        method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const play = extractAnyPlayableUrl(d)
      if (play && !isKuwoHotlinkRiskUrl(play)) return play
      throw new Error('\u8fdc\u68a6\u9177\u6211: ' + ((d && d.msg) || '\u65e0\u53ef\u7528\u76f4\u94fe'))
    },
  },
  {
    name: '\u661f\u6d77KW',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const name = musicInfo.name || ''
      const singer = musicInfo.singer || ''
      return getXinghaiUrl('kw', { name, singer, songmid, quality })
    },
  },
]

const KG_BACKENDS = [
  {
    name: '\u9177\u72d7\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const hash = musicInfo.hash || musicInfo.songmid || songmid
      if (!hash) throw new Error('\u9177\u72d7\u5b98\u65b9: \u7f3a\u5c11 hash')
      const albumId = musicInfo.albumId || ''
      const res = await httpFetch('https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + encodeURIComponent(hash) + '&platid=4&album_id=' + encodeURIComponent(albumId) + '&mid=00000000000000000000000000000000', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/' },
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
  {
    name: '\u957f\u9752\u6d77\u68e0',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo.hash || musicInfo.songmid || songmid
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 6000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', rid: hash, level }),
      })
      const d = res.body
      if (d && d.code === 0 && d.data && d.data.url) return d.data.url
      throw new Error('\u957f\u9752\u6d77\u68e0: ' + ((d && d.msg) || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u5ff5\u5fc3KG',
    fetch: async (songmid, quality) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://music.nxinxz.com/kgqq/kg.php?id=' + encodeURIComponent(songmid) + '&level=' + encodeURIComponent(level) + '&type=mp3', {
        method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u5ff5\u5fc3KG: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u661f\u6d77KG',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const hash = musicInfo.hash || musicInfo.songmid || songmid
      return getXinghaiUrl('kg', { songmid: hash, quality })
    },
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
    method: 'GET', timeout: 8000,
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
    method: 'GET', timeout: 10000,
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

const MG_BACKENDS = [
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
    name: 'Migu\u76f4\u63a5\u6e90',
    fetch: async (songmid, quality, musicInfo = {}) => {
      const level = MG_TONE_FLAG_MAP[quality] || 'PQ'
      const ids = getMiguContentIds(musicInfo, songmid)
      const copyrightId = ids.copyrightId || songmid
      const res = await httpFetch('https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(copyrightId) + '&type=1&level=' + level, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'https://app.c.nf.migu.cn/' },
      })
      const d = res.body
      const play = extractMiguUrl(d)
      if (play && !isMiguInvalidUrl(play)) return play
      throw new Error('Migu API: ' + ((d && (d.info || d.msg)) || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => getHywUrl('mg', songmid, quality),
  },
  {
    name: '\u661f\u6d77\u54aa\u5495',
    fetch: async (songmid, quality) => getXinghaiUrl('migu', { songmid, quality }),
  },
]

const getSongIdBySource = (source, musicInfo = {}) => {
  if (source === 'kw') return getKwRid(musicInfo)
  if (source === 'kg') return musicInfo.hash || musicInfo.songmid || musicInfo.id || musicInfo.albumAudioId || ''
  if (source === 'mg') return musicInfo.copyrightId || musicInfo.copyright_id || musicInfo.contentId || musicInfo.songmid || musicInfo.id || musicInfo.hash || ''
  if (source === 'tx') return musicInfo.songmid || musicInfo.mediaMid || musicInfo.strMediaMid || musicInfo.id || musicInfo.hash || ''
  if (source === 'wy') return musicInfo.hash || musicInfo.songmid || musicInfo.id || '' 
  return musicInfo.hash || musicInfo.songmid || musicInfo.id || ''
}

const QUALITY_FALLBACK_ORDER = {
  tx: ['128k', '320k', 'flac', 'flac24bit'],
  wy: ['128k', '320k', 'flac', 'flac24bit'],
  kw: ['128k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '320k', 'flac', 'flac24bit'],
  mg: ['128k', '320k', 'flac', 'flac24bit'],
}

const uniq = (arr) => {
  const list = []
  for (const item of arr) {
    if (item && !list.includes(item)) list.push(item)
  }
  return list
}

const getQualityCandidates = (source, requestedQuality) => {
  const supported = MUSIC_QUALITY[source] || [LOWEST_QUALITY]
  const base = QUALITY_FALLBACK_ORDER[source] || [LOWEST_QUALITY]
  let requested = supported.includes(requestedQuality) ? requestedQuality : LOWEST_QUALITY
  
  if (source === 'wy' && !HAS_WY_COOKIE) requested = LOWEST_QUALITY
  const candidates = uniq([requested, LOWEST_QUALITY].concat(base)).filter(q => supported.includes(q))
  return candidates.length ? candidates : [supported[0] || LOWEST_QUALITY]
}

const handleGetMusicUrl = async (source, musicInfo = {}, quality = LOWEST_QUALITY) => {
  let songId = getSongIdBySource(source, musicInfo)
  if (!songId && source === 'mg') {
    
    const name = musicInfo.name || musicInfo.songName || musicInfo.title || ''
    const singer = musicInfo.singer || musicInfo.artist || musicInfo.author || ''
    if ((name + singer).trim()) songId = 'search:' + name + ' ' + singer
  }
  if (!songId) throw new Error('\u65e0\u6cd5\u83b7\u53d6\u6b4c\u66f2ID')

  const backends = { tx: TX_BACKENDS, wy: WY_BACKENDS, kw: KW_BACKENDS, kg: KG_BACKENDS, mg: MG_BACKENDS }[source]
  if (!backends || !backends.length) throw new Error('\u672a\u77e5\u97f3\u6e90\u6216\u6ca1\u6709\u53ef\u7528\u540e\u7aef: ' + source)

  const qualityCandidates = getQualityCandidates(source, quality)
  const errors = []

  for (const targetQuality of qualityCandidates) {
    const cacheKey = buildCacheKey(source, songId, targetQuality)
    const cached = getCachedUrl(cacheKey)
    if (cached) {
      console.log('[\u65b0\u661f\u6f9c] \u7f13\u5b58\u547d\u4e2d: ' + source + ' ' + songId + ' ' + targetQuality)
      return cached
    }

    
    try {
      const result = await promiseAny(backends.slice(0, 2).map(async (backend) => {
        const url = await backend.fetch(songId, targetQuality, musicInfo)
        if (isPlayableUrl(url, source)) return normalizeUrl(url)
        throw new Error(backend.name + ' \u8fd4\u56de\u65e0\u6548URL')
      }))
      setCachedUrl(cacheKey, normalizeUrl(result))
      return normalizeUrl(result)
    } catch (err) {
      if (err && err.message) errors.push(targetQuality + ' \u68af\u961f1: ' + err.message)
    }

    
    for (const backend of backends.slice(2)) {
      try {
        const url = await backend.fetch(songId, targetQuality, musicInfo)
        if (isPlayableUrl(url, source)) {
          const clean = normalizeUrl(url)
          setCachedUrl(cacheKey, clean)
          return clean
        }
        errors.push(targetQuality + ' ' + backend.name + ': \u8fd4\u56de\u65e0\u6548URL')
      } catch (e) {
        errors.push(targetQuality + ' ' + backend.name + ': ' + ((e && e.message) || e))
      }
    }
  }

  throw new Error('\u6240\u6709\u540e\u7aef\u5747\u5931\u8d25\uff0c\u5df2\u5c1d\u8bd5\u97f3\u8d28\uff1a' + qualityCandidates.join(', ') + '\n' + errors.join('\n'))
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
const SOURCE_NAME_MAP = { tx: 'QQ\u97f3\u4e50', wy: '\u7f51\u6613\u4e91\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50' }
MUSIC_SOURCE.forEach((item) => {
  musicSources[item] = {
    name: SOURCE_NAME_MAP[item] || item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

send(EVENT_NAMES.inited, { openDevTools: false, sources: musicSources })

console.log('[\u65b0\u661f\u6f9c] v0.0.14 \u97f3\u4e50\u6e90\u5df2\u52a0\u8f7d\u5b8c\u6210 (' + (env || 'unknown') + ')')
console.log('[\u65b0\u661f\u6f9c] \u5e73\u53f0: ' + MUSIC_SOURCE.join(', '))
console.log('[\u65b0\u661f\u6f9c] QQ\u540e\u7aef\u6570: ' + TX_BACKENDS.length + ' | \u7f51\u6613: ' + WY_BACKENDS.length + ' | \u9177\u6211: ' + KW_BACKENDS.length + ' | \u9177\u72d7: ' + KG_BACKENDS.length + ' | \u54aa\u5495: ' + MG_BACKENDS.length)
