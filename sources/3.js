const CACHE_TTL_MS = 21600000; 
const CACHE_MAX_SIZE = 500;
const HTTP_URL_REGEX = /^https?:\/\//i;

const XINGHAI_MAIN_API =
  'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light';

const SUYIN_QQ_API = 'https://oiapi.net/api/QQ_Music';
const SUYIN_QQ_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575';
const SUYIN_163_API = 'https://oiapi.net/api/Music_163';
const SUYIN_KUWO_API = 'https://oiapi.net/api/Kuwo';
const SUYIN_MIGU_API = 'https://api.xcvts.cn/api/music/migu';

const PLATFORM_QUALITIES = {
  wy: ['24bit', 'flac', '320k', '192k', '128k'],
  tx: ['24bit', 'flac', '320k', '192k', '128k'],
  kw: ['24bit', 'flac', '320k', '192k', '128k'],
  kg: ['24bit', 'flac', '320k', '192k', '128k'],
  mg: ['24bit', 'flac', '320k', '192k', '128k'],
};

const PLATFORM_TO_XINGHAI = { wy: 'netease', tx: 'tencent', kw: 'kuwo', kg: 'kugou', mg: 'migu' };
const QUALITY_TO_BR = { '128k': '128', '192k': '192', '320k': '320', flac: '740', flac24bit: '999', '24bit': '999' };
const QUALITY_TO_SUYIN_QQ_BR = { '128k': 7, '320k': 5, flac: 4, hires: 3, atmos: 2, master: 1, '24bit': 1 };
const QUALITY_TO_KUWO_BR = { flac: 1, '320k': 5, '128k': 7, '24bit': 1 };
const QUALITY_PRIORITY = ['flac24bit', 'flac', '320k', '192k', '128k'];

const urlCache = new Map();

const breaker = new Map();
const BREAKER_THRESHOLD = 3;
const BREAKER_COOLDOWN_MS = 10 * 60 * 1000; 

const { EVENT_NAMES, request, on, send } = globalThis.lx;

function httpRequest(url, options = { method: 'GET' }) {
  return new Promise((resolve, reject) => {
    request(url, { timeout: 8000, ...options }, (err, res) => {
      if (err) return reject(new Error(`\u8bf7\u6c42\u9519\u8bef: ${err.message}`));
      let body = res?.body;
      if (typeof body === 'string') {
        const t = body.trim();
        if (t.startsWith('{') || t.startsWith('[') || t.startsWith('"')) {
          try { body = JSON.parse(t); } catch (e) {  }
        }
      }
      resolve({ statusCode: res?.statusCode ?? 0, headers: res?.headers || {}, body });
    });
  });
}

async function httpGet(url, params = {}, timeout = 8000) {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  const fullUrl = url + (qs ? (url.includes('?') ? '&' : '?') + qs : '');
  const res = await httpRequest(fullUrl, { method: 'GET', timeout });
  if (res.statusCode >= 400) throw new Error(`HTTP ${res.statusCode}`);
  return res.body;
}

