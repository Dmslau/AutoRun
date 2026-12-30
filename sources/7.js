const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx

const currentScript = currentScriptInfo
  ? currentScriptInfo.rawScript
  : (typeof document !== 'undefined' ? document.currentScript?.textContent || '' : '')

const parseHeader = (str) => {
  const comment = /^\/\*!(?:.|\n)+?\*\//.exec(str)?.[0]
  if (!comment) return {}
  const result = {}
  const pairs = [
    { key: 'tx_cookie', regex: /\*\s*@tx_cookie\s+(.+)/ },
    { key: 'wy_cookie', regex: /\*\s*@wy_cookie\s+(.+)/ },
  ]
  for (const { key, regex } of pairs) {
    const match = regex.exec(comment)
    const val = match?.[1]?.trim()
    result[key] = (!val || val === 'null') ? '' : val
  }
  return result
}

const config = parseHeader(currentScript)
const TX_COOKIE = config.tx_cookie
const WY_COOKIE = config.wy_cookie
const HAS_TX_COOKIE = !!TX_COOKIE
const HAS_WY_COOKIE = !!WY_COOKIE

const MUSIC_QUALITY = JSON.parse(HAS_TX_COOKIE && HAS_WY_COOKIE
  ? '{"tx":["128k","320k","flac","flac24bit","hires","atmos","atmos_plus","master"],"wy":["128k","320k","flac","flac24bit","hires","atmos","master"],"kw":["128k","192k","320k"],"kg":["128k","320k"],"mg":["128k","320k","flac"]}'
  : HAS_TX_COOKIE
    ? '{"tx":["128k","320k","flac","flac24bit","hires","atmos","atmos_plus","master"],"wy":["128k","320k","flac"],"kw":["128k","192k","320k"],"kg":["128k","320k"],"mg":["128k","320k","flac"]}'
    : HAS_WY_COOKIE
      ? '{"tx":["128k","320k","flac"],"wy":["128k","320k","flac","flac24bit","hires","atmos","master"],"kw":["128k","192k","320k"],"kg":["128k","320k"],"mg":["128k","320k","flac"]}'
      : '{"tx":["128k","320k","flac"],"wy":["128k","320k","flac"],"kw":["128k","192k","320k"],"kg":["128k","320k"],"mg":["128k","320k","flac"]}'
)

const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

const httpFetch = (url, options = { method: 'GET' }) => new Promise((resolve, reject) => {
  request(url, options, (err, resp) => {
    if (err) return reject(err)
    let body = resp.body
    if (typeof body === 'string') {
      const trimmed = body.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
        try { body = JSON.parse(trimmed) } catch (e) {}
      }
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

const aesEncrypt = (data, key, iv, mode) => {
  if (!version) mode = mode.split('-').pop()
  return utils.crypto.aesEncrypt(data, mode, key, iv)
}

const buf2hex = (buffer) => {
  return version
    ? utils.buffer.bufToString(buffer, 'hex')
    : [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, '0')).join('')
}

const wyEapi = (url, object) => {
  const eapiKey = 'e82ckenh8dichen8'
  const text = typeof object === 'object' ? JSON.stringify(object) : object
  const digest = md5('nobody' + url + 'use' + text + 'md5forencrypt')
  const data = url + '-36cd479b6b5-' + text + '-36cd479b6b5-' + digest
  return { params: buf2hex(aesEncrypt(data, eapiKey, '', 'aes-128-ecb')).toUpperCase() }
}

const objToForm = (obj) => Object.keys(obj).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])).join('&')

const extractUrl = (obj, paths) => {
  for (const path of paths) {
    let val = obj
    for (const key of path) {
      if (val == null) { val = undefined; break }
      val = val[key]
    }
    if (Array.isArray(val)) val = val[0]
    if (typeof val === 'string' && (val.startsWith('http://') || val.startsWith('https://'))) return val
    if (typeof val === 'string' && val.startsWith('//')) return 'https:' + val
  }
  return ''
}

const cleanUrl = (url) => {
  if (!url) return ''
  const s = String(url).replace(/\\?u0026/gi, '&').replace(/\\&/g, '&').replace(/\$/g, '&')
  const idx = s.indexOf('?')
  return idx > 0 ? s.substring(0, idx) : s
}

const qualityToLevel = (quality) => {
  const map = {
    '128k': 'standard',
    '192k': 'standard',
    '320k': 'exhigh',
    'flac': 'lossless',
    'flac24bit': 'lossless',
    'hires': 'lossless',
    'atmos': 'lossless',
    'atmos_plus': 'lossless',
    'master': 'lossless',
  }
  return map[quality] || 'standard'
}

