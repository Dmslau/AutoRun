const { EVENT_NAMES, request, on, send } = globalThis.lx;

const REQUEST_TIMEOUT = 9000;      
const VERIFY_TIMEOUT = 5000;       
const CACHE_TTL = 15 * 60 * 1000;  
const CACHE_RECHECK = 30 * 1000;   
const COOLDOWN_MS = 45 * 1000;     
const MAX_CACHE = 128;

const TX_COOKIE = '';

const PLATFORM_NAMES = { wy: '\u7f51\u6613\u4e91\u97f3\u4e50', tx: 'QQ\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50' };
const MUSIC_QUALITY = {
  wy: ['128k', '320k', 'flac', 'hires'],
  tx: ['128k', '320k', 'flac'],
  kw: ['128k', '320k', 'flac'],
  kg: ['128k', '320k', 'flac'],
  mg: ['128k', '320k'],
};

const QUALITY_LADDER = ['hires', 'flac', '320k', '128k'];
const LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless', 'hires': 'hires' };
const GD_BR_MAP = { '128k': '128', '320k': '320', 'flac': '740', 'hires': '999' };
const KW_BR_MAP = { '128k': '128kmp3', '320k': '320kmp3', 'flac': '2000kflac' };

const UA_BROWSER = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36';

function parseBody(body) {
  if (typeof body === 'string') {
    const t = body.trim();
    if (t.startsWith('{') || t.startsWith('[')) { try { return JSON.parse(t); } catch (e) {} }
    return body;
  }
  return body;
}

function httpFetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const opts = { method: 'GET', timeout: REQUEST_TIMEOUT, headers: { 'User-Agent': UA_BROWSER }, ...options };
    if (options.headers) opts.headers = { 'User-Agent': UA_BROWSER, ...options.headers };
    request(url, opts, (err, resp) => {
      if (err) return reject(new Error('\u7f51\u7edc\u8bf7\u6c42\u5931\u8d25'));
      resolve({ body: parseBody(resp.body), statusCode: resp.statusCode, headers: resp.headers || {} });
    });
  });
}

function headerOf(headers, name) {
  if (!headers) return '';
  for (const k of Object.keys(headers)) if (k.toLowerCase() === name) return String(headers[k]);
  return '';
}

function durationSec(info) {
  const v = info.interval ?? info.duration ?? 0;
  if (typeof v === 'string' && v.includes(':')) {
    return v.split(':').reduce((a, b) => a * 60 + (Number(b) || 0), 0) || 0;
  }
  const n = Number(v) || 0;
  return n > 10000 ? n / 1000 : n;
}

function getId(source, info) {
  const pick = (...keys) => {
    for (const k of keys) {
      const v = info[k];
      if ((typeof v === 'string' || typeof v === 'number') && String(v).trim()) return String(v).trim();
    }
    return '';
  };
  switch (source) {
    case 'kg': return pick('hash', 'songmid', 'id');
    case 'kw': return pick('songmid', 'id', 'hash').replace(/^MUSIC_/, '');
    case 'mg': return pick('copyrightId', 'songmid', 'id');
    default: return pick('songmid', 'id', 'hash');
  }
}