function selectQuality(requestedQuality, supported) {
  const requested = String(requestedQuality || '128k').toLowerCase();
  if (supported.includes(requested)) return requested;
  const idx = QUALITY_PRIORITY.indexOf(requested);
  const start = idx >= 0 ? idx : QUALITY_PRIORITY.length - 1;
  for (let i = start; i < QUALITY_PRIORITY.length; i++) if (supported.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  for (let i = QUALITY_PRIORITY.length - 1; i >= 0; i--) if (supported.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  return supported[0] || '128k';
}

function getSongId(songInfo) {
  return (songInfo?.id || songInfo?.songmid || songInfo?.songId || songInfo?.hash || songInfo?.rid ||
    songInfo?.mid || songInfo?.strMediaMid || songInfo?.mediaId || '').toString();
}

function getHashOrMid(songInfo) {
  return songInfo?.hash ?? songInfo?.songmid ?? songInfo?.id ?? null;
}

function getQQSongId(songInfo) {
  const mid = songInfo?.meta?.qq?.mid || songInfo?.meta?.mid || songInfo?.songmid ||
    (typeof songInfo?.id === 'string' && !/^\d+$/.test(songInfo.id) ? songInfo.id : null);
  if (mid) return { type: 'mid', value: mid };
  const songid = songInfo?.meta?.qq?.songid || songInfo?.meta?.songid ||
    (typeof songInfo?.id === 'number' ? songInfo.id :
      (typeof songInfo?.id === 'string' && /^\d+$/.test(songInfo.id) ? Number(songInfo.id) : null));
  if (songid) return { type: 'songid', value: songid };
  return null;
}

function normalizeKeyword(keyword) {
  if (!keyword) return '';
  return String(keyword)
    .replace(/\(\s*Live\s*\)/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .replace(/[^\w\u4e00-\u9fa5]/g, '')
    .trim()
    .toLowerCase();
}

function titleMatch(a, b) {
  const na = normalizeKeyword(a);
  const nb = normalizeKeyword(b);
  if (!na || !nb) return true;
  return na.includes(nb) || nb.includes(na);
}

function buildSearchKeywords(songInfo) {
  const keywords = [];
  const name = songInfo?.name || '';
  const album = songInfo?.albumName || songInfo?.album || '';
  const singer = songInfo?.singer || '';
  if (name && album) {
    const kw = normalizeKeyword(name + album);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name && singer) {
    const kw = normalizeKeyword(name + singer);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name) keywords.push({ keyword: normalizeKeyword(name), strict: false });
  return keywords.filter((k) => k.keyword);
}

function songInfoMatch(responseData, songInfo) {
  const song = responseData?.song || responseData?.data?.song || '';
  const singer = responseData?.singer || responseData?.data?.singer || '';
  const album = responseData?.album || responseData?.data?.album || '';
  if (!titleMatch(song, songInfo?.name || '')) return false;
  if (songInfo?.singer && singer && !titleMatch(singer, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && album && !titleMatch(album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

function songTitleMatch(responseData, songInfo) {
  if (!titleMatch(responseData?.title || '', songInfo?.name || '')) return false;
  if (songInfo?.singer && responseData?.artist && !titleMatch(responseData.artist, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && responseData?.album && !titleMatch(responseData.album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

function parseMessageSongInfo(message) {
  if (!message) return null;
  const result = {};
  for (const line of String(message).split('\n')) {
    if (line.startsWith('\u6b4c\u540d\uff1a')) result.song = line.replace('\u6b4c\u540d\uff1a', '').trim();
    if (line.startsWith('\u6b4c\u624b\uff1a')) result.singer = line.replace('\u6b4c\u624b\uff1a', '').trim();
    if (line.startsWith('\u4e13\u8f91\uff1a')) result.album = line.replace('\u4e13\u8f91\uff1a', '').trim();
  }
  return result.song ? result : null;
}

function validateUrl(url, sourceName) {
  if (!url || typeof url !== 'string') throw new Error(`${sourceName}\u8fd4\u56de\u7a7aURL`);
  if (!HTTP_URL_REGEX.test(url.trim())) throw new Error(`${sourceName}\u975e\u6cd5URL\u683c\u5f0f`);
  return url;
}

function buildCacheKey(prefix, songInfo, quality = '') {
  const name = songInfo?.name || '';
  const singer = songInfo?.singer || '';
  const album = songInfo?.albumName || songInfo?.album || '';
  return `${prefix}_${name}_${singer}_${album}_${quality}`;
}

function getCachedUrl(key) {
  const entry = urlCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp >= CACHE_TTL_MS) { urlCache.delete(key); return null; }
  return entry.url;
}

function setCachedUrl(key, url) {
  urlCache.set(key, { url, timestamp: Date.now() });
  if (urlCache.size > CACHE_MAX_SIZE) urlCache.delete(urlCache.keys().next().value);
}

function breakerOpen(chainKey) {
  const b = breaker.get(chainKey);
  return b && b.openUntil > Date.now();
}

function breakerRecord(chainKey, ok) {
  const b = breaker.get(chainKey) || { failCount: 0, openUntil: 0 };
  if (ok) {
    b.failCount = 0;
    b.openUntil = 0;
  } else {
    b.failCount += 1;
    if (b.failCount >= BREAKER_THRESHOLD) b.openUntil = Date.now() + BREAKER_COOLDOWN_MS;
  }
  breaker.set(chainKey, b);
}

async function xinghaiMainGetUrl(platform, songId, quality) {
  const source = PLATFORM_TO_XINGHAI[platform];
  if (!source) throw new Error('\u661f\u6d77\u4e3b\u4e0d\u652f\u6301\u8be5\u5e73\u53f0');
  if (!songId) throw new Error('\u661f\u6d77\u4e3b\u7f3a\u5c11songId');
  const br = QUALITY_TO_BR[selectQuality(quality, ['128k', '192k', '320k', 'flac', 'flac24bit'])];
  const url = `${XINGHAI_MAIN_API}&types=url&source=${encodeURIComponent(source)}&id=${encodeURIComponent(String(songId))}&br=${br}`;
  const body = await httpGet(url, {}, 10000);
  if (!body || typeof body !== 'object' || !body.url) throw new Error(body?.message || '\u661f\u6d77\u4e3b\u672a\u8fd4\u56deURL');
  return validateUrl(body.url, '\u661f\u6d77\u4e3b');
}

async function suyinQQGetUrl(songInfo, quality) {
  const qqId = getQQSongId(songInfo);
  if (!qqId) throw new Error('\u6eaf\u97f3QQ\u7f3a\u5c11songmid/id');
  const q = String(quality || '128k').toLowerCase();
  const normalized = q === 'flac24bit' ? 'hires' : (q === '192k' ? '320k' : (QUALITY_TO_SUYIN_QQ_BR[q] ? q : '128k'));
  const startBr = QUALITY_TO_SUYIN_QQ_BR[normalized] || 7;
  const brList = [startBr, 4, 5, 7].filter((v, i, a) => a.indexOf(v) === i && v >= startBr).sort((a, b) => a - b);
  let lastError = null;
  for (const br of brList) {
    try {
      const params = { key: SUYIN_QQ_KEY, type: 'json', br, n: 1 };
      if (qqId.type === 'mid') params.mid = qqId.value;
      else params.songid = qqId.value;
      const res = await httpGet(SUYIN_QQ_API, params);
      if (res?.music) return validateUrl(res.music, '\u6eaf\u97f3QQ');
      if (res?.url) return validateUrl(res.url, '\u6eaf\u97f3QQ');
      const m = String(res?.message || '').match(/\u97f3\u9891\u94fe\u63a5[\uff1a:](.+?)(?:\n|$)/);
      if (m && m[1]) return validateUrl(m[1].trim(), '\u6eaf\u97f3QQ');
      throw new Error('\u6eaf\u97f3QQ\u672a\u627e\u5230\u97f3\u9891\u94fe\u63a5');
    } catch (e) { lastError = e; }
  }
  throw new Error(`\u6eaf\u97f3QQ\u5931\u8d25: ${lastError?.message || 'unknown'}`);
}

async function suyin163GetUrl(songInfo) {
  const id = songInfo?.songmid || songInfo?.id;
  if (!id) throw new Error('\u6eaf\u97f3163\u7f3a\u5c11songmid/id');
  const res = await httpGet(SUYIN_163_API, { id });
  if (res?.code === 0 && res?.data) {
    const item = Array.isArray(res.data) ? res.data[0] : res.data;
    if (item?.url) return validateUrl(item.url, '\u6eaf\u97f3163');
  }
  throw new Error('\u6eaf\u97f3163\u83b7\u53d6\u5931\u8d25');
}

async function suyinKuwoSearch(keyword, br, songInfo = null) {
  const res = await httpGet(SUYIN_KUWO_API, { msg: keyword, n: 1, br });
  if (res?.data?.url) {
    if (songInfo && !songInfoMatch(res, songInfo)) throw new Error('\u6eaf\u97f3\u9177\u6211\u6b4c\u66f2\u4e0d\u5339\u914d');
    return res.data.url;
  }
  const m = String(res?.message || '').match(/\u97f3\u4e50\u94fe\u63a5[\uff1a:](\S+)/);
  if (m && m[1]) {
    if (songInfo) {
      const parsed = parseMessageSongInfo(res.message);
      if (parsed && !songInfoMatch(parsed, songInfo)) throw new Error('\u6eaf\u97f3\u9177\u6211\u6b4c\u66f2\u4e0d\u5339\u914d');
    }
    return m[1];
  }
  throw new Error('\u6eaf\u97f3\u9177\u6211\u672a\u627e\u5230\u94fe\u63a5');
}

async function suyinKuwoGetUrl(songInfo, quality) {
  if (!songInfo?.name) throw new Error('\u6eaf\u97f3\u9177\u6211\u9700\u8981\u6b4c\u66f2\u540d');
  const cacheKey = buildCacheKey('kw', songInfo, quality);
  const cached = getCachedUrl(cacheKey);
  if (cached) return cached;
  const br = QUALITY_TO_KUWO_BR[selectQuality(quality, ['flac', '320k', '128k'])] || 1;
  let lastError = null;
  for (const item of buildSearchKeywords(songInfo)) {
    try {
      const url = await suyinKuwoSearch(item.keyword, br, item.strict ? songInfo : null);
      if (url) { setCachedUrl(cacheKey, url); return validateUrl(url, '\u6eaf\u97f3\u9177\u6211'); }
    } catch (e) { lastError = e; }
  }
  throw new Error(`\u6eaf\u97f3\u9177\u6211\u5931\u8d25: ${lastError?.message || 'unknown'}`);
}

async function suyinMiguGetUrl(songInfo) {
  if (!songInfo?.name) throw new Error('\u6eaf\u97f3\u54aa\u5495\u9700\u8981\u6b4c\u66f2\u540d');
  const cacheKey = buildCacheKey('mg', songInfo);
  const cached = getCachedUrl(cacheKey);
  if (cached) return cached;
  for (const item of buildSearchKeywords(songInfo)) {
    try {
      const res = await httpGet(SUYIN_MIGU_API, { gm: item.keyword, n: 1, num: 1, type: 'json' });
      if (res?.code === 200 && res?.musicInfo) {
        if (item.strict && !songTitleMatch(res, songInfo)) continue;
        setCachedUrl(cacheKey, res.musicInfo);
        return validateUrl(res.musicInfo, '\u6eaf\u97f3\u54aa\u5495');
      }
    } catch (e) {  }
  }
  throw new Error('\u6eaf\u97f3\u54aa\u5495\u5931\u8d25');
}

function buildChain(platform) {
  const chain = [{ key: 'xinghai', name: '\u661f\u6d77\u4e3b' }];
  if (platform === 'wy') chain.push({ key: 'suyin163', name: '\u6eaf\u97f3163', fn: (si, q) => suyin163GetUrl(si) });
  if (platform === 'tx') chain.push({ key: 'suyinQQ', name: '\u6eaf\u97f3QQ', fn: (si, q) => suyinQQGetUrl(si, q) });
  if (platform === 'kw') chain.push({ key: 'suyinKw', name: '\u6eaf\u97f3\u9177\u6211', fn: (si, q) => suyinKuwoGetUrl(si, q) });
  if (platform === 'mg') chain.push({ key: 'suyinMigu', name: '\u6eaf\u97f3\u54aa\u5495', fn: (si, q) => suyinMiguGetUrl(si) });
  return chain;
}

async function getUrlWithFallback(platform, songInfo, quality) {
  if (!platform || !PLATFORM_QUALITIES[platform]) throw new Error('\u65e0\u6548\u7684\u5e73\u53f0\u53c2\u6570');
  if (!songInfo || typeof songInfo !== 'object') throw new Error('\u65e0\u6548\u7684\u6b4c\u66f2\u4fe1\u606f');
  const resolvedQuality = quality || '128k';
  const chainKey = buildCacheKey(platform, songInfo, resolvedQuality);

  
  const cached = getCachedUrl(chainKey);
  if (cached) return cached;

  const songId = getHashOrMid(songInfo);
  const chain = buildChain(platform);
  const errors = [];

  
  const xinghai = chain[0];
  if (!breakerOpen(xinghai.key)) {
    try {
      const url = await xinghaiMainGetUrl(platform, songId, resolvedQuality);
      breakerRecord(xinghai.key, true);
      setCachedUrl(chainKey, url);
      return url;
    } catch (e) {
      breakerRecord(xinghai.key, false);
      errors.push(`${xinghai.name}: ${e.message}`);
    }
  }

  
  const rest = chain.slice(1).filter((c) => !breakerOpen(c.key));
  if (rest.length) {
    const results = await Promise.allSettled(rest.map(async (c) => {
      const url = await c.fn(songInfo, resolvedQuality);
      return { chain: c, url };
    }));
    for (const r of results) {
      if (r.status === 'fulfilled') {
        breakerRecord(r.value.chain.key, true);
        setCachedUrl(chainKey, r.value.url);
        return validateUrl(r.value.url, r.value.chain.name);
      }
      errors.push(r.reason?.message || 'unknown');
    }
    for (const c of rest) breakerRecord(c.key, false);
  }

  throw new Error(`\u6240\u6709\u94fe\u8def\u5747\u5931\u8d25 [${platform}/${resolvedQuality}]: ${errors.join('; ')}`);
}

const PLATFORM_NAMES = { wy: '\u7f51\u6613\u4e91\u97f3\u4e50', tx: 'QQ\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50' };
const sourceConfig = {};
Object.keys(PLATFORM_QUALITIES).forEach((platform) => {
  sourceConfig[platform] = {
    name: PLATFORM_NAMES[platform],
    type: 'music',
    actions: ['musicUrl'],
    qualitys: PLATFORM_QUALITIES[platform],
  };
});

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== 'musicUrl') return Promise.reject(new Error('action not support'));
  if (!info?.musicInfo) return Promise.reject(new Error('\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574'));
  return getUrlWithFallback(source, info.musicInfo, info.type || '128k');
});

send(EVENT_NAMES.inited, { openDevTools: false, sources: sourceConfig });