const sha256 = (function() {
  var HEX_CHARS = '0123456789abcdef'.split('');
  function Sha256() {
    this.blocks = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    this.h0 = 0x6a09e667;
    this.h1 = 0xbb67ae85;
    this.h2 = 0x3c6ef372;
    this.h3 = 0xa54ff53a;
    this.h4 = 0x510e527f;
    this.h5 = 0x9b05688c;
    this.h6 = 0x1f83d9ab;
    this.h7 = 0x5be0cd19;
    this.block = this.start = this.bytes = this.hBytes = 0;
    this.finalized = this.hashed = false;
    this.first = true;
  }
  Sha256.prototype.update = function(message) {
    if (this.finalized) return;
    var notString = typeof message !== 'string';
    var blocks = this.blocks;
    for (var i = 0; i < message.length; i++) {
      if (this.hashed) {
        this.hashed = false;
        blocks[0] = this.block;
        blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
      }
      var code = notString ? message[i] : message.charCodeAt(i);
      blocks[this.start >> 2] |= code << (24 - (this.start % 4) * 8);
      this.start++;
      if (this.start === 64) {
        this.block = blocks[16];
        this.start = 0;
        this.hash();
        this.hashed = true;
      }
    }
    this.bytes += message.length;
    if (this.bytes > 4294967295) {
      this.hBytes += this.bytes / 4294967296 << 0;
      this.bytes = this.bytes % 4294967296;
    }
    return this;
  };
  Sha256.prototype.finalize = function() {
    if (this.finalized) return;
    this.finalized = true;
    var blocks = this.blocks;
    var i = this.start;
    blocks[16] = this.block;
    blocks[i >> 2] |= 0x80 << (24 - (i % 4) * 8);
    this.block = blocks[16];
    if (i >= 56) {
      if (!this.hashed) this.hash();
      blocks[0] = this.block;
      blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
    }
    blocks[14] = this.hBytes << 3 | this.bytes >>> 29;
    blocks[15] = this.bytes << 3;
    this.hash();
  };
  Sha256.prototype.hash = function() {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var a = this.h0, b = this.h1, c = this.h2, d = this.h3, e = this.h4, f = this.h5, g = this.h6, h = this.h7, blocks = this.blocks;
    for (var j = 0; j < 64; j++) {
      if (j >= 16) {
        var w0 = blocks[j - 15];
        var w1 = blocks[j - 2];
        var s0 = ((w0 >>> 7) | (w0 << 25)) ^ ((w0 >>> 18) | (w0 << 14)) ^ (w0 >>> 3);
        var s1 = ((w1 >>> 17) | (w1 << 15)) ^ ((w1 >>> 19) | (w1 << 13)) ^ (w1 >>> 10);
        blocks[j] = blocks[j - 16] + s0 + blocks[j - 7] + s1;
      }
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var ch = (e & f) ^ ((~e) & g);
      var temp1 = h + S1 + ch + K[j] + (blocks[j] >>> 0);
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var temp2 = S0 + maj;
      h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    this.h0 = (this.h0 + a) >>> 0;
    this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0;
    this.h3 = (this.h3 + d) >>> 0;
    this.h4 = (this.h4 + e) >>> 0;
    this.h5 = (this.h5 + f) >>> 0;
    this.h6 = (this.h6 + g) >>> 0;
    this.h7 = (this.h7 + h) >>> 0;
  };
  Sha256.prototype.hex = function() {
    this.finalize();
    var h0 = this.h0, h1 = this.h1, h2 = this.h2, h3 = this.h3, h4 = this.h4, h5 = this.h5, h6 = this.h6, h7 = this.h7;
    return HEX_CHARS[(h0 >> 28) & 0x0F] + HEX_CHARS[(h0 >> 24) & 0x0F] + HEX_CHARS[(h0 >> 20) & 0x0F] + HEX_CHARS[(h0 >> 16) & 0x0F] + HEX_CHARS[(h0 >> 12) & 0x0F] + HEX_CHARS[(h0 >> 8) & 0x0F] + HEX_CHARS[(h0 >> 4) & 0x0F] + HEX_CHARS[h0 & 0x0F] + HEX_CHARS[(h1 >> 28) & 0x0F] + HEX_CHARS[(h1 >> 24) & 0x0F] + HEX_CHARS[(h1 >> 20) & 0x0F] + HEX_CHARS[(h1 >> 16) & 0x0F] + HEX_CHARS[(h1 >> 12) & 0x0F] + HEX_CHARS[(h1 >> 8) & 0x0F] + HEX_CHARS[(h1 >> 4) & 0x0F] + HEX_CHARS[h1 & 0x0F] + HEX_CHARS[(h2 >> 28) & 0x0F] + HEX_CHARS[(h2 >> 24) & 0x0F] + HEX_CHARS[(h2 >> 20) & 0x0F] + HEX_CHARS[(h2 >> 16) & 0x0F] + HEX_CHARS[(h2 >> 12) & 0x0F] + HEX_CHARS[(h2 >> 8) & 0x0F] + HEX_CHARS[(h2 >> 4) & 0x0F] + HEX_CHARS[h2 & 0x0F] + HEX_CHARS[(h3 >> 28) & 0x0F] + HEX_CHARS[(h3 >> 24) & 0x0F] + HEX_CHARS[(h3 >> 20) & 0x0F] + HEX_CHARS[(h3 >> 16) & 0x0F] + HEX_CHARS[(h3 >> 12) & 0x0F] + HEX_CHARS[(h3 >> 8) & 0x0F] + HEX_CHARS[(h3 >> 4) & 0x0F] + HEX_CHARS[h3 & 0x0F] + HEX_CHARS[(h4 >> 28) & 0x0F] + HEX_CHARS[(h4 >> 24) & 0x0F] + HEX_CHARS[(h4 >> 20) & 0x0F] + HEX_CHARS[(h4 >> 16) & 0x0F] + HEX_CHARS[(h4 >> 12) & 0x0F] + HEX_CHARS[(h4 >> 8) & 0x0F] + HEX_CHARS[(h4 >> 4) & 0x0F] + HEX_CHARS[h4 & 0x0F] + HEX_CHARS[(h5 >> 28) & 0x0F] + HEX_CHARS[(h5 >> 24) & 0x0F] + HEX_CHARS[(h5 >> 20) & 0x0F] + HEX_CHARS[(h5 >> 16) & 0x0F] + HEX_CHARS[(h5 >> 12) & 0x0F] + HEX_CHARS[(h5 >> 8) & 0x0F] + HEX_CHARS[(h5 >> 4) & 0x0F] + HEX_CHARS[h5 & 0x0F] + HEX_CHARS[(h6 >> 28) & 0x0F] + HEX_CHARS[(h6 >> 24) & 0x0F] + HEX_CHARS[(h6 >> 20) & 0x0F] + HEX_CHARS[(h6 >> 16) & 0x0F] + HEX_CHARS[(h6 >> 12) & 0x0F] + HEX_CHARS[(h6 >> 8) & 0x0F] + HEX_CHARS[(h6 >> 4) & 0x0F] + HEX_CHARS[h6 & 0x0F] + HEX_CHARS[(h7 >> 28) & 0x0F] + HEX_CHARS[(h7 >> 24) & 0x0F] + HEX_CHARS[(h7 >> 20) & 0x0F] + HEX_CHARS[(h7 >> 16) & 0x0F] + HEX_CHARS[(h7 >> 12) & 0x0F] + HEX_CHARS[(h7 >> 8) & 0x0F] + HEX_CHARS[(h7 >> 4) & 0x0F] + HEX_CHARS[h7 & 0x0F];
  };
  return function(message) {
    return new Sha256().update(message).hex();
  };
})();

const HELLO_WORLD_API_KEY = 'lx\u006dusic';
const HELLO_WORLD_SECRET_KEY = 'JaJ?a7Nwk_Fgj?2o:znAkst';
const HELLO_WORLD_SCRIPT_MD5 = '1888f9865338afe6d5534b35171c61a4';
const helloWorldSign = (requestPath) => sha256(requestPath + HELLO_WORLD_SCRIPT_MD5 + HELLO_WORLD_SECRET_KEY);

const HYW_API_BASE = 'http://103.79.184.97';
const HYW_CARD_KEY = 'MOLAN-BAIJI';

const TX_FILE_CONFIG = {
  '128k': { s: 'M500', e: '.mp3', br: '128k' },
  '320k': { s: 'M800', e: '.mp3', br: '320k' },
  flac: { s: 'F000', e: '.flac', br: 'flac' },
  flac24bit: { s: 'AI00', e: '.flac', br: 'flac24bit' },
  hires: { s: 'AI00', e: '.flac', br: 'hires' },
  atmos: { s: 'AI00', e: '.flac', br: 'atmos' },
  atmos_plus: { s: 'AI00', e: '.flac', br: 'atmos' },
  master: { s: 'AI00', e: '.flac', br: 'master' },
}

const WY_LEVEL_MAP = {
  '128k': 'standard',
  '320k': 'exhigh',
  flac: 'lossless',
  flac24bit: 'hires',
  hires: 'hires',
  atmos: 'sky',
  master: 'jymaster',
}

const WY_BR_MAP = {
  '128k': 128000,
  '320k': 320000,
  flac: 999000,
  flac24bit: 999000,
  hires: 999001,
  atmos: 999002,
  master: 999003,
}

const KW_LEVEL_MAP = {
  '128k': '128k',
  '192k': '128k',
  '320k': '320k',
  flac: 'lossless',
  flac24bit: 'lossless',
}

const KG_LEVEL_MAP = {
  '128k': 'standard',
  '192k': 'standard',
  '320k': 'exhigh',
  flac: 'lossless',
  flac24bit: 'hires',
  hires: 'hires',
  atmos: 'atmos',
  atmos_plus: 'atmos',
  master: 'clear',
}

const KG_QUALITY_FALLBACK = {
  lossless: '320k',
  flac: '320k',
  flac24bit: '320k',
  hires: '320k',
  atmos: '320k',
  atmos_plus: '320k',
  master: '320k',
}

const KW_STREAM_LEVEL_MAP = {
  '128k': 'hires',
  '192k': 'hires',
  '320k': 'hires',
  flac: 'hires',
  flac24bit: 'hires',
  hires: 'hires',
  atmos: 'atmos',
  atmos_plus: 'atmos_plus',
  master: 'master',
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
  const body = objToForm(params)
  const res = await httpFetch('https://' + FISH_DOMAIN + '/api.php', {
    method: 'POST',
    timeout: 6000,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: 'https://' + FISH_DOMAIN,
      Referer: 'https://' + FISH_DOMAIN + '/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: body,
  })
  return res.body
}

const getQQExploit = async (songId, quality, musicInfo) => {
  const songmid = songId || musicInfo?.songmid || musicInfo?.id
  if (!songmid) throw new Error('QQ\u8d8a\u6743: \u7f3a\u5c11 songmid')
  const mediaMid = musicInfo?.mediaMid || musicInfo?.strMediaMid || musicInfo?.media_mid || ''
  const prefixMap = { '128k':'M500','192k':'M800','320k':'M800','flac':'F000','flac24bit':'RS01','hires':'RS01','atmos':'atmosphere','atmos_plus':'atmosphere','master':'AIM00' }
  const prefix = prefixMap[quality] || 'M800'
  const extMap = { 'M500':'mp3','M800':'mp3','F000':'flac','RS01':'flac','AIM00':'mflac','atmosphere':'flac' }
  const ext = extMap[prefix] || 'mp3'
  const midForFile = mediaMid || songmid
  const qqKey = '1984LZXvCR'
  const qqUin = '1234567890'
  const pgv_pvid = Math.floor(Math.random() * 10000000000).toString()
  const qqCookie = `qm_keyst=${qqKey}; uin=o${qqUin}; pgv_pvid=${pgv_pvid}; qqmusic_key=${qqKey}; qqmusic_uin=o${qqUin}; psrf_qqaccess_token=${qqKey}; ts_uid=${pgv_pvid}; psi=${pgv_pvid}`

  
  const filename = `${prefix}${midForFile}.${ext}`
  const bodyA = {
    comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
    hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } },
    ekey: { method: 'GetEkey', module: 'music.vkey.GetEVkey', param: { finfo: [{ filename, mid: midForFile || '0' }] } }
  }
  try {
    const resp = await httpFetch('https://ut.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST', timeout: 5000,
      headers: { 'Content-Type': 'application/json', 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie },
      body: JSON.stringify(bodyA)
    })
    const d = resp.body
    if (d?.hot?.data?.urls?.[0]?.purl) {
      return 'https://dl.stream.qqmusic.qq.com/' + d.hot.data.urls[0].purl
    }
  } catch (e) {}

  
  const variants = [
    { name: '\u53ccsongmid', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
    { name: '\u5355songmid', filename: `${prefix}${songmid}.${ext}`, uin: qqUin, loginflag: 1 },
    { name: '\u53cc\u7a7auin', filename: `${prefix}${songmid}${songmid}.${ext}`, uin: '', loginflag: 1 },
    { name: '\u5355\u7a7auin', filename: `${prefix}${songmid}.${ext}`, uin: '', loginflag: 1 }
  ]
  for (const v of variants) {
    try {
      const param = { filename: [v.filename], songmid: [songmid], songtype: [0], uin: v.uin, loginflag: v.loginflag, platform: '23', firstlogin: 1, newver: 1, nohash: 0, cms: 0 }
      const apiData = JSON.stringify({
        comm: { uin: v.uin ? parseInt(v.uin) : 0, format: 'json', ct: 23, cv: 0, ...(v.uin ? { qq: v.uin } : {}) },
        req_0: { module: 'vkey.GetVkeyServer', method: 'CgiGetVkey', param }
      })
      const url = `https://u.y.qq.com/cgi-bin/musicu.fcg?format=json&data=${encodeURIComponent(apiData)}`
      const resp = await httpFetch(url, {
        method: 'GET', timeout: 5000,
        headers: { 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Cookie': qqCookie }
      })
      const d = resp.body
      if (d?.code === 0 && d?.req_0?.data?.midurlinfo?.[0]?.purl) {
        const sip = d.req_0.data.sip?.[0] || 'https://dl.stream.qqmusic.qq.com/'
        return sip + d.req_0.data.midurlinfo[0].purl
      }
    } catch (e) {}
  }

  
  try {
    const bodyC = {
      comm: { ct: 19, cv: 0, guid: pgv_pvid, tmeAppID: 'qqmusic', qq: qqUin },
      hot: { method: 'CgiGetHotVkey', module: 'music.vkey.GetEVkey', param: { filename: [filename], songmid: [songmid] } }
    }
    const resp = await httpFetch('https://ut.y.qq.com/cgi-bin/musicu.fcg', {
      method: 'POST', timeout: 5000,
      headers: { 'Content-Type': 'application/json', 'Referer': 'https://y.qq.com/', 'User-Agent': 'Mozilla/5.0 QQMusic/2201', 'Cookie': qqCookie },
      body: JSON.stringify(bodyC)
    })
    const d = resp.body
    if (d?.hot?.data?.urls?.[0]?.purl) {
      return 'https://dl.stream.qqmusic.qq.com/' + d.hot.data.urls[0].purl
    }
  } catch (e) {}

  throw new Error('QQ\u8d8a\u6743\u5168\u90e8\u5931\u8d25')
}

const getYunmgeKw = async (songId, quality, musicInfo) => {
  const id = musicInfo?.rid || musicInfo?.songmid || songId
  if (!id) throw new Error('yunmge: \u7f3a\u5c11 id')
  const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 }
  const wantBr = brMap[quality] || 320
  const url = `https://api.yunmge.com/kuwo?key=yunmge_key&token=yunmge_token&id=${encodeURIComponent(id)}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 5000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.all_bitrates) {
    const list = d.data.all_bitrates
    const brOrder = [4000, 2000, 320, 192, 128]
    for (const br of brOrder) {
      if (br < wantBr) continue
      const item = list.find(b => b.bitrate === br || String(b.bitrate) === String(br))
      if (item && item.play_url) return item.play_url
    }
    const fallback = list.find(b => b.play_url)
    if (fallback) return fallback.play_url
  }
  throw new Error('yunmge \u5931\u8d25')
}

const getNianxinKg = async (songId, quality, musicInfo) => {
  const hash = musicInfo?.hash || musicInfo?.songmid || songId
  if (!hash) throw new Error('\u5ff5\u5fc3: \u7f3a\u5c11 hash')
  const levelMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'2000kflac','flac24bit':'4000kflac','hires':'hires','master':'4000kflac','atmos':'4000kflac','atmos_plus':'4000kflac' }
  const level = levelMap[quality] || '320kmp3'
  const url = `https://mcp.nianxinxz.com/kgqq/kg.php?id=${encodeURIComponent(hash)}&level=${level}&type=mp3`
  const resp = await httpFetch(url, { method: 'GET', timeout: 5000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  if (typeof d === 'string' && d.startsWith('http')) return d
  throw new Error('\u5ff5\u5fc3 \u5931\u8d25')
}

const ANIMEMUSIC_API_URL = 'https://animemusic.bzxhkj.com/v1/index.php'
const getAnimemusic = async (amSource, songId, quality, musicInfo) => {
  let id = songId
  if (amSource === 'qq') id = musicInfo?.songmid || musicInfo?.id || songId
  else if (amSource === 'wy') id = musicInfo?.id || musicInfo?.songid || musicInfo?.songmid || songId
  else if (amSource === 'kw') id = musicInfo?.rid || musicInfo?.songmid || musicInfo?.id || songId
  else if (amSource === 'kg') id = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songId
  if (!id) throw new Error('animemusic: \u7f3a\u5c11\u97f3\u4e50ID')
  const res = await httpFetch(ANIMEMUSIC_API_URL + '/music/url?key=', {
    method: 'POST',
    timeout: 6000,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': env ? `lx-\u006dusic-${env}/${version}` : `lx-\u006dusic-request/${version}`,
      'X-Api-Key': '',
    },
    body: JSON.stringify({ source: amSource, musicId: String(id), quality: quality }),
    follow_max: 5,
  })
  const d = res.body
  if (!d || isNaN(Number(d.code))) throw new Error('animemusic: \u672a\u77e5\u54cd\u5e94')
  if (Number(d.code) === 200 && d.url) return d.url
  if (Number(d.code) === 403) throw new Error('animemusic: \u9274\u6743\u5931\u8d25')
  if (Number(d.code) === 429) throw new Error('animemusic: \u8bf7\u6c42\u8fc7\u901f')
  throw new Error('animemusic(' + amSource + '): ' + (d.message || ('code ' + d.code)))
}

const TX_BACKENDS = [
  
  
  
  
  {
    name: 'QQ\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      
      const res = await httpFetch('http://music.xn--q35am7h.site/?api=get_song_with_source&id=' + encodeURIComponent(songmid) + '&source=' + encodeURIComponent('QQ\u97f3\u4e50'), {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const list = d && Array.isArray(d.data) ? d.data : []
      const pick = (pred) => { const f = list.find(pred); return f && typeof f.url === 'string' ? f.url : '' }
      let url = ''
      if (quality === '128k') url = pick(x => /LQ|\u6807\u51c6/.test(x.ts || '')) || pick(x => String(x.type).toLowerCase() === 'm4a')
      else if (quality === '320k') url = pick(x => /HQ|\u9ad8\u54c1|MQ|\u666e\u901a/.test(x.ts || '') && String(x.type).toLowerCase() !== 'flac')
      else url = pick(x => String(x.type).toLowerCase() === 'flac')
      if (!/^https?:\/\//i.test(url)) throw new Error('QQ\u76f4\u94fe: \u65e0 ' + quality + ' \u76f4\u94fe')
      return url
    },
  },
  {
    name: 'QQ\u5b98\u65b9',
    fetch: async (songmid, quality) => {
      const fileInfo = TX_FILE_CONFIG[quality]
      if (!fileInfo) throw new Error('\u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const guid = randomGuid()
      const file = fileInfo.s + songmid + fileInfo.e
      const reqData = {
        req_0: {
          module: 'vkey.GetVkeyServer',
          method: 'CgiGetVkey',
          param: { filename: [file], guid, songmid: [songmid], songtype: [0], uin: '0', loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20' },
        },
        loginUin: '0',
        comm: { uin: '0', format: 'json', ct: 24, cv: 0 },
      }
      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: 'https://y.qq.com/' }
      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE
      const res = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', { method: 'POST', headers, body: JSON.stringify(reqData) })
      const d = res.body
      if (d && d.req_0 && d.req_0.data && d.req_0.data.midurlinfo && d.req_0.data.midurlinfo[0] && d.req_0.data.midurlinfo[0].purl) {
        const sip = d.req_0.data.sip || ['https://isure.stream.qqmusic.qq.com/']
        return sip[Math.floor(Math.random() * sip.length)] + d.req_0.data.midurlinfo[0].purl
      }
      throw new Error('QQ\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u7389\u5b81\u7199',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '\u6807\u51c6', '320k': 'HQ', flac: 'SQ', flac24bit: '\u6bcd\u5e26', hires: '\u6bcd\u5e26', atmos: '\u6bcd\u5e26', master: '\u6bcd\u5e26' }
      const q = qualityMap[quality] || '\u6807\u51c6'
      const res = await httpFetch('https://api-v2.yuafeng.cn/API/qqmusic.php?type=' + encodeURIComponent(q) + '&mid=' + songmid + '&apikey=3ff23523e47465224a3f48579acf41f241540ce04b6cc0b94164f37a5b6299d5', {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.music) return d.data.music
      throw new Error('\u7389\u5b81\u7199: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u6536\u96c6\u805a\u5408',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://cyapi.top/API/qq_music.php?apikey=1ffdf5733f5d538760e63d7e46ba17438d9f7b9dfc18c51be1109386fd74c3a1&type=json&mid=' + songmid, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('\u6536\u96c6\u805a\u5408: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'Huibq',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://lx\u006dusicapi.onrender.com/url/tx/' + songmid + '/' + quality, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Request-Key': 'share-v3' },
      })
      const d = res.body
      if (d && d.code === 0) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('Huibq: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'animemusic',
    fetch: async (songmid, quality, musicInfo) => getAnimemusic('qq', songmid, quality, musicInfo),
  },
  {
    name: 'tang',
    fetch: async (songmid, quality) => {
      if (quality !== 'flac') throw new Error('tang\u4ec5\u652f\u6301flac')
      const res = await httpFetch('https://tang.api.s01s.cn/music_open_api.php?mid=' + songmid, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])
      if (url) return url
      throw new Error('tang: \u65e0\u6570\u636e')
    },
  },
  
  {
    name: '\u6674\u4eae(QQ)',
    fetch: async (songmid, quality) => {
      if (quality !== '128k' && quality !== '320k') throw new Error('\u6674\u4eae\u4ec5\u652f\u6301128k/320k')
      const res = await httpFetch('https://music.lzmhhh.com/api/music/url', {
        method: 'POST', timeout: 6000,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Mozilla/5.0', Referer: 'https://music.lzmhhh.com/' },
        body: 'id=' + encodeURIComponent(songmid) + '&type=qq',
      })
      const d = res.body
      if (d && Number(d.code) === 1 && typeof d.data === 'string' && /^https?:\/\//i.test(d.data)) return d.data
      if (d && d.data && typeof d.data.url === 'string') return d.data.url
      throw new Error('\u6674\u4eae: ' + ((d && d.msg) || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u56de\u54cd(QQ)',
    fetch: async (songmid) => {
      const res = await httpFetch('https://api.xunhuisi.store/API/QQMusic/Song.php?mid=' + encodeURIComponent(songmid) + '&type=json', {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && Number(d.code) === 200 && typeof d.music_url === 'string' && /^https?:\/\//i.test(d.music_url)) return d.music_url
      throw new Error('\u56de\u54cd: ' + ((d && d.msg) || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: 'vkeys\u5907\u7528',
    fetch: async (songmid) => {
      const res = await httpFetch('https://api.vkeys.cn/music/tencent/song/link?mid=' + encodeURIComponent(songmid), {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && Number(d.code) === 0 && d.data && typeof d.data.url === 'string' && /^https?:\/\//i.test(d.data.url)) return d.data.url
      throw new Error('vkeys\u5907\u7528: ' + ((d && d.message) || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u957f\u9752\u76f4\u8fde(QQ)',
    fetch: async (songmid) => {
      const link = 'http://175.27.166.236/kgqq1/qq.php?type=mp3&id=' + encodeURIComponent(songmid)
      
      const probe = await httpFetch(link, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Range: 'bytes=0-1023' },
      })
      const okCode = probe.statusCode === 200 || probe.statusCode === 206
      if (!okCode) throw new Error('\u957f\u9752\u76f4\u8fde: HTTP ' + probe.statusCode)
      return link
    },
  },
  {
    name: 'vkeys',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?mid=' + songmid + '&quality=' + q, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('vkeys: \u65e0\u6570\u636e')
    },
  },
]

const WY_BACKENDS = [
  { name: 'ikun\u7f51\u6613\u4e91', fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash ?? songmid
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 6000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'lx-\u006dusic-request/2.9.0',
          'X-Api-Key': '',
        },
        body: { source: 'wy', musicId: songId, quality: quality },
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
    name: '\u7f51\u6613\u4e91\u5b98\u65b9',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const targetUrl = 'https://interface3.music.163.com/eapi/song/enhance/player/url/v1'
      const eapiUrl = '/api/song/enhance/player/url/v1'
      const payload = { ids: [Number(songmid)], level, encodeType: 'flac', immerseType: 'c51' }
      const encrypted = wyEapi(eapiUrl, payload)
      let cookieValue = 'os=pc; appver=; osver=; deviceId=pyncm!'
      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue
      const res = await httpFetch(targetUrl, {
        method: 'POST', timeout: 6000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
          Referer: 'https://music.163.com/',
          Cookie: cookieValue,
        },
        form: encrypted,
      })
      const d = res.body
      if (d && d.data && d.data[0] && d.data[0].url && !d.data[0].freeTrialInfo) return d.data[0].url
      if (d && d.data && d.data[0] && d.data[0].freeTrialInfo) throw new Error('VIP\u6b4c\u66f2\u4ec5\u8bd5\u542c\uff08\u914d\u7f6eCookie\u540e\u53ef\u7528\u5b8c\u6574\u7248\uff09')
      throw new Error('\u7f51\u6613\u4e91\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'ChKsZ-VIP',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.chksz.top/api/163_music?id=' + songmid + '&level=' + level, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'https://cp.chksz.top/' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('ChKsZ-VIP: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u7b12\u9b3c\u9b3c',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.cenguigui.cn/api/netease/music_v1.php?id=' + songmid + '&type=json&level=' + level, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('\u7b12\u9b3c\u9b3c: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u6eaf\u97f3163',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://oiapi.net/api/Music_163?id=' + songmid + '&type=json', {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('\u6eaf\u97f3163: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'toubiec',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://wyapi.toubiec.cn/api/music/url', {
        method: 'POST', timeout: 6000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
          Origin: 'https://wyapi.toubiec.cn',
          Referer: 'https://wyapi.toubiec.cn/',
        },
        body: JSON.stringify({ id: songmid, level }),
      })
      const d = res.body
      if (d && d.data && d.data[0] && d.data[0].url) return d.data[0].url
      if (d && d.url) return d.url
      throw new Error('toubiec: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light&types=url&source=netease&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u6eaf\u97f3\u54aa\u5495',
    fetch: async (songmid, quality, musicInfo) => {
      const keyword = (musicInfo && (musicInfo.name || musicInfo.songName)) || ''
      if (!keyword) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u7f3a\u5c11\u6b4c\u540d')
      const br = quality === '128k' ? '128' : '320'
      const res = await httpFetch('https://oiapi.net/api/MiGu_Music?msg=' + encodeURIComponent(keyword) + '&br=' + br + '&n=1', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const data = d && d.data
      if (!data || typeof data.url !== 'string' || !/^https?:\/\//i.test(data.url)) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u65e0\u6570\u636e')
      
      if (data.copyrightId && String(data.copyrightId) !== String(songmid)) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u66f2\u76ee\u4e0d\u5339\u914d(' + data.copyrightId + ')')
      return data.url
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=netease&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u661f\u6d77\u5907\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=netease&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: 'bugpk',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://api.bugpk.com/api/163_music?type=json&ids=' + songmid + '&level=' + level, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url'], ['data', 0, 'url']])
      if (url) return url
      throw new Error('bugpk: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u5ff5\u5fc3\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://music.nxinxz.com/wy.php?id=' + songmid + '&level=' + quality + '&type=mp3', {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u5996\u72d0',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/wyvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u5996\u72d0: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const result = await fishPost({ types: 'url', id: songmid, source: 'netease', br: br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'Huibq',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://lx\u006dusicapi.onrender.com/url/wy/' + songmid + '/' + quality, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Request-Key': 'share-v3' },
      })
      const d = res.body
      if (d && d.code === 0) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('Huibq: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u6c7d\u6c34VIP',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const level = levelMap[quality] || 'standard'
      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'data', 0, 'url'], ['data', 'data', 'url'], ['data', 'url'], ['url']])
      if (url) return url
      throw new Error('\u6c7d\u6c34VIP: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=wy&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'animemusic',
    fetch: async (songmid, quality, musicInfo) => getAnimemusic('wy', songmid, quality, musicInfo),
  },

  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://175.27.166.236/wy1/wy.php?type=mp3&id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/wy', {
        method: 'POST', timeout: 6000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  }
]

const KW_BACKENDS = [
  {
    name: '\u9177\u6211\u624b\u673a\u7248',
    fetch: async (songmid, quality) => {
      
      
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '320kmp3', flac24bit: '320kmp3', hires: '320kmp3', atmos: '320kmp3', atmos_plus: '320kmp3', master: '320kmp3' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u624b\u673a\u7248 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('\u9177\u6211\u624b\u673a\u7248: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u9177\u6211\u8f66\u673a\u7248',
    fetch: async (songmid, quality) => {
      
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '320kmp3', flac24bit: '320kmp3', hires: '320kmp3', atmos: '320kmp3', atmos_plus: '320kmp3', master: '320kmp3' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u8f66\u673a\u7248 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk&type=convert_url_with_sign&br=' + br + '&sig=0&rid=' + songmid, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('\u9177\u6211\u8f66\u673a\u7248: \u65e0\u6570\u636e')
    },
  }
]

const KG_BACKENDS_RAW = [
  
  
  {
    name: 'animemusic',
    fetch: async (songmid, quality, musicInfo) => getAnimemusic('kg', songmid, quality, musicInfo),
  },
  {
    name: '\u957f\u9752\u6d77\u68e0',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 6000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', rid: hash, level: level }),
      })
      const d = res.body
      
      if (d && d.code === 0 && d.data && d.data.url) return d.data.url
      throw new Error('\u957f\u9752\u6d77\u68e0: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u957f\u9752SVIP\u76f4\u94fe',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      
      const url = 'https://music.haitangw.cc/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level
      const res = await httpFetch(url, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752SVIP\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u6eaf\u97f3\u54aa\u5495',
    fetch: async (songmid, quality, musicInfo) => {
      const keyword = (musicInfo && (musicInfo.name || musicInfo.songName)) || ''
      if (!keyword) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u7f3a\u5c11\u6b4c\u540d')
      const br = quality === '128k' ? '128' : '320'
      const res = await httpFetch('https://oiapi.net/api/MiGu_Music?msg=' + encodeURIComponent(keyword) + '&br=' + br + '&n=1', {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const data = d && d.data
      if (!data || typeof data.url !== 'string' || !/^https?:\/\//i.test(data.url)) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u65e0\u6570\u636e')
      
      
      
      
      
      
      
      const normText = (v) => String(v || '')
        .replace(/[\s\-\u2014_()\uff08\uff09\[\]\u3010\u3011\u00b7.,\uff0c\u3001\/&?\uff1f!\uff01:\uff1a'"\u201c\u201d\u2018\u2019]/g, '')
        .toLowerCase()
      
      
      
      const splitNames = (v) => {
        const raw = Array.isArray(v)
          ? v.map((x) => (x && typeof x === 'object' ? (x.name || x.title || '') : String(x || ''))).join('/')
          : String(v == null ? '' : v)
        return raw.split(/[\/,\uff0c\u3001&;\uff1b|]+/).map(normText).filter(Boolean)
      }
      const anyMatch = (a, b) => a.some((x) => b.some((y) => y.includes(x) || x.includes(y)))
      const wantNames = splitNames(musicInfo && (musicInfo.name || musicInfo.songName))
      const gotNames = splitNames(data.song)
      if (wantNames.length && gotNames.length && !anyMatch(wantNames, gotNames)) {
        throw new Error('\u6eaf\u97f3\u54aa\u5495: \u66f2\u540d\u4e0d\u5339\u914d(got=' + data.song + ' want=' + (musicInfo && musicInfo.name) + ')')
      }
      const wantSingers = splitNames(musicInfo && (musicInfo.singer || musicInfo.artist))
      const gotSingers = splitNames(data.singer)
      if (wantSingers.length && gotSingers.length && !anyMatch(wantSingers, gotSingers)) {
        throw new Error('\u6eaf\u97f3\u54aa\u5495: \u6b4c\u624b\u4e0d\u5339\u914d(got=' + data.singer + ' want=' + (musicInfo && musicInfo.singer) + ')')
      }
      return data.url
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const albumId = musicInfo?.albumId || ''
      const mainHash = hash
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kg&quality=' + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + mainHash + '&hash=' + hash, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u661f\u6d77\u5907\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=kg&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u5996\u72d0',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/kgvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u5996\u72d0: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u5ff5\u5fc3KG',
    fetch: async (songmid, quality) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://music.nxinxz.com/kgqq/kg.php?id=' + songmid + '&level=' + level + '&type=mp3', {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      throw new Error('\u5ff5\u5fc3KG: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'ChKsZ',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.chksz.top/api', {
        method: 'POST', timeout: 5000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', songmid, quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('ChKsZ: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u6d77\u68e0API',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const res = await httpFetch('https://musicapi.haitangw.net/kgqq/kg.php?type=json&id=' + hash + '&level=' + level, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u6d77\u68e0API: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u9177\u72d7\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || songmid
      const albumId = musicInfo?.albumId || ''
      const res = await httpFetch('https://wwwapi.kugou.com/yy/index.php?r=play/getdata&hash=' + hash + '&platid=4&album_id=' + albumId + '&mid=00000000000000000000000000000000', {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.kugou.com/' },
      })
      const d = res.body
      if (d && d.status === 1 && d.data && d.data.play_backup_url) return d.data.play_backup_url
      if (d && d.status === 1 && d.data && d.data.play_url) return d.data.play_url
      throw new Error('\u9177\u72d7\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u8046\u6f9c',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('\u8046\u6f9c: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=kg&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: \u65e0\u6570\u636e')
    },
  },

  { name: '\u5ff5\u5fc3\u9177\u72d7', fetch: getNianxinKg },

  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || songmid
      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/kg', {
        method: 'POST', timeout: 6000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  }
]

const KG_LIVE_BACKENDS = ['\u661f\u6d77\u4e3b\u540e\u7aef', 'animemusic', '\u6eaf\u97f3\u54aa\u5495']
const KG_BACKENDS = KG_LIVE_BACKENDS
  .map((n) => KG_BACKENDS_RAW.find((b) => b.name === n))
  .filter(Boolean)

const MG_BACKENDS = [
  
  {
    name: '\u6eaf\u97f3\u54aa\u5495',
    fetch: async (songmid, quality, musicInfo) => {
      const keyword = (musicInfo && (musicInfo.name || musicInfo.songName)) || ''
      if (!keyword) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u7f3a\u5c11\u6b4c\u540d')
      const br = quality === '128k' ? '128' : '320'
      const res = await httpFetch('https://oiapi.net/api/MiGu_Music?msg=' + encodeURIComponent(keyword) + '&br=' + br + '&n=1', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const data = d && d.data
      if (!data || typeof data.url !== 'string' || !/^https?:\/\//i.test(data.url)) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u65e0\u6570\u636e')
      
      if (data.copyrightId && String(data.copyrightId) !== String(songmid)) throw new Error('\u6eaf\u97f3\u54aa\u5495: \u66f2\u76ee\u4e0d\u5339\u914d(' + data.copyrightId + ')')
      return data.url
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=migu&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: '\u661f\u6d77\u5907\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=migu&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '1000' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=migu&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'Migu\u76f4\u63a5\u6e90',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://music.migu.cn/v3/api/music/audioPlayer/getPlayInfo?copyrightId=' + encodeURIComponent(String(songmid)) + '&level=' + level, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Referer: 'https://music.migu.cn/' },
      })
      const d = res.body
      if (d && d.data && d.data.playUrl) return d.data.playUrl
      if (d && d.url) return d.url
      if (d && d.playUrl) return d.playUrl
      throw new Error('Migu\u76f4\u63a5\u6e90: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'Migu API',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }
      const level = levelMap[quality] || 'HQ'
      const res = await httpFetch('https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.2?copyrightId=' + encodeURIComponent(String(songmid)) + '&quality=' + level, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', Referer: 'https://app.c.nf.migu.cn/' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      if (d && d.data && d.data.playUrl) return d.data.playUrl
      throw new Error('Migu API: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://music.haitangw.cc/musicapi/mg.php?type=mp3&id=' + encodeURIComponent(String(songmid)) + '&level=' + level, {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u5ff5\u5fc3\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('http://music.nxinxz.com/mg.php?id=' + encodeURIComponent(String(songmid)) + '&level=' + level + '&type=mp3', {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u8046\u6f9c',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('\u8046\u6f9c: \u65e0\u6570\u636e')
    },
  },

  {
    name: 'HYWmusic',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=mg&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 6000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'X-Card-Key': HYW_CARD_KEY },
      })
      const d = res.body
      if (d && d.code === 200) {
        if (d.url) return d.url
        if (d.data && d.data.url) return d.data.url
      }
      throw new Error('HYWmusic: \u65e0\u6570\u636e')
    },
  },

  {
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/mg', {
        method: 'POST', timeout: 6000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  }
]

const CONCURRENCY = 4 
const isPlayableUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()) 

const HTTPS_OK_SUFFIX = ['.kuwo.cn', '.music.126.net']

const normalizeUrlScheme = (u) => {
  if (typeof u !== 'string' || !/^http:\/\//i.test(u)) return u
  try {
    const host = u.slice(7).split('/')[0].split(':')[0].toLowerCase()
    if (!HTTPS_OK_SUFFIX.some((s) => host.endsWith(s))) return u
    return 'https://' + u.slice(7)
  } catch (e) {
    return u
  }
}

const HEALTH_FAIL_LIMIT = 3
const HEALTH_COOLDOWN_MS = 90 * 1000
const BACKEND_HEALTH = {}

const backendAvailable = (name) => {
  const h = BACKEND_HEALTH[name]
  if (!h || !h.cooldownUntil) return true
  if (Date.now() < h.cooldownUntil) return false
  BACKEND_HEALTH[name] = { fails: 0, cooldownUntil: 0 }
  return true
}

const noteBackendResult = (name, ok) => {
  if (ok) {
    BACKEND_HEALTH[name] = { fails: 0, cooldownUntil: 0 }
    return
  }
  const h = BACKEND_HEALTH[name] || { fails: 0, cooldownUntil: 0 }
  h.fails += 1
  if (h.fails >= HEALTH_FAIL_LIMIT) {
    h.cooldownUntil = Date.now() + HEALTH_COOLDOWN_MS
    h.fails = 0
    console.log('[' + name + '] \u8fde\u7eed\u5931\u8d25 ' + HEALTH_FAIL_LIMIT + ' \u6b21\uff0c\u51b7\u5374 90 \u79d2')
  }
  BACKEND_HEALTH[name] = h
}

const URL_CACHE = new Map()
const URL_CACHE_TTL_MS = 60 * 1000
const URL_CACHE_MAX = 400

const KG_FAST_GRACE_MS = 2500

const cacheGet = (k) => {
  const v = URL_CACHE.get(k)
  if (!v) return null
  if (Date.now() - v.ts > URL_CACHE_TTL_MS) {
    URL_CACHE.delete(k)
    return null
  }
  return v.url
}

const cachePut = (k, url) => {
  if (!url) return
  if (URL_CACHE.size >= URL_CACHE_MAX) {
    const oldest = URL_CACHE.keys().next().value
    if (oldest !== undefined) URL_CACHE.delete(oldest)
  }
  URL_CACHE.set(k, { url: url, ts: Date.now() })
}

const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id
  if (!songId) throw new Error('\u65e0\u6cd5\u83b7\u53d6\u6b4c\u66f2ID')

  let backends = {
    tx: TX_BACKENDS,
    wy: WY_BACKENDS,
    kw: KW_BACKENDS,
    kg: KG_BACKENDS,
    mg: MG_BACKENDS,
  }[source]

  if (!backends) throw new Error('\u672a\u77e5\u97f3\u6e90: ' + source)

  
  
  if (source === 'kg' && KG_QUALITY_FALLBACK[quality]) quality = KG_QUALITY_FALLBACK[quality]

  
  
  
  if (source === 'kw' && !['128k', '192k', '320k'].includes(quality)) quality = '320k'

  const cacheKey = source + ':' + String(songId) + ':' + String(quality)
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  
  if (backends.length > 1) {
    const hot = []
    const cold = []
    for (const b of backends) (backendAvailable(b.name) ? hot : cold).push(b)
    if (cold.length && hot.length) backends = hot.concat(cold)
  }

  
  if (source === 'kw') {
    const highQuality = ['atmos', 'atmos_plus', 'master']
    if (highQuality.includes(quality)) {
      backends = [backends[0]]
    } else {
      
      
      
      
      
      
    }
  }

  const errors = []
  const B = backends.length

  
  
  
  const raceWindow = (indices, graceMs) => new Promise((resolve) => {
    const outcomes = {} 
    let settled = false
    let firstOk = null 
    const finish = (u) => {
      if (settled) return
      settled = true
      resolve(u)
    }
    const decide = () => {
      for (const i of indices) {
        if (!(i in outcomes)) return        
        if (outcomes[i]) {                   
          console.log('[' + source + '] ' + backends[i].name + ' \u6210\u529f')
          finish(normalizeUrlScheme(outcomes[i])) 
          return
        }
        
      }
      finish(null) 
    }
    
    
    if (graceMs > 0) {
      const timer = setTimeout(() => {
        if (firstOk) {
          console.log('[' + source + '] ' + firstOk.name + ' \u8f6f\u8d85\u65f6\u515c\u5e95\uff08\u7b49\u5f85 ' + graceMs + 'ms\uff09')
          finish(normalizeUrlScheme(firstOk.url))
        }
      }, graceMs)
      if (timer && typeof timer.unref === 'function') timer.unref()
    }
    indices.forEach((i) => {
      backends[i].fetch(songId, quality, musicInfo).then(
        (url) => {
          const u = isPlayableUrl(url) ? url : null
          noteBackendResult(backends[i].name, !!u)
          if (!u) { errors.push(backends[i].name + ': \u8fd4\u56de\u975e\u76f4\u94fe'); console.log('[' + source + '] ' + backends[i].name + ' \u8fd4\u56de\u975e\u76f4\u94fe') }
          else if (!firstOk) firstOk = { url: u, name: backends[i].name }
          outcomes[i] = u
          decide()
        },
        (e) => {
          const msg = e && e.message ? e.message : String(e)
          noteBackendResult(backends[i].name, false)
          errors.push(backends[i].name + ': ' + msg)
          console.log('[' + source + '] ' + backends[i].name + ' \u5931\u8d25: ' + msg)
          outcomes[i] = null
          decide()
        }
      )
    })
  })

  for (let start = 0; start < B; start += CONCURRENCY) {
    const end = Math.min(start + CONCURRENCY, B)
    const indices = []
    for (let i = start; i < end; i++) indices.push(i)
    const win = await raceWindow(indices, source === 'kg' ? KG_FAST_GRACE_MS : 0) 
    if (win) {
      cachePut(cacheKey, win) 
      return win
    }
  }

  throw new Error('\u6240\u6709\u540e\u7aef\u5747\u5931\u8d25\uff08\u5171' + B + '\u4e2a\uff09\n' + errors.join('\n'))
}

on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
        .then((data) => Promise.resolve(data))
        .catch((err) => Promise.reject(err))
    default:
      return Promise.reject('action not support: ' + action)
  }
})

const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  const nameMap = {
    tx: 'QQ\u97f3\u4e50',
    wy: '\u7f51\u6613\u4e91\u97f3\u4e50',
    kw: '\u9177\u6211\u97f3\u4e50',
    kg: '\u9177\u72d7\u97f3\u4e50',
    mg: '\u54aa\u5495\u97f3\u4e50',
  }
  musicSources[item] = {
    name: nameMap[item] || item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

send(EVENT_NAMES.inited, {
  status: true,
  openDevTools: false,
  sources: musicSources,
})

console.log('[QQ\u97f3\u4e50+\u7f51\u6613\u4e91\u97f3\u4e50+\u9177\u6211+\u9177\u72d7+\u54aa\u5495\u805a\u5408\u97f3\u6e90 v4.4.1] \u5df2\u52a0\u8f7d\u5b8c\u6210')
console.log('[QQ\u97f3\u4e50] \u540e\u7aef\u6570: ' + TX_BACKENDS.length + ' Cookie: ' + (HAS_TX_COOKIE ? '\u5df2\u914d\u7f6e' : '\u672a\u914d\u7f6e'))
console.log('[\u7f51\u6613\u4e91\u97f3\u4e50] \u540e\u7aef\u6570: ' + WY_BACKENDS.length + ' Cookie: ' + (HAS_WY_COOKIE ? '\u5df2\u914d\u7f6e' : '\u672a\u914d\u7f6e'))
console.log('[\u9177\u6211\u97f3\u4e50] \u540e\u7aef\u6570: ' + KW_BACKENDS.length)
console.log('[\u9177\u72d7\u97f3\u4e50] \u540e\u7aef\u6570: ' + KG_BACKENDS.length + ' \u4e3bAPI: \u957f\u9752\u6d77\u68e0')
console.log('[\u54aa\u5495\u97f3\u4e50] \u540e\u7aef\u6570: ' + MG_BACKENDS.length)