async function verifyUrl(url, info) {
  const check = (statusCode, headers) => {
    if (![200, 206].includes(Number(statusCode))) throw new Error('\u97f3\u9891\u94fe\u63a5\u72b6\u6001\u5f02\u5e38 ' + statusCode);
    const type = headerOf(headers, 'content-type').toLowerCase();
    if (/html|json|text\//.test(type)) throw new Error('\u8fd4\u56de\u7684\u4e0d\u662f\u97f3\u9891');
    let size = Number(headerOf(headers, 'content-length')) || 0;
    const range = headerOf(headers, 'content-range');
    const m = range.match(/\/(\d+)\s*$/);
    if (m) size = Number(m[1]);
    const sec = durationSec(info);
    if (size > 0 && sec > 0 && size < Math.max(128000, sec * 3000)) {
      throw new Error('\u8fd4\u56de\u7684\u662f\u77ed\u7247\u6bb5\u6216\u5360\u4f4d\u6587\u4ef6');
    }
    return url;
  };
  try {
    const resp = await httpFetch(url, { method: 'HEAD', timeout: VERIFY_TIMEOUT });
    return check(resp.statusCode, resp.headers);
  } catch (e) {
    const resp = await httpFetch(url, { method: 'GET', timeout: VERIFY_TIMEOUT, headers: { Range: 'bytes=0-0' } });
    return check(resp.statusCode, resp.headers);
  }
}

const health = new Map();
function providerState(key) {
  if (!health.has(key)) health.set(key, { fails: 0, until: 0 });
  return health.get(key);
}
function noteResult(key, ok, limited) {
  const s = providerState(key);
  if (ok) { s.fails = 0; s.until = 0; return; }
  s.fails++;
  if (limited || s.fails >= 2) s.until = Date.now() + COOLDOWN_MS;
}
const urlCache = new Map();
function cacheGet(key) {
  const c = urlCache.get(key);
  if (!c) return null;
  if (Date.now() - c.at > CACHE_TTL) { urlCache.delete(key); return null; }
  return c;
}
function cacheSet(key, url) {
  urlCache.delete(key);
  urlCache.set(key, { url, at: Date.now() });
  while (urlCache.size > MAX_CACHE) urlCache.delete(urlCache.keys().next().value);
}

const GD_BASE = 'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light';
async function wyGD(id, quality) {
  const br = GD_BR_MAP[quality] || '320';
  const resp = await httpFetch(`${GD_BASE}&types=url&source=netease&id=${encodeURIComponent(id)}&br=${br}`, { headers: { 'User-Agent': 'lx-\u006dusic-Mobile' } });
  if (resp.statusCode === 429 || resp.statusCode === 503) { const e = new Error('GD \u63a5\u53e3\u9650\u6d41'); e.limited = true; throw e; }
  if (resp.statusCode !== 200 || !resp.body || !resp.body.url) throw new Error('GD \u672a\u8fd4\u56de\u97f3\u9891');
  return resp.body.url;
}
async function wyGDText(id, type) {
  const resp = await httpFetch(`${GD_BASE}&types=${type}&source=netease&id=${encodeURIComponent(id)}`, { headers: { 'User-Agent': 'lx-\u006dusic-Mobile' } });
  if (resp.statusCode !== 200 || !resp.body) throw new Error('GD ' + type + ' \u5931\u8d25');
  return resp.body;
}
async function wyLyric(id) {
  try {
    const data = await wyGDText(id, 'lyric');
    if (data.lyric) return { lyric: data.lyric, tlyric: data.tlyric || '', rlyric: '', lxlyric: '' };
    throw new Error('GD lyric \u4e3a\u7a7a');
  } catch (e) {
    const resp = await httpFetch('https://api.qijieya.cn/meting/?server=netease&type=lrc&id=' + encodeURIComponent(id));
    const text = typeof resp.body === 'string' ? resp.body : '';
    if (resp.statusCode !== 200 || !/\[\d{2}:\d{2}/.test(text)) throw new Error('\u6b4c\u8bcd\u4e0d\u53ef\u7528\uff1a' + e.message);
    return { lyric: text, tlyric: '', rlyric: '', lxlyric: '' };
  }
}
async function wyPic(id, info) {
  try {
    const data = await wyGDText(id, 'pic');
    if (data.url) return data.url;
    throw new Error('GD pic \u4e3a\u7a7a');
  } catch (e) {
    if (typeof info.img === 'string' && /^https?:\/\//.test(info.img)) return info.img;
    const resp = await httpFetch('https://music.163.com/api/song/detail/?id=' + encodeURIComponent(id) + '&ids=[' + encodeURIComponent(id) + ']', { headers: { Referer: 'https://music.163.com/' } });
    const song = resp.body && Array.isArray(resp.body.songs) && resp.body.songs[0];
    const url = song && song.album && song.album.picUrl;
    if (resp.statusCode !== 200 || typeof url !== 'string' || !/^https?:\/\//.test(url)) throw e;
    return url;
  }
}
async function songV1(base, id, quality) {
  const level = LEVEL_MAP[quality] || 'exhigh';
  const body = `url=${encodeURIComponent(id)}&level=${encodeURIComponent(level)}&type=json`;
  const resp = await httpFetch(base, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Referer: base.split('/').slice(0, 3).join('/') + '/' },
    body,
  });
  const d = resp.body;
  const u = d && (d.url || (d.data && d.data.url));
  if (resp.statusCode !== 200 || typeof u !== 'string' || !/^https?:\/\//.test(u)) throw new Error('Song_V1 \u65e0\u53ef\u7528\u6b4c\u66f2');
  return u;
}
function wyQijieyaUrl(id, quality) {
  
  const br = quality === '128k' ? '128' : '320';
  return `https://api.qijieya.cn/meting/?server=netease&type=url&br=${br}&id=${encodeURIComponent(id)}`;
}
async function wyOiapi(id) {
  const resp = await httpFetch('https://oiapi.net/api/Music_163?id=' + encodeURIComponent(id));
  const items = resp.body && resp.body.data && resp.body.data.items;
  const u = Array.isArray(items) && items[0] && items[0].url;
  if (resp.statusCode !== 200 || typeof u !== 'string' || !/^https?:\/\//.test(u)) throw new Error('oiapi \u65e0\u53ef\u7528\u6b4c\u66f2');
  return u;
}

async function wyHaitangw(id, quality) {
  const level = (quality === 'flac' || quality === 'hires') ? 'lossless' : 'standard';
  const resp = await httpFetch('https://musicapi.haitangw.net/music/wy_song_kw.php?id=' + encodeURIComponent(id) + '&level=' + level, { headers: { Referer: 'https://music.163.com/' } });
  const d = resp.body;
  const u = d && d.data && d.data.url;
  if (resp.statusCode !== 200 || !d || d.code !== 200 || typeof u !== 'string' || !/^https?:\/\//.test(u)) throw new Error('\u6d77\u68e0\u7f51\u6613\u65e0\u53ef\u7528\u6b4c\u66f2');
  return u;
}

const TX_TANG_FIELDS = {
  '128k': ['song_play_url_standard', 'song_play_url_hq'],
  '320k': ['song_play_url_hq', 'song_play_url_standard'],
  'flac': ['song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard'],
  'hires': ['song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard'],
};
async function txTang(mid, quality) {
  const resp = await httpFetch('https://tang.api.s01s.cn/music_open_api.php?mid=' + encodeURIComponent(mid), { timeout: 8000 });
  const d = resp.body;
  if (resp.statusCode !== 200 || !d || typeof d !== 'object') throw new Error('tang \u65e0\u53ef\u7528\u6b4c\u66f2');
  const fields = TX_TANG_FIELDS[quality] || TX_TANG_FIELDS['128k'];
  for (const f of fields) {
    const u = d[f];
    if (typeof u === 'string' && /^https?:\/\//.test(u)) return u;
  }
  throw new Error('tang \u65e0\u53ef\u7528\u6b4c\u66f2');
}
async function txXunhuisi(mid) {
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const resp = await httpFetch('https://api.xunhuisi.store/API/QQMusic/Song.php?mid=' + encodeURIComponent(mid) + '&type=json', { timeout: 6000 });
      const u = resp.body && resp.body.music_url;
      if (resp.statusCode !== 200 || typeof u !== 'string' || !/^https?:\/\//.test(u)) throw new Error('\u8baf\u98de\u601d\u65e0\u53ef\u7528\u6b4c\u66f2');
      return u;
    } catch (e) {
      lastErr = e;
      if (attempt < 2) await new Promise(r => setTimeout(r, 800));
    }
  }
  throw lastErr;
}
const TX_VKEYS_QUALITY = { '128k': [6], '320k': [8], 'flac': [10, 14], 'hires': [14] };
async function txVkeysV1(mid, quality) {
  const tiers = TX_VKEYS_QUALITY[quality];
  if (!tiers) throw new Error('vkeys v1 \u4e0d\u63a5\u6b64\u6863');
  for (const q of tiers) {
    const resp = await httpFetch('https://api.vkeys.cn/music/tencent/song/link?mid=' + encodeURIComponent(mid) + '&quality=' + q, { headers: { Referer: 'https://y.qq.com/' } });
    const d = resp.body;
    const u = d && d.data && d.data.url;
    if (resp.statusCode === 200 && d && d.code === 0 && typeof u === 'string' && /^https?:\/\//.test(u)) return u;
  }
  throw new Error('vkeys v1 \u65e0\u53ef\u7528\u6b4c\u66f2');
}
function txCookieField(name) {
  if (!TX_COOKIE) return '';
  for (const part of TX_COOKIE.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}
const TX_FILE_MAP = { '128k': ['M500', '.mp3'], '320k': ['M800', '.mp3'], 'flac': ['F000', '.flac'], 'hires': ['F000', '.flac'] };

async function txVkey(mid, quality) {
  const uin = txCookieField('wxuin');
  const authst = txCookieField('qm_keyst');
  if (!uin || !authst) throw new Error('\u672a\u914d\u7f6e\u53ef\u7528\u7684 TX Cookie');
  const fileParts = TX_FILE_MAP[quality] || TX_FILE_MAP['128k'];
  const guid = String(Math.floor(1000000000 + Math.random() * 9000000000));
  const resp = await httpFetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://y.qq.com/', Cookie: TX_COOKIE },
    body: JSON.stringify({
      req_1: {
        module: 'vkey.GetVkeyServer',
        method: 'CgiGetVkey',
        param: { guid, songmid: [mid], songtype: [0], uin, loginflag: 1, platform: '20', filename: [fileParts[0] + mid + fileParts[1]] },
      },
      comm: { uin: Number(uin) || 0, format: 'json', ct: 24, cv: 0, authst },
    }),
  });
  const r1 = resp.body && resp.body.req_1;
  if (!r1 || r1.code !== 0) throw new Error('vkey \u51fa\u7968\u5931\u8d25 code=' + (r1 ? r1.code : '\u65e0\u54cd\u5e94'));
  const data = r1.data || {};
  const info = data.midurlinfo && data.midurlinfo[0];
  if (!info || !info.purl || !data.sip || !data.sip[0]) throw new Error('vkey \u672a\u51fa\u7968\uff08purl \u4e3a\u7a7a\uff09');
  return data.sip[0] + info.purl;
}

async function kwOfficial(rid, quality, host, source) {
  const br = KW_BR_MAP[quality] || '320kmp3';
  const url = `http://${host}/mobi.s?f=web&user=0&source=${source}&type=convert_url_with_sign&rid=${encodeURIComponent(rid)}&br=${br}`;
  const resp = await httpFetch(url, { headers: { 'User-Agent': 'okhttp/3.10.0' } });
  const d = resp.body;
  if (!d || d.code !== 200 || !d.data || typeof d.data.url !== 'string' || d.data.url === 'None') {
    throw new Error('\u9177\u6211\u5b98\u65b9\u901a\u9053\u4e0d\u53ef\u7528' + (d && d.msg ? ': ' + d.msg : ''));
  }
  return d.data.url;
}
function kwNxinxzUrl(rid, quality) {
  
  return `http://music.nxinxz.com/kw.php?id=${encodeURIComponent(rid)}&level=${quality}&type=mp3`;
}

async function kwHaitangw(rid, quality) {
  const level = quality === '320k' ? '&level=hq' : '';
  const resp = await httpFetch('https://musicapi.haitangw.net/music/kw.php?id=' + encodeURIComponent(rid) + '&type=json' + level, { headers: { Referer: 'https://www.kuwo.cn/' } });
  const d = resp.body;
  const u = d && d.data && d.data.url;
  if (resp.statusCode !== 200 || !d || d.code !== 200 || typeof u !== 'string' || !/^https?:\/\//.test(u)) throw new Error('\u6d77\u68e0\u9177\u6211\u65e0\u53ef\u7528\u6b4c\u66f2');
  return u;
}

const deviceId = 'lx-multi-' + Math.random().toString(36).substring(2, 10);
function xhToken() {
  const payload = JSON.stringify({
    device_id: deviceId,
    ip: '0.0.0.0',
    timestamp: Math.floor(Date.now() / 1000),
    random: Math.random().toString(36).substring(2, 12),
  });
  try {
    if (globalThis.lx.utils && globalThis.lx.utils.buffer) {
      return globalThis.lx.utils.buffer.bufToString(globalThis.lx.utils.buffer.from(payload, 'utf-8'), 'base64');
    }
  } catch (e) {}
  if (typeof Buffer !== 'undefined') return Buffer.from(payload, 'utf-8').toString('base64');
  return btoa(unescape(encodeURIComponent(payload)));
}
async function xhBackend(host, source, params) {
  const query = Object.keys(params).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&');
  const resp = await httpFetch(`https://${host}/lx/api/?${query}`, {
    headers: { 'User-Agent': 'lx-\u006dusic', 'X-Token': xhToken(), 'X-Client': 'MultiLineSource/v1.0.11' },
  });
  if (resp.statusCode === 429) { const e = new Error('\u661f\u6d77\u540e\u7aef\u9650\u989d'); e.limited = true; throw e; }
  if (resp.statusCode !== 200 || !resp.body || resp.body.code !== 200 || typeof resp.body.url !== 'string' || !/^https?:\/\//.test(resp.body.url)) {
    throw new Error('\u661f\u6d77\u540e\u7aef\u65e0\u53ef\u7528\u6b4c\u66f2' + (resp.body && resp.body.msg ? ': ' + resp.body.msg : ''));
  }
  if (resp.body.ekey || /[?&]ekey=/i.test(resp.body.url) || /\.(mflac|mgg)(\?|$)/i.test(resp.body.url)) {
    throw new Error('\u661f\u6d77\u540e\u7aef\u8fd4\u56de\u52a0\u5bc6\u97f3\u9891\uff08\u9700\u89e3\u5bc6\uff0c\u8df3\u8fc7\uff09');
  }
  return resp.body.url;
}
async function kgXinghai(info, quality, host) {
  const hash = getId('kg', info);
  return xhBackend(host, 'kg', {
    source: 'kg', quality, songmid: hash, mainHash: hash,
    albumId: info.albumId || info.album_id || '',
    name: info.name || '', singer: info.singer || '',
  });
}
async function kwXinghai(info, quality, host) {
  const rid = getId('kw', info);
  return xhBackend(host, 'kw', {
    source: 'kw', quality, songmid: rid,
    name: info.name || '', singer: info.singer || '',
  });
}
async function mgXinghai(info, quality, host) {
  const id = getId('mg', info);
  return xhBackend(host, 'migu', {
    source: 'migu', quality, songmid: id,
    name: info.name || '', singer: info.singer || '',
  });
}
async function mgOiapi(info) {
  const keyword = `${info.name || ''} ${info.singer || ''}`.trim();
  if (!keyword) throw new Error('oiapi \u54aa\u5495\u7f3a\u5c11\u6b4c\u540d');
  const resp = await httpFetch('https://oiapi.net/api/MiGu_Music?msg=' + encodeURIComponent(keyword) + '&n=1&type=json');
  const d = resp.body;
  if (resp.statusCode !== 200 || !d || d.code !== 1 || !d.data || typeof d.data.url !== 'string') throw new Error('oiapi \u54aa\u5495\u65e0\u53ef\u7528\u6b4c\u66f2');
  const want = String(info.name || '').replace(/\s+/g, '').toLowerCase();
  const got = String(d.data.song || '').replace(/\s+/g, '').toLowerCase();
  if (want && got && !got.includes(want) && !want.includes(got)) throw new Error('oiapi \u54aa\u5495\u8fd4\u56de\u7684\u4e0d\u662f\u540c\u4e00\u9996\u6b4c');
  const wantSinger = String(info.singer || '').replace(/\s+/g, '').toLowerCase();
  const gotSinger = String(d.data.singer || (Array.isArray(d.data.singers) ? d.data.singers.join('') : '')).replace(/\s+/g, '').toLowerCase();
  if (wantSinger && gotSinger && !gotSinger.includes(wantSinger) && !wantSinger.includes(gotSinger)) throw new Error('oiapi \u54aa\u5495\u8fd4\u56de\u7684\u4e0d\u662f\u540c\u4e00\u6b4c\u624b');
  return d.data.url;
}
async function mgXcvts(info) {
  const keyword = `${info.name || ''} ${info.singer || ''}`.trim();
  if (!keyword) throw new Error('\u54aa\u5495\u5173\u952e\u8bcd\u7ebf\u7f3a\u5c11\u6b4c\u540d');
  const resp = await httpFetch('https://api.xcvts.cn/api/music/migu?gm=' + encodeURIComponent(keyword) + '&n=1&num=1&type=json');
  const d = resp.body;
  if (resp.statusCode !== 200 || !d || d.code !== 200 || typeof d.music_url !== 'string') throw new Error('xcvts \u54aa\u5495\u4e0d\u53ef\u7528');
  
  const want = String(info.name || '').replace(/\s+/g, '').toLowerCase();
  const got = String(d.title || '').replace(/\s+/g, '').toLowerCase();
  if (want && got && !got.includes(want) && !want.includes(got)) throw new Error('xcvts \u8fd4\u56de\u7684\u4e0d\u662f\u540c\u4e00\u9996\u6b4c');
  return d.music_url;
}

const QS_QUALITY_MAP = {
  '128k': 'higher',
  '320k': 'highest',
  'flac': 'highest',
  'hires': 'highest',
};
const QS_HOSTS = [
  'yy.kxwa.top',
  'zrcdy.dpdns.org',
];
function qsNorm(s) {
  return String(s || '')
    .replace(/[\s()\[\]\uff08\uff09\u3010\u3011\u00b7\-_.,!\uff01\uff0c\u3002\u3001'"\u201c\u201d\u2018\u2019~\uff5e:\uff1a;\uff1b/\\|]/g, '')
    .toLowerCase();
}
async function qsLunaDirect(hit, info, quality) {
  const page = await httpFetch('https://beta-luna.douyin.com/luna/h5/seo_track?track_id=' + encodeURIComponent(String(hit.id)) + '&device_platform=web');
  const track = page.body && page.body.seo_track && page.body.seo_track.track;
  if (page.statusCode !== 200 || !track || !track.vid) throw new Error('\u6c7d\u6c34 Luna \u65e0\u8d44\u6e90\u7f16\u53f7');
  const ticket = await httpFetch('https://api-vehicle.volcengine.com/v1/video/url?video_id=' + encodeURIComponent(track.vid) + '&codec_type=3&format_type=0', {
    headers: { 'User-Agent': 'okhttp/3.12.13', Accept: 'application/json' },
  });
  const data = ticket.body && ticket.body.data;
  if (ticket.statusCode !== 200 || !data || !data.video_model) throw new Error('\u6c7d\u6c34 Luna \u7968\u636e\u5931\u8d25');
  const model = typeof data.video_model === 'string' ? JSON.parse(data.video_model) : data.video_model;
  const tracks = Array.isArray(model.video_list) ? model.video_list : Object.values(model.video_list || {});
  const urls = Array.isArray(data.video_list) ? data.video_list : Object.values(data.video_list || {});
  if (!tracks.length || tracks.length !== urls.length) throw new Error('\u6c7d\u6c34 Luna \u65e0\u97f3\u9891\u6863\u4f4d');
  const sec = Number(hit.duration) / 1000 || durationSec(info);
  const usable = tracks
    .map((t, i) => ({ t, url: urls[i] && (urls[i].main_url || urls[i].backup_url) }))
    .filter((x) => x.url && !x.t.encryption_method)
    .filter((x) => !sec || !x.t.size || x.t.size >= Math.max(128000, sec * 3000));
  if (!usable.length) throw new Error('\u6c7d\u6c34 Luna \u53ea\u6709\u77ed\u7247\u6bb5\u6216\u52a0\u5bc6\u97f3\u9891');
  usable.sort((a, b) => (Number(b.t.bitrate) || 0) - (Number(a.t.bitrate) || 0));
  const pick = quality === '128k'
    ? (usable.find((x) => x.t.vtype === 'm4a') || usable[usable.length - 1])
    : usable[0];
  return verifyUrl(pick.url, info);
}
async function qsXinghaiPlay(host, hit, info, quality) {
  const name = (info.name || '').trim();
  const singer = (info.singer || '').trim();
  const qsQuality = QS_QUALITY_MAP[quality] || 'highest';
  const pResp = await httpFetch(`https://${host}/lx/api/?source=qs&quality=` + encodeURIComponent(qsQuality) + '&songmid=' + encodeURIComponent(String(hit.id)) + '&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer), {
    headers: { 'User-Agent': 'lx-\u006dusic', 'X-Token': xhToken(), 'X-Client': 'MultiLineSource/v1.0.11' },
  });
  const d = pResp.body;
  const url = d && (d.url || (d.data && d.data.url));
  if (pResp.statusCode !== 200 || !d || d.code !== 200 || typeof url !== 'string' || !/^https?:\/\//.test(url)) {
    throw new Error('\u6c7d\u6c34\u53d6\u94fe\u5931\u8d25' + (d && d.msg ? ': ' + d.msg : ''));
  }
  const bitrate = Number(d.bitrate || (d.data && d.data.bitrate) || 0);
  const sec = Number(hit.duration) / 1000 || durationSec(info);
  if (bitrate > 0 && sec > 0 && (bitrate / 8) * sec < Math.max(128000, sec * 3000)) {
    throw new Error('\u6c7d\u6c34\u8fd4\u56de\u7684\u662f\u77ed\u7247\u6bb5\u6216\u5360\u4f4d\u6587\u4ef6');
  }
  return verifyUrl(url, info);
}
async function qsDirectSearch(name, singer) {
  const kw = singer ? name + ' ' + singer : name;
  const resp = await httpFetch('https://api-vehicle.volcengine.com/v2/search/type?keyword=' + encodeURIComponent(kw) + '&search_type=music&limit=10&real_offset=0&search_source=qishui');
  const list = resp.body && resp.body.data && resp.body.data.list;
  if (resp.statusCode !== 200 || !Array.isArray(list) || !list.length) throw new Error('\u6c7d\u6c34\u76f4\u8fde\u641c\u7d22\u65e0\u7ed3\u679c');
  return list.map((it) => ({
    id: it.item_id,
    name: it.title || '',
    artist: (it.author_info && it.author_info.name) || '',
    duration: (Number(it.duration) || 0) * 1000,
  })).filter((it) => it.id);
}
async function qsFallback(info, quality) {
  const name = (info.name || '').trim();
  const singer = (info.singer || '').trim();
  if (!name) throw new Error('\u6c7d\u6c34\u515c\u5e95\u7f3a\u5c11\u6b4c\u540d');
  const wantName = qsNorm(name);
  const wantSinger = qsNorm(singer);
  const wantSec = durationSec(info);
  let hit = null;
  let hitHost = null;
  let lastErr = null;
  const searchers = [
    async () => ({ host: null, list: await qsDirectSearch(name, singer) }),
    ...QS_HOSTS.map((host) => async () => {
      const sResp = await httpFetch(`https://${host}/lx/api/qs.php?action=search&keywords=` + encodeURIComponent(name) + '&page=1');
      const list = sResp.body && sResp.body.list;
      if (sResp.statusCode !== 200 || !sResp.body || sResp.body.code !== 200 || !Array.isArray(list) || !list.length) {
        throw new Error('\u6c7d\u6c34\u641c\u7d22\u65e0\u7ed3\u679c');
      }
      return { host, list };
    }),
  ];
  for (const search of searchers) {
    try {
      const { host, list } = await search();
      const matched = list.filter((it) => {
        const n = qsNorm(it.name);
        if (!n) return false;
        if (wantName && n !== wantName && !n.includes(wantName) && !wantName.includes(n)) return false;
        const a = qsNorm(it.artist);
        if (wantSinger && a && !a.includes(wantSinger) && !wantSinger.includes(a)) return false;
        return true;
      });
      if (!matched.length) throw new Error('\u6c7d\u6c34\u641c\u7d22\u672a\u547d\u4e2d\u540c\u540d\u6b4c\u66f2');
      hit = matched.find((it) => {
        const sec = Number(it.duration) / 1000;
        return !wantSec || !sec || Math.abs(sec - wantSec) <= 30;
      }) || matched[0];
      hitHost = host;
      break;
    } catch (e) {
      lastErr = e;
    }
  }
  if (!hit) throw new Error('\u6c7d\u6c34\u515c\u5e95\u4e0d\u53ef\u7528' + (lastErr ? '\uff1a' + lastErr.message : ''));
  const playHost = hitHost || QS_HOSTS[0];
  const attempts = quality === '128k' && hitHost
    ? [() => qsXinghaiPlay(playHost, hit, info, quality), () => qsLunaDirect(hit, info, quality)]
    : [() => qsLunaDirect(hit, info, quality), () => qsXinghaiPlay(playHost, hit, info, quality)];
  for (const run of attempts) {
    try {
      return await run();
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error('\u6c7d\u6c34\u515c\u5e95\u4e0d\u53ef\u7528' + (lastErr ? '\uff1a' + lastErr.message : ''));
}

function buildChain(source, info, quality) {
  const id = getId(source, info);
  switch (source) {
    case 'wy': {
      const chain = [
        { key: 'wy-gd', run: () => wyGD(id, quality) },
      ];
      if (quality === '128k' || quality === '320k') chain.push({ key: 'wy-qijieya', run: async () => wyQijieyaUrl(id, quality) });
      if (quality === '128k' || quality === 'flac' || quality === 'hires') chain.push({ key: 'wy-haitangw', run: () => wyHaitangw(id, quality) });
      if (quality === '128k' || quality === '320k') chain.push({ key: 'wy-oiapi', run: () => wyOiapi(id) });
      chain.push({ key: 'wy-qjqq', run: () => songV1('https://metings.qjqq.cn/Song_V1', id, quality) });
      chain.push({ key: 'qs-fallback', verify: false, run: () => qsFallback(info, quality) });
      return chain;
    }
    case 'tx': {
      const chain = [];
      if (TX_COOKIE) chain.push({ key: 'tx-vkey', run: () => txVkey(id, quality) });
      chain.push({ key: 'tx-vkeys-v1', run: () => txVkeysV1(id, quality) });
      chain.push({ key: 'tx-xunhuisi', run: () => txXunhuisi(id) });
      chain.push({ key: 'tx-tang', run: () => txTang(id, quality) });
      chain.push({ key: 'qs-fallback', verify: false, run: () => qsFallback(info, quality) });
      return chain;
    }
    case 'kw': {
      const chain = [
        { key: 'kw-official-hd', run: () => kwOfficial(id, quality, 'nmobi.kuwo.cn', 'kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk') },
        { key: 'kw-official-855', run: () => kwOfficial(id, quality, 'mobi.kuwo.cn', 'kwplayer_ar_8.5.5.0_apk_keluze.apk') },
        { key: 'kw-xh-kxwa', run: () => kwXinghai(info, quality, 'yy.kxwa.top') },
        { key: 'kw-xh-zrcdy', run: () => kwXinghai(info, quality, 'zrcdy.dpdns.org') },
      ];
      if (quality !== 'flac') chain.push({ key: 'kw-nxinxz', run: async () => kwNxinxzUrl(id, quality) });
      if (quality !== 'flac') chain.push({ key: 'kw-haitangw', run: () => kwHaitangw(id, quality) });
      chain.push({ key: 'qs-fallback', verify: false, run: () => qsFallback(info, quality) });
      return chain;
    }
    case 'kg':
      return [
        { key: 'kg-xh-kxwa', run: () => kgXinghai(info, quality, 'yy.kxwa.top') },
        { key: 'kg-xh-zrcdy', run: () => kgXinghai(info, quality, 'zrcdy.dpdns.org') },
        { key: 'qs-fallback', verify: false, run: () => qsFallback(info, quality) },
      ];
    case 'mg': {
      const chain = [
        { key: 'mg-xh-kxwa', run: () => mgXinghai(info, quality, 'yy.kxwa.top') },
        { key: 'mg-xh-zrcdy', run: () => mgXinghai(info, quality, 'zrcdy.dpdns.org') },
        { key: 'mg-xcvts', run: () => mgXcvts(info) },
      ];
      if (quality === '128k') chain.splice(2, 0, { key: 'mg-oiapi', run: () => mgOiapi(info) });
      chain.push({ key: 'qs-fallback', verify: false, run: () => qsFallback(info, quality) });
      return chain;
    }
    default:
      return [];
  }
}

async function resolveMusicUrl(source, info, quality) {
  const id = getId(source, info);
  if (!id) throw new Error('\u6b4c\u66f2\u7f3a\u5c11\u5e73\u53f0 ID\uff0c\u8bf7\u91cd\u65b0\u641c\u7d22');
  const cacheKey = [source, id, quality].join('|');
  const cached = cacheGet(cacheKey);
  if (cached) {
    if (Date.now() - cached.at < CACHE_RECHECK) return cached.url;
    try {
      const u = await verifyUrl(cached.url, info);
      cacheSet(cacheKey, u);
      return u;
    } catch (e) { urlCache.delete(cacheKey); }
  }

  const startIdx = QUALITY_LADDER.indexOf(quality);
  const tiers = startIdx >= 0 ? QUALITY_LADDER.slice(startIdx) : [quality];
  const errors = [];
  for (const tier of tiers) {
    if (!MUSIC_QUALITY[source].includes(tier) && tier !== quality) continue;
    const chain = buildChain(source, info, tier);
    for (const provider of chain) {
      const state = providerState(provider.key);
      if (state.until > Date.now()) continue;
      try {
        const raw = await provider.run();
        const url = provider.verify === false ? raw : await verifyUrl(raw, info);
        noteResult(provider.key, true);
        cacheSet(cacheKey, url);
        return url;
      } catch (e) {
        noteResult(provider.key, false, !!e.limited);
        errors.push(`${provider.key}(${tier}): ${e.message}`);
      }
    }
  }
  throw new Error('\u5f53\u524d\u6b4c\u66f2\u672a\u627e\u5230\u53ef\u64ad\u94fe\u63a5\uff1a' + errors.join('\uff1b'));
}

on(EVENT_NAMES.request, async ({ action, source, info }) => {
  if (!MUSIC_QUALITY[source]) throw new Error(`\u4e0d\u652f\u6301\u7684\u97f3\u4e50\u6e90: ${source}`);
  const musicInfo = (info && info.musicInfo) || {};
  if (action === 'musicUrl') {
    return resolveMusicUrl(source, musicInfo, info.type || '128k');
  }
  if (source === 'wy' && action === 'lyric') {
    return wyLyric(getId('wy', musicInfo));
  }
  if (source === 'wy' && action === 'pic') {
    return wyPic(getId('wy', musicInfo), musicInfo);
  }
  throw new Error(`\u4e0d\u652f\u6301\u7684\u64cd\u4f5c: ${action}`);
});

const sources = {};
for (const p of Object.keys(MUSIC_QUALITY)) {
  sources[p] = {
    name: PLATFORM_NAMES[p],
    type: 'music',
    actions: p === 'wy' ? ['musicUrl', 'lyric', 'pic'] : ['musicUrl'],
    qualitys: MUSIC_QUALITY[p],
  };
}
send(EVENT_NAMES.inited, { openDevMode: false, status: true, sources });
