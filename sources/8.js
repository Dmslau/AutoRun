'use strict';
const __realLx = globalThis.lx;
if (!__realLx || !__realLx.on || !__realLx.send) throw new Error('\u64ad\u653e\u5668\u672a\u63d0\u4f9b LX \u97f3\u6e90\u63a5\u53e3');
const __EVENT_NAMES = __realLx.EVENT_NAMES;
const __handlers = [];
const __allSources = {};
function __mergeSources(sources) {
  if (!sources) return;
  for (const key of Object.keys(sources)) {
    const s = sources[key] || {};
    if (!__allSources[key]) {
      __allSources[key] = { name: s.name || key, type: 'music', actions: [], qualitys: [] };
    }
    const dst = __allSources[key];
    const __okActions = ['musicUrl','lyric','pic','search'];
    const __okQualitys = ['128k','192k','320k','flac','flac24bit'];
    if (Array.isArray(s.actions)) for (const a of s.actions) if (__okActions.includes(a) && !dst.actions.includes(a)) dst.actions.push(a);
    if (Array.isArray(s.qualitys)) for (const q of s.qualitys) if (__okQualitys.includes(q) && !dst.qualitys.includes(q)) dst.qualitys.push(q);
  }
}
function __register(__name, __fn) {
  const __fakeLx = Object.assign({}, __realLx, {
    on: function(ev, fn) { if (ev === __EVENT_NAMES.request && typeof fn === 'function') __handlers.push({ name: __name, fn: fn }); },
    send: function(ev, data) { if (ev === __EVENT_NAMES.inited && data && data.sources) __mergeSources(data.sources); }
  });
  try { __fn(__fakeLx); } catch (e) { try { console.error('[\u5408\u5e76\u6e90] ' + __name + ' \u521d\u59cb\u5316\u5931\u8d25:', e && e.message ? e.message : e); } catch (_) {} }
}
function __withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise(function(_, reject) { setTimeout(function() { reject(new Error('timeout')); }, ms); })
  ]);
}

__register('qdy', function(__lx) {

const CACHE_TTL_MS = 21600000;        
const CACHE_MAX_SIZE = 500;
const HTTP_URL_REGEX = /^https?:\/\//i;

const XINGHAI_MAIN_API = "https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light";
const XINGHAI_BACKUP_API = "https://music-dl.sayqz.com/api/";
const SUYIN_QQ_API = "https://oiapi.net/api/QQ_Music";
const SUYIN_QQ_KEY = "oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575";
const SUYIN_163_API = "https://oiapi.net/api/Music_163";
const SUYIN_KUWO_API = "https://oiapi.net/api/Kuwo";
const SUYIN_MIGU_API = "https://api.xcvts.cn/api/music/migu";

const HUIBQ_API = "https://api.huibq.com/api";           
const HUIBQ_REQUEST_KEY = "your_key_here";               
const LINGCHUAN_API = "https://api.lingchuan.com/v1";    

const CHANGQING_URL_TEMPLATES = {
  tx: "http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}",
  wy: "http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}",
  kw: "https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}",
  kg: "https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}",
  mg: "https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}"
};

const NIANXIN_URL_TEMPLATES = {
  tx: "https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3",
  wy: "http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3",
  kw: "http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3",
  kg: "https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3",
  mg: "http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3"
};

const QISHUI_SOURCE_ID = "qsvip";
const QISHUI_SOURCE_NAME = "\u6c7d\u6c34VIP";
const QISHUI_API_HTTPS = "https://api.vsaa.cn/api/music.qishui.vip";
const QISHUI_API_HTTP = "http://api.vsaa.cn/api/music.qishui.vip";
const QISHUI_PROXY_API = "https://proxy.qishui.vsaa.cn/qishui/proxy";

const PLATFORM_QUALITIES = {
  wy: ["24bit", "flac", "320k", "192k", "128k"],
  tx: ["24bit", "flac", "320k", "192k", "128k"],
  kw: ["24bit", "flac", "320k", "192k", "128k"],
  kg: ["24bit", "flac", "320k", "192k", "128k"],
  mg: ["24bit", "flac", "320k", "192k", "128k"]
};

const PLATFORM_TO_XINGHAI = {
  wy: "netease",
  tx: "tencent",
  kw: "kuwo",
  kg: "kugou",
  mg: "migu"
};

const QUALITY_TO_BR = {
  "128k": "128",
  "192k": "192",
  "320k": "320",
  flac: "740",
  flac24bit: "999",
  "24bit": "999"
};

const PLATFORM_TO_XINGHAI_BACKUP = {
  wy: "netease",
  tx: "qq",
  kw: "kuwo"
};

const QUALITY_TO_SUYIN_QQ_BR = {
  "128k": 7,
  "320k": 5,
  flac: 4,
  hires: 3,
  atmos: 2,
  master: 1,
  "24bit": 1
};

const QUALITY_TO_KUWO_BR = {
  flac: 1,
  "320k": 5,
  "128k": 7,
  "24bit": 1
};

const HIRES_QUALITY_SET = new Set(["24bit", "flac", "flac24bit", "hires", "master", "atmos"]);

const QUALITY_PRIORITY = ["flac24bit", "flac", "320k", "192k", "128k"];

const urlCache = new Map();

const { EVENT_NAMES, request, on, send } = __lx;

function httpRequest(url, options = { method: "GET" }) {
  return new Promise((resolve, reject) => {
    request(url, { timeout: 2000, ...options }, (err, res) => {
      if (err) return reject(new Error(`\u8bf7\u6c42\u9519\u8bef: ${err.message}`));
      let body = res?.body;
      if (typeof body === "string") {
        const trimmed = body.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith('"')) {
          try {
            body = JSON.parse(trimmed);
          } catch (e) {  }
        }
      }
      resolve({
        statusCode: res?.statusCode ?? 0,
        headers: res?.headers || {},
        body
      });
    });
  });
}

async function httpGet(url, params = {}) {
  const queryStr = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  const fullUrl = url + (queryStr ? (url.includes("?") ? "&" : "?") + queryStr : "");
  const res = await httpRequest(fullUrl, { method: "GET", timeout: 2000 });
  if (res.statusCode >= 400) throw new Error(`HTTP\u9519\u8bef: ${res.statusCode}`);
  return res.body;
}

async function httpPost(url, body = {}, timeout = 5000) {
  const res = await httpRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    timeout
  });
  if (res.statusCode >= 400) throw new Error(`HTTP\u9519\u8bef: ${res.statusCode}`);
  return res.body;
}

async function httpGetWithFallback(url, params = {}, timeout = 5000) {
  const urls = url === QISHUI_API_HTTPS ? [QISHUI_API_HTTPS, QISHUI_API_HTTP] : [url];
  let lastError = null;
  for (const u of urls) {
    try {
      const fullUrl = u + buildQueryString(params);
      const res = await httpRequest(fullUrl, { method: "GET", timeout });
      if (res.statusCode >= 400) throw new Error(`HTTP ${res.statusCode}`);
      return res.body;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("\u6c7d\u6c34VIP\u8bf7\u6c42\u5931\u8d25");
}

function buildQueryString(params = {}) {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return parts.length ? "?" + parts.join("&") : "";
}

function normalizeQuality(quality) {
  const q = String(quality || "").toLowerCase();
  if (q === "128k") return "low";
  if (q === "320k") return "standard";
  if (q === "flac" || q === "flac24bit") return "lossless";
  return "128k";
}

function selectQuality(requestedQuality, supportedQualities) {
  if (requestedQuality === "24bit") return "24bit"; 
  const requested = String(requestedQuality || "128k").toLowerCase();
  if (supportedQualities.includes(requested)) return requested;
  const idx = QUALITY_PRIORITY.indexOf(requested);
  const start = idx >= 0 ? idx : QUALITY_PRIORITY.length - 1;
  for (let i = start; i < QUALITY_PRIORITY.length; i++) {
    if (supportedQualities.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  }
  for (let i = QUALITY_PRIORITY.length - 1; i >= 0; i--) {
    if (supportedQualities.includes(QUALITY_PRIORITY[i])) return QUALITY_PRIORITY[i];
  }
  return supportedQualities[0] || "128k";
}

function qualityToNetease(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac" || q === "flac24bit" || q === "hires" || q === "master" || q === "atmos") return "lossless";
  if (q === "320k" || q === "192k") return "exhigh";
  return "standard";
}

function qualityToSuyinQQ(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac24bit") return "hires";
  if (q === "192k") return "320k";
  return QUALITY_TO_SUYIN_QQ_BR[q] ? q : "128k";
}

function getMobileUserAgent() {
  return "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
}

function getSongId(songInfo) {
  return (songInfo?.id || songInfo?.songmid || songInfo?.songId || songInfo?.hash || songInfo?.rid || songInfo?.mid || songInfo?.strMediaMid || songInfo?.mediaId || "").toString();
}

function getHashOrMid(songInfo) {
  return songInfo?.hash ?? songInfo?.songmid ?? songInfo?.id ?? null;
}

function getQQSongId(songInfo) {
  const mid = songInfo?.meta?.qq?.mid || songInfo?.meta?.mid || songInfo?.songmid ||
    (typeof songInfo?.id === "string" && !/^\d+$/.test(songInfo.id) ? songInfo.id : null);
  if (mid) return { type: "mid", value: mid };
  const songid = songInfo?.meta?.qq?.songid || songInfo?.meta?.songid ||
    (typeof songInfo?.id === "number" ? songInfo.id :
      (typeof songInfo?.id === "string" && /^\d+$/.test(songInfo.id) ? Number(songInfo.id) : null));
  if (songid) return { type: "songid", value: songid };
  return null;
}

function normalizeSongInfo(raw) {
  const id = raw?.id || raw?.vid ? String(raw.id || raw.vid) : "";
  return {
    id,
    songmid: id,
    hash: id,
    name: raw?.name ? String(raw.name) : "\u672a\u77e5\u6b4c\u66f2",
    singer: raw?.artists ? String(raw.artists) : "\u672a\u77e5\u6b4c\u624b",
    albumName: raw?.album ? String(raw.album) : "",
    duration: raw?.duration ? Math.floor(Number(raw.duration) / 1000) : 0,
    pic: raw?.cover || raw?.pic ? String(raw.cover || raw.pic) : "",
    _raw: raw || {}
  };
}

function getFirstData(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data[0] || null;
  if (data && typeof data === "object" && data[0]) return data[0];
  return null;
}

function normalizeKeyword(keyword) {
  if (!keyword) return "";
  return String(keyword)
    .replace(/\(\s*Live\s*\)/gi, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, "")
    .replace(/[^\w\u4e00-\u9fa5]/g, "")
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
  const name = songInfo?.name || "";
  const album = songInfo?.albumName || songInfo?.album || "";
  const singer = songInfo?.singer || "";
  if (name && album) {
    const kw = normalizeKeyword(name + album);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name && singer) {
    const kw = normalizeKeyword(name + singer);
    if (kw) keywords.push({ keyword: kw, strict: true });
  }
  if (name) {
    const kw = normalizeKeyword(name);
    if (kw) keywords.push({ keyword: kw, strict: false });
  }
  return keywords;
}

function songInfoMatch(responseData, songInfo) {
  const song = responseData?.song || responseData?.data?.song || "";
  const singer = responseData?.singer || responseData?.data?.singer || "";
  const album = responseData?.album || responseData?.data?.album || "";
  if (!titleMatch(song, songInfo?.name || "")) return false;
  if (songInfo?.singer && singer && !titleMatch(singer, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && album && !titleMatch(album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

function songTitleMatch(responseData, songInfo) {
  if (!titleMatch(responseData?.title || "", songInfo?.name || "")) return false;
  if (songInfo?.singer && responseData?.artist && !titleMatch(responseData.artist, songInfo.singer)) return false;
  if ((songInfo?.albumName || songInfo?.album) && responseData?.album && !titleMatch(responseData.album, songInfo.albumName || songInfo.album)) return false;
  return true;
}

function parseMessageSongInfo(message) {
  if (!message) return null;
  const result = {};
  const lines = String(message).split("\n");
  for (const line of lines) {
    if (line.startsWith("\u6b4c\u540d\uff1a")) result.song = line.replace("\u6b4c\u540d\uff1a", "").trim();
    if (line.startsWith("\u6b4c\u624b\uff1a")) result.singer = line.replace("\u6b4c\u624b\uff1a", "").trim();
    if (line.startsWith("\u4e13\u8f91\uff1a")) result.album = line.replace("\u4e13\u8f91\uff1a", "").trim();
  }
  return result.song ? result : null;
}

function validateUrl(url, sourceName) {
  if (!url || typeof url !== "string") throw new Error(`${sourceName}\u8fd4\u56de\u7a7aURL`);
  if (!HTTP_URL_REGEX.test(url.trim())) throw new Error(`${sourceName}\u975e\u6cd5URL\u683c\u5f0f`);
  return url;
}

function buildCacheKey(prefix, songInfo, quality = "") {
  const name = songInfo?.name || "";
  const singer = songInfo?.singer || "";
  const album = songInfo?.albumName || songInfo?.album || "";
  
  return `${prefix}_${name}_${singer}_${album}_${quality}`;
}

function getCachedUrl(cacheKey) {
  const entry = urlCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.timestamp >= CACHE_TTL_MS) {
    urlCache.delete(cacheKey);
    return null;
  }
  return entry.url;
}

function setCachedUrl(cacheKey, url) {
  urlCache.set(cacheKey, { url, timestamp: Date.now() });
  if (urlCache.size > CACHE_MAX_SIZE) {
    const oldestKey = urlCache.keys().next().value;
    if (oldestKey !== undefined) urlCache.delete(oldestKey);
  }
}

async function xinghaiMainGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI[platform];
  if (!source) throw new Error("\u661f\u6d77\u4e3bAPI\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("\u7f3a\u5c11songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  const br = QUALITY_TO_BR[selectedQuality];
  if (!br) throw new Error("\u661f\u6d77\u4e3bAPI\u97f3\u8d28\u6620\u5c04\u5931\u8d25");
  const url = `${XINGHAI_MAIN_API}&types=url&source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}&br=${br}`;
  const res = await httpRequest(url, { method: "GET", headers: { "User-Agent": "lx-\u006dusic-Mobile", Accept: "application/json" } });
  const body = res.body;
  if (!body || typeof body !== "object" || !body.url) throw new Error(body?.message || "\u661f\u6d77\u4e3bAPI\u672a\u8fd4\u56de\u53ef\u7528URL");
  return body.url;
}

async function xinghaiBackupGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI_BACKUP[platform];
  if (!source) throw new Error("\u661f\u6d77\u5907API\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("\u7f3a\u5c11songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  return `${XINGHAI_BACKUP_API}?source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}&type=url&br=${encodeURIComponent(selectedQuality)}`;
}

async function huibqGetUrl(platform, songId, quality, songInfo) {
  if (!HUIBQ_API || !HUIBQ_REQUEST_KEY) throw new Error("Huibq\u672a\u914d\u7f6e");
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error("Huibq\u7f3a\u5c11hash/songmid");
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = `${HUIBQ_API}/url/${platform}/${encodeURIComponent(hashOrMid)}/${encodeURIComponent(selectedQuality)}`;
  const res = await httpRequest(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent(), "X-Request-Key": HUIBQ_REQUEST_KEY }
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error("Huibq\u8fd4\u56de\u65e0\u6548");
  switch (Number(body.code)) {
    case 0:
      if (!body.url) throw new Error("Huibq\u8fd4\u56de\u7a7aURL");
      return body.url;
    case 1: throw new Error("Huibq block ip");
    case 2: throw new Error("Huibq get music url failed");
    case 4: throw new Error("Huibq too many requests");
    case 5: throw new Error("Huibq param error");
    case 6: throw new Error("Huibq internal server error");
    default: throw new Error(body.message || "Huibq unknown error");
  }
}

async function lingchuanGetUrl(platform, songId, quality, songInfo) {
  if (!LINGCHUAN_API) throw new Error("\u8046\u5ddd\u672a\u914d\u7f6e");
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error("\u8046\u5ddd\u7f3a\u5c11hash/songmid");
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = `${LINGCHUAN_API}/url?source=${encodeURIComponent(platform)}&songId=${encodeURIComponent(hashOrMid)}&quality=${encodeURIComponent(selectedQuality)}`;
  const res = await httpRequest(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent() },
    follow_max: 5
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error("\u8046\u5ddd\u8fd4\u56de\u65e0\u6548");
  switch (Number(body.code)) {
    case 200:
      if (!body.url) throw new Error("\u8046\u5ddd\u8fd4\u56de\u7a7aURL");
      return body.url;
    case 403: throw new Error("\u8046\u5ddd403 forbidden");
    case 429: throw new Error("\u8046\u5ddd429 rate limit");
    case 500: throw new Error(`\u8046\u5ddd500 ${body.message || "server error"}`);
    default: throw new Error(body.message || "\u8046\u5ddd\u672a\u77e5\u9519\u8bef");
  }
}

async function suyinQQGetUrl(songInfo, quality) {
  const qqId = getQQSongId(songInfo);
  if (!qqId) throw new Error("\u6eaf\u97f3QQ\u7f3a\u5c11songmid/id");
  const normalizedQuality = qualityToSuyinQQ(quality);
  const startBr = QUALITY_TO_SUYIN_QQ_BR[normalizedQuality] || QUALITY_TO_SUYIN_QQ_BR["128k"];
  const brList = [startBr, 4, 5, 7]
    .filter((val, idx, arr) => arr.indexOf(val) === idx && val >= startBr)
    .sort((a, b) => a - b);
  let lastError = null;
  for (const br of brList) {
    try {
      const reqParams = { key: SUYIN_QQ_KEY, type: "json", br, n: 1 };
      if (qqId.type === "mid") reqParams.mid = qqId.value;
      else reqParams.songid = qqId.value;
      const res = await httpGet(SUYIN_QQ_API, reqParams);
      if (res?.music) return res.music;
      if (res?.url) return res.url;
      if (res?.message) {
        const match = String(res.message).match(/\u97f3\u9891\u94fe\u63a5[\uff1a:](.+?)(?:\n|$)/);
        if (match && match[1]) return match[1].trim();
      }
      throw new Error("\u6eaf\u97f3QQ\u672a\u627e\u5230\u97f3\u9891\u94fe\u63a5");
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`\u6eaf\u97f3QQ\u5168\u90e8\u97f3\u8d28\u5c1d\u8bd5\u5931\u8d25: ${lastError?.message || "unknown"}`);
}

async function suyin163GetUrl(songInfo) {
  const id = songInfo?.songmid || songInfo?.id;
  if (!id) throw new Error("\u6eaf\u97f3163\u7f3a\u5c11songmid/id");
  const res = await httpGet(SUYIN_163_API, { id });
  if (res?.code === 0 && res?.data) {
    const item = Array.isArray(res.data) ? res.data[0] : res.data;
    if (item?.url) return item.url;
  }
  throw new Error("\u6eaf\u97f3163\u83b7\u53d6\u5931\u8d25");
}

async function suyinKuwoSearch(keyword, br, songInfo = null) {
  const res = await httpGet(SUYIN_KUWO_API, { msg: keyword, n: 1, br });
  if (res?.data?.url) {
    if (songInfo && !songInfoMatch(res, songInfo)) throw new Error("\u6eaf\u97f3\u9177\u6211\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d");
    return res.data.url;
  }
  if (res?.message) {
    const match = String(res.message).match(/\u97f3\u4e50\u94fe\u63a5[\uff1a:](\S+)/);
    if (match && match[1]) {
      if (songInfo) {
        const parsed = parseMessageSongInfo(res.message);
        if (parsed && !songInfoMatch(parsed, songInfo)) throw new Error("\u6eaf\u97f3\u9177\u6211\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d");
      }
      return match[1];
    }
  }
  throw new Error("\u6eaf\u97f3\u9177\u6211\u672a\u627e\u5230\u94fe\u63a5");
}

async function suyinKuwoGetUrl(songInfo, quality) {
  if (!songInfo?.name) throw new Error("\u6eaf\u97f3\u9177\u6211\u9700\u8981\u6b4c\u66f2\u540d");
  const cacheKey = buildCacheKey("kw", songInfo, quality);
  const cached = getCachedUrl(cacheKey);
  if (cached) return cached;
  const selectedQuality = selectQuality(quality, ["flac", "320k", "128k"]);
  const br = QUALITY_TO_KUWO_BR[selectedQuality] || 1;
  const keywords = buildSearchKeywords(songInfo);
  let lastError = null;
  for (const item of keywords) {
    try {
      const url = await suyinKuwoSearch(item.keyword, br, item.strict ? songInfo : null);
      if (url) {
        setCachedUrl(cacheKey, url);
        return url;
      }
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`\u6eaf\u97f3\u9177\u6211\u5931\u8d25: ${lastError?.message || "unknown"}`);
}

async function suyinMiguGetUrl(songInfo) {
  if (!songInfo?.name) throw new Error("\u6eaf\u97f3\u54aa\u5495\u9700\u8981\u6b4c\u66f2\u540d");
  const cacheKey = buildCacheKey("mg", songInfo);
  const cached = getCachedUrl(cacheKey);
  if (cached) return cached;
  const keywords = buildSearchKeywords(songInfo);
  let lastError = null;
  for (const item of keywords) {
    try {
      const res = await httpGet(SUYIN_MIGU_API, { gm: item.keyword, n: 1, num: 1, type: "json" });
      if (res?.code === 200 && res?.musicInfo) {
        if (item.strict && !songTitleMatch(res, songInfo)) throw new Error("\u6eaf\u97f3\u54aa\u5495\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d");
        setCachedUrl(cacheKey, res.musicInfo);
        return res.musicInfo;
      }
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`\u6eaf\u97f3\u54aa\u5495\u5931\u8d25: ${lastError?.message || "unknown"}`);
}

async function suyinGetUrl(platform, songId, quality, songInfo) {
  switch (platform) {
    case "tx": return suyinQQGetUrl(songInfo, quality);
    case "wy": return suyin163GetUrl(songInfo);
    case "kw": return suyinKuwoGetUrl(songInfo, quality);
    case "mg": return suyinMiguGetUrl(songInfo);
    default: throw new Error("\u6eaf\u97f3\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  }
}

async function changqingGetUrl(platform, songId, quality, songInfo) {
  const template = CHANGQING_URL_TEMPLATES[platform];
  if (!template) throw new Error("\u957f\u9752SVIP\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = getPlatformSongId(platform, songInfo);
  if (!id) throw new Error("\u957f\u9752SVIP\u7f3a\u5c11songId");
  const level = qualityToNetease(quality);
  return template.replace("{id}", encodeURIComponent(String(id))).replace("{level}", encodeURIComponent(level));
}

async function nianxinGetUrl(platform, songId, quality, songInfo) {
  const template = NIANXIN_URL_TEMPLATES[platform];
  if (!template) throw new Error("\u5ff5\u5fc3SVIP\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = getPlatformSongId(platform, songInfo);
  if (!id) throw new Error("\u5ff5\u5fc3SVIP\u7f3a\u5c11songId");
  const level = qualityToNetease(quality);
  return template.replace("{id}", encodeURIComponent(String(id))).replace("{level}", encodeURIComponent(level));
}

async function qishuiSearch(keyword, page = 1, pageSize = 30) {
  if (!keyword) return { isEnd: true, list: [] };
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, {
    act: "search", keywords: keyword, page, pagesize: pageSize, type: "music"
  }, 15000);
  const list = Array.isArray(res?.data?.lists) ? res.data.lists : [];
  const total = res?.data?.total ? Number(res.data.total) : list.length;
  return {
    isEnd: list.length < pageSize,
    list: list.map(normalizeSongInfo),
    total
  };
}

async function qishuiGetUrl(songInfo, quality) {
  const songId = getSongId(songInfo);
  if (!songId) throw new Error("\u6c7d\u6c34VIP\u7f3a\u5c11\u6b4c\u66f2ID");
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, {
    act: "song", id: songId, quality: normalizeQuality(quality)
  }, 20000);
  const data = getFirstData(res);
  if (!data?.url) throw new Error("\u6c7d\u6c34VIP\u672a\u8fd4\u56de\u53ef\u7528URL");
  if (data.ekey) {
    const proxyRes = await httpPost(QISHUI_PROXY_API, {
      url: data.url, key: data.ekey, filename: data.filename || "KMusic", ext: data.fileExtension || "aac"
    }, 60000);
    if (Number(proxyRes?.code) === 200 && proxyRes?.url) return String(proxyRes.url);
    throw new Error("\u6c7d\u6c34VIP\u4ee3\u7406\u89e3\u5bc6\u5931\u8d25");
  }
  return String(data.url);
}

async function qishuiGetLyric(songInfo) {
  const songId = getSongId(songInfo);
  if (!songId) return { lyric: "" };
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, { act: "song", id: songId }, 15000);
  const data = getFirstData(res);
  return { lyric: data?.lyric ? String(data.lyric) : "" };
}

async function qishuiHandler(action, params = {}) {
  if (action === "musicSearch" || action === "search") {
    const keyword = params?.keyword ? String(params.keyword) : "";
    const page = params?.page ? Number(params.page) : 1;
    const pageSize = params?.pagesize ? Number(params.pagesize) : 30;
    return qishuiSearch(keyword, page, pageSize);
  }
  if (action === "musicUrl") {
    if (!params?.musicInfo) throw new Error("\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574");
    const url = await qishuiGetUrl(params.musicInfo, params.type);
    return validateUrl(url, "\u6c7d\u6c34VIP");
  }
  if (action === "lyric") return qishuiGetLyric(params?.musicInfo || {});
  throw new Error("action not support");
}

function getPlatformSongId(platform, songInfo) {
  if (platform === "kg") return songInfo?.hash || songInfo?.songmid || songInfo?.id || songInfo?.rid || songInfo?.mid || null;
  if (platform === "tx") {
    const qqId = getQQSongId(songInfo);
    if (qqId?.value) return qqId.value;
  }
  return songInfo?.songmid || songInfo?.id || songInfo?.songId || songInfo?.rid || songInfo?.hash || null;
}

const SOURCE_HANDLERS = {
  xinghai: { name: "\u661f\u6d77\u4e3b", fn: xinghaiMainGetUrl },
  xinghaiBackup: { name: "\u661f\u6d77\u5907", fn: xinghaiBackupGetUrl },
  huibq: { name: "Huibq", fn: huibqGetUrl },
  lingchuan: { name: "\u8046\u5ddd", fn: lingchuanGetUrl },
  suyinQQ: { name: "\u6eaf\u97f3QQ", fn: (platform, songId, quality, songInfo) => suyinGetUrl("tx", songId, quality, songInfo) },
  suyin163: { name: "\u6eaf\u97f3163", fn: (platform, songId, quality, songInfo) => suyinGetUrl("wy", songId, quality, songInfo) },
  suyinSearch: { name: "\u6eaf\u97f3\u641c\u7d22", fn: (platform, songId, quality, songInfo) => suyinGetUrl("kw", songId, quality, songInfo) },
  suyinMigu: { name: "\u6eaf\u97f3\u54aa\u5495", fn: (platform, songId, quality, songInfo) => suyinGetUrl("mg", songId, quality, songInfo) },
  changqingVip: { name: "\u957f\u9752SVIP", fn: changqingGetUrl },
  nianxinVip: { name: "\u5ff5\u5fc3SVIP", fn: nianxinGetUrl }
};

function buildSourceChain(platform, isHires, quality) {
  const chain = [];
  
  if (SOURCE_HANDLERS.xinghai) chain.push(SOURCE_HANDLERS.xinghai);
  if (SOURCE_HANDLERS.huibq) chain.push(SOURCE_HANDLERS.huibq);
  if (platform === "wy" && SOURCE_HANDLERS.suyin163) chain.push(SOURCE_HANDLERS.suyin163);
  if (platform === "tx" && SOURCE_HANDLERS.suyinQQ) chain.push(SOURCE_HANDLERS.suyinQQ);
  if (platform === "kw" && SOURCE_HANDLERS.suyinSearch) chain.push(SOURCE_HANDLERS.suyinSearch);
  if (platform === "mg" && SOURCE_HANDLERS.suyinMigu) chain.push(SOURCE_HANDLERS.suyinMigu);
  if (SOURCE_HANDLERS.lingchuan) chain.push(SOURCE_HANDLERS.lingchuan);
  if (SOURCE_HANDLERS.changqingVip) chain.push(SOURCE_HANDLERS.changqingVip);
  if (SOURCE_HANDLERS.nianxinVip) chain.push(SOURCE_HANDLERS.nianxinVip);
  return chain;
}

async function getUrlWithFallback(platform, songInfo, quality) {
  if (!platform || typeof platform !== "string" || !PLATFORM_QUALITIES[platform]) {
    throw new Error("\u65e0\u6548\u7684\u5e73\u53f0\u53c2\u6570");
  }
  if (!songInfo || typeof songInfo !== "object") {
    throw new Error("\u65e0\u6548\u7684\u6b4c\u66f2\u4fe1\u606f");
  }
  const resolvedQuality = quality || "128k";
  const selectedQuality = selectQuality(resolvedQuality, PLATFORM_QUALITIES[platform]);
  const songId = getHashOrMid(songInfo);
  const isHires = HIRES_QUALITY_SET.has(resolvedQuality.toLowerCase());
  const chain = buildSourceChain(platform, isHires, selectedQuality);
  if (!chain.length) throw new Error("\u672a\u627e\u5230\u53ef\u7528fallback\u94fe");

  const errors = [];
  
  const firstBatch = chain.slice(0, 3);
  if (firstBatch.length) {
    const results = await Promise.allSettled(firstBatch.map(handler =>
      handler.fn(platform, songId, selectedQuality, songInfo).then(url => validateUrl(url, handler.name))
    ));
    for (const result of results) {
      if (result.status === "fulfilled") return result.value;
      errors.push(result.reason?.message || "unknown");
    }
  }
  
  for (const handler of chain.slice(3)) {
    try {
      const url = await handler.fn(platform, songId, selectedQuality, songInfo);
      return validateUrl(url, handler.name);
    } catch (e) {
      errors.push(`${handler.name}: ${e.message}`);
    }
  }
  throw new Error(`\u6240\u6709\u6e90\u5747\u5931\u8d25: ${errors.join("; ")}`);
}

const sourceConfig = {};
const PLATFORM_NAMES = {
  wy: "\u7f51\u6613\u4e91\u97f3\u4e50", tx: "QQ\u97f3\u4e50", kw: "\u9177\u6211\u97f3\u4e50", kg: "\u9177\u72d7\u97f3\u4e50", mg: "\u54aa\u5495\u97f3\u4e50"
};
Object.keys(PLATFORM_QUALITIES).forEach(platform => {
  sourceConfig[platform] = {
    name: PLATFORM_NAMES[platform],
    type: "music",
    actions: ["musicUrl"],
    qualitys: PLATFORM_QUALITIES[platform]
  };
});
sourceConfig[QISHUI_SOURCE_ID] = {
  name: QISHUI_SOURCE_NAME,
  type: "music",
  actions: ["musicSearch", "musicUrl", "lyric"],
  qualitys: ["128k", "320k", "flac", "flac24bit"]
};

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (source === QISHUI_SOURCE_ID) {
    return qishuiHandler(action, info);
  }
  if (action !== "musicUrl") {
    return Promise.reject(new Error("action not support"));
  }
  if (!info?.musicInfo) {
    return Promise.reject(new Error("\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574"));
  }
  return getUrlWithFallback(source, info.musicInfo, info.type || "128k")
    .then(url => Promise.resolve(url))
    .catch(err => Promise.reject(err));
});

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: sourceConfig
});

console.log("\u5168\u8c46\u8981\u805a\u5408\u97f3\u6e90 v9.3 \u5df2\u52a0\u8f7d");
});

__register('suyin', function(__lx) {

const { EVENT_NAMES, request, on, send } = __lx

let QQ_API_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575'

const cache = new Map()
const CACHE_TTL = 300000 

const QQ_QUALITY_MAP = {
    '128k': { br: 7, format: 'mp3' },
    '320k': { br: 5, format: 'mp3' },
    'flac': { br: 4, format: 'flac' },
    'hires': { br: 3, format: 'flac' },
    'atmos': { br: 2, format: 'flac' },
    'master': { br: 1, format: 'flac' }
}

on(EVENT_NAMES.request, async ({ action, source, info }) => {
    try {
        switch (action) {
            case 'musicUrl':
                return await handleMusicUrl(source, info)
            case 'search':
                return await handleSearch(source, info)
            default:
                throw new Error('\u4e0d\u652f\u6301\u7684\u64cd\u4f5c')
        }
    } catch (error) {
        console.error(`[\u6eaf\u97f3\u97f3\u6e90] ${source} ${action} \u9519\u8bef:`, error.message)
        throw error
    }
})

async function handleMusicUrl(source, info) {
    if (!info?.musicInfo) throw new Error('\u9700\u8981\u6b4c\u66f2\u4fe1\u606f')
    
    const musicInfo = info.musicInfo
    const quality = info.type || '128k'
    
    switch (source) {
        case 'tx':
            return await getQqMusicUrl(musicInfo, quality)
        case 'wy':
            return await getWyMusicUrl(musicInfo)
        case 'kw':
            return await getKwMusicUrl(musicInfo, quality)
        case 'mg':
            return await getMgMusicUrl(musicInfo)
        default:
            throw new Error('\u4e0d\u652f\u6301\u7684\u5e73\u53f0')
    }
}

async function getQqMusicUrl(musicInfo, quality) {
    if (!QQ_API_KEY) throw new Error('\u8bf7\u5148\u914d\u7f6eQQ\u97f3\u4e50API Key')
    
    const songId = getQqSongId(musicInfo)
    if (!songId) throw new Error('\u6b4c\u66f2\u7f3a\u5c11ID\u4fe1\u606f')
    
    const qualityConfig = QQ_QUALITY_MAP[quality] || QQ_QUALITY_MAP['128k']
    
    try {
        const params = {
            key: QQ_API_KEY,
            type: 'json',
            br: qualityConfig.br,
            n: 1
        }
        
        if (songId.type === 'mid') {
            params.mid = songId.value
        } else {
            params.songid = songId.value
        }
        
        const data = await sendRequest('https://oiapi.net/api/QQ_Music', params)
        return extractQqAudioUrl(data)
    } catch (error) {
        return await tryQqQualityFallback(songId, qualityConfig.br)
    }
}

function getQqSongId(musicInfo) {
    const mid = musicInfo.meta?.qq?.mid || 
               musicInfo.meta?.mid || 
               musicInfo.songmid ||
               (musicInfo.id && typeof musicInfo.id === 'string' && !/^\d+$/.test(musicInfo.id) ? musicInfo.id : null)
    
    if (mid) return { type: 'mid', value: mid }
    
    const songid = musicInfo.meta?.qq?.songid || 
                  musicInfo.meta?.songid || 
                  (musicInfo.id && /^\d+$/.test(musicInfo.id) ? parseInt(musicInfo.id) : null)
    
    if (songid) return { type: 'songid', value: songid }
    
    return null
}

function extractQqAudioUrl(data) {
    if (data?.music) return data.music
    if (data?.url) return data.url
    if (data?.message) {
        const match = data.message.match(/\u97f3\u9891\u94fe\u63a5\uff1a(.+?)(?:\n|$)/)
        if (match && match[1]) return match[1]
    }
    throw new Error('\u672a\u627e\u5230\u97f3\u9891\u94fe\u63a5')
}

async function tryQqQualityFallback(songId, originalBr) {
    const brValues = [1, 2, 3, 4, 5, 7]
    
    for (const br of brValues) {
        if (br === originalBr) continue
        
        try {
            const params = {
                key: QQ_API_KEY,
                type: 'json',
                br: br,
                n: 1
            }
            
            if (songId.type === 'mid') {
                params.mid = songId.value
            } else {
                params.songid = songId.value
            }
            
            const data = await sendRequest('https://oiapi.net/api/QQ_Music', params)
            return extractQqAudioUrl(data)
        } catch (error) {
            continue
        }
    }
    
    throw new Error('\u6240\u6709\u97f3\u8d28\u5c1d\u8bd5\u5747\u5931\u8d25')
}

async function getWyMusicUrl(musicInfo) {
    const songId = musicInfo.songmid || musicInfo.id
    if (!songId) throw new Error('\u7f3a\u5c11ID')
    
    const data = await sendRequest(`https://oiapi.net/api/Music_163?id=${songId}`)
    
    if (data.code === 0 && data.data) {
        const song = Array.isArray(data.data) ? data.data[0] : data.data
        if (song.url) return song.url
    }
    throw new Error('\u83b7\u53d6\u5931\u8d25')
}

const KW_QUALITY_MAP = {
    'flac': 1,   
    '320k': 2,   
    '128k': 3    
}

async function getKwMusicUrl(musicInfo, quality) {
    if (!musicInfo.name) throw new Error('\u9700\u8981\u6b4c\u66f2\u540d')
    
    const cacheKey = `kw_${musicInfo.name}_${musicInfo.albumName || ''}_${musicInfo.singer || ''}_${quality}`
    if (cache.has(cacheKey)) {
        const cached = cache.get(cacheKey)
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.url
        }
    }
    
    const br = KW_QUALITY_MAP[quality] || 3
    const searchPriority = getSearchPriority(musicInfo)
    
    for (const term of searchPriority) {
        try {
            console.log(`[\u6eaf\u97f3\u97f3\u6e90-\u9177\u6211] \u5c1d\u8bd5\u641c\u7d22: ${term.keyword} (\u4e25\u683c: ${term.strict}) \u97f3\u8d28: ${quality}`)
            const url = await fetchKwAudio(term.keyword, br, term.strict ? musicInfo : null)
            if (url) {
                cache.set(cacheKey, { url, timestamp: Date.now() })
                return url
            }
        } catch (error) {
            console.log(`[\u6eaf\u97f3\u97f3\u6e90-\u9177\u6211] \u641c\u7d22\u5931\u8d25: ${term.keyword} - ${error.message}`)
        }
    }
    
    throw new Error('\u65e0\u6cd5\u83b7\u53d6\u97f3\u9891\u94fe\u63a5')
}

async function fetchKwAudio(keyword, br, checkInfo = null) {
    const data = await sendRequest('https://oiapi.net/api/Kuwo', {
        msg: keyword,
        n: 1,
        br: br
    })
    
    if (data.data?.url) {
        if (checkInfo && !checkKwMatch(data, checkInfo)) {
            throw new Error('\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d')
        }
        return data.data.url
    }
    
    if (data.message) {
        const match = data.message.match(/\u97f3\u4e50\u94fe\u63a5\uff1a(\S+)/)
        if (match) {
            if (checkInfo) {
                const songInfo = parseKwFromMessage(data.message)
                if (songInfo && !checkKwMatch(songInfo, checkInfo)) {
                    throw new Error('\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d')
                }
            }
            return match[1]
        }
    }
    
    throw new Error('\u672a\u627e\u5230\u94fe\u63a5')
}

function checkKwMatch(apiData, musicInfo) {
    const apiTitle = (apiData.song || apiData.data?.song || '').toLowerCase()
    const apiArtist = (apiData.singer || apiData.data?.singer || '').toLowerCase()
    const apiAlbum = (apiData.album || apiData.data?.album || '').toLowerCase()
    
    const songName = (musicInfo.name || '').toLowerCase()
    const singer = (musicInfo.singer || '').toLowerCase()
    const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
    
    if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) {
        return false
    }
    
    if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) {
        return false
    }
    
    if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) {
        return false
    }
    
    return true
}

function parseKwFromMessage(message) {
    if (!message) return null
    
    const lines = message.split('\n')
    const result = {}
    
    for (const line of lines) {
        if (line.includes('\u6b4c\u540d\uff1a')) {
            result.song = line.replace('\u6b4c\u540d\uff1a', '').trim()
        } else if (line.includes('\u6b4c\u624b\uff1a')) {
            result.singer = line.replace('\u6b4c\u624b\uff1a', '').trim()
        } else if (line.includes('\u4e13\u8f91\uff1a')) {
            result.album = line.replace('\u4e13\u8f91\uff1a', '').trim()
        }
    }
    
    return result.song ? result : null
}

async function getMgMusicUrl(musicInfo) {
    if (!musicInfo.name) throw new Error('\u9700\u8981\u6b4c\u66f2\u540d\u79f0')
    
    const cacheKey = `mg_${musicInfo.name}_${musicInfo.albumName || ''}_${musicInfo.singer || ''}`
    if (cache.has(cacheKey)) {
        const cached = cache.get(cacheKey)
        if (Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.url
        }
    }
    
    const searchPriority = getSearchPriority(musicInfo)
    
    for (const term of searchPriority) {
        try {
            console.log(`[\u6eaf\u97f3\u97f3\u6e90-\u54aa\u5495] \u5c1d\u8bd5\u641c\u7d22: ${term.keyword} (\u4e25\u683c: ${term.strict})`)
            const data = await sendRequest('https://api.xcvts.cn/api/music/migu', {
                gm: term.keyword,
                n: 1,
                num: 1,
                type: 'json'
            })
            
            if (data.code === 200 && data.music_url) {
                if (term.strict && !checkMgMatch(data, musicInfo)) {
                    console.log(`[\u6eaf\u97f3\u97f3\u6e90-\u54aa\u5495] \u4fe1\u606f\u4e0d\u5339\u914d: ${data.title} vs ${musicInfo.name}`)
                    throw new Error('\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d')
                }
                
                cache.set(cacheKey, { url: data.music_url, timestamp: Date.now() })
                return data.music_url
            }
        } catch (error) {
            console.log(`[\u6eaf\u97f3\u97f3\u6e90-\u54aa\u5495] \u641c\u7d22\u5931\u8d25: ${term.keyword} - ${error.message}`)
        }
    }
    
    throw new Error('\u672a\u627e\u5230\u54aa\u5495\u97f3\u4e50\u94fe\u63a5')
}

function checkMgMatch(apiData, musicInfo) {
    const apiTitle = (apiData.title || '').toLowerCase()
    const apiArtist = (apiData.artist || '').toLowerCase()
    const apiAlbum = (apiData.album || '').toLowerCase()
    
    const songName = (musicInfo.name || '').toLowerCase()
    const singer = (musicInfo.singer || '').toLowerCase()
    const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
    
    if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) {
        return false
    }
    
    if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) {
        return false
    }
    
    if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) {
        return false
    }
    
    return true
}

async function handleSearch(source, info) {
    if (!info?.keyword) throw new Error('\u9700\u8981\u641c\u7d22\u5173\u952e\u8bcd')
    
    const keyword = info.keyword.trim()
    const page = info.page || 1
    const limit = Math.min(info.limit || 20, 30)
    
    switch (source) {
        case 'kw':
            return await searchKwMusic(keyword, page, limit)
        case 'mg':
            return await searchMgMusic(keyword, page, limit)
        default:
            throw new Error('\u8be5\u5e73\u53f0\u4e0d\u652f\u6301\u641c\u7d22')
    }
}

async function searchKwMusic(keyword, page, limit) {
    const results = []
    const maxPages = Math.ceil(limit / 5)
    
    for (let i = page; i <= maxPages && results.length < limit; i++) {
        try {
            const data = await sendRequest('https://oiapi.net/api/Kuwo', {
                msg: keyword,
                n: i
            })
            
            const song = parseKwSong(data)
            if (song) {
                results.push(song)
            }
        } catch {}
    }
    
    if (results.length === 0) throw new Error('\u672a\u627e\u5230\u76f8\u5173\u6b4c\u66f2')
    return results
}

async function searchMgMusic(keyword, page, limit) {
    const results = []
    
    for (let i = page; i <= page + 2 && results.length < limit; i++) {
        try {
            const data = await sendRequest('https://api.xcvts.cn/api/music/migu', {
                gm: keyword,
                n: i,
                num: 1,
                type: 'json'
            })
            
            if (data.code === 200) {
                results.push({
                    name: data.title || keyword,
                    singer: data.artist || '',
                    albumName: data.album || '',
                    id: `mg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
                    source: 'mg',
                    interval: data.duration || '00:00'
                })
            }
        } catch {}
    }
    
    if (results.length === 0) throw new Error('\u672a\u627e\u5230\u76f8\u5173\u6b4c\u66f2')
    return results
}

function getSearchPriority(musicInfo) {
    const priority = []
    
    
    if (musicInfo.albumName || musicInfo.album) {
        const album = musicInfo.albumName || musicInfo.album
        const keyword = cleanText(musicInfo.name + album)
        if (keyword) {
            priority.push({
                keyword: keyword,
                strict: true,
                type: 'name+album'
            })
        }
    }
    
    
    if (musicInfo.singer) {
        const keyword = cleanText(musicInfo.name + musicInfo.singer)
        if (keyword) {
            priority.push({
                keyword: keyword,
                strict: true,
                type: 'name+singer'
            })
        }
    }
    
    
    const keyword = cleanText(musicInfo.name)
    if (keyword) {
        priority.push({
            keyword: keyword,
            strict: false,
            type: 'name'
        })
    }
    
    return priority
}

function parseKwSong(data) {
    const songInfo = data.data || data
    if (!songInfo?.song) {
        if (data.message) {
            const parsed = parseKwFromMessage(data.message)
            if (parsed?.song) {
                songInfo.song = parsed.song
                songInfo.singer = parsed.singer
                songInfo.album = parsed.album
            }
        }
    }
    
    if (!songInfo?.song) return null
    
    const duration = parseInt(songInfo.time) || 0
    const minutes = Math.floor(duration / 60)
    const seconds = duration % 60
    
    return {
        name: songInfo.song,
        singer: songInfo.singer || '',
        albumName: songInfo.album || '',
        id: songInfo.rid || `kw_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        source: 'kw',
        interval: `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`,
        meta: {
            picture: songInfo.picture || ''
        }
    }
}

function sendRequest(baseUrl, params = {}) {
    return new Promise((resolve, reject) => {
        const query = Object.keys(params)
            .map(k => `${k}=${encodeURIComponent(params[k])}`)
            .join('&')
        const url = `${baseUrl}${query ? '?' + query : ''}`
        
        request(url, {
            method: 'GET',
            timeout: 8000
        }, (err, resp) => {
            if (err) {
                reject(new Error(`\u8bf7\u6c42\u5931\u8d25: ${err.message}`))
                return
            }
            
            try {
                const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body
                resolve(data)
            } catch (e) {
                reject(new Error('\u54cd\u5e94\u683c\u5f0f\u9519\u8bef'))
            }
        })
    })
}

function cleanText(text) {
    if (!text) return ''
    return text
        .replace(/\(\s*Live\s*\)/gi, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/\s+/g, '')
        .replace(/[^\w\u4e00-\u9fa5]/g, '')
        .trim()
}

on(EVENT_NAMES.showConfigView, () => {
    const view = {
        title: '\u6eaf\u97f3\u97f3\u6e90\u914d\u7f6e',
        width: 450,
        height: 200,
        config: [{
            key: 'qq_api_key',
            type: 'input',
            title: 'QQ\u97f3\u4e50API Key',
            placeholder: '\u8f93\u5165oiapi\u5bc6\u94a5',
            value: QQ_API_KEY,
            description: '\u7528\u4e8e\u83b7\u53d6QQ\u97f3\u4e50\u7684\u9ad8\u54c1\u8d28\u97f3\u6e90'
        }],
        onSave: (config) => {
            QQ_API_KEY = config.qq_api_key.trim()
            return {
                result: true,
                message: QQ_API_KEY ? '\u5bc6\u94a5\u5df2\u4fdd\u5b58' : '\u5bc6\u94a5\u5df2\u6e05\u7a7a'
            }
        }
    }
    
    send(EVENT_NAMES.showConfigView, view)
})

const registeredSources = {
    tx: {
        name: 'QQ\u97f3\u4e50',
        type: 'music',
        actions: ['musicUrl'],
        qualitys: Object.keys(QQ_QUALITY_MAP),
        features: ['idOnly'],
        defaultQuality: '128k'
    },
    wy: {
        name: '\u7f51\u6613\u4e91\u97f3\u4e50',
        type: 'music',
        actions: ['musicUrl'],
        qualitys: ['128k', '320k', 'flac']
    },
    kw: {
        name: '\u9177\u6211\u97f3\u4e50',
        type: 'music',
        actions: ['musicUrl', 'search'],
        qualitys: ['128k', '320k', 'flac'],
        supportSearchSuggestions: true
    },
    mg: {
        name: '\u54aa\u5495\u97f3\u4e50',
        type: 'music',
        actions: ['musicUrl', 'search'],
        qualitys: ['128k', '320k'],
        supportSearchSuggestions: false
    }
}

send(EVENT_NAMES.inited, {
    openDevTools: false,
    sources: registeredSources
})

console.log('[\u6eaf\u97f3\u97f3\u6e90] v1 \u5df2\u52a0\u8f7d - \u652f\u6301QQ\u3001\u7f51\u6613\u3001\u9177\u6211\u3001\u54aa\u5495\u97f3\u4e50')
});

__register('jiexiang', function(__lx) {

const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = __lx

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
  ? '{"tx":["128k","320k","flac","flac24bit","hires","atmos","atmos_plus","master"],"wy":["128k","320k","flac","flac24bit","hires","atmos","master"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
  : HAS_TX_COOKIE
    ? '{"tx":["128k","320k","flac","flac24bit","hires","atmos","atmos_plus","master"],"wy":["128k","320k","flac"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
    : HAS_WY_COOKIE
      ? '{"tx":["128k","320k","flac"],"wy":["128k","320k","flac","flac24bit","hires","atmos","master"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
      : '{"tx":["128k","320k","flac"],"wy":["128k","320k","flac"],"kw":["128k","192k","320k","flac","flac24bit"],"kg":["128k","320k","flac","hires","atmos","master"],"mg":["128k","320k","flac"]}'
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
const HELLO_WORLD_API_URL = 'https://88.lx\u006dusic.xn--fiqs8s';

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

const KW_STREAM_LEVEL_MAP = {
  '128k': '128k',
  '192k': '128k',
  '320k': '320k',
  flac: 'flac',
  flac24bit: 'flac',
  hires: 'hires',
  atmos: 'atmos',
  atmos_plus: 'atmos_plus',
  master: 'master',
}

const FISH_DOMAIN = 'music.gdstudio.xyz'
const FISH_VERSION = '20260510'

const fishSign = async (secret) => {
  const timeRes = await httpFetch('https://' + FISH_DOMAIN + '/time', { method: 'GET', timeout: 10000 })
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
    timeout: 15000,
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
      method: 'POST', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
      method: 'POST', timeout: 8000,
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

const getYgkingTx = async (songId, quality, musicInfo) => {
  const mid = musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songId
  if (!mid) throw new Error('ygking: \u7f3a\u5c11 mid')
  const qMap = { '128k':'128','192k':'320','320k':'320','flac':'flac','flac24bit':'hires','hires':'hires','master':'master','atmos':'master','atmos_plus':'master' }
  const q = qMap[quality] || '320'
  const url = `https://api.ygking.cn/api/song/url?mid=${encodeURIComponent(mid)}&quality=${q}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 0 && d?.data?.[mid]) {
    return d.data[mid]
  }
  throw new Error('ygking \u5931\u8d25')
}

const getCanxiang = async (songId, quality, musicInfo) => {
  const id = musicInfo?.songId || musicInfo?.id || songId
  const name = musicInfo?.songName || musicInfo?.name || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128k','192k':'320k','320k':'320k','flac':'flac','flac24bit':'hires','hires':'hires','master':'jymaster','atmos':'jymaster','atmos_plus':'jymaster' }
  const type = qMap[quality] || '320k'
  const token = 'canxiang_token_2026'
  let params = { token, type }
  if (id) params.id = String(id)
  else if (name) { params.msg = name + (singer ? ' ' + singer : ''); params.n = 1 }
  else throw new Error('\u6b8b\u50cf: \u7f3a\u5c11 id \u6216\u6b4c\u540d')
  const query = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&')
  const url = `https://api.canxiang.cn/api/wyymusic?${query}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.url) {
    return d.data.url
  }
  throw new Error('\u6b8b\u50cf \u5931\u8d25')
}

const getXinghai = async (platform, songId, quality, musicInfo) => {
  const sourceMap = { kw: 'kw', kg: 'kg', mg: 'migu' }
  const source = sourceMap[platform]
  if (!source) throw new Error('\u661f\u6d77\u805a\u5408: \u4e0d\u652f\u6301\u5e73\u53f0 ' + platform)
  const id = platform === 'kg' ? (musicInfo?.hash || songId) : (musicInfo?.songmid || musicInfo?.rid || songId)
  if (!id) throw new Error('\u661f\u6d77\u805a\u5408: \u7f3a\u5c11 id')
  const name = musicInfo?.name || musicInfo?.songName || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'flac','flac24bit':'hires','hires':'hires','master':'flac','atmos':'flac','atmos_plus':'flac' }
  const qualityParam = qMap[quality] || '320kmp3'
  const url = `https://api.xinghai.com/lx/api/?source=${source}&name=${encodeURIComponent(name + ' ' + singer)}&songmid=${encodeURIComponent(id)}&quality=${qualityParam}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  throw new Error('\u661f\u6d77\u805a\u5408 \u5931\u8d25')
}
const getXinghaiKw = (songId, quality, musicInfo) => getXinghai('kw', songId, quality, musicInfo)
const getXinghaiKg = (songId, quality, musicInfo) => getXinghai('kg', songId, quality, musicInfo)
const getXinghaiMg = (songId, quality, musicInfo) => getXinghai('mg', songId, quality, musicInfo)

const getYunmgeKw = async (songId, quality, musicInfo) => {
  const id = musicInfo?.rid || musicInfo?.songmid || songId
  if (!id) throw new Error('yunmge: \u7f3a\u5c11 id')
  const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 }
  const wantBr = brMap[quality] || 320
  const url = `https://api.yunmge.com/kuwo?key=yunmge_key&token=yunmge_token&id=${encodeURIComponent(id)}`
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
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
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  if (typeof d === 'string' && d.startsWith('http')) return d
  throw new Error('\u5ff5\u5fc3 \u5931\u8d25')
}

const TX_BACKENDS = [

  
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
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=qq&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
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
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=qq&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: '\u6eaf\u97f3QQ',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '7', '320k': '5', flac: '4', flac24bit: '1', hires: '1', atmos: '1', master: '1' }
      const br = brMap[quality] || '7'
      const res = await httpFetch('https://oiapi.net/api/QQ_Music?key=oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575&type=json&br=' + br + '&n=1&mid=' + songmid, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']])
      if (url) return url
      throw new Error('\u6eaf\u97f3QQ: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'xcvts',
    fetch: async (songmid, quality) => {
      const apiKeys = ['78993344b9bf1105655599009cdba3d2', 'ce778eb0d1858edfb4b2071a115f1edf']
      const qualityMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const q = qualityMap[quality] || 'standard'
      const errors = []
      for (const key of apiKeys) {
        try {
          const res = await httpFetch('https://api.xcvts.cn/api/music/qq?apiKey=' + key + '&mid=' + songmid + '&type=' + q, {
            method: 'GET', timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          })
          const d = res.body
          const url = extractUrl(d, [['data', 'music'], ['data', 'url'], ['url']])
          if (url) return url
        } catch (e) { errors.push(e.message) }
      }
      throw new Error('xcvts: ' + errors.join(' | '))
    },
  },

  
  {
    name: 'vkeys',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://api.vkeys.cn/v2/music/tencent/geturl?mid=' + songmid + '&quality=' + q, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('vkeys: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'vkeys\u65e7\u7248',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys\u65e7\u7248 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://api.vkeys.cn/music/tencent/song/link?mid=' + songmid + '&quality=' + q, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'url'], ['url']])
      if (url) return url
      throw new Error('vkeys\u65e7\u7248: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u67f3\u4e91API',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'master', hires: 'atmos', atmos: 'atmos', atmos_plus: 'atmos', master: 'master' }
      const q = qualityMap[quality] || '128k'
      
      let card = ''
      try {
        const cardRes = await httpFetch('https://github.com/CharlesPikachu/musicdl/releases/download/keys/baimusic.txt', { method: 'GET', timeout: 5000 })
        card = String(cardRes.body || '').trim()
      } catch (e) {}
      const res = await httpFetch('https://api.liuyunidc.cn/baimusic/musicurl.php?source=tx&musicId=' + songmid + '&quality=' + q + (card ? '&card=' + encodeURIComponent(card) : ''), {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', Referer: 'http://api.liuyunidc.cn/baimusic/' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u67f3\u4e91API: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '317ak',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7', hires: '9', atmos: '10', atmos_plus: '10', master: '10' }
      const br = brMap[quality] || '5'
      const res = await httpFetch('https://api.317ak.cn/api/yinyue/qqyinyue?ckey=ZK76QJCIH5PPICJOOXUH&i=' + songmid + '&br=' + br + '&type=json&lrc=1', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('317ak: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'nki',
    fetch: async (songmid, quality) => {
      if (quality !== 'flac') throw new Error('nki\u4ec5\u652f\u6301flac')
      const apiKeys = ['28fece925439b052792a97989c870ced3803a71c6b534f71e5a5338b2d31ef8', 'c4c4f5fc36bad4cacb98839e14fea40277b35ea2eb1babdad7bbde128400f3b1']
      const errors = []
      for (const key of apiKeys) {
        try {
          const res = await httpFetch('https://api.nki.pw/API/music_open_api.php?mid=' + songmid + '&apikey=' + key, {
            method: 'GET', timeout: 10000,
            headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          })
          const d = res.body
          const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])
          if (url) return url
        } catch (e) { errors.push(e.message) }
      }
      throw new Error('nki: ' + errors.join(' | '))
    },
  },

  
  {
    name: 'tang',
    fetch: async (songmid, quality) => {
      if (quality !== 'flac') throw new Error('tang\u4ec5\u652f\u6301flac')
      const res = await httpFetch('https://tang.api.s01s.cn/music_open_api.php?mid=' + songmid, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['song_play_url_sq'], ['song_play_url_pq'], ['song_play_url_hq'], ['song_play_url'], ['song_play_url_standard']])
      if (url) return url
      throw new Error('tang: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u7389\u5b81\u7199',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '\u6807\u51c6', '320k': 'HQ', flac: 'SQ', flac24bit: '\u6bcd\u5e26', hires: '\u6bcd\u5e26', atmos: '\u6bcd\u5e26', master: '\u6bcd\u5e26' }
      const q = qualityMap[quality] || '\u6807\u51c6'
      const res = await httpFetch('https://api-v2.yuafeng.cn/API/qqmusic.php?type=' + encodeURIComponent(q) + '&mid=' + songmid + '&apikey=3ff23523e47465224a3f48579acf41f241540ce04b6cc0b94164f37a5b6299d5', {
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('\u6536\u96c6\u805a\u5408: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'lx\u006dusic88',
    fetch: async (songmid, quality) => {
      try {
        const res = await httpFetch('https://88.lx\u006dusic.xn--fiqs8s/lx\u006dusicv4/url/tx/' + songmid + '/' + quality, {
          method: 'GET', timeout: 8000,
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'x-request-key': 'lx\u006dusic' },
        })
        const d = res.body
        if (d && (d.code === 0 || d.code === 200) && d.data) return d.data
        if (d && d.url) return d.url
      } catch (e) {}
      
      const res = await httpFetch('https://88.lx\u006dusic.xn--fiqs8s/lx\u006dusicv3/url/tx/' + songmid + '/' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data) return d.data
      throw new Error('lx\u006dusic88: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://175.27.166.236/kgqq1/qq.php?type=mp3&id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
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
      const res = await httpFetch('https://music.nxinxz.com/kgqq/tx.php?id=' + songmid + '&level=' + quality + '&type=mp3', {
        method: 'GET', timeout: 8000,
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
      const res = await httpFetch('https://api.yaohud.cn/api/music/qq_plus?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u5996\u72d0: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '740', flac24bit: '999', hires: '999' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=qq&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'ChKsZ',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.chksz.top/api', {
        method: 'POST', timeout: 8000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'qq', songmid, quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('ChKsZ: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: 'Huibq',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://lx\u006dusicapi.onrender.com/url/tx/' + songmid + '/' + quality, {
        method: 'GET', timeout: 10000,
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
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/tx', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br: br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u6c7d\u6c34VIP',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const level = levelMap[quality] || 'standard'
      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {
        method: 'GET', timeout: 10000,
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
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=tx&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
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

  
  { name: 'QQ\u8d8a\u6743', fetch: getQQExploit },

  
  { name: 'ygking QQ', fetch: getYgkingTx },
]

const WY_BACKENDS = [

  
  { name: 'ikun\u7f51\u6613\u4e91', fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash ?? songmid
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 10000,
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
        method: 'POST', timeout: 10000,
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
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 8000,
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
        method: 'POST', timeout: 10000,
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
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=netease&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('http://175.27.166.236/wy1/wy.php?type=mp3&id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u5996\u72d0',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/wyvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u5996\u72d0: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'lx\u006dusic88',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch('https://88.lx\u006dusic.xn--fiqs8s/lx\u006dusicv4/url/wy/' + songmid + '/' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'x-request-key': 'lx\u006dusic' },
      })
      const d = res.body
      if (d && (d.code === 0 || d.code === 200)) {
        if (d.data) return d.data
        if (d.url) return d.url
      }
      throw new Error('lx\u006dusic88: \u65e0\u6570\u636e')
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
        method: 'GET', timeout: 10000,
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
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/wy', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u6c7d\u6c34VIP',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' }
      const level = levelMap[quality] || 'standard'
      const res = await httpFetch('https://api.vsaa.cn/api/music.qishui.vip?act=song&id=' + songmid + '&quality=' + level, {
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 10000,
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

  
  { name: '\u6b8b\u50cf WY', fetch: async (songmid, quality) => {
      const info = { songId: songmid, songName: '', singer: '' }
      return getCanxiang(songmid, quality, info)
    }
  },
]

const KW_BACKENDS = [

  
  
  {
    name: '\u9177\u6211\u6d41\u5a92\u4f53',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KW_STREAM_LEVEL_MAP[quality] || 'master'
      const songIdTmp = musicInfo?.songmid || musicInfo?.id || musicInfo?.hash || musicInfo?.songId || musicInfo?.musicId || songmid
      if (!songIdTmp) throw new Error('\u9177\u6211\u6d41\u5a92\u4f53: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const songId = String(songIdTmp).trim()
      
      return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(songId) + '&level=' + level + '&stream=1'
    },
  },

  
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality, musicInfo) => {
      const name = musicInfo?.name || ''
      const singer = musicInfo?.singer || ''
      const interval = musicInfo?.interval || ''
      const albumName = musicInfo?.albumName || musicInfo?.album || ''
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kw&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: '\u661f\u6d77\u5907\u540e\u7aef',
    fetch: async (songmid, quality, musicInfo) => {
      const name = musicInfo?.name || ''
      const singer = musicInfo?.singer || ''
      const interval = musicInfo?.interval || ''
      const albumName = musicInfo?.albumName || musicInfo?.album || ''
      const res = await httpFetch('https://zrcdy.dpdns.org/lx/api/api.php?source=kw&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: '\u7b12\u9b3c\u9b3c',
    fetch: async (songmid, quality) => {
      const level = KW_LEVEL_MAP[quality] || '128k'
      const res = await httpFetch('https://api.cenguigui.cn/api/kuwo/music_v1.php?id=' + songmid + '&type=song&format=json&level=' + level, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['data', 'url'], ['url']])
      if (url) return url
      throw new Error('\u7b12\u9b3c\u9b3c: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/kw', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u5996\u72d0',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/kwvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      const url = extractUrl(d, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('\u5996\u72d0: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('http://175.27.166.236/kgqq1/kw.php?type=mp3&id=' + songmid + '&level=' + level, {
        method: 'GET', timeout: 8000,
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
      const res = await httpFetch('https://music.nxinxz.com/kgqq/kw.php?id=' + songmid + '&level=' + level + '&type=mp3', {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u9177\u6211\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u5b98\u65b9 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      let rid = musicInfo?.rid || ''
      if (!rid && musicInfo?.musicrid) rid = String(musicInfo.musicrid).replace(/^MUSIC_/, '')
      if (!rid) rid = songmid
      
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + rid + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Mobile Safari/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u9177\u6211\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u9177\u6211\u624b\u673a\u7248',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u624b\u673a\u7248 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 10000,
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
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u8f66\u673a\u7248 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch('https://mobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk&type=convert_url_with_sign&br=' + br + '&sig=0&rid=' + songmid, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' },
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      if (d && d.code === 200 && d.data && d.data.surl) return d.data.surl
      throw new Error('\u9177\u6211\u8f66\u673a\u7248: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u8046\u6f9c',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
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
      const res = await httpFetch(HYW_API_BASE + '/api/music/url?source=kw&songId=' + songmid + '&quality=' + quality + '&key=' + HYW_CARD_KEY, {
        method: 'GET', timeout: 10000,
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
    name: '\u6eaf\u97f3\u9177\u6211',
    fetch: async (songmid, quality, musicInfo) => {
      const brMap = { '128k': '7', '192k': '5', '320k': '5', flac: '1', flac24bit: '1' }
      const br = brMap[quality] || '7'
      const name = musicInfo?.name || ''
      const singer = musicInfo?.singer || ''
      const keyword = name + (singer ? ' ' + singer : '')
      if (!keyword) throw new Error('\u6eaf\u97f3\u9177\u6211: \u7f3a\u5c11\u6b4c\u66f2\u540d')
      const res = await httpFetch('https://oiapi.net/api/Kuwo?msg=' + encodeURIComponent(keyword) + '&n=1&br=' + br, {
        method: 'GET', timeout: 10000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      if (d && d.url) return d.url
      throw new Error('\u6eaf\u97f3\u9177\u6211: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'HelloWorld',
    fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.rid || musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!songId) throw new Error('HelloWorld: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const requestPath = '/lx\u006dusicv4/url/kw/' + songId + '/' + quality
      const sign = helloWorldSign(requestPath)
      const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign
      const res = await httpFetch(url, {
        method: 'GET', timeout: 10000,
        headers: {
          'accept': 'application/json',
          'x-request-key': HELLO_WORLD_API_KEY,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      })
      const d = res.body
      if (d && (d.code === 0 || d.code === 200)) {
        const musicUrl = d.data || d.url
        if (musicUrl) return musicUrl
      }
      throw new Error('HelloWorld: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  { name: 'yunmge\u9177\u6211', fetch: getYunmgeKw },

  
  { name: '\u661f\u6d77\u9177\u6211', fetch: getXinghaiKw },
]

const KG_BACKENDS = [

  
  {
    name: '\u957f\u9752\u6d77\u68e0',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 10000,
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
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752SVIP\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || songmid
      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php?type=mp3&id=' + hash + '&level=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      throw new Error('\u957f\u9752\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u957f\u9752POST',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || songmid
      const res = await httpFetch('http://175.27.166.236/kgqq1/kg.php', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ source: 'kg', id: hash, level: level }),
      })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith('http://') || d.startsWith('https://'))) return d
      if (d && d.url) return d.url
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u957f\u9752POST: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const albumId = musicInfo?.albumId || ''
      const mainHash = hash
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=kg&quality=' + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + mainHash + '&hash=' + hash, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/kg', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'HelloWorld',
    fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!songId) throw new Error('HelloWorld: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const requestPath = '/lx\u006dusicv4/url/kg/' + songId + '/' + quality
      const sign = helloWorldSign(requestPath)
      const url = HELLO_WORLD_API_URL + requestPath + '?sign=' + sign
      const res = await httpFetch(url, {
        method: 'GET', timeout: 10000,
        headers: {
          'accept': 'application/json',
          'x-request-key': HELLO_WORLD_API_KEY,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      })
      const d = res.body
      if (d && (d.code === 0 || d.code === 200)) {
        const musicUrl = d.data || d.url
        if (musicUrl) return musicUrl
      }
      throw new Error('HelloWorld: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: '\u5996\u72d0',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.yaohud.cn/api/music/kgvip?id=' + songmid + '&level=' + quality, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
        method: 'POST', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
    name: '\u8046\u6f9c',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://source.shiqianjiang.cn/api/music/url?source=kg&songId=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.url) return d.url
      throw new Error('GDStudio: \u65e0\u6570\u636e')
    },
  },

  
  { name: '\u661f\u6d77\u9177\u72d7', fetch: getXinghaiKg },

  
  { name: '\u5ff5\u5fc3\u9177\u72d7', fetch: getNianxinKg },
]

const MG_BACKENDS = [

  
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://yy.zddyr.top/lx/api/?source=migu&songmid=' + songmid + '&quality=' + quality, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u5907\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },

  
  {
    name: '\u805a\u5408API',
    fetch: async (songmid, quality) => {
      const res = await httpFetch('https://api.music.lerd.dpdns.org/mg', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ musicInfo: { songmid }, type: quality }),
      })
      const d = res.body
      if (d && d.code === 200 && d.data && d.data.url) return d.data.url
      throw new Error('\u805a\u5408API: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: 'GDStudio',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128', '320k': '320', flac: '1000' }
      const br = brMap[quality] || '128'
      const res = await httpFetch('https://music-api.gdstudio.xyz/api.php?types=url&source=migu&id=' + songmid + '&br=' + br, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
    name: '\u661f\u6d77\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://api.xinghai-backend.cn/migu?id=' + encodeURIComponent(String(songmid)) + '&quality=' + level, {
        method: 'GET', timeout: 8000,
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
      })
      const d = res.body
      if (d && d.code === 200 && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('\u661f\u6d77\u540e\u7aef: \u65e0\u6570\u636e')
    },
  },

  
  {
    name: '\u957f\u9752\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch('https://music.haitangw.cc/musicapi/mg.php?type=mp3&id=' + encodeURIComponent(String(songmid)) + '&level=' + level, {
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 8000,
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
        method: 'GET', timeout: 10000,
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
        method: 'GET', timeout: 10000,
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

  
  { name: '\u661f\u6d77\u54aa\u5495', fetch: getXinghaiMg },
]

const CONCURRENCY = 4 
const isPlayableUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()) 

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

  
  if (source === 'kw') {
    const highQuality = ['atmos', 'atmos_plus', 'master']
    if (highQuality.includes(quality)) {
      backends = [backends[0]]
    } else {
      backends = backends.filter((_, i) => i !== 0)
    }
  }

  const errors = []
  const B = backends.length

  
  
  
  const raceWindow = (indices) => new Promise((resolve) => {
    const outcomes = {} 
    const decide = () => {
      for (const i of indices) {
        if (!(i in outcomes)) return        
        if (outcomes[i]) {                   
          console.log('[' + source + '] ' + backends[i].name + ' \u6210\u529f')
          resolve(outcomes[i])
          return
        }
        
      }
      resolve(null) 
    }
    indices.forEach((i) => {
      backends[i].fetch(songId, quality, musicInfo).then(
        (url) => {
          const u = isPlayableUrl(url) ? url : null
          if (!u) { errors.push(backends[i].name + ': \u8fd4\u56de\u975e\u76f4\u94fe'); console.log('[' + source + '] ' + backends[i].name + ' \u8fd4\u56de\u975e\u76f4\u94fe') }
          outcomes[i] = u
          decide()
        },
        (e) => {
          const msg = e && e.message ? e.message : String(e)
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
    const win = await raceWindow(indices) 
    if (win) return win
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

});

__register('xinglan', function(__lx) {

const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = __lx

const _u = (str) => str.split('').map(c => String.fromCharCode(c.charCodeAt(0) + 5)).join('');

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

const MUSIC_QUALITY = {
  tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
  wy: HAS_WY_COOKIE
    ? ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master']
    : ['128k', '320k', 'flac'],
  kw: ['128k', '192k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '320k', 'flac', 'hires', 'atmos', 'master'],
  mg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
  qs: ['128k', '320k', 'flac', 'spatial', 'hires'],
}

const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

const isBufferLike = (obj) => obj && typeof obj === 'object' && (
  (typeof Buffer !== 'undefined' && typeof Buffer.isBuffer === 'function' && Buffer.isBuffer(obj)) ||
  (typeof obj.constructor === 'function' && obj.constructor.name === 'Buffer')
)

const parseBody = (body) => {
  if (body == null) return body
  const tryJson = (str) => {
    if (typeof str !== 'string') return str
    const trimmed = str.trim()
    if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
      try { return JSON.parse(trimmed) } catch (e) {}
    }
    return str
  }
  if (typeof body === 'string') return tryJson(body)
  if (isBufferLike(body)) {
    try {
      const text = __lx?.utils?.buffer?.bufToString
        ? __lx.utils.buffer.bufToString(body, 'utf-8')
        : (typeof Buffer !== 'undefined' ? Buffer.from(body).toString('utf-8') : String(body))
      return tryJson(text)
    } catch (e) {
      return body
    }
  }
  return body
}

const normalizeOptions = (options) => {
  const opts = { ...options }
  if (opts.body != null && typeof opts.body === 'object' && !isBufferLike(opts.body)) {
    opts.body = JSON.stringify(opts.body)
    opts.headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  }
  return opts
}

const httpFetch = (url, options = { method: 'GET' }) => new Promise((resolve, reject) => {
  const timeout = options.timeout || 15000
  let settled = false
  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    reject(new Error('\u8bf7\u6c42\u8d85\u65f6 ' + timeout + 'ms'))
  }, timeout)
  request(url, { ...normalizeOptions(options), timeout }, (err, resp) => {
    if (settled) return
    settled = true
    clearTimeout(timer)
    if (err) return reject(err)
    resolve({ body: parseBody(resp.body), statusCode: resp.statusCode, headers: resp.headers || {} })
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
  const candidates = []
  for (const path of paths) {
    let val = obj
    for (const key of path) {
      if (val == null) { val = undefined; break }
      val = val[key]
    }
    if (Array.isArray(val)) candidates.push(...val)
    else if (val != null) candidates.push(val)
  }
  for (const val of candidates) {
    if (typeof val !== 'string') continue
    if (val.startsWith('http://') || val.startsWith('https://')) return val
    if (val.startsWith('//')) return 'https:' + val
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
    '128k': 'standard', '192k': 'standard', '320k': 'exhigh',
    'flac': 'lossless', 'flac24bit': 'lossless', 'hires': 'lossless',
    'atmos': 'lossless', 'atmos_plus': 'lossless', 'master': 'lossless',
  }
  return map[quality] || 'standard'
}

const sha256 = (function () {
  const HEX_CHARS = '0123456789abcdef'.split('');
  function Sha256() {
    this.blocks = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
    this.h0 = 0x6a09e667; this.h1 = 0xbb67ae85; this.h2 = 0x3c6ef372; this.h3 = 0xa54ff53a;
    this.h4 = 0x510e527f; this.h5 = 0x9b05688c; this.h6 = 0x1f83d9ab; this.h7 = 0x5be0cd19;
    this.block = this.start = this.bytes = this.hBytes = 0;
    this.finalized = this.hashed = false; this.first = true;
  }
  Sha256.prototype.update = function (message) {
    if (this.finalized) return;
    const notString = typeof message !== 'string';
    const blocks = this.blocks;
    for (let i = 0; i < message.length; i++) {
      if (this.hashed) {
        this.hashed = false; blocks[0] = this.block;
        blocks[16] = blocks[1] = blocks[2] = blocks[3] = blocks[4] = blocks[5] = blocks[6] = blocks[7] = blocks[8] = blocks[9] = blocks[10] = blocks[11] = blocks[12] = blocks[13] = blocks[14] = blocks[15] = 0;
      }
      const code = notString ? message[i] : message.charCodeAt(i);
      blocks[this.start >> 2] |= code << (24 - (this.start % 4) * 8);
      this.start++;
      if (this.start === 64) {
        this.block = blocks[16]; this.start = 0; this.hash(); this.hashed = true;
      }
    }
    this.bytes += message.length;
    if (this.bytes > 4294967295) { this.hBytes += this.bytes / 4294967296 << 0; this.bytes = this.bytes % 4294967296; }
    return this;
  };
  Sha256.prototype.finalize = function () {
    if (this.finalized) return;
    this.finalized = true;
    const blocks = this.blocks;
    let i = this.start;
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
  Sha256.prototype.hash = function () {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let a = this.h0, b = this.h1, c = this.h2, d = this.h3, e = this.h4, f = this.h5, g = this.h6, h = this.h7;
    const blocks = this.blocks;
    for (let j = 0; j < 64; j++) {
      if (j >= 16) {
        const w0 = blocks[j - 15], w1 = blocks[j - 2];
        const s0 = ((w0 >>> 7) | (w0 << 25)) ^ ((w0 >>> 18) | (w0 << 14)) ^ (w0 >>> 3);
        const s1 = ((w1 >>> 17) | (w1 << 15)) ^ ((w1 >>> 19) | (w1 << 13)) ^ (w1 >>> 10);
        blocks[j] = blocks[j - 16] + s0 + blocks[j - 7] + s1;
      }
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = h + S1 + ch + K[j] + (blocks[j] >>> 0);
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = S0 + maj;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    this.h0 = (this.h0 + a) >>> 0; this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0; this.h3 = (this.h3 + d) >>> 0;
    this.h4 = (this.h4 + e) >>> 0; this.h5 = (this.h5 + f) >>> 0;
    this.h6 = (this.h6 + g) >>> 0; this.h7 = (this.h7 + h) >>> 0;
  };
  Sha256.prototype.hex = function () {
    this.finalize();
    const { h0, h1, h2, h3, h4, h5, h6, h7 } = this;
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(x =>
      HEX_CHARS[(x >> 28) & 0x0F] + HEX_CHARS[(x >> 24) & 0x0F] + HEX_CHARS[(x >> 20) & 0x0F] + HEX_CHARS[(x >> 16) & 0x0F] +
      HEX_CHARS[(x >> 12) & 0x0F] + HEX_CHARS[(x >> 8) & 0x0F] + HEX_CHARS[(x >> 4) & 0x0F] + HEX_CHARS[x & 0x0F]
    ).join('');
  };
  return function (message) { return new Sha256().update(message).hex(); };
})();

const HELLO_WORLD_SECRET_KEY = 'JaJ?a7Nwk_Fgj?2o:znAkst';
const HELLO_WORLD_SCRIPT_MD5 = '1888f9865338afe6d5534b35171c61a4';
const HYW_API_BASE = 'https://103.79.184.97'
const HYW_CARD_KEY = '6C1F-53W0-GRKI-EVFG'

const collectMusicInfoParams = (musicInfo, platform) => {
  if (!musicInfo) return {}
  const params = {}
  const songId = musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash
    || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid || ''
  if (songId) params.songId = songId
  if (musicInfo.songmid) params.songmid = musicInfo.songmid
  if (musicInfo.hash) params.hash = musicInfo.hash

  const fields = ['albumAudioId', 'strMediaMid', 'mediaMid', 'copyrightId', 'rid', 'musicId',
    'albumId', 'albumName', 'albumMid', 'songname', 'songName', 'name', 'singer', 'singers', 'artist']
  for (const f of fields) {
    if (musicInfo[f] !== undefined && musicInfo[f] !== null && musicInfo[f] !== '') params[f] = musicInfo[f]
    if (musicInfo.meta && musicInfo.meta[f] !== undefined && musicInfo.meta[f] !== null && musicInfo.meta[f] !== '') params[f] = musicInfo.meta[f]
  }
  params.platform = platform
  params.source = platform
  return params
}

const HYW_QUALITY_MAP = {
  tx: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'flac24bit', atmos: 'flac24bit', atmos_plus: 'flac24bit', master: 'flac24bit' },
  kg: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'flac24bit', atmos: 'flac24bit', atmos_plus: 'flac24bit', master: 'flac24bit' },
  wy: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'flac24bit', atmos: 'flac24bit', master: 'flac24bit' },
  kw: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' },
  mg: { '128k': '128k', '320k': '320k' },
}

const getHYWMusicUrl = async (source, songmid, quality, musicInfo) => {
  const params = collectMusicInfoParams(musicInfo, source)
  if (!params.songId && songmid) params.songId = songmid
  if (quality) {
    const map = HYW_QUALITY_MAP[source]
    params.quality = (map && map[quality]) ? map[quality] : quality
  }
  if (HYW_CARD_KEY) params.key = HYW_CARD_KEY

  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
    .join('&')
  const url = HYW_API_BASE + '/api/music/url' + (query ? '?' + query : '')

  const res = await httpFetch(url, {
    method: 'GET', timeout: 10000,
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
  })
  const d = res.body
  if (!d || typeof d !== 'object') throw new Error('HYWmusic: \u7a7a\u54cd\u5e94')
  if (d.code === 200) {
    if (d.url) return d.url
    if (d.data && d.data.url) return d.data.url
    if (typeof d.data === 'string' && d.data.startsWith('http')) return d.data
  }
  if (d.code === 401 || d.code === 403) throw new Error('HYWmusic: \u9274\u6743\u5931\u8d25')
  if (d.code === 429) throw new Error('HYWmusic: \u8bf7\u6c42\u8fc7\u901f')
  throw new Error('HYWmusic: ' + (d.message || d.msg || ('code=' + d.code)))
}

const extractUinFromCookie = (cookie) => {
  if (!cookie) return '0'
  const match = /(?:^|;\s*)uin=o?(\d+)/.exec(cookie)
  return match ? match[1] : '0'
}

const TX_FILE_CONFIG = {
  '128k': { s: 'M500', e: '.mp3' }, '320k': { s: 'M800', e: '.mp3' },
  flac: { s: 'F000', e: '.flac' }, flac24bit: { s: 'Q000', e: '.flac' },
  hires: { s: 'Q000', e: '.flac' }, atmos: { s: 'Q001', e: '.flac' },
  atmos_plus: { s: 'Q003', e: '.flac' }, master: { s: 'AI00', e: '.flac' },
}
const WY_LEVEL_MAP = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: 'sky', master: 'jymaster' }
const KW_LEVEL_MAP = { '128k': '128k', '192k': '128k', '320k': '320k', flac: 'lossless', flac24bit: 'lossless' }
const KG_LEVEL_MAP = { '128k': 'standard', '192k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: 'atmos', atmos_plus: 'atmos', master: 'clear' }
const KW_STREAM_LEVEL_MAP = { '128k': '128k', '192k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'hires', atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' }

const LUOYUE_TX_QUALITY = {
  '128k': 6,
  '320k': 8,
  flac: 10,
  flac24bit: 10,
  hires: 11,
  atmos: 13,
  atmos_plus: 16,
  master: 14,
}

const CACHE_TTL = 1200000
const CACHE_MAX_ENTRIES = 500
const RATE_LIMIT_MAX = 3
const RATE_LIMIT_WINDOW = 1000
const RATE_LIMIT_MAX_WAIT = 1500
const LOG_DEBUG = false

const DEBUGLog = (...args) => {
  if (LOG_DEBUG) console.log('[\u661f\u6f9c-DEBUG]', ...args)
}

const _u8 = (arr) => {
  const bytes = new Uint8Array(arr.length)
  for (let i = 0; i < arr.length; i++) bytes[i] = arr[i]
  return bytes
}

const _utf8Encode = (str) => {
  const bytes = []
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00)
        i++
      }
    }
    if (code < 0x80) bytes.push(code)
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63))
    else if (code < 0x10000) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
    else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
  }
  return _u8(bytes)
}

const _base64Encode = (bytes) => {
  const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0
    out += b64[b0 >> 2]
    out += b64[((b0 & 3) << 4) | (b1 >> 4)]
    out += i + 1 < bytes.length ? b64[((b1 & 15) << 2) | (b2 >> 6)] : '='
    out += i + 2 < bytes.length ? b64[b2 & 63] : '='
  }
  return out
}

const _base64Decode = (str) => {
  const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const map = {}
  for (let i = 0; i < b64.length; i++) map[b64[i]] = i
  str = str.replace(/=+$/, '')
  const out = []
  let buffer = 0, bits = 0
  for (let i = 0; i < str.length; i++) {
    buffer = (buffer << 6) | map[str[i]]
    bits += 6
    if (bits >= 8) { bits -= 8; out.push((buffer >> bits) & 0xff) }
  }
  return _u8(out)
}

const _hexDecode = (hex) => {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16)
  return out
}

const _sha256 = (bytes) => {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]
  const l = bytes.length
  const bitLen = l * 8
  const padded = new Uint8Array(((l + 8) >> 6 << 6) + 64)
  padded.set(bytes)
  padded[l] = 0x80
  const dv = new DataView(padded.buffer)
  dv.setUint32(padded.length - 4, bitLen >>> 0, false)
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false)
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19
  const w = new Array(64)
  const rotr = (x, n) => (x >>> n) | (x << (32 - n))
  for (let i = 0; i < padded.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false)
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) | 0
      h = g; g = f; f = e; e = (d + temp1) | 0
      d = c; c = b; b = a; a = (temp1 + temp2) | 0
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0
  }
  const toHex = (x) => ('00000000' + (x >>> 0).toString(16)).slice(-8)
  return toHex(h0) + toHex(h1) + toHex(h2) + toHex(h3) + toHex(h4) + toHex(h5) + toHex(h6) + toHex(h7)
}

const _hmacSha256Hex = (key, msg) => {
  const k = key.length > 64 ? _hexDecode(_sha256(key)) : key
  const ipad = new Uint8Array(64)
  const opad = new Uint8Array(64)
  for (let i = 0; i < 64; i++) ipad[i] = 0x36
  for (let i = 0; i < 64; i++) opad[i] = 0x5c
  for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i] }
  const inner = new Uint8Array(ipad.length + msg.length)
  inner.set(ipad); inner.set(msg, ipad.length)
  const outer = new Uint8Array(opad.length + 32)
  outer.set(opad); outer.set(_hexDecode(_sha256(inner)), opad.length)
  return _sha256(outer)
}

const _SBOX = [
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]

const _buildMagicSbox = () => {
  const s = _SBOX.slice()
  const swaps = [[0, 99], [82, 120], [160, 224], [27, 212]]
  for (const [a, b] of swaps) { const t = s[a]; s[a] = s[b]; s[b] = t }
  return s
}

const _REQ_KEY = _u8([0x4b, 0x72, 0x9a, 0xf3, 0x1d, 0x88, 0xc5, 0x07, 0xbe, 0x34, 0x61, 0xaa, 0x09, 0x55, 0xe2, 0x7c])
const _REQ_IV = _u8([0x3f, 0x91, 0x6d, 0x04, 0xba, 0x27, 0xcc, 0x58, 0x14, 0xf9, 0x8b, 0xe0, 0x72, 0x4a, 0xd6, 0x01])
const _RESP_KEY = _u8([0x9c, 0x4e, 0x71, 0xb2, 0xda, 0x38, 0x06, 0xf5, 0x83, 0xcc, 0x1a, 0x47, 0x29, 0xe8, 0x5d, 0xbf])
const _HMAC_KEY = _u8([0x5a, 0x1f, 0x8e, 0x3c, 0xb7, 0x92, 0x64, 0x0d, 0xfa, 0x48, 0x15, 0x7b, 0xe3, 0xc9, 0x2a, 0x86])

const _magicAesEncrypt = (plaintext) => {
  const bytes = _utf8Encode(plaintext)
  const padLen = 16 - (bytes.length % 16)
  const padByte = padLen ^ 90
  const padded = new Uint8Array(bytes.length + padLen)
  padded.set(bytes)
  for (let i = bytes.length; i < padded.length; i++) padded[i] = padByte
  const sbox = _buildMagicSbox()
  const key = _REQ_KEY
  const iv = _REQ_IV.slice()
  const out = new Uint8Array(padded.length)
  for (let i = 0; i < padded.length; i += 16) {
    const block = new Array(16)
    for (let j = 0; j < 16; j++) block[j] = (padded[i + j] & 0xff) ^ iv[j]
    for (let j = 0; j < 16; j++) block[j] = sbox[block[j]]
    for (let j = 0; j < 16; j++) block[j] = block[j] ^ key[j]
    const shifted = new Array(16)
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) shifted[r * 4 + c] = block[r * 4 + ((c + r) % 4)]
    for (let j = 0; j < 16; j++) { out[i + j] = shifted[j]; iv[j] = shifted[j] }
  }
  return _base64Encode(out)
}

const _rc4Decrypt = (b64) => {
  const data = _base64Decode(b64)
  const key = _RESP_KEY
  const s = new Array(256)
  for (let i = 0; i < 256; i++) s[i] = i
  let j = 0
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 0xff
    const t = s[i]; s[i] = s[j]; s[j] = t
  }
  const out = new Uint8Array(data.length)
  let i = 0; j = 0
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff
    j = (j + s[i]) & 0xff
    const t = s[i]; s[i] = s[j]; s[j] = t
    out[k] = data[k] ^ s[(s[i] + s[j]) & 0xff]
  }
  let result = ''
  for (let ci = 0; ci < out.length;) {
    const b = out[ci]
    if (b < 0x80) { result += String.fromCharCode(b); ci++ }
    else if (b >= 0xc0 && b < 0xe0) { result += String.fromCharCode(((b & 31) << 6) | (out[ci + 1] & 63)); ci += 2 }
    else if (b >= 0xe0 && b < 0xf0) { result += String.fromCharCode(((b & 15) << 12) | ((out[ci + 1] & 63) << 6) | (out[ci + 2] & 63)); ci += 3 }
    else { const cp = ((b & 7) << 18) | ((out[ci + 1] & 63) << 12) | ((out[ci + 2] & 63) << 6) | (out[ci + 3] & 63); result += String.fromCharCode(0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 1023)); ci += 4 }
  }
  return result
}

const HTS_API_HOSTS = [
  'https://musicserver.haitangw.cc/v1/',
  'https://qt.haitangw.net/v1/',
]

const HTS_UA = 'Mozilla/5.0 (Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'

const genRequestId = () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let suffix = ''
  for (let i = 0; i < 10; i++) suffix += chars[Math.floor(Math.random() * chars.length)]
  return 'qm-muwat0on-' + suffix
}

const HTS_TX_LEVEL = {
  '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires',
  hires: 'hires', atmos: 'hires', atmos_plus: 'sur', master: 'jymaster',
}

const htsResolveUrl = async (source, rid, level) => {
  const errors = []
  for (const host of HTS_API_HOSTS) {
    try {
      const res = await httpFetch(host + 'music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': HTS_UA,
          'x-request-id': genRequestId(),
        },
        body: { source: source, rid: String(rid), level: level },
      })
      const d = res.body
      if (d && d.data && d.data.url) return d.data.url
      errors.push(host + ' -> ' + ((d && (d.message || d.msg)) || ('HTTP ' + res.statusCode)))
    } catch (e) {
      errors.push(host + ' -> ' + e.message)
    }
  }
  throw new Error(errors.join(' | ') || '\u65e0\u53ef\u7528\u64ad\u653e\u94fe\u63a5')
}

const MG_PATH_DEFAULT = '\u6807\u6e05\u9ad8\u6e05/MP3_128_16_Stero'

const MG_QUALITY_PATH = {
  '128k': { dir: MG_PATH_DEFAULT, ext: '.mp3' },
  '320k': { dir: '\u6807\u6e05\u9ad8\u6e05/MP3_320_16_Stero', ext: '.mp3' },
  flac: { dir: '\u6b4c\u66f2\u4e0b\u8f7d/flac', ext: '.flac' },
  flac24bit: { dir: '\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit', ext: '.flac' },
  hires: { dir: '\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit', ext: '.flac' },
  atmos: { dir: '\u6b4c\u66f2\u4e0b\u8f7d/wav_3d', ext: '.wav' },
  master: { dir: '\u6b4c\u66f2\u4e0b\u8f7d/wav_32bit', ext: '.wav' },
}

const rewriteMiguUrl = (rawUrl, quality) => {
  if (typeof rawUrl !== 'string' || !rawUrl) return rawUrl
  const target = MG_QUALITY_PATH[quality]
  if (!target) return rawUrl
  try {
    let u = decodeURIComponent(rawUrl).split('?')[0]
    const before = u
    u = u.replace(MG_PATH_DEFAULT, target.dir)
    u = u.replace(/\.mp3$/, target.ext)
    if (u === before && quality !== '128k') {
      console.log('[mg] \u4e91\u8bb0\u54aa\u5495: \u94fe\u63a5\u672a\u547d\u4e2d\u97f3\u8d28\u8def\u5f84\uff0c\u8fd4\u56de\u539f\u59cb\u94fe\u63a5\uff08\u53ef\u80fd\u4ecd\u4e3a 128k\uff09')
    }
    return encodeURI(u)
  } catch (e) {
    DEBUGLog('[mg] URL \u91cd\u5199\u5931\u8d25\uff0c\u8fd4\u56de\u539f\u59cb\u94fe\u63a5', e.message)
    return rawUrl
  }
}

const MG_QUALITY_CHAIN = {
  master: ['master', 'flac', '320k', '128k'],
  atmos: ['atmos', 'flac', '320k', '128k'],
  hires: ['hires', 'flac', '320k', '128k'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
  flac: ['flac', '320k', '128k'],
  '320k': ['320k', '128k'],
  '128k': ['128k'],
}

const probePlayable = async (url) => {
  try {
    const res = await httpFetch(url, {
      method: 'HEAD', timeout: 5000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36' },
    })
    return res.statusCode >= 200 && res.statusCode < 400
  } catch (e) { return true }
}

const resolveMiguUrl = async (rawUrl, quality) => {
  if (typeof rawUrl !== 'string' || !rawUrl) return rawUrl
  const chain = MG_QUALITY_CHAIN[quality] || [quality]
  let lastUrl = rawUrl
  for (let i = 0; i < chain.length; i++) {
    const url = rewriteMiguUrl(rawUrl, chain[i])
    if (!url) continue
    if (url === lastUrl && i > 0) continue
    lastUrl = url
    if (url === rawUrl) return url
    if (i === chain.length - 1) return url
    if (await probePlayable(url)) return url
    DEBUGLog('[mg] \u6863\u4f4d\u4e0d\u53ef\u7528\uff0c\u964d\u7ea7\u91cd\u8bd5:', chain[i], '->', chain[i + 1])
  }
  return lastUrl
}

const FISH_DOMAIN = 'music.gdstudio.xyz'
const FISH_VERSION = '20260510'
const fishSign = async (secret) => {
  const timeRes = await httpFetch(_u('cookn5**') + FISH_DOMAIN + '/time', { method: 'GET', timeout: 10000 })
  const timeStr = String(Number(timeRes.body) || Date.now()).slice(0, 9)
  const signInput = FISH_DOMAIN + '|' + FISH_VERSION + '|' + timeStr + '|' + secret
  return md5(signInput).slice(-8).toUpperCase()
}
const fishPost = async (params, secret) => {
  const sign = await fishSign(secret)
  params.s = sign
  const body = objToForm(params)
  const res = await httpFetch(_u('cookn5**') + FISH_DOMAIN + '/api.php', {
    method: 'POST', timeout: 15000,
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Origin: _u('cookn5**') + FISH_DOMAIN,
      Referer: _u('cookn5**') + FISH_DOMAIN + '/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body,
  })
  return res.body
}

const getYgkingTx = async (songId, quality, musicInfo) => {
  const mid = musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songId
  if (!mid) throw new Error('ygking: \u7f3a\u5c11 mid')
  const qMap = { '128k':'128','192k':'320','320k':'320','flac':'flac','flac24bit':'hires','hires':'hires','master':'master','atmos':'master','atmos_plus':'master' }
  const q = qMap[quality] || '320'
  const url = _u('cookn5**\\kd)tbfdib)^i*\\kd*njib*pmg:hd_8') + encodeURIComponent(mid) + _u('!lp\\gdot8') + q
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 0 && d?.data?.[mid]) return d.data[mid]
  throw new Error('ygking \u5931\u8d25')
}

const getCanxiang = async (songId, quality, musicInfo) => {
  const id = musicInfo?.songId || musicInfo?.id || songId
  const name = musicInfo?.songName || musicInfo?.name || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128k','192k':'320k','320k':'320k','flac':'flac','flac24bit':'hires','hires':'hires','master':'jymaster','atmos':'jymaster','atmos_plus':'jymaster' }
  const type = qMap[quality] || '320k'
  const token = 'canxiang_token_2026'
  const params = { token, type }
  if (id) params.id = String(id)
  else if (name) { params.msg = name + (singer ? ' ' + singer : ''); params.n = 1 }
  else throw new Error('\u6b8b\u50cf: \u7f3a\u5c11 id \u6216\u6b4c\u540d')
  const query = Object.keys(params).map(k => k + '=' + encodeURIComponent(params[k])).join('&')
  const url = _u('cookn5**\\kd)^\\isd\\ib)^i*\\kd*rtthpnd^:') + query
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.url) return d.data.url
  throw new Error('\u6b8b\u50cf \u5931\u8d25')
}

const getXinghai = async (platform, songId, quality, musicInfo) => {
  const sourceMap = { kw: 'kw', kg: 'kg', mg: 'migu' }
  const source = sourceMap[platform]
  if (!source) throw new Error('\u661f\u6d77\u805a\u5408: \u4e0d\u652f\u6301\u5e73\u53f0 ' + platform)
  const id = platform === 'kg' ? (musicInfo?.hash || songId) : (musicInfo?.songmid || musicInfo?.rid || songId)
  if (!id) throw new Error('\u661f\u6d77\u805a\u5408: \u7f3a\u5c11 id')
  const name = musicInfo?.name || musicInfo?.songName || ''
  const singer = musicInfo?.singer || ''
  const qMap = { '128k':'128kmp3','192k':'320kmp3','320k':'320kmp3','flac':'flac','flac24bit':'hires','hires':'hires','master':'flac','atmos':'flac','atmos_plus':'flac' }
  const qualityParam = qMap[quality] || '320kmp3'
  const url = _u('cookn5**\\kd)sdibc\\d)^jh*gs*\\kd*:njpm^`8') + source + _u('!i\\h`8') + encodeURIComponent(name + ' ' + singer) + _u('!njibhd_8') + encodeURIComponent(id) + _u('!lp\\gdot8') + qualityParam
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  throw new Error('\u661f\u6d77\u805a\u5408 \u5931\u8d25')
}
const getXinghaiKw = (s, q, m) => getXinghai('kw', s, q, m)
const getXinghaiKg = (s, q, m) => getXinghai('kg', s, q, m)
const getXinghaiMg = (s, q, m) => getXinghai('mg', s, q, m)

const getYunmgeKw = async (songId, quality, musicInfo) => {
  const id = musicInfo?.rid || musicInfo?.songmid || songId
  if (!id) throw new Error('yunmge: \u7f3a\u5c11 id')
  const brMap = { '128k':128, '192k':192, '320k':320, 'flac':2000, 'flac24bit':2000, 'hires':4000, 'master':4000 }
  const wantBr = brMap[quality] || 320
  const url = _u('cookn5**\\kd)tpihb`)^jh*fprj:f`t8tpihb`Zf`t!ojf`i8tpihb`Zojf`i!d_8') + encodeURIComponent(id)
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.data?.all_bitrates) {
    const list = d.data.all_bitrates
    for (const br of [4000, 2000, 320, 192, 128]) {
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
  const url = _u('cookn5**h^k)id\\isdisu)^jh*fbll*fb)kck:d_8') + encodeURIComponent(hash) + _u('!g`q`g8') + level + _u('!otk`8hk.')
  const resp = await httpFetch(url, { method: 'GET', timeout: 8000 })
  const d = resp.body
  if (d?.code === 200 && d?.url) return d.url
  if (typeof d === 'string' && d.startsWith('http')) return d
  throw new Error('\u5ff5\u5fc3 \u5931\u8d25')
}

const extractFFURL = (d) => {
  if (!d || typeof d !== 'object') return ''
  if (typeof d.url === 'string' && d.url.startsWith('http')) return d.url
  if (d.data) {
    if (typeof d.data === 'string' && d.data.startsWith('http')) return d.data
    if (typeof d.data.url === 'string' && d.data.url.startsWith('http')) return d.data.url
    if (typeof d.data.play_url === 'string' && d.data.play_url.startsWith('http')) return d.data.play_url
    if (d.data.vipmusic && typeof d.data.vipmusic.url === 'string' && d.data.vipmusic.url.startsWith('http')) return d.data.vipmusic.url
    if (Array.isArray(d.data) && d.data[0]) {
      if (typeof d.data[0].url === 'string' && d.data[0].url.startsWith('http')) return d.data[0].url
      if (typeof d.data[0] === 'string' && d.data[0].startsWith('http')) return d.data[0]
    }
  }
  return ''
}
const getFFAPI = async (songmid, quality, musicInfo) => {
  const src = (musicInfo && musicInfo.source) || ''
  const id = songmid || ''
  if (!id) return ''
  let page = ''
  if (src === 'tx') page = 'https://y.qq.com/n/ryqq/songDetail/' + id
  else if (src === 'wy') page = 'https://music.163.com/song?id=' + id
  else if (src === 'kw') page = 'https://www.kuwo.cn/play_detail/' + id
  else if (src === 'kg') page = 'https://www.kugou.com/song/#hash=' + id
  else if (src === 'mg') page = 'https://music.migu.cn/v3/music/song/' + id
  else return ''
  const res = await httpFetch('https://ffapi.cn/int/v2/songurl?url=' + encodeURIComponent(page), { method: 'GET', timeout: 10000 })
  const d = res && res.body
  if (typeof d === 'string') {
    try { return extractFFURL(JSON.parse(d)) } catch (e) { return '' }
  }
  return extractFFURL(d)
}

const TX_BACKENDS = [
  
  {
    name: '\u843d\u6708QQ',
    fetch: async (songmid, quality, musicInfo) => {
      const mid = String(musicInfo?.songmid || musicInfo?.strMediaMid || musicInfo?.mediaMid || songmid || '')
      if (!mid) throw new Error('\u843d\u6708QQ: \u7f3a\u5c11\u6b4c\u66f2 mid')
      const q = LUOYUE_TX_QUALITY[quality]
      if (!q) throw new Error('\u843d\u6708QQ: \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
      
      try {
        const res = await httpFetch(`https://api.vkeys.cn/v2/music/tencent/geturl?mid=${encodeURIComponent(mid)}&quality=${q}`, {
          method: 'GET', timeout: 10000,
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        })
        const d = res.body
        const url = d?.data?.url || (typeof d?.data === 'string' && d.data.startsWith('http') ? d.data : '')
        if (url && isHttpUrl(url)) return url
      } catch (e) {
        DEBUGLog('[\u843d\u6708QQ] v2 geturl \u5931\u8d25:', e.message)
      }
      
      try {
        const res = await httpFetch(`https://api.vkeys.cn/music/tencent/song/link?mid=${encodeURIComponent(mid)}&quality=${q}`, {
          method: 'GET', timeout: 10000,
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        })
        const d = res.body
        const url = d?.data?.url || (typeof d?.data === 'string' && d.data.startsWith('http') ? d.data : '')
        if (url && isHttpUrl(url)) return url
      } catch (e) {
        DEBUGLog('[\u843d\u6708QQ] v3 song/link \u5931\u8d25:', e.message)
      }
      throw new Error('\u843d\u6708QQ: \u4e24\u7ebf\u8def\u5747\u672a\u8fd4\u56de\u6709\u6548 URL')
    },
  },

  
  {
    name: '\u4e91\u8bb0QQ(\u6d77\u5802)',
    fetch: async (songmid, quality, musicInfo) => {
      const mid = String(musicInfo?.songmid || musicInfo?.id || songmid || '')
      if (!mid) throw new Error('\u4e91\u8bb0QQ: \u7f3a\u5c11\u6b4c\u66f2ID')
      const level = HTS_TX_LEVEL[quality]
      if (!level) throw new Error('\u4e91\u8bb0QQ: \u4e0d\u652f\u6301\u97f3\u8d28 ' + quality)
      return await htsResolveUrl('tx', mid, level)
    },
  },

  
  {
    name: 'HYWmusic QQ',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('tx', songmid, quality, musicInfo)
    },
  },

  
  {
    name: 'baimusic QQ',
    fetch: async (songmid, quality, musicInfo) => {
      const mid = String(musicInfo?.songmid ?? '')
      if (!mid) throw new Error('baimusic QQ: \u7f3a\u5c11\u6b4c\u66f2ID')
      const q = quality === 'hires' ? 'flac24bit' : quality
      const plain = JSON.stringify({ mid: mid, quality: q })
      const enc = _magicAesEncrypt(plain)
      const sig = _hmacSha256Hex(_HMAC_KEY, _utf8Encode(enc))
      const res = await httpFetch('http://106.55.0.102/baimusic/qqhoturl.php', {
        method: 'POST', timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 15; V2453A Build/AP3A.240905.015.A2_V000L1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.7390.5 Mobile Safari/537.36',
          Accept: '*/*',
          'Accept-Language': 'zh-CN,zh;q=0.9',
          'Content-Type': 'application/octet-stream',
          'X-Sig': sig,
        },
        body: enc,
      })
      const d = res.body
      if (!d || typeof d !== 'object' || !d.d) {
        throw new Error('baimusic QQ: \u54cd\u5e94\u7f3a\u5c11d\u5b57\u6bb5' + (d?.error ? ': ' + d.error : ''))
      }
      const dec = JSON.parse(_rc4Decrypt(d.d))
      if (!dec.url) throw new Error('baimusic QQ: ' + (dec.error || '\u83b7\u53d6URL\u5931\u8d25'))
      return dec.url
    },
  },

  {
    name: 'QQ\u5b98\u65b9',
    fetch: async (songmid, quality) => {
      const fileInfo = TX_FILE_CONFIG[quality]
      if (!fileInfo) throw new Error('\u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const guid = randomGuid()
      const file = fileInfo.s + songmid + fileInfo.e
      const uin = HAS_TX_COOKIE ? extractUinFromCookie(TX_COOKIE) : '0'
      const reqData = {
        req_0: {
          module: 'vkey.GetVkeyServer', method: 'CgiGetVkey',
          param: { filename: [file], guid, songmid: [songmid], songtype: [0], uin, loginflag: HAS_TX_COOKIE ? 1 : 0, platform: '20' },
        },
        loginUin: uin,
        comm: { uin, format: 'json', ct: 24, cv: 0 },
      }
      const headers = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0', Referer: _u('cookn5**t)ll)^jh*') }
      if (HAS_TX_COOKIE) headers.Cookie = TX_COOKIE
      const res = await httpFetch(_u('cookn5**p)t)ll)^jh*^bd(]di*hpnd^p)a^b'), { method: 'POST', headers, body: JSON.stringify(reqData) })
      const d = res.body
      const info = d?.req_0?.data?.midurlinfo?.[0]
      if (info?.purl) {
        if (info.freeTrialInfo || /RS0/i.test(info.purl)) {
          throw new Error('QQ\u5b98\u65b9: \u4ec5\u8fd4\u56de\u8bd5\u542c\u7247\u6bb5\uff08VIP\u6b4c\u66f2\u9700\u5728\u5934\u90e8\u914d\u7f6e @tx_cookie\uff09')
        }
        const sip = d.req_0.data.sip || [_u('cookn5**dnpm`)nom`\\h)llhpnd^)ll)^jh*')]
        return sip[Math.floor(Math.random() * sip.length)] + info.purl
      }
      throw new Error('QQ\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8ll!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: 'HelloWorld QQ',
    fetch: async (songmid, quality, musicInfo) => {
      const keyword = encodeURIComponent(musicInfo?.name || musicInfo?.songName || '')
      if (!keyword) throw new Error('HelloWorld QQ: \u7f3a\u5c11\u6b4c\u66f2\u540d')
      const qMap = { '128k': '0', '320k': '1', flac: '4', master: '5' }
      const type = qMap[quality] || '1'
      const url = _u('cookn5**\\)\\\\)^\\]*ll)hpnd^:hnb8') + keyword + _u('!i8,!otk`8') + type
      const res = await httpFetch(url, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } })
      const d = res.body
      if (d?.data?.music?.startsWith?.('http')) return d.data.music
      if (d?.playUrl?.startsWith?.('http')) return d.playUrl
      if (d?.url?.startsWith?.('http')) return d.url
      if (d?.data?.url?.startsWith?.('http')) return d.data.url
      throw new Error('HelloWorld QQ: \u65e0\u6709\u6548\u94fe\u63a5')
    },
  },
  {
    name: 'vkeys',
    fetch: async (songmid, quality) => {
      const qualityMap = { '128k': '8', '320k': '9', flac: '10', flac24bit: '16', hires: '14', atmos: '13', atmos_plus: '12', master: '11' }
      const q = qualityMap[quality]
      if (!q) throw new Error('vkeys \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch(_u('cookn5**\\kd)qf`tn)^i*q-*hpnd^*o`i^`io*b`opmg:hd_8') + songmid + '&quality=' + q, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
      const d = res.body
      if (d?.data?.url) return d.data.url
      if (d?.url) return d.url
      throw new Error('vkeys: \u65e0\u6570\u636e')
    },
  },
  {
    name: '317ak',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '5', '320k': '6', flac: '8', flac24bit: '7', hires: '9', atmos: '10', atmos_plus: '10', master: '10' }
      const br = brMap[quality] || '5'
      const res = await httpFetch(_u('cookn5**\\kd).,2\\f)^i*\\kd*tditp`*lltditp`:^f`t8UF21LE>DC0KKD>EJJSPC!d8') + songmid + '&br=' + br + '&type=json&lrc=1', { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
      const url = extractUrl(res.body, [['url'], ['data', 'url']])
      if (url) return url
      throw new Error('317ak: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u5ff5\u5fc3\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*os)kck:d_8') + songmid + '&level=' + quality + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      if (d?.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const result = await fishPost({ types: 'url', id: songmid, source: 'qq', br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: \u65e0\u6570\u636e')
    },
  },
  { name: 'ygking QQ', fetch: getYgkingTx },
  { name: 'FFAPI', fetch: getFFAPI },
]

const WY_BACKENDS = [
  {
    name: '\u7f51\u6613\u4e91\u5b98\u65b9',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const targetUrl = _u('cookn5**dio`ma\\^`.)hpnd^),1.)^jh*`\\kd*njib*`ic\\i^`*kg\\t`m*pmg*q,')
      const eapiUrl = '/api/song/enhance/player/url/v1'
      const payload = { ids: '[' + String(songmid) + ']', level, encodeType: 'flac' }
      if (level === 'sky') payload.immerseType = 'c51'
      const encrypted = wyEapi(eapiUrl, payload)
      let cookieValue = 'os=pc; appver=2.10.2.200154; osver=; deviceId=pyncm!'
      if (HAS_WY_COOKIE) cookieValue = WY_COOKIE + '; ' + cookieValue
      const res = await httpFetch(targetUrl, {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; WOW64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36 Chrome/91.0.4472.164 NeteaseMusicDesktop/2.10.2.200154',
          Referer: _u('cookn5**hpnd^),1.)^jh*'),
          Cookie: cookieValue,
        },
        body: 'params=' + encrypted.params,
      })
      const d = res.body
      if (d?.data?.[0]?.url && !d.data[0].freeTrialInfo) return d.data[0].url
      if (d?.data?.[0]?.freeTrialInfo) throw new Error('VIP\u6b4c\u66f2\u4ec5\u8bd5\u542c\uff08\u914d\u7f6eCookie\u540e\u53ef\u7528\u5b8c\u6574\u7248\uff09')
      if (d?.code && d.code !== 200) throw new Error('\u7f51\u6613\u4e91\u5b98\u65b9: code ' + d.code + ' ' + (d.message || ''))
      throw new Error('\u7f51\u6613\u4e91\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'ikun\u7f51\u6613\u4e91',
    fetch: async (songmid, quality, musicInfo) => {
      const songId = musicInfo?.hash ?? songmid
      const res = await httpFetch(_u('cookn5**^)rrrr`])ojk*hpnd^*pmg'), {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-request/2.9.0', 'X-Api-Key': '' },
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
    name: '\u7b12\u9b3c\u9b3c',
    fetch: async (songmid, quality) => {
      const level = WY_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch(_u('cookn5**\\kd)^`ibpdbpd)^i*\\kd*i`o`\\n`*hpnd^Zq,)kck:d_8') + songmid + '&type=json&level=' + level, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } })
      const d = res.body
      if (d?.data?.url) return d.data.url
      if (d?.url) return d.url
      throw new Error('\u7b12\u9b3c\u9b3c: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8i`o`\\n`!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u5ff5\u5fc3\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cook5**hpnd^)isdisu)^jh*rt)kck:d_8') + songmid + '&level=' + quality + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      if (d?.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'FishAPI',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': 128, '320k': 320, flac: 740, flac24bit: 999 }
      const br = brMap[quality]
      if (!br) throw new Error('FishAPI \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const result = await fishPost({ types: 'url', id: songmid, source: 'netease', br }, encodeURIComponent(songmid))
      const url = result && result.url ? cleanUrl(String(result.url)) : ''
      if (url.startsWith('http')) return url
      throw new Error('FishAPI: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HYWmusic WY',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('wy', songmid, quality, musicInfo)
    },
  },
  { name: '\u6b8b\u50cf WY', fetch: (songmid, quality) => getCanxiang(songmid, quality, { songId: songmid, songName: '', singer: '' }) },
  { name: 'FFAPI', fetch: getFFAPI },
]

const KW_BACKENDS = [
  {
    name: '\u9177\u6211\u6d41\u5a92\u4f53',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KW_STREAM_LEVEL_MAP[quality] || 'master'
      const songIdTmp = musicInfo?.songmid || musicInfo?.id || musicInfo?.hash || musicInfo?.songId || musicInfo?.musicId || songmid
      if (!songIdTmp) throw new Error('\u9177\u6211\u6d41\u5a92\u4f53: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const songId = String(songIdTmp).trim()
      return _u('cook5**,20)-2),11)-.1534-3*frnom`\\h:d_8') + encodeURIComponent(songId) + '&level=' + level + '&stream=1'
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality, musicInfo) => {
      const name = musicInfo?.name || '', singer = musicInfo?.singer || '', interval = musicInfo?.interval || '', albumName = musicInfo?.albumName || musicInfo?.album || ''
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8fr!i\\h`8') + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(songmid) + '&interval=' + encodeURIComponent(interval) + '&albumName=' + encodeURIComponent(albumName) + '&quality=' + quality, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: 'HelloWorld KW \u4e3bAPI',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || musicInfo?.songmid || musicInfo?.rid || musicInfo?.id || songmid
      if (!hash) throw new Error('HelloWorld KW \u4e3bAPI: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const levelMap = { atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' }
      const level = levelMap[quality]
      if (!level) throw new Error('HelloWorld KW \u4e3bAPI: \u4e0d\u652f\u6301\u97f3\u8d28')
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'kw', rid: hash, level: level },
      })
      const d = res.body
      if (d?.data?.url) return d.data.url
      throw new Error('HelloWorld KW \u4e3bAPI: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HelloWorld KW \u5907\u7528API',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || musicInfo?.songmid || musicInfo?.rid || musicInfo?.id || songmid
      if (!hash) throw new Error('HelloWorld KW \u5907\u7528API: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const qMap = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires' }
      const q = qMap[quality]
      if (!q) throw new Error('HelloWorld KW \u5907\u7528API: \u4e0d\u652f\u6301\u97f3\u8d28')
      const res = await httpFetch('https://c.wwwweb.top/music/url', {
        method: 'POST', timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'lx-\u006dusic-desktop/2.10.1',
          'X-Api-Key': '',
        },
        body: { source: 'kw', musicId: hash, quality: q },
        follow_max: 5,
      })
      const d = res.body
      if (!d || isNaN(Number(d.code))) throw new Error('HelloWorld KW \u5907\u7528API: \u672a\u77e5\u9519\u8bef')
      if (d.code === 200 && d.url) return d.url
      if (d.code === 403) throw new Error('HelloWorld KW \u5907\u7528API: \u9274\u6743\u5931\u8d25')
      if (d.code === 429) throw new Error('HelloWorld KW \u5907\u7528API: \u8bf7\u6c42\u8fc7\u901f')
      throw new Error('HelloWorld KW \u5907\u7528API: ' + (d.message || '\u83b7\u53d6URL\u5931\u8d25'))
    },
  },
  {
    name: '\u9177\u6211\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u5b98\u65b9 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      let rid = musicInfo?.rid || ''
      if (!rid && musicInfo?.musicrid) rid = String(musicInfo.musicrid).replace(/^MUSIC_/, '')
      if (!rid) rid = songmid
      const res = await httpFetch(_u('cookn5**hj]d)fprj)^i*hj]d)n:a8r`]!md_8') + rid + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1', { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Mobile Safari/537.36' } })
      const d = res.body
      if (d?.code === 200 && d?.data?.surl) return d.data.surl
      if (d?.code === 200 && d?.data?.url) return d.data.url
      throw new Error('\u9177\u6211\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u9177\u6211\u624b\u673a\u7248',
    fetch: async (songmid, quality) => {
      const brMap = { '128k': '128kmp3', '192k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac' }
      const br = brMap[quality]
      if (!br) throw new Error('\u9177\u6211\u624b\u673a\u7248 \u4e0d\u652f\u6301\u7684\u97f3\u8d28')
      const res = await httpFetch(_u('cookn5**ihj]d)fprj)^i*hj]d)n:a8r`]!pn`m8+!njpm^`8frkg\\t`mc_Z\\mZ/).)+)3Zod\\i]\\jZO,<Zldmpd)\\kf!otk`8^jiq`moZpmgZrdocZndbi!md_8') + songmid + '&br=' + br, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36' } })
      const d = res.body
      if (d?.code === 200 && d?.data?.url) return d.data.url
      if (d?.code === 200 && d?.data?.surl) return d.data.surl
      throw new Error('\u9177\u6211\u624b\u673a\u7248: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u5ff5\u5fc3\u76f4\u94fe',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*fr)kck:d_8') + songmid + '&level=' + level + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      if (d?.url) return d.url
      throw new Error('\u5ff5\u5fc3\u76f4\u94fe: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HYWmusic KW',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('kw', songmid, quality, musicInfo)
    },
  },
  { name: 'yunmge\u9177\u6211', fetch: getYunmgeKw },
  { name: '\u661f\u6d77\u9177\u6211', fetch: getXinghaiKw },
  { name: 'FFAPI', fetch: getFFAPI },
]

const KG_BACKENDS = [
  {
    name: '\u6d77\u5802KG',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!hash) throw new Error('\u6d77\u5802KG: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const levelMap = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', hires: 'hires', atmos: 'atmos', master: 'clear' }
      const level = levelMap[quality]
      if (!level) throw new Error('\u6d77\u5802KG: \u4e0d\u652f\u6301\u97f3\u8d28')
      const res = await httpFetch('https://musicserver.haitangw.cc/v1/music/resolve-url', {
        method: 'POST', timeout: 10000,
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'kg', rid: hash, level: level },
      })
      const d = res.body
      if (d?.data?.url) return d.data.url
      throw new Error('\u6d77\u5802KG: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HYWmusic KG',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('kg', songmid, quality, musicInfo)
    },
  },
  {
    name: '\u767d\u59ecKG',
    fetch: async (songmid, quality, musicInfo) => {
      const id = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!id) throw new Error('\u767d\u59ecKG: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const qMap = { '128k': '128k', '320k': '320k', flac: 'flac' }
      const q = qMap[quality]
      if (!q) throw new Error('\u767d\u59ecKG: \u4e0d\u652f\u6301\u97f3\u8d28')
      const url = 'https://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG'
        .replace('{id}', encodeURIComponent(id))
        .replace('{quality}', encodeURIComponent(q))
      const res = await httpFetch(url, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d && d.url) return d.url
      if (d && d.data && d.data.url) return d.data.url
      throw new Error('\u767d\u59ecKG: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u661f\u6d77KG',
    fetch: async (songmid, quality, musicInfo) => {
      const id = musicInfo?.hash || musicInfo?.songmid || musicInfo?.id || songmid
      if (!id) throw new Error('\u661f\u6d77KG: \u627e\u4e0d\u5230\u6b4c\u66f2ID')
      const qMap = { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires', atmos: 'atmos', master: 'master' }
      const q = qMap[quality]
      if (!q) throw new Error('\u661f\u6d77KG: \u4e0d\u652f\u6301\u97f3\u8d28')
      const url = 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}'
        .replace('{id}', encodeURIComponent(id))
        .replace('{quality}', encodeURIComponent(q))
      const res = await httpFetch(url, { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.url) return d.url
      throw new Error('\u661f\u6d77KG: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || (musicInfo?._types?.[quality]?.hash) || songmid
      const albumId = musicInfo?.albumId || ''
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8fb!lp\\gdot8') + quality + '&songmid=' + (musicInfo?.songmid || songmid) + '&albumId=' + albumId + '&mainHash=' + hash + '&hash=' + hash, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u957f\u9752\u6d77\u68e0',
    fetch: async (songmid, quality, musicInfo) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const hash = musicInfo?.hash || musicInfo?.songmid || songmid
      const res = await httpFetch(_u('cookn5**hpnd^n`mq`m)c\\do\\ibr)^^*q,*hpnd^*m`njgq`(pmg'), { method: 'POST', timeout: 10000, headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: JSON.stringify({ source: 'kg', rid: hash, level }) })
      const d = res.body
      if (d?.code === 0 && d?.data?.url) return d.data.url
      throw new Error('\u957f\u9752\u6d77\u68e0: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: '\u9177\u72d7\u5b98\u65b9',
    fetch: async (songmid, quality, musicInfo) => {
      const hash = musicInfo?.hash || songmid
      const albumId = musicInfo?.albumId || ''
      const res = await httpFetch(_u('cookn5**rrr\\kd)fpbjp)^jh*tt*di_`s)kck:m8kg\\t*b`o_\\o\\!c\\nc8') + hash + '&platid=4&album_id=' + albumId + '&mid=00000000000000000000000000000000', { method: 'GET', timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0', Referer: _u('cookn5**rrr)fpbjp)^jh*') } })
      const d = res.body
      if (d?.status === 1 && d?.data?.play_backup_url) return d.data.play_backup_url
      if (d?.status === 1 && d?.data?.play_url) return d.data.play_url
      throw new Error('\u9177\u72d7\u5b98\u65b9: \u65e0\u6570\u636e')
    },
  },
  {
    name: '\u5ff5\u5fc3KG',
    fetch: async (songmid, quality) => {
      const level = KG_LEVEL_MAP[quality] || 'standard'
      const res = await httpFetch(_u('cookn5**hpnd^)isdisu)^jh*fbll*fb)kck:d_8') + songmid + '&level=' + level + '&type=mp3', { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      if (typeof d === 'string' && (d.startsWith(_u('cook5**')) || d.startsWith(_u('cookn5**')))) return d
      throw new Error('\u5ff5\u5fc3KG: \u65e0\u6570\u636e')
    },
  },
  { name: '\u661f\u6d77\u9177\u72d7', fetch: getXinghaiKg },
  { name: '\u5ff5\u5fc3\u9177\u72d7', fetch: getNianxinKg },
  { name: 'FFAPI', fetch: getFFAPI },
]

const MG_BACKENDS = [
  {
    name: '\u4e91\u8bb0\u54aa\u5495(\u6d77\u5802)',
    fetch: async (songmid, quality, musicInfo) => {
      const rid = String(musicInfo?.songmid || musicInfo?.id || songmid || '')
      if (!rid) throw new Error('\u4e91\u8bb0\u54aa\u5495: \u7f3a\u5c11\u6b4c\u66f2ID')
      const rawUrl = await htsResolveUrl('mg', rid, 'standard')
      return await resolveMiguUrl(rawUrl, quality)
    },
  },
  {
    name: '\u661f\u6d77\u4e3b\u540e\u7aef',
    fetch: async (songmid, quality) => {
      const res = await httpFetch(_u('cookn5**tt)u__tm)ojk*gs*\\kd*:njpm^`8hdbp!njibhd_8') + songmid + '&quality=' + quality, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } })
      const d = res.body
      if (d?.code === 200 && d.url) return d.url
      throw new Error('\u661f\u6d77\u4e3b\u540e\u7aef: ' + (d?.msg || '\u65e0\u6570\u636e'))
    },
  },
  {
    name: 'Migu\u76f4\u63a5\u6e90',
    fetch: async (songmid, quality) => {
      const level = qualityToLevel(quality)
      const res = await httpFetch(_u('cookn5**hpnd^)hdbp)^i*q.*\\kd*hpnd^*\\p_djKg\\t`m*b`oKg\\tDiaj:^jktmdbcoD_8') + encodeURIComponent(String(songmid)) + '&level=' + level, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', Referer: _u('cookn5**hpnd^)hdbp)^i*') } })
      const d = res.body
      if (d?.data?.playUrl) return d.data.playUrl
      if (d?.url) return d.url
      if (d?.playUrl) return d.playUrl
      throw new Error('Migu\u76f4\u63a5\u6e90: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'Migu API',
    fetch: async (songmid, quality) => {
      const levelMap = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ' }
      const level = levelMap[quality] || 'HQ'
      const res = await httpFetch(_u('cookn5**\\kk)^)ia)hdbp)^i*HDBPH-)+*nom\\o`bt*gdno`i(pmg*q-)-:^jktmdbcoD_8') + encodeURIComponent(String(songmid)) + '&quality=' + level, { method: 'GET', timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', Referer: _u('cookn5**\\kk)^)ia)hdbp)^i*') } })
      const d = res.body
      if (d?.data?.url) return d.data.url
      if (d?.url) return d.url
      if (d?.data?.playUrl) return d.data.playUrl
      throw new Error('Migu API: \u65e0\u6570\u636e')
    },
  },
  {
    name: 'HYWmusic MG',
    fetch: async (songmid, quality, musicInfo) => {
      return await getHYWMusicUrl('mg', songmid, quality, musicInfo)
    },
  },
  { name: '\u661f\u6d77\u54aa\u5495', fetch: getXinghaiMg },
  { name: 'FFAPI', fetch: getFFAPI },
]

const createXinghaiQsBackend = (name, host) => ({
  name: name,
  fetch: async (songmid, quality, musicInfo) => {
    const id = String(musicInfo?.songmid || musicInfo?.id || songmid || '')
    if (!id) throw new Error(name + ': \u7f3a\u5c11\u6b4c\u66f2ID')
    const params = {
      source: 'qs',
      name: musicInfo?.name || '',
      singer: musicInfo?.singer || '',
      songmid: id,
      interval: musicInfo?.interval || '',
      albumName: musicInfo?.albumName || musicInfo?.album || '',
      quality: quality || '',
    }
    const query = Object.keys(params)
      .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
      .join('&')
    const res = await httpFetch('https://' + host + '/lx/api/?' + query, {
      method: 'GET', timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0', 'X-Client': 'XingHaiMusicSource' },
    })
    const d = res.body
    if (!d || Number(d.code) !== 200) {
      throw new Error(name + ': ' + ((d && d.msg) || '\u63a5\u53e3\u65e0\u6570\u636e'))
    }
    const data = d.data || {}
    let streamUrl = data.url || ''
    if (streamUrl && data.key && !/[?&]key=/.test(streamUrl)) {
      streamUrl += (streamUrl.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(data.key)
    }
    if (!streamUrl) streamUrl = data.source_url || ''
    if (!streamUrl) throw new Error(name + ': \u672a\u8fd4\u56de\u6d41\u5a92\u4f53\u94fe\u63a5')
    return streamUrl
  },
})

const QS_BACKENDS = [
  createXinghaiQsBackend('\u661f\u6d77\u6c7d\u6c34\u4e3b\u7ebf\u8def', 'yy.zddyr.top'),
  createXinghaiQsBackend('\u661f\u6d77\u6c7d\u6c34\u5907\u7528\u7ebf\u8def', 'zrcdy.dpdns.org'),
]

const URL_CACHE = new Map()
const INFLIGHT = new Map()
const requestTimeList = []

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const acquireRateSlot = async () => {
  const deadline = Date.now() + RATE_LIMIT_MAX_WAIT
  for (;;) {
    const now = Date.now()
    while (requestTimeList.length > 0 && now - requestTimeList[0] >= RATE_LIMIT_WINDOW) {
      requestTimeList.shift()
    }
    if (requestTimeList.length < RATE_LIMIT_MAX) {
      requestTimeList.push(now)
      return
    }
    const wait = RATE_LIMIT_WINDOW - (now - requestTimeList[0]) + 10
    if (Date.now() + wait > deadline) {
      throw new Error('\u8bf7\u6c42\u8fc7\u4e8e\u9891\u7e41\uff0c\u9650\u5236' + RATE_LIMIT_MAX + '\u6b21/' + (RATE_LIMIT_WINDOW / 1000) + '\u79d2\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5')
    }
    DEBUGLog('[\u9650\u6d41] \u7a97\u53e3\u5df2\u6ee1\uff0c\u7b49\u5f85', wait, 'ms')
    await sleep(wait)
  }
}

const pruneCache = () => {
  const now = Date.now()
  for (const [key, val] of URL_CACHE) {
    if (val.expire <= now) URL_CACHE.delete(key)
  }
  while (URL_CACHE.size > CACHE_MAX_ENTRIES) {
    const oldest = URL_CACHE.keys().next()
    if (oldest.done) break
    URL_CACHE.delete(oldest.value)
  }
}

const withUrlCache = async (cacheKey, loader) => {
  const now = Date.now()
  const cached = URL_CACHE.get(cacheKey)
  if (cached) {
    if (cached.expire > now) return cached.url
    URL_CACHE.delete(cacheKey)
  }
  const pending = INFLIGHT.get(cacheKey)
  if (pending) return pending
  const task = (async () => {
    await acquireRateSlot()
    const url = await loader()
    URL_CACHE.set(cacheKey, { url: url, expire: Date.now() + CACHE_TTL })
    if (URL_CACHE.size > CACHE_MAX_ENTRIES) pruneCache()
    return url
  })()
  INFLIGHT.set(cacheKey, task)
  try { return await task }
  finally { INFLIGHT.delete(cacheKey) }
}

const BACKEND_POOLS = { tx: TX_BACKENDS, wy: WY_BACKENDS, kw: KW_BACKENDS, kg: KG_BACKENDS, mg: MG_BACKENDS, qs: QS_BACKENDS }
const KW_HIGH_QUALITY = ['atmos', 'atmos_plus', 'master']
const KW_STREAM_BACKEND = '\u9177\u6211\u6d41\u5a92\u4f53'

const isHttpUrl = (u) => typeof u === 'string' && (u.startsWith('http://') || u.startsWith('https://'))

const pickBackends = (source, quality, backends) => {
  if (source !== 'kw') return backends
  if (KW_HIGH_QUALITY.includes(quality)) return backends.filter((b) => b.name === KW_STREAM_BACKEND)
  return backends.filter((b) => b.name !== KW_STREAM_BACKEND)
}

const resolveFromBackends = async (backends, songId, quality, musicInfo) => {
  if (!backends.length) throw new Error('\u65e0\u53ef\u7528\u540e\u7aef')
  const errors = []
  const head = backends.slice(0, 3)
  const tail = backends.slice(3)

  if (head.length) {
    try {
      return await Promise.any(head.map(async (backend) => {
        try {
          const url = await backend.fetch(songId, quality, musicInfo)
          if (isHttpUrl(url)) return url
          throw new Error('\u8fd4\u56de\u65e0\u6548URL')
        } catch (e) {
          throw new Error(backend.name + ': ' + e.message)
        }
      }))
    } catch (err) {
      if (err && err.errors) err.errors.forEach((e) => errors.push(e.message))
      else errors.push(err.message)
    }
  }

  for (const backend of tail) {
    try {
      const url = await backend.fetch(songId, quality, musicInfo)
      if (isHttpUrl(url)) return url
      errors.push(backend.name + ': \u8fd4\u56de\u65e0\u6548URL')
    } catch (e) {
      errors.push(backend.name + ': ' + e.message)
    }
  }

  throw new Error('\u6240\u6709\u540e\u7aef\u5747\u5931\u8d25\uff08\u5171 ' + backends.length + ' \u4e2a\uff09\n' + errors.join('\n'))
}

const handleGetMusicUrl = async (source, musicInfo, quality) => {
  const songId = musicInfo?.hash ?? musicInfo?.songmid ?? musicInfo?.id
  if (!songId) throw new Error('\u65e0\u6cd5\u83b7\u53d6\u6b4c\u66f2ID')

  const pool = BACKEND_POOLS[source]
  if (!pool) throw new Error('\u672a\u77e5\u97f3\u6e90: ' + source)

  const supported = MUSIC_QUALITY[source] || ['128k']
  const targetQuality = supported.includes(quality) ? quality : (supported[supported.length - 1] || '128k')

  const cacheKey = source + '-' + songId + '-' + targetQuality
  return withUrlCache(cacheKey, () =>
    resolveFromBackends(pickBackends(source, targetQuality, pool), String(songId), targetQuality, musicInfo)
  )
}

on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
    default:
      return Promise.reject('action not support: ' + action)
  }
})

const SOURCE_NAMES = { tx: 'QQ\u97f3\u4e50', wy: '\u7f51\u6613\u4e91\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50', qs: '\u6c7d\u6c34\u97f3\u4e50' }
const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  musicSources[item] = {
    name: SOURCE_NAMES[item] || item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources: musicSources })

console.log('[\u661f\u6f9c] v4.0.2 \u805a\u5408\u97f3\u6e90\u5df2\u52a0\u8f7d\u5b8c\u6210')
console.log('[\u661f\u6f9c] \u5e73\u53f0: ' + MUSIC_SOURCE.join(', '))
console.log('[\u661f\u6f9c] QQ \u4e3b\u7ebf\u8def: \u843d\u6708\uff08api.vkeys.cn\uff09\uff1b\u5907\u7528: \u4e91\u8bb0 / HYWmusic / baimusic / \u5b98\u65b9 / \u661f\u6d77 / vkeys \u7b49')
console.log('[\u661f\u6f9c] \u540e\u7aef\u6570 QQ:' + TX_BACKENDS.length + ' \u7f51\u6613:' + WY_BACKENDS.length + ' \u9177\u6211:' + KW_BACKENDS.length + ' \u9177\u72d7:' + KG_BACKENDS.length + ' \u54aa\u5495:' + MG_BACKENDS.length + ' \u6c7d\u6c34:' + QS_BACKENDS.length)
console.log('[\u661f\u6f9c] QQ Cookie: ' + (HAS_TX_COOKIE ? '\u5df2\u914d\u7f6e' : '\u672a\u914d\u7f6e') + ' | \u7f51\u6613 Cookie: ' + (HAS_WY_COOKIE ? '\u5df2\u914d\u7f6e' : '\u672a\u914d\u7f6e'))
console.log('[\u661f\u6f9c] \u7f13\u5b58 ' + (CACHE_TTL / 60000) + ' \u5206\u949f | \u9650\u6d41 ' + RATE_LIMIT_MAX + ' \u6b21/' + (RATE_LIMIT_WINDOW / 1000) + ' \u79d2')
});

__register('qingliang', function(__lx) {

(function () {
  'use strict';
  var lx = __lx;
  if (!lx || !lx.request || !lx.on || !lx.send) throw new Error('\u64ad\u653e\u5668\u672a\u63d0\u4f9b LX \u97f3\u6e90\u63a5\u53e3');

  
  
  var DEFAULTS = {
    focusQQWY: false,
    allowSameSongFallback: true,
    requestTimeoutMs: 3000,
    headTimeoutMs: 1500,
    totalTimeoutMs: 6000,
    hedgeDelayMs: 0,
    cooldownMs: 45000,
    cacheTtlMs: 75000,
    cacheRecheckMs: 20000,
    maxCacheEntries: 96,
    maxHttpRequests: 5,
    maxResolverJobs: 3,
    disabledProviders: [],
    
    extraProviders: ['qq-lzm', 'wy-yutang', 'wy-kangqi', 'wy-qjqq', 'wy-lzm']
  };
  
  var CONFIG = Object.assign({}, DEFAULTS);
  var override = globalThis.__QINGLIU_CONFIG__;
  if (override) Object.keys(DEFAULTS).forEach(function (key) {
    if (override[key] !== undefined) CONFIG[key] = override[key];
  });

  var UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36';
  var aliases = { qq: 'tx', tencent: 'tx', netease: 'wy', kuwo: 'kw', kugou: 'kg', migu: 'mg' };
  var names = { tx: 'QQ\u97f3\u4e50', wy: '\u7f51\u6613\u4e91\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50' };
  var cache = new Map(), pending = new Map(), health = new Map();
  var httpActive = 0, httpQueue = [], gdTimes = [];

  function fail(message, kind) {
    var error = new Error(message);
    error.kind = kind || 'network';
    return error;
  }
  function first(info, fields) {
    for (var i = 0; i < fields.length; i++) {
      var value = info[fields[i]];
      if ((typeof value === 'string' || typeof value === 'number') && String(value).trim()) return String(value).trim();
      if (info.meta) {
        value = info.meta[fields[i]];
        if ((typeof value === 'string' || typeof value === 'number') && String(value).trim()) return String(value).trim();
      }
    }
    return '';
  }
  function getId(source, info) {
    var fields = source === 'kg' ? ['hash', 'songmid', 'id'] :
      source === 'mg' ? ['copyrightId', 'songmid', 'id'] :
      source === 'kw' ? ['rid', 'songmid', 'id', 'hash'] : ['songmid', 'mid', 'id', 'hash'];
    return first(info, fields).replace(source === 'kw' ? /^MUSIC_/ : /$^/, '');
  }
  function duration(info) {
    var value = info.interval || info.duration || info.DURATION || 0;
    if (typeof value === 'string' && value.indexOf(':') >= 0) {
      return value.split(':').reduce(function (a, b) { return a * 60 + Number(b); }, 0) || 0;
    }
    value = Number(value) || 0;
    return value > 10000 ? value / 1000 : value;
  }
  function normalized(value) {
    return String(value || '').toLowerCase().replace(/&nbsp;/gi, '').replace(/\uff08/g, '(').replace(/\uff09/g, ')').replace(/\s+/g, '');
  }
  function singerKey(value) {
    return String(value || '').split(/\s*[\u3001/&\uff06;,\uff0c]\s*/).map(normalized).filter(Boolean).sort().join('|');
  }
  function query(values) {
    return Object.keys(values).map(function (key) { return encodeURIComponent(key) + '=' + encodeURIComponent(values[key]); }).join('&');
  }
  function json(value) {
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch (_) { throw fail('\u63a5\u53e3\u672a\u8fd4\u56de JSON', 'business'); }
    }
    return value;
  }
  function searchJson(text) {
    if (typeof text !== 'string') return text;
    try { return JSON.parse(text); } catch (_) {}
    
    var out = '', i = 0;
    while (i < text.length) {
      var ch = text[i++];
      if (ch === "'" || ch === '"') {
        var quote = ch, value = '', closed = false;
        while (i < text.length) {
          ch = text[i++];
          if (ch === quote) { closed = true; break; }
          if (ch !== '\\') { value += ch; continue; }
          ch = text[i++];
          var simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '\\': '\\', "'": "'", '"': '"', '/': '/' };
          if (Object.prototype.hasOwnProperty.call(simple, ch)) value += simple[ch];
          else if ((ch === 'u' && /^[0-9a-f]{4}$/i.test(text.slice(i, i + 4))) || (ch === 'x' && /^[0-9a-f]{2}$/i.test(text.slice(i, i + 2)))) {
            var length = ch === 'u' ? 4 : 2;
            value += String.fromCharCode(parseInt(text.slice(i, i + length), 16));
            i += length;
          } else value += '\\' + ch;
        }
        if (!closed) throw fail('\u5907\u7528\u641c\u7d22\u8fd4\u56de\u4e0d\u5b8c\u6574', 'business');
        out += JSON.stringify(value);
      } else if (/[A-Za-z_]/.test(ch)) {
        var word = ch;
        while (i < text.length && /[A-Za-z_]/.test(text[i])) word += text[i++];
        out += ({ True: 'true', False: 'false', None: 'null' })[word] || word;
      } else out += ch;
    }
    try { return JSON.parse(out); } catch (_) { throw fail('\u5907\u7528\u641c\u7d22\u683c\u5f0f\u65e0\u6cd5\u89e3\u6790', 'business'); }
  }
  function urlFrom(data) {
    data = json(data);
    if (!data || typeof data !== 'object') throw fail('\u63a5\u53e3\u8fd4\u56de\u7a7a\u6570\u636e', 'business');
    if (data.code === 429 || data.code === 401 || data.code === 403 || data.code === 'APP_UPGRADE_REQUIRED') {
      throw fail('\u63a5\u53e3\u9650\u6d41\u6216\u9700\u8981\u6388\u6743', 'limited');
    }
    var url = data.url || (data.data && data.data.url);
    if (typeof url !== 'string' || !/^https?:\/\/[^\s]+$/i.test(url.trim())) throw fail('\u8be5\u63a5\u53e3\u65e0\u53ef\u7528\u6b4c\u66f2', 'business');
    return url.trim();
  }
  function makeContext() {
    var listeners = [];
    return {
      stopped: false,
      deadline: Date.now() + CONFIG.totalTimeoutMs,
      add: function (fn) { listeners.push(fn); return fn; },
      remove: function (fn) { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
      stop: function () {
        if (this.stopped) return;
        this.stopped = true;
        listeners.slice().forEach(function (fn) { fn(); });
        listeners = [];
      }
    };
  }
  function drain() {
    while (httpActive < CONFIG.maxHttpRequests && httpQueue.length) {
      var item = httpQueue.shift();
      if (!item.done()) item.start();
    }
  }
  function http(ctx, url, options, timeout) {
    return new Promise(function (resolve, reject) {
      var settled = false, started = false, abort = null;
      var remaining = ctx.deadline - Date.now();
      var wanted = timeout || CONFIG.requestTimeoutMs;
      var wait = Math.min(wanted, remaining);
      var deadlineLimited = remaining <= wanted;
      var timer;
      function finish(error, response, cancel) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        ctx.remove(onCancel);
        if (cancel && typeof abort === 'function') { try { abort(); } catch (_) {} }
        if (started) httpActive--;
        if (error) reject(error); else resolve(response);
        drain();
      }
      function onCancel() { finish(fail('\u8bf7\u6c42\u5df2\u53d6\u6d88', 'cancel'), null, true); }
      var item = {
        done: function () { return settled || ctx.stopped; },
        start: function () {
          started = true;
          httpActive++;
          try {
            abort = lx.request(url, Object.assign({ method: 'GET', headers: { 'User-Agent': UA }, timeout: wait }, options || {}), function (error, response, body) {
              if (error) return finish(fail('\u7f51\u7edc\u8bf7\u6c42\u5931\u8d25', 'network'));
              response = response || {};
              if (response.body === undefined) response.body = body;
              if (Number(response.statusCode) === 429) return finish(fail('\u63a5\u53e3\u9650\u6d41', 'limited'));
              if (Number(response.statusCode) >= 400) return finish(fail('HTTP ' + response.statusCode, Number(response.statusCode) >= 500 ? 'network' : 'business'));
              finish(null, response);
            });
          } catch (_) { finish(fail('\u5bbf\u4e3b\u8bf7\u6c42\u5f02\u5e38', 'network')); }
          
          if (settled && ctx.stopped && typeof abort === 'function') { try { abort(); } catch (_) {} }
        }
      };
      if (ctx.stopped || wait <= 0) return reject(fail('\u603b\u7b49\u5f85\u65f6\u95f4\u5df2\u7528\u5b8c', 'cancel'));
      ctx.add(onCancel);
      timer = setTimeout(function () {
        if (deadlineLimited) ctx.stop();
        else finish(fail('\u63a5\u53e3\u8d85\u65f6', started ? 'network' : 'cancel'), null, true);
      }, wait);
      httpQueue.push(item);
      drain();
    });
  }
  function header(headers, name) {
    headers = headers || {};
    var keys = Object.keys(headers);
    for (var i = 0; i < keys.length; i++) if (keys[i].toLowerCase() === name) return String(headers[keys[i]]);
    return '';
  }
  function verify(ctx, url, info) {
    return http(ctx, url, { method: 'HEAD', headers: { 'User-Agent': UA } }, CONFIG.headTimeoutMs).then(function (response) {
      if (![200, 206].includes(Number(response.statusCode))) throw fail('\u97f3\u9891\u94fe\u63a5\u72b6\u6001\u5f02\u5e38', 'media');
      var type = header(response.headers, 'content-type').toLowerCase();
      if (!/audio|octet-stream|application\/ogg/.test(type) || /html|json|text\//.test(type)) throw fail('\u8fd4\u56de\u7684\u4e0d\u662f\u97f3\u9891', 'media');
      var size = Number(header(response.headers, 'content-length')) || 0;
      var seconds = duration(info);
      
      var minimum = Math.max(128000, seconds * 3000);
      if (size > 0 && size < minimum) throw fail('\u8fd4\u56de\u7684\u662f\u77ed\u7247\u6bb5\u6216\u63d0\u793a\u97f3', 'media');
      return url;
    }).catch(function (error) {
      if (error.kind === 'business' && /HTTP 40[13]/.test(error.message)) error.kind = 'media';
      throw error;
    });
  }
  function post(ctx, url, body) {
    return http(ctx, url, { method: 'POST', headers: { 'User-Agent': 'lx-\u006dusic-mobile/2.0.0', 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return urlFrom(r.body); });
  }
  function wwwweb(ctx, source, info, quality) {
    return post(ctx, 'https://c.wwwweb.top/music/url', { source: source, musicId: getId(source, info), quality: quality });
  }
  function qqResolve(ctx, info) {
    return http(ctx, 'https://api.xunhuisi.store/API/QQMusic/Song.php?' + query({ mid: getId('tx', info), type: 'json' })).then(function (r) {
      var data = json(r.body);
      if (!data || Number(data.code) !== 200 || typeof data.music_url !== 'string') throw fail('QQ \u4e13\u7528\u63a5\u53e3\u6ca1\u6709\u53ef\u64ad\u97f3\u9891', 'business');
      var url = data.music_url.trim();
      if (!/^https?:\/\/[^\s]+$/i.test(url)) throw fail('QQ \u97f3\u9891\u5730\u5740\u65e0\u6548', 'business');
      return url;
    });
  }
  function pathValue(data, path) {
    var keys = path.split('.');
    for (var i = 0; i < keys.length; i++) {
      if (data === null || data === undefined) return undefined;
      data = data[keys[i]];
    }
    return data;
  }
  function apiUrl(response, paths) {
    var data = json(response.body);
    if (!data || typeof data !== 'object') throw fail('\u5907\u7528\u63a5\u53e3\u65e0\u6b4c\u66f2\u6570\u636e', 'business');
    var code = data.code === undefined ? data.status : data.code;
    if ([401, 403, 429].indexOf(Number(code)) >= 0) throw fail('\u5907\u7528\u63a5\u53e3\u9700\u8981\u6388\u6743\u6216\u88ab\u9650\u6d41', 'limited');
    for (var i = 0; i < paths.length; i++) {
      var value = pathValue(data, paths[i]);
      if (typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value.trim())) return value.trim();
    }
    throw fail('\u5907\u7528\u63a5\u53e3\u6ca1\u6709\u97f3\u9891\u5730\u5740', 'business');
  }
  function formRequest(ctx, url, values, referer) {
    var headers = { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' };
    if (referer) headers.Referer = referer;
    return http(ctx, url, { method: 'POST', headers: headers, body: query(values) });
  }
  
  var EXTRA = {
    'qq-lzm': { source: 'tx', qualities: ['128k', '320k'], run: function (ctx, info) {
      return formRequest(ctx, 'https://music.lzmhhh.com/api/music/url', { id: getId('tx', info), type: 'qq' }, 'https://music.lzmhhh.com/').then(function (r) { return apiUrl(r, ['data', 'data.url']); });
    } },
    'wy-yutang': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return http(ctx, 'https://api.yutangxiaowu.cn/api/music/Song_V1?' + query({ url: getId('wy', info), level: level(quality), type: 'json' })).then(function (r) { return apiUrl(r, ['url', 'data.url']); });
    } },
    'wy-kangqi': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return formRequest(ctx, 'https://ncm.kangqiovo.com/Song_V1', { url: getId('wy', info), level: level(quality), type: 'json' }, 'https://ncm.kangqiovo.com/').then(function (r) { return apiUrl(r, ['data.url', 'url']); });
    } },
    'wy-qjqq': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return formRequest(ctx, 'https://metings.qjqq.cn/Song_V1', { url: getId('wy', info), level: level(quality), type: 'json' }).then(function (r) { return apiUrl(r, ['data.url', 'url']); });
    } },
    'wy-ffapi': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      return http(ctx, 'https://ffapi.cn/int/v1/netease_url?' + query({ id: getId('wy', info), quality: level(quality) })).then(function (r) { return apiUrl(r, ['url', 'data.url']); });
    } },
    'wy-bileizhen': { source: 'wy', qualities: ['128k', '320k', 'flac'], run: function (ctx, info, quality) {
      
      return Promise.resolve('https://api.bileizhen.top/api/netease?' + query({ id: getId('wy', info), level: level(quality) }));
    } },
    'wy-lzm': { source: 'wy', qualities: ['320k'], run: function (ctx, info) {
      
      return formRequest(ctx, 'https://music.lzmhhh.com/api/music/url', { id: getId('wy', info), type: 'wy' }, 'https://music.lzmhhh.com/').then(function (r) { return apiUrl(r, ['data', 'data.url']); });
    } }
  };
  function level(quality) { return { '128k': 'standard', '320k': 'exhigh', flac: 'lossless' }[quality]; }

  
  function kugouMobile(ctx, info) {
    var hash = getId('kg', info);
    if (!hash) return Promise.reject(fail('\u9177\u72d7\u6b4c\u66f2\u7f3a\u5c11 hash', 'business'));
    return http(ctx, 'https://m.kugou.com/app/i/getSongInfo.php?' + query({ cmd: 'playInfo', hash: hash }), {
      headers: { 'User-Agent': UA, 'Referer': 'https://m.kugou.com/' }
    }).then(function (r) {
      var data = json(r.body);
      var url = data && (data.url || (data.data && data.data.url));
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw fail('\u9177\u72d7 playInfo \u6ca1\u6709\u8fd4\u56de\u64ad\u653e\u5730\u5740', 'business');
      return url;
    });
  }
  function kugouWebApi(ctx, info) {
    var hash = getId('kg', info);
    if (!hash) return Promise.reject(fail('\u9177\u72d7\u6b4c\u66f2\u7f3a\u5c11 hash', 'business'));
    var mid = ''; for (var i = 0; i < 32; i++) mid += '0123456789abcdef'[Math.floor(Math.random() * 16)];
    var dfid = '1' + Math.random().toString(16).slice(2, 10) + '9';
    var albumId = first(info, ['albumId', 'album_id', 'albumid']);
    return http(ctx, 'https://wwwapi.kugou.com/yy/index.php?' + query({ r: 'play/getdata', hash: hash, album_id: albumId, dfid: dfid, mid: mid, platid: '4' }), {
      headers: { 'User-Agent': UA, 'Referer': 'https://www.kugou.com/', 'Cookie': 'kg_mid=' + mid + '; kg_dfid=' + dfid + ';' }
    }).then(function (r) {
      var data = json(r.body);
      var url = data && data.data && (data.data.play_url || data.data.play_backup_url);
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw fail('\u9177\u72d7\u63a5\u53e3\u6ca1\u6709\u8fd4\u56de\u64ad\u653e\u5730\u5740', 'business');
      return url;
    });
  }
  function kuwoDirect(ctx, info, quality) {
    var br = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac' }[quality];
    return http(ctx, 'http://nmobi.kuwo.cn/mobi.s?' + query({ f: 'web', user: 0, source: 'kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: getId('kw', info), br: br })).then(function (r) { return urlFrom(r.body); });
  }
  function gd(ctx, info, quality) {
    var now = Date.now();
    gdTimes = gdTimes.filter(function (t) { return now - t < 300000; });
    if (gdTimes.length >= 40) return Promise.reject(fail('GD \u516c\u5171\u63a5\u53e3\u6682\u7f13\u8bf7\u6c42', 'limited'));
    gdTimes.push(now);
    return http(ctx, 'https://music-api.gdstudio.xyz/api.php?' + query({ types: 'url', source: 'netease', id: getId('wy', info), br: { '128k': 128, '320k': 320, flac: 740 }[quality] })).then(function (r) { return urlFrom(r.body); });
  }
  function sameSong(info, candidate) {
    var title = normalized(info.name || info.songname || info.songName);
    var artist = singerKey(info.singer || info.artist);
    
    if (!title || !artist || title !== normalized(candidate.SONGNAME || candidate.NAME) || artist !== singerKey(candidate.ARTIST)) return false;
    var targetDuration = duration(info), candidateDuration = duration(candidate);
    if (targetDuration && candidateDuration && Math.abs(targetDuration - candidateDuration) > 4) return false;
    var album = normalized(info.albumName || info.album);
    var candidateAlbum = normalized(candidate.ALBUM);
    if (album && candidateAlbum && album !== candidateAlbum) return false;
    
    if (!(targetDuration && candidateDuration) && !(album && candidateAlbum && album === candidateAlbum)) return false;
    return true;
  }
  function matchKuwo(ctx, info) {
    var title = info.name || info.songname || info.songName;
    var artist = info.singer || info.artist;
    if (!title || !artist) return Promise.reject(fail('\u7f3a\u5c11\u6b4c\u540d\u6216\u6b4c\u624b\uff0c\u672a\u542f\u7528\u540c\u66f2\u6362\u6e90', 'business'));
    return http(ctx, 'https://search.kuwo.cn/r.s?' + query({ all: title + ' ' + artist, ft: 'music', itemset: 'web_2013', client: 'kt', pn: 0, rn: 8, rformat: 'json', encoding: 'utf8' })).then(function (r) {
      var data = searchJson(r.body);
      var candidates = data && data.abslist || [];
      var found = candidates.filter(function (item) { return sameSong(info, item); })[0];
      if (!found) throw fail('\u6ca1\u6709\u627e\u5230\u6b4c\u540d\u3001\u6b4c\u624b\u548c\u7248\u672c\u4e00\u81f4\u7684\u5907\u7528\u6b4c\u66f2', 'business');
      return Object.assign({}, info, { rid: String(found.MUSICRID).replace(/^MUSIC_/, ''), hash: '', songmid: '', id: '' });
    });
  }
  function state(key) {
    if (!health.has(key)) health.set(key, { failures: 0, until: 0 });
    return health.get(key);
  }
  function note(key, error) {
    var s = state(key);
    if (!error) { s.failures = 0; s.until = 0; return; }
    if (error.kind === 'cancel' || error.kind === 'business') return;
    s.failures++;
    if (error.kind === 'limited' || s.failures >= 2) s.until = Date.now() + CONFIG.cooldownMs;
  }
  function jobs(ctx, source, info, quality) {
    var result = [], gdAdded = false;
    function add(key, run) {
      var disabled = Array.isArray(CONFIG.disabledProviders) && CONFIG.disabledProviders.some(function (id) { return key === id || key.indexOf(id + ':') === 0; });
      if (disabled) return;
      if (state(key).until <= Date.now()) result.push({ key: key, run: run });
    }
    if (source === 'tx' && quality === '128k') add('qq-dedicated', function () { return qqResolve(ctx, info); });
    if (source !== 'mg' && source !== 'tx') add('wwwweb:' + source + ':' + quality, function () { return wwwweb(ctx, source, info, quality); });
    
    (Array.isArray(CONFIG.extraProviders) ? CONFIG.extraProviders : []).forEach(function (id) {
      var provider = EXTRA[id];
      if (provider && provider.source === source && provider.qualities.indexOf(quality) >= 0) {
        add(id + ':' + quality, function () { return provider.run(ctx, info, quality); });
        if (source === 'wy' && !gdAdded) {
          add('gd:' + quality, function () { return gd(ctx, info, quality); });
          gdAdded = true;
        }
      }
    });
    if (source === 'tx') add('wwwweb:' + source + ':' + quality, function () { return wwwweb(ctx, source, info, quality); });
    if (source === 'kw') add('kuwo-direct:' + quality, function () { return kuwoDirect(ctx, info, quality); });
    if (source === 'kg') {
      add('kg-mobile:' + quality, function () { return kugouMobile(ctx, info); });
      add('kg-webapi:' + quality, function () { return kugouWebApi(ctx, info); });
    }
    if (source === 'wy') {
      if (!gdAdded) add('gd:' + quality, function () { return gd(ctx, info, quality); });
      if (quality === '128k') add('netease-free', function () { return Promise.resolve('https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(getId('wy', info)) + '.mp3'); });
    }
    if (source !== 'kw' && CONFIG.allowSameSongFallback) {
      var match;
      function matched() { if (!match) match = matchKuwo(ctx, info); return match; }
      add('same-song:wwwweb:' + quality, function () { return matched().then(function (candidate) { return wwwweb(ctx, 'kw', candidate, quality); }); });
      add('same-song:kuwo-direct:' + quality, function () { return matched().then(function (candidate) { return kuwoDirect(ctx, candidate, quality); }); });
    }
    return result;
  }
  function race(ctx, candidates, info) {
    return new Promise(function (resolve, reject) {
      var count = candidates.length, complete = false, errors = [], timers = [];
      var next = 0, active = 0, hedged = false;
      if (!count) return reject(fail('\u6ca1\u6709\u53ef\u7528\u5019\u9009\uff1a\u63a5\u53e3\u5df2\u505c\u7528\u6216\u51b7\u5374\u4e2d', 'business'));
      function finish(error, url) {
        if (complete) return;
        complete = true;
        timers.forEach(clearTimeout);
        ctx.stop();
        if (error) reject(error); else resolve(url);
      }
      timers.push(setTimeout(function () { finish(fail('\u53d6\u94fe\u8d85\u8fc7 ' + (CONFIG.totalTimeoutMs / 1000) + ' \u79d2\uff0c\u5df2\u505c\u6b62\u7b49\u5f85')); }, Math.max(1, ctx.deadline - Date.now())));
      function pump() {
        if (complete) return;
        var limit = hedged ? Math.max(1, Math.min(2, CONFIG.maxResolverJobs)) : 1;
        while (active < limit && next < candidates.length) launch(candidates[next++]);
      }
      function launch(candidate) {
          if (complete) return;
          active++;
          Promise.resolve().then(candidate.run).then(function (url) { return verify(ctx, url, info); }).then(function (url) {
            if (complete) return;
            note(candidate.key, null);
            finish(null, url);
          }, function (error) {
            if (complete) return;
            if (ctx.stopped) return finish(fail('\u53d6\u94fe\u8d85\u8fc7 ' + (CONFIG.totalTimeoutMs / 1000) + ' \u79d2\uff0c\u5df2\u505c\u6b62\u7b49\u5f85'));
            active--;
            note(candidate.key, error);
            errors.push(candidate.key + ': ' + error.message);
            if (--count === 0) finish(fail('\u5f53\u524d\u6b4c\u66f2\u672a\u627e\u5230\u53ef\u64ad\u94fe\u63a5\uff1a' + errors.join('\uff1b'), 'business'));
            else pump();
          });
      }
      
      timers.push(setTimeout(function () { hedged = true; pump(); }, CONFIG.hedgeDelayMs));
      pump();
    });
  }
  function store(key, url) {
    cache.delete(key);
    cache.set(key, { url: url, at: Date.now() });
    while (cache.size > CONFIG.maxCacheEntries) cache.delete(cache.keys().next().value);
  }
  function resolveMusic(source, info, quality) {
    source = aliases[source] || source;
    if (!names[source] || (CONFIG.focusQQWY && source !== 'tx' && source !== 'wy')) return Promise.reject(fail('\u672c\u7248\u91cd\u70b9\u652f\u6301 QQ \u548c\u7f51\u6613\u4e91', 'business'));
    if (['128k', '320k', 'flac'].indexOf(quality) < 0) return Promise.reject(fail('\u8bf7\u4f7f\u7528\u6807\u51c6\u3001320k \u6216 FLAC \u97f3\u8d28', 'business'));
    var id = getId(source, info);
    if (!id) return Promise.reject(fail('\u6b4c\u66f2\u7f3a\u5c11\u5e73\u53f0 ID\uff0c\u8bf7\u91cd\u65b0\u641c\u7d22', 'business'));
    var key = [source, id, quality, info.name || '', info.singer || ''].join('|');
    if (pending.has(key)) return pending.get(key);
    var ctx = makeContext(), cached = cache.get(key);
    var work, fresh = false;
    if (cached && Date.now() - cached.at < CONFIG.cacheTtlMs) {
      work = Date.now() - cached.at < CONFIG.cacheRecheckMs ? Promise.resolve(cached.url) : verify(ctx, cached.url, info).then(function (url) { fresh = true; return url; });
      work = work.catch(function () { cache.delete(key); return race(ctx, jobs(ctx, source, info, quality), info).then(function (url) { fresh = true; return url; }); });
    } else work = race(ctx, jobs(ctx, source, info, quality), info).then(function (url) { fresh = true; return url; });
    work = work.then(function (url) { ctx.stop(); if (fresh) store(key, url); pending.delete(key); return url; }, function (error) { ctx.stop(); pending.delete(key); cache.delete(key); throw error; });
    pending.set(key, work);
    return work;
  }
  lx.on(lx.EVENT_NAMES.request, function (event) {
    if (!event || event.action !== 'musicUrl') return Promise.reject(fail('\u4ec5\u652f\u6301\u6b4c\u66f2\u64ad\u653e\u53d6\u94fe', 'business'));
    return resolveMusic(event.source, event.info && event.info.musicInfo || {}, event.info && event.info.type || '128k');
  });
  var sources = {};
  (CONFIG.focusQQWY ? ['tx', 'wy'] : ['tx', 'wy', 'kw', 'kg']).forEach(function (source) {
    sources[source] = { name: names[source], type: 'music', actions: ['musicUrl'], qualitys: source === 'tx' ? ['128k'] : ['128k', '320k', 'flac'] };
  });
  lx.send(lx.EVENT_NAMES.inited, { status: true, sources: sources });
})();

});

__register('feichangdao', function(__lx) {

const { EVENT_NAMES, request, on, send } = __lx

const CHKSZ_API = 'https://api.chksz.top/api'
const XINGHAI_API = 'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light'
const SUYIN_QQ_API = 'https://oiapi.net/api/QQ_Music'
const SUYIN_QQ_KEY = 'oiapi-ef6133b7-ac2f-dc7d-878c-d3e207a82575'
const SUYIN_163_API = 'https://oiapi.net/api/Music_163'
const SUYIN_KW_API = 'https://oiapi.net/api/Kuwo'
const SUYIN_MG_API = 'https://api.xcvts.cn/api/music/migu'
const QISHUI_SEARCH_API = 'https://api-vehicle.volcengine.com/v2/search/type'
const QISHUI_H5_API = 'https://api.qishui.com/luna/h5/track'

const CHKSZ_LEVEL = { '128k': 'standard', '320k': 'exhigh', 'flac': 'lossless', 'flac24bit': 'jymaster' }
const CHKSZ_FALLBACK = {
  jymaster: ['jymaster', 'lossless', 'exhigh', 'standard'],
  lossless: ['lossless', 'exhigh', 'standard'],
  exhigh: ['exhigh', 'standard'],
  standard: ['standard'],
}
const XINGHAI_BR = { '128k': '128', '192k': '192', '320k': '320', 'flac': '740', 'flac24bit': '999' }
const XINGHAI_SRC = { wy: 'netease', tx: 'tencent', kw: 'kuwo', kg: 'kugou', mg: 'migu' }
const SUYIN_QQ_BR = { '128k': 7, '320k': 5, 'flac': 4, 'hires': 3, 'flac24bit': 1, 'master': 1 }
const SUYIN_KW_BR = { 'flac': 1, '320k': 5, '128k': 7 }

const CHANGQING = {
  tx: 'http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}',
  wy: 'http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}',
  kw: 'https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}',
  kg: 'https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}',
  mg: 'https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}',
}
const NIANXIN = {
  tx: 'https://music.nxinxz.com/kgqq/tx.php?id={id}&level={level}&type=mp3',
  wy: 'http://music.nxinxz.com/wy.php?id={id}&level={level}&type=mp3',
  kw: 'http://music.nxinxz.com/kw.php?id={id}&level={level}&type=mp3',
  kg: 'https://music.nxinxz.com/kgqq/kg.php?id={id}&level={level}&type=mp3',
  mg: 'http://music.nxinxz.com/mg.php?id={id}&level={level}&type=mp3',
}

const cache = new Map()
const CACHE_TTL = 300000
const CACHE_MAX = 200

function cacheGet(key) {
  const c = cache.get(key)
  if (!c) return null
  if (Date.now() - c.ts > CACHE_TTL) { cache.delete(key); return null }
  return c.val
}

function cacheSet(key, val) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value)
  cache.set(key, { val, ts: Date.now() })
}

function httpGet(url, { timeout = 10000, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    request(url, { method: 'GET', timeout, headers: { Accept: 'application/json', ...headers } }, (err, resp) => {
      if (err) return reject(new Error(err.message))
      try {
        resolve(typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body)
      } catch { reject(new Error('\u54cd\u5e94\u89e3\u6790\u5931\u8d25')) }
    })
  })
}

function validateUrl(url) {
  if (typeof url === 'string' && /^https?:\/\//.test(url)) return url
  throw new Error('\u65e0\u6548URL')
}

function getSongId(info) {
  return (info.hash || info.songmid || info.id || info.rid || info.songId || '').toString()
}

function getQqSongId(info) {
  const mid = info.meta?.qq?.mid || info.meta?.mid || info.songmid || (typeof info.id === 'string' && !/^\d+$/.test(info.id) ? info.id : null)
  if (mid) return { type: 'mid', value: mid }
  const songid = info.meta?.qq?.songid || info.meta?.songid || info.id
  if (songid) return { type: 'songid', value: songid }
  return null
}

function qualityToLevel(q) {
  if (['flac', 'flac24bit', '24bit', 'hires', 'master'].includes(q)) return 'lossless'
  if (['320k', '192k'].includes(q)) return 'exhigh'
  return 'standard'
}

function cleanText(text) {
  if (!text) return ''
  return text.replace(/\uff08[^\uff09]*\uff09/g, '').replace(/\([^)]*\)/g, '').replace(/\[[^\]]*\]/g, '')
    .replace(/\s+/g, '').replace(/[\u3010\u3011\u300a\u300b"""'''\u00b7,\uff0c\u3002!\uff01?\uff1f:\uff1a;\uff1b/\\|\-]/g, '').trim().toLowerCase()
}

function formatDuration(ms) {
  const sec = typeof ms === 'number' ? Math.floor(ms > 1000 ? ms / 1000 : ms) : 0
  if (sec <= 0) return '00:00'
  return `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`
}

function buildSearchKeywords(info) {
  const kws = []
  if (info.singer) kws.push({ kw: `${info.name} ${info.singer}`, strict: true })
  if (info.albumName || info.album) kws.push({ kw: `${info.name} ${info.albumName || info.album}`, strict: true })
  kws.push({ kw: info.name, strict: false })
  return kws
}

function checkSongMatch(apiName, apiArtist, musicInfo) {
  const a = cleanText(apiName), b = cleanText(musicInfo.name || '')
  if (!a || !b || (!a.includes(b) && !b.includes(a))) return false
  const singer = cleanText(musicInfo.singer || '')
  if (singer) {
    const c = cleanText(apiArtist || '')
    if (c && !c.includes(singer) && !singer.includes(c)) return false
  }
  return true
}

async function chkszGetUrl(info, quality) {
  const level = CHKSZ_LEVEL[quality] || 'standard'
  const levels = CHKSZ_FALLBACK[level] || ['standard']
  const id = getSongId(info)
  if (!id) throw new Error('\u7f3a\u5c11ID')
  for (const lv of levels) {
    try {
      const body = await httpGet(`${CHKSZ_API}/163_music?id=${id}&level=${lv}`, { headers: { Referer: 'https://cp.chksz.top/' } })
      if (body?.code === 200 && body.data?.url) return body.data.url
    } catch { continue }
  }
  throw new Error('CHKSZ\u5931\u8d25')
}

async function xinghaiGetUrl(platform, info, quality) {
  const source = XINGHAI_SRC[platform]
  const br = XINGHAI_BR[quality] || '320'
  const id = getSongId(info)
  if (!source || !id) throw new Error('\u53c2\u6570\u7f3a\u5931')
  const body = await httpGet(`${XINGHAI_API}&types=url&source=${source}&id=${encodeURIComponent(id)}&br=${br}`)
  return validateUrl(body?.url)
}

async function suyinQQGetUrl(info, quality) {
  const qqId = getQqSongId(info)
  if (!qqId) throw new Error('\u7f3a\u5c11QQ\u6b4c\u66f2ID')
  const startBr = SUYIN_QQ_BR[quality] || 5
  const brs = [...new Set([startBr, 4, 5, 7])]
  for (const br of brs) {
    try {
      const params = `key=${SUYIN_QQ_KEY}&type=json&br=${br}&n=1&${qqId.type}=${qqId.value}`
      const body = await httpGet(`${SUYIN_QQ_API}?${params}`)
      const url = body?.data?.music || body?.data?.url || extractUrlFromMsg(body?.data?.message || body?.message)
      if (url) return validateUrl(url)
    } catch { continue }
  }
  throw new Error('\u6eaf\u97f3QQ\u5931\u8d25')
}

function extractUrlFromMsg(msg) {
  if (!msg) return null
  const m = msg.match(/https?:\/\/[^\s"'<>]+/)
  return m ? m[0] : null
}

async function suyin163GetUrl(info) {
  const id = getSongId(info)
  if (!id) throw new Error('\u7f3a\u5c11ID')
  const body = await httpGet(`${SUYIN_163_API}?id=${id}`)
  const data = Array.isArray(body?.data) ? body.data[0] : body?.data
  return validateUrl(data?.url)
}

async function suyinKwGetUrl(info, quality) {
  const br = SUYIN_KW_BR[quality] || 5
  for (const { kw, strict } of buildSearchKeywords(info)) {
    try {
      const body = await httpGet(`${SUYIN_KW_API}?msg=${encodeURIComponent(kw)}&n=1&br=${br}`)
      const url = body?.data?.url || extractUrlFromMsg(body?.data?.message || body?.message)
      if (url && (!strict || checkSongMatch(body?.data?.song || '', body?.data?.singer || '', info)))
        return validateUrl(url)
    } catch { continue }
  }
  throw new Error('\u6eaf\u97f3\u9177\u6211\u5931\u8d25')
}

async function suyinMgGetUrl(info) {
  for (const { kw, strict } of buildSearchKeywords(info)) {
    try {
      const body = await httpGet(`${SUYIN_MG_API}?gm=${encodeURIComponent(kw)}&n=1&num=1&type=json`)
      if (body?.code === 200 && body?.music_url) {
        if (!strict || checkSongMatch(body.title || '', body.artist || '', info))
          return validateUrl(body.music_url)
      }
    } catch { continue }
  }
  throw new Error('\u6eaf\u97f3\u54aa\u5495\u5931\u8d25')
}

async function templateGetUrl(platform, info, quality, templates) {
  const tpl = templates[platform]
  if (!tpl) throw new Error('\u6a21\u677f\u4e0d\u652f\u6301\u8be5\u5e73\u53f0')
  const id = getSongId(info)
  if (!id) throw new Error('\u7f3a\u5c11ID')
  const level = qualityToLevel(quality)
  const url = tpl.replace('{id}', encodeURIComponent(id)).replace('{level}', level)
  const body = await httpGet(url)
  return validateUrl(body?.url || body?.data?.url || extractUrlFromMsg(typeof body === 'string' ? body : JSON.stringify(body)))
}

async function qishuiH5GetUrl(info) {
  const id = getSongId(info)
  if (!id) throw new Error('\u7f3a\u5c11ID')
  const body = await httpGet(`${QISHUI_H5_API}?track_id=${id}`)
  const songStr = body?.track_player?.video_model
  if (!songStr) throw new Error('\u6c7d\u6c34H5\u65e0\u6570\u636e')
  const song = JSON.parse(songStr).video_list?.[0]
  if (!song?.main_url) throw new Error('\u6c7d\u6c34H5\u65e0\u94fe\u63a5')
  return validateUrl(song.main_url)
}

const CHAINS = {
  wy: [
    { name: 'CHKSZ', fn: (si, q) => chkszGetUrl(si, q) },
    { name: '\u661f\u6d77', fn: (si, q) => xinghaiGetUrl('wy', si, q) },
    { name: '\u6eaf\u97f3163', fn: (si, q) => suyin163GetUrl(si) },
    { name: '\u957f\u9752', fn: (si, q) => templateGetUrl('wy', si, q, CHANGQING) },
    { name: '\u5ff5\u5fc3', fn: (si, q) => templateGetUrl('wy', si, q, NIANXIN) },
  ],
  tx: [
    { name: '\u6eaf\u97f3QQ', fn: (si, q) => suyinQQGetUrl(si, q) },
    { name: '\u661f\u6d77', fn: (si, q) => xinghaiGetUrl('tx', si, q) },
    { name: '\u957f\u9752', fn: (si, q) => templateGetUrl('tx', si, q, CHANGQING) },
    { name: '\u5ff5\u5fc3', fn: (si, q) => templateGetUrl('tx', si, q, NIANXIN) },
  ],
  kw: [
    { name: '\u661f\u6d77', fn: (si, q) => xinghaiGetUrl('kw', si, q) },
    { name: '\u6eaf\u97f3\u9177\u6211', fn: (si, q) => suyinKwGetUrl(si, q) },
    { name: '\u957f\u9752', fn: (si, q) => templateGetUrl('kw', si, q, CHANGQING) },
    { name: '\u5ff5\u5fc3', fn: (si, q) => templateGetUrl('kw', si, q, NIANXIN) },
  ],
  kg: [
    { name: '\u661f\u6d77', fn: (si, q) => xinghaiGetUrl('kg', si, q) },
    { name: '\u957f\u9752', fn: (si, q) => templateGetUrl('kg', si, q, CHANGQING) },
    { name: '\u5ff5\u5fc3', fn: (si, q) => templateGetUrl('kg', si, q, NIANXIN) },
  ],
  mg: [
    { name: '\u661f\u6d77', fn: (si, q) => xinghaiGetUrl('mg', si, q) },
    { name: '\u6eaf\u97f3\u54aa\u5495', fn: (si, q) => suyinMgGetUrl(si) },
    { name: '\u957f\u9752', fn: (si, q) => templateGetUrl('mg', si, q, CHANGQING) },
    { name: '\u5ff5\u5fc3', fn: (si, q) => templateGetUrl('mg', si, q, NIANXIN) },
  ],
  qs: [
    { name: '\u6c7d\u6c34H5', fn: (si, q) => qishuiH5GetUrl(si) },
  ],
}

async function getUrlWithFallback(platform, songInfo, quality) {
  const chain = CHAINS[platform]
  if (!chain) throw new Error('\u4e0d\u652f\u6301\u7684\u5e73\u53f0')

  const key = `url_${platform}_${getSongId(songInfo)}_${quality}`
  const cached = cacheGet(key)
  if (cached) return cached

  
  const concurrent = chain.slice(0, 3)
  try {
    const url = await Promise.any(concurrent.map(s => s.fn(songInfo, quality).then(validateUrl)))
    cacheSet(key, url)
    return url
  } catch {}

  
  for (const s of chain.slice(3)) {
    try {
      const url = validateUrl(await s.fn(songInfo, quality))
      cacheSet(key, url)
      return url
    } catch { continue }
  }

  throw new Error('\u6240\u6709\u97f3\u6e90\u5747\u5931\u8d25')
}

on(EVENT_NAMES.request, async ({ action, source, info }) => {
  try {
    switch (action) {
      case 'musicUrl': return await handleMusicUrl(source, info)
      case 'search': return await handleSearch(source, info)
      case 'lyric': return await handleLyric(source, info)
      default: throw new Error('\u4e0d\u652f\u6301\u7684\u64cd\u4f5c')
    }
  } catch (error) {
    console.error(`[\u975e\u5e38\u5200] ${source} ${action} \u9519\u8bef:`, error.message)
    throw error
  }
})

async function handleMusicUrl(source, info) {
  if (!info?.musicInfo) throw new Error('\u9700\u8981\u6b4c\u66f2\u4fe1\u606f')
  return await getUrlWithFallback(source, info.musicInfo, info.type || '128k')
}

async function handleSearch(source, info) {
  if (!info?.keyword) throw new Error('\u9700\u8981\u641c\u7d22\u5173\u952e\u8bcd')
  const keyword = info.keyword.trim()
  const limit = Math.min(info.limit || 20, 30)

  switch (source) {
    case 'wy': return await searchChksz(keyword, limit)
    case 'kw': return await searchKuwo(keyword, limit)
    case 'mg': return await searchMigu(keyword, limit)
    case 'qs': return await searchQishui(keyword, limit)
    default: throw new Error('\u8be5\u5e73\u53f0\u4e0d\u652f\u6301\u641c\u7d22')
  }
}

async function searchChksz(keyword, limit) {
  const body = await httpGet(`${CHKSZ_API}/163_search?keyword=${encodeURIComponent(keyword)}&limit=${limit}`, { headers: { Referer: 'https://cp.chksz.top/' } })
  if (body?.code !== 200) throw new Error('\u641c\u7d22\u5931\u8d25')
  const items = Array.isArray(body.data) ? body.data : (body.data?.songs || [])
  if (!items.length) throw new Error('\u672a\u627e\u5230\u76f8\u5173\u6b4c\u66f2')
  return items.slice(0, limit).map(s => ({
    name: s.name || '', singer: s.artists || '',
    albumName: typeof s.album === 'string' ? s.album : (s.album?.name || ''),
    id: s.id, source: 'wy', interval: formatDuration(s.duration),
    meta: { picture: s.picUrl || '', wy: { id: s.id, url_id: s.id, lyric_id: s.id } }
  }))
}

async function searchKuwo(keyword, limit) {
  const results = []
  for (let page = 1; results.length < limit && page <= 3; page++) {
    try {
      const body = await httpGet(`${SUYIN_KW_API}?msg=${encodeURIComponent(keyword)}&n=${page}`)
      const d = body?.data
      if (!d?.song) break
      results.push({
        name: d.song || '', singer: d.singer || '', albumName: d.album || '',
        id: d.rid || `kw_${Date.now()}_${page}`, source: 'kw',
        interval: formatDuration(d.duration || d.time),
        meta: { kw: { id: d.rid || d.id } }
      })
    } catch { break }
  }
  if (!results.length) throw new Error('\u672a\u627e\u5230\u76f8\u5173\u6b4c\u66f2')
  return results
}

async function searchMigu(keyword, limit) {
  const results = []
  for (let page = 1; results.length < limit && page <= 3; page++) {
    try {
      const body = await httpGet(`${SUYIN_MG_API}?gm=${encodeURIComponent(keyword)}&n=${page}&num=1&type=json`)
      if (body?.code !== 200 || !body.title) break
      results.push({
        name: body.title || '', singer: body.artist || '', albumName: body.album || '',
        id: `mg_${Date.now()}_${page}`, source: 'mg', interval: body.duration || '00:00',
        meta: { mg: { id: body.id || '' } }
      })
    } catch { break }
  }
  if (!results.length) throw new Error('\u672a\u627e\u5230\u76f8\u5173\u6b4c\u66f2')
  return results
}

async function handleLyric(source, info) {
  if (source !== 'qs') throw new Error('\u8be5\u5e73\u53f0\u4e0d\u652f\u6301\u6b4c\u8bcd')
  const id = getSongId(info?.musicInfo || {})
  if (!id) throw new Error('\u7f3a\u5c11ID')
  const body = await httpGet(`${QISHUI_H5_API}?track_id=${id}`)
  const raw = body?.lyric?.content || ''
  if (!raw) throw new Error('\u65e0\u6b4c\u8bcd')
  return { lyric: krcToLrc(raw) }
}

function krcToLrc(krc) {
  const lines = krc.split('\n')
  const result = []
  for (const line of lines) {
    const m = line.match(/^\[(\d+),(\d+)\](.*)$/)
    if (!m) continue
    const startMs = parseInt(m[1])
    const min = Math.floor(startMs / 60000)
    const sec = Math.floor((startMs % 60000) / 1000)
    const ms = Math.floor((startMs % 1000) / 10)
    const text = m[3].replace(/<\d+,\d+,\d+>/g, '')
    if (text.trim()) result.push(`[${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(ms).padStart(2,'0')}]${text}`)
  }
  return result.join('\n')
}

async function searchQishui(keyword, limit) {
  const body = await httpGet(`${QISHUI_SEARCH_API}?keyword=${encodeURIComponent(keyword)}&search_type=music&limit=${limit}&real_offset=0&search_source=qishui`)
  const items = body?.data?.list
  if (!Array.isArray(items) || !items.length) throw new Error('\u672a\u627e\u5230\u76f8\u5173\u6b4c\u66f2')
  return items.slice(0, limit).map(s => ({
    name: s.title || '', singer: s.author_info?.name || '', albumName: '',
    id: s.item_id, source: 'qs', interval: formatDuration(s.duration),
    img: s.cover_url || '',
    meta: { picture: s.cover_url || '', qs: { id: s.item_id } }
  }))
}

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: {
    wy: { name: '\u7f51\u6613\u4e91\u97f3\u4e50', type: 'music', actions: ['musicUrl', 'search'], qualitys: ['128k', '320k', 'flac', 'flac24bit'], defaultQuality: 'flac' },
    tx: { name: 'QQ\u97f3\u4e50', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] },
    kw: { name: '\u9177\u6211\u97f3\u4e50', type: 'music', actions: ['musicUrl', 'search'], qualitys: ['128k', '320k', 'flac'] },
    kg: { name: '\u9177\u72d7\u97f3\u4e50', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit'] },
    mg: { name: '\u54aa\u5495\u97f3\u4e50', type: 'music', actions: ['musicUrl', 'search'], qualitys: ['128k', '320k', 'flac'] },
    qs: { name: '\u6c7d\u6c34\u97f3\u4e50', type: 'music', actions: ['musicUrl', 'search', 'lyric'], qualitys: ['128k'] },
  }
})

console.log('[\u975e\u5e38\u5200] v4 \u5df2\u52a0\u8f7d - \u7f51\u6613/QQ/\u9177\u6211/\u9177\u72d7/\u54aa\u5495/\u6c7d\u6c34 \u591a\u6e90\u805a\u5408')
});

__register('helloworld', function(__lx) {

const ENABLE_CACHE = true;
const CACHE_TTL = 20 * 60 * 1000;
const TIMEOUT = 10000;
const RACE_APIS = false;
const CONFIG = {
  kw: {
    name: '\u9177\u6211\u97f3\u4e50',
    apis: [
      {
        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
        idField: ['hash', 'songmid', 'rid', 'id'],
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0'
        },
        body: { source: 'kw', rid: '{id}', level: '{quality}' },
        urlField: ['data.url'],
        quality: {
          atmos: 'atmos',
          atmos_plus: 'atmos_plus',
          master: 'master'
        }
      },
{
  api: 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_1.1.4.5_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid={id}&br={quality}',
  idField: ['rid', 'hash', 'songId', 'id', 'songmid'],
  urlField: ['data.url'],
  quality: {
    '128k': '128kmp3',
    '320k': '320kmp3',
    flac: '2000kflac',
    flac24bit: '4000kflac',
    hires: '4000kflac',
    atmos: '20201kmflac',
    atmos_plus: '20501kmflac',
    master: '20900kmflac'
  },
  headers: {
    'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36'
        }
      }
    ]
  },
  kg: {
    name: '\u9177\u72d7\u97f3\u4e50',
    apis: [
      {
        api: 'http://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
        idField: ['hash', 'songmid', 'id', 'rid'],
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'X-Card-Key': '6C1F-53W0-GRKI-EVFG'
        },
        urlField: ['url', 'data.url'],
        quality: {
          '128k': '128k',
          '320k': '320k',
          flac: 'flac'
        }
      },
      {
        api: 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}',
        idField: ['hash', 'songmid', 'id', 'rid'],
        urlField: ['url'],
        quality: {
          '128k': '128k',
          '320k': '320k',
          flac: 'flac',
          hires: 'hires'
        },
        before: (() => {
          let deviceId = '', token = '', tokenTs = 0;
          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
          return (params) => {
            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
              try {
                if (__lx?.utils?.buffer?.from) {
                  const buf = __lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                  token = __lx.utils.buffer.bufToString(buf, 'base64');
                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
              } catch (e) { token = ''; }
              tokenTs = Date.now();
            }
            params.headers = params.headers || {};
            params.headers['X-Token'] = token;
            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
            return params;
          };
        })()
      },
      {
        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
        idField: ['hash', 'songmid', 'id', 'rid'],
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'kg', rid: '{id}', level: '{quality}' },
        urlField: ['data.url'],
        quality: {
          '128k': 'standard',
          '320k': 'exhigh',
          flac: 'lossless',
          hires: 'hires',
          atmos: 'atmos',
          master: 'clear'
        }
      }
    ]
  },
  tx: {
    name: 'QQ\u97f3\u4e50',
    apis: [
      {
        api: 'http://103.79.184.97/api/music/url?source=tx&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
        idField: ['songmid', 'id', 'hash'],
        headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' },
        urlField: ['url', 'data.url'],
        quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' }
      },
      {
        api: 'https://yy.zddyr.top/lx/api/?source=tx&songmid={id}&quality={quality}',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['url'],
        quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
        before: (() => {
          let deviceId = '', token = '', tokenTs = 0;
          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
          return (params) => {
            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
              try {
                if (__lx?.utils?.buffer?.from) {
                  const buf = __lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                  token = __lx.utils.buffer.bufToString(buf, 'base64');
                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
              } catch (e) { token = ''; }
              tokenTs = Date.now();
            }
            params.headers = params.headers || {};
            params.headers['X-Token'] = token;
            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
            return params;
          };
        })()
      },
{
  api: 'https://tang.api.s01s.cn/music_open_api.php?mid={id}',
  idField: ['songmid', 'id', 'hash'],
  urlField: ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'],
  quality: {
    '128k': 'song_play_url_standard',
    '320k': 'song_play_url_hq',
    flac: 'song_play_url_sq',
    flac24bit: 'song_play_url_pq',
    atmos: 'song_play_url_pq'
  },
  after: (data) => {
    if (!data) throw new Error('tang \u65e0\u54cd\u5e94');
    const fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'];
    for (const f of fields) {
      if (typeof data[f] === 'string' && data[f].trim()) return data[f].trim();
    }
    throw new Error('tang \u65e0\u94fe\u63a5');
  }
},
      {
        api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
        idField: ['songmid', 'id', 'hash'],
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: { source: 'tx', rid: '{id}', level: '{quality}' },
        urlField: ['data.url'],
        quality: {
          '128k': 'standard',
          '320k': 'exhigh',
          flac: 'lossless',
          flac24bit: 'hires',
          hires: 'hires',
          atmos: '1999',
          atmos_plus: '2999',
          master: 'jymaster'
          }
        },
      {
        api: 'https://a.aa.cab/qq.music?msg={keyword}&n=1&type={quality}',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['data.music', 'playUrl', 'url', 'data.url'],
        quality: { '128k': '0', '320k': '1', flac: '4', master: '5' }
      }
    ]
  },
wy: {
  name: '\u7f51\u6613\u4e91\u97f3\u4e50',
  apis: [
    {
      api: 'https://c.wwwweb.top/music/url',
      idField: ['hash', 'songmid'],
      urlField: ['url'],
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'lx-\u006dusic-desktop/2.10.1'
      },
      body: { source: 'wy', musicId: '{id}', quality: '{quality}' },
      quality: {
        '128k': '128k',
        '320k': '320k',
        flac: 'flac',
        flac24bit: 'flac24bit',
        hires: 'hires',
        atmos: 'atmos',
        master: 'master'
      },
      after: (data) => {
        if (data.code === 200 && data.url) return data.url;
        throw new Error(data.message || '\u65e0\u6570\u636e');
        }
      },
    {
  api: 'https://musicserver.haitangw.cc/v1/music/resolve-url',
  idField: ['songmid', 'id', 'hash'],
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
  body: { source: 'wy', rid: '{id}', level: '{quality}' },
  urlField: ['data.url'],
  quality: {
    '128k': 'standard',
    '320k': 'exhigh',
    flac: 'lossless',
    flac24bit: 'hires',
    hires: 'hires',
    atmos: 'jyeffect',
    master: 'jymaster'
        }
      },
    {
      api: 'https://yy.zddyr.top/lx/api/?source=wy&songmid={id}&quality={quality}',
      idField: ['hash', 'songmid', 'id'],
      urlField: ['url', 'data.url'],
      quality: {
        '128k': '128k',
        '320k': '320k',
        flac: 'flac',
        hires: 'hires'
      },
      before: (() => {
        let deviceId = '', token = '', tokenTs = 0;
        const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
        return (params) => {
          if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
          if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
            const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
            try {
              if (__lx?.utils?.buffer?.from) {
                const buf = __lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                token = __lx.utils.buffer.bufToString(buf, 'base64');
              } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
            } catch (e) { token = ''; }
            tokenTs = Date.now();
          }
          params.headers = params.headers || {};
          params.headers['X-Token'] = token;
          params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
          return params;
        };
      })()
    },
    {
      api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}',
      idField: ['hash', 'songmid', 'id'],
      urlField: ['url'],
      quality: {
        '128k': 'standard',
        '320k': 'exhigh',
        flac: 'lossless',
        flac24bit: 'hires',
        hires: 'hires',
        master: 'jymaster',
        atmos: 'jyeffect'
      },
      after: (data) => {
        if (data.code === 200 && data.url) return data.url;
        throw new Error(data.message || 'mcp \u65e0\u6570\u636e');
      }
    },
   {
  api: 'http://103.79.184.97/api/music/url?platform=wy&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG',
  idField: ['songmid', 'songId', 'id', 'hash'],
  urlField: ['url', 'data.url', 'data'],
  quality: {
    '128k': '128k',
    '320k': '320k',
    flac: 'flac',
    flac24bit: 'flac24bit',
    hires: 'hires'
  },
  headers: {
    'User-Agent': 'lx-\u006dusic-mobile/2.0.0',
    'X-Card-Key': '6C1F-53W0-GRKI-EVFG'
  }
}
  ]
},
  mg: {
    name: '\u54aa\u5495\u97f3\u4e50',
    apis: [
      {
        api: 'https://yy.zddyr.top/lx/api/?source=migu&songmid={id}&quality={quality}',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['url', 'data.url'],
        quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
        before: (() => {
          let deviceId = '', token = '', tokenTs = 0;
          const SCRIPT = 'YYMusicSource', VER = 'v1.0.0';
          return (params) => {
            if (!deviceId) deviceId = 'lx-online-' + Math.random().toString(36).substring(2, 8) + Date.now().toString(36).slice(-4);
            if (!token || Date.now() - tokenTs > 5 * 60 * 1000) {
              const payload = { device_id: deviceId, ip: '0.0.0.0', timestamp: Math.floor(Date.now() / 1000), random: Math.random().toString(36).substring(2, 12) };
              try {
                if (__lx?.utils?.buffer?.from) {
                  const buf = __lx.utils.buffer.from(JSON.stringify(payload), 'utf-8');
                  token = __lx.utils.buffer.bufToString(buf, 'base64');
                } else { token = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))); }
              } catch (e) { token = ''; }
              tokenTs = Date.now();
            }
            params.headers = params.headers || {};
            params.headers['X-Token'] = token;
            params.headers['X-Client'] = `${SCRIPT}/${VER} (Android)`;
            return params;
          };
        })()
      },
      {
        api: 'https://oiapi.net/api/MiGu_Music?msg={keyword}&br={quality}&n=1',
        idField: ['songmid', 'id', 'hash'],
        urlField: ['data.url', 'url'],
        quality: { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', hires: 'SQ' }
      }
    ]
  }
}
const { EVENT_NAMES, request, on, send } = __lx;
const cache = Object.create(null);
const sourceKeys = Object.keys(CONFIG);

const getCache = k => ENABLE_CACHE && cache[k]?.expire > Date.now() ? cache[k].data : (delete cache[k], null);
const setCache = (k, d) => ENABLE_CACHE && (cache[k] = { data: d, expire: Date.now() + CACHE_TTL });

const httpRequest = (url, options = {}) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('\u8bf7\u6c42\u8d85\u65f6')), options.timeout || TIMEOUT);
  request(url, {
    method: options.method || 'GET',
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', ...options.headers },
    ...(options.body !== undefined ? { body: options.body } : {})
  }, (err, resp) => {
    clearTimeout(timer);
    if (err) return reject(err instanceof Error ? err : new Error(String(err)));
    if (!resp) return reject(new Error('\u7a7a\u54cd\u5e94'));
    resolve({ body: resp.body, statusCode: resp.statusCode || resp.status || 200, url: resp.url });
  });
});

const getField = (obj, path) => path.split('.').reduce((val, p) => val == null ? undefined
  : Array.isArray(val) ? (/^\d+$/.test(p) ? val[+p] : val.map(v => v?.[p]).find(v => v != null && v !== ''))
  : val[p], obj);

const asUrl = v => typeof v === 'string' && /^(https?:)?\/\//.test(v.trim())
  ? (v.trim().startsWith('//') ? 'https:' + v.trim() : v.trim())
  : null;

const findUrl = (data, fields) => data == null ? null : asUrl(data) || fields.map(f => asUrl(getField(data, f))).find(Boolean) || null;

const getSongId = (info, fields) => fields.map(f => getField(info, f)).find(v => v !== undefined && v !== null && v !== '')?.toString() ?? '';

const qualitys = Object.create(null);
const sources = Object.create(null);
const idFieldsBySource = Object.create(null);
sourceKeys.forEach(s => {
  const apiList = CONFIG[s].apis || [];
  const qs = [...new Set(apiList.flatMap(a => Object.keys(a.quality || {})))];
  qualitys[s] = qs.reduce((acc, q) => (acc[q] = q, acc), {});
  sources[s] = { name: CONFIG[s].name, type: 'music', actions: ['musicUrl'], qualitys: qs };
  idFieldsBySource[s] = [...new Set(apiList.flatMap(a => a.idField || []))];
});
qualitys.local = {};
sources.local = { name: '\u672c\u5730\u97f3\u4e50', type: 'music', actions: ['musicUrl', 'lyric', 'pic'], qualitys: [] };

const FALLBACK = {
  master: ['master', 'atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  atmos_plus: ['atmos_plus', 'atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  atmos: ['atmos', 'hires', 'flac24bit', 'flac', '320k', '128k'],
  hires: ['hires', 'flac24bit', 'flac', '320k', '128k'],
  flac24bit: ['flac24bit', 'flac', '320k', '128k'],
  flac: ['flac', '320k', '128k'],
  '320k': ['320k', '128k'],
  '128k': ['128k'],
};

const substitute = (val, map) => typeof val === 'string'
  ? val.replace(/\{(id|quality|keyword)\}/g, (_, k) => map[k] ?? '')
  : Array.isArray(val) ? val.map(v => substitute(v, map))
  : val && typeof val === 'object' ? Object.fromEntries(Object.entries(val).map(([k, v]) => [k, substitute(v, map)]))
  : val;

const hasPlaceholder = (api, name) => [api.api, api.body, api.headers].some(v => v && JSON.stringify(v).includes(`{${name}}`));

const resolveRedirectUrl = (resp, baseUrl) => resp.url
  ? asUrl(resp.url) || (() => { try { return new URL(resp.url, baseUrl).href; } catch { return null; } })()
  : null;

const buildParams = (api, info, quality, keyword) => {
  const needsId = hasPlaceholder(api, 'id');
  const needsKeyword = hasPlaceholder(api, 'keyword');
  const id = needsId ? getSongId(info, api.idField) : '';
  if (needsId && !id) throw new Error('\u7f3a\u5c11id\u5b57\u6bb5');
  if (needsKeyword && !keyword) throw new Error('\u7f3a\u5c11\u6b4c\u66f2\u540d');

  const map = { id, keyword, quality: api.quality ? api.quality[quality] : quality };
  let params = {
    url: substitute(api.api, map),
    headers: api.headers ? substitute(api.headers, map) : undefined,
    body: api.body ? substitute(api.body, map) : undefined
  };
  if (typeof api.before === 'function') params = api.before(params) || params;
  if (!params.url || /\{[^}]*\}/.test(params.url)) throw new Error('URL\u6a21\u677f\u672a\u914d\u7f6e');
  return params;
};

const runRaw = async (api, params) => {
  if (api.followRedirect === false) return params.url;
  const tryMethod = async method => {
    const r = await httpRequest(params.url, { method, headers: params.headers, timeout: api.timeout });
    if (r.statusCode >= 400) { const err = new Error(`\u72b6\u6001\u7801${r.statusCode}`); err.statusCode = r.statusCode; throw err; }
    return r;
  };
  const firstMethod = api.method || 'HEAD';
  let resp;
  try { resp = await tryMethod(firstMethod); }
  catch (e) { if (firstMethod === 'GET' || e.statusCode !== 405) throw e; resp = await tryMethod('GET'); }
  if ([301, 302, 303, 307, 308].includes(resp.statusCode)) {
    const abs = resolveRedirectUrl(resp, params.url);
    if (abs) return abs;
  }
  return params.url;
};

const runStandard = async (api, params) => {
  const resp = await httpRequest(params.url, {
    method: api.method || 'GET',
    headers: params.headers,
    body: params.body,
    timeout: api.timeout
  });
  if (api.followRedirect !== false && [301, 302, 303, 307, 308].includes(resp.statusCode)) {
    const abs = resolveRedirectUrl(resp, params.url);
    if (abs) return abs;
  }
  const direct = asUrl(resp.body);
  if (direct) return direct;
  const data = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body;
  const parsed = typeof api.after === 'function' ? api.after(data) : data;
  if (typeof parsed === 'string') { const u = asUrl(parsed); if (u) return u; }
  const result = findUrl(parsed, api.urlField || ['url', 'data.url', 'playUrl']);
  if (result) return result;
  throw new Error('\u54cd\u5e94\u4e2d\u672a\u627e\u5230\u6709\u6548\u94fe\u63a5');
};

const tryApi = async (s, info, quality) => {
  const apiList = CONFIG[s].apis;
  if (!apiList?.length) throw new Error('\u65e0API\u914d\u7f6e');
  const keyword = encodeURIComponent(info.name || info.songname || '');

  const run = async api => {
    const tag = api.api.split('?')[0].split('/').pop() || 'api';
    if (api.quality && !api.quality[quality]) throw new Error(`${tag}:\u4e0d\u652f\u6301${quality}`);
    try {
      const params = buildParams(api, info, quality, keyword);
      return await (api.raw ? runRaw(api, params) : runStandard(api, params));
    } catch (e) {
      throw new Error(`${tag}:${e.message}`);
    }
  };

  if (RACE_APIS) {
    try { return await Promise.any(apiList.map(run)); }
    catch (agg) { throw new Error(`\u6240\u6709API\u5747\u5931\u8d25(${quality}) [${(agg.errors || [agg]).map(e => e.message || String(e)).join(' | ')}]`); }
  }

  const fails = [];
  for (const api of apiList) {
    try { return await run(api); } catch (e) { fails.push(e.message || String(e)); }
  }
  throw new Error(`\u6240\u6709API\u5747\u5931\u8d25(${quality}) [${fails.join(' | ')}]`);
};

const inflight = Object.create(null);

const apis = sourceKeys.reduce((acc, s) => {
  acc[s] = {
    async musicUrl(info, quality) {
      if (!info) throw new Error('\u7f3a\u5c11musicInfo');
      const identity = getSongId(info, idFieldsBySource[s]) || [info.name, info.singer || info.artist].filter(Boolean).join('-');
      const key = `${s}_${identity || `anon${Math.random().toString(36).slice(2)}`}_${quality}`;
      const cached = getCache(key);
      if (cached) return cached;
      if (inflight[key]) return inflight[key];

      const run = (async () => {
        const fails = [];
        for (const q of FALLBACK[quality] || [quality]) {
          if (!qualitys[s].hasOwnProperty(q)) continue;
          try {
            const result = await tryApi(s, info, q);
            if (result) { setCache(key, result); return result; }
          } catch (e) { fails.push(e.message || String(e)); }
        }
        throw new Error(fails.length ? fails.join(' || ') : '\u6240\u6709\u97f3\u8d28\u5747\u5931\u8d25');
      })();

      inflight[key] = run;
      try { return await run; } finally { delete inflight[key]; }
    }
  };
  return acc;
}, {});

on(EVENT_NAMES.request, ({ source, action, info } = {}) => {
  if (!apis[source] || action !== 'musicUrl') return Promise.reject('\u4e0d\u652f\u6301');
  if (!qualitys[source]?.[info?.type]) return Promise.reject(`\u4e0d\u652f\u6301\u7684\u97f3\u8d28: ${info?.type}`);
  return apis[source].musicUrl(info.musicInfo, info.type).catch(e => Promise.reject(e.message));
});

send(EVENT_NAMES.inited, { openDevTools: false, sources });
});

__register('huanyin', function(__lx) {

const { EVENT_NAMES, request, on, send } = __lx

const cache = new Map()

on(EVENT_NAMES.request, ({ source, action, info }) => {
  if (action === 'musicUrl') {
    return getMusicUrl(source, info)
  }
  
  if (action === 'search' && source === 'mg') {
    return searchMiguMusic(info)
  }
  
  return Promise.reject(new Error('\u4e0d\u652f\u6301'))
})

async function getMusicUrl(source, info) {
  const quality = info.type || '128k'
  const musicInfo = info.musicInfo
  
  try {
    if (source === 'mg') {
      return await getMiguUrl(musicInfo)
    }
    
    const platformMap = {
      'tx': 'qq',
      'kw': 'kuwo', 
      'wy': 'netease'
    }
    
    const platform = platformMap[source]
    if (!platform) {
      throw new Error(`\u4e0d\u652f\u6301`)
    }
    
    const songId = musicInfo.songmid || musicInfo.id || musicInfo.mid
    if (!songId) {
      throw new Error('\u6ca1ID')
    }
    
    const qualityMap = {
      '128k': '128k',
      '320k': '320k',
      'flac': 'flac',
      'flac24bit': 'flac24bit'
    }
    
    const br = qualityMap[quality] || '128k'
    return `https://music-dl.sayqz.com/api/?source=${platform}&id=${songId}&type=url&br=${br}`
    
  } catch (err) {
    console.error(`[\u5e7b\u97f3] \u51fa\u9519:`, err.message)
    throw new Error(`${err.message}`)
  }
}

async function getMiguUrl(musicInfo) {
  if (!musicInfo.name) {
    throw new Error('\u8981\u6b4c\u540d')
  }
  
  const cacheKey = `${musicInfo.name}|${musicInfo.albumName || musicInfo.album || ''}|${musicInfo.singer || ''}`
  
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)
  }
  
  const songName = musicInfo.name
  const singer = musicInfo.singer || ''
  const album = musicInfo.albumName || musicInfo.album || ''
  
  
  const matches = []
  
  
  if (album) {
    matches.push({
      keyword: clean(songName + album),
      strict: true
    })
  }
  
  
  if (singer) {
    matches.push({
      keyword: clean(songName + singer),
      strict: true
    })
  }
  
  
  matches.push({
    keyword: clean(songName),
    strict: false
  })
  
  for (const match of matches) {
    try {
      const url = await fetchMiguUrl(match.keyword, match.strict ? musicInfo : null)
      if (url) {
        cache.set(cacheKey, url)
        return url
      }
    } catch (e) {
      
    }
  }
  
  throw new Error('\u54aa\u5495\u627e\u4e0d\u5230')
}

async function fetchMiguUrl(keyword, checkInfo) {
  const encoded = encodeURIComponent(keyword)
  const url = `https://api.xcvts.cn/api/music/migu?gm=${encoded}&n=1&num=1&type=json`
  
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('\u8d85\u65f6'))
    }, 3000)
    
    request(url, { method: 'GET', timeout: 3000 }, (err, resp) => {
      clearTimeout(timeout)
      
      if (err) {
        reject(new Error('\u7f51\u7edc\u95ee\u9898'))
        return
      }
      
      try {
        const text = resp.body
        const data = typeof text === 'string' ? JSON.parse(text) : text
        
        if (data.code === 200 && data.music_url) {
          
          if (checkInfo) {
            if (checkMatch(data, checkInfo)) {
              resolve(data.music_url)
            } else {
              reject(new Error('\u4fe1\u606f\u4e0d\u5bf9'))
            }
          } else {
            
            resolve(data.music_url)
          }
        } else {
          reject(new Error('\u6ca1\u94fe\u63a5'))
        }
      } catch (e) {
        reject(new Error('\u89e3\u6790\u51fa\u9519'))
      }
    })
  })
}

function checkMatch(apiData, musicInfo) {
  const apiTitle = (apiData.title || '').toLowerCase()
  const apiArtist = (apiData.artist || '').toLowerCase()
  const apiAlbum = (apiData.album || '').toLowerCase()
  
  const songName = (musicInfo.name || '').toLowerCase()
  const singer = (musicInfo.singer || '').toLowerCase()
  const album = ((musicInfo.albumName || musicInfo.album) || '').toLowerCase()
  
  
  if (!apiTitle.includes(songName) && !songName.includes(apiTitle)) {
    return false
  }
  
  
  if (album && apiAlbum && !apiAlbum.includes(album) && !album.includes(apiAlbum)) {
    return false
  }
  
  
  if (singer && apiArtist && !apiArtist.includes(singer) && !singer.includes(apiArtist)) {
    return false
  }
  
  return true
}

async function searchMiguMusic(info) {
  const keyword = info.keyword
  if (!keyword) {
    throw new Error('\u6ca1\u5173\u952e\u8bcd')
  }
  
  const page = info.page || 1
  const limit = Math.min(info.limit || 10, 20)
  
  const results = []
  const searchKeyword = keyword.trim()
  
  
  for (let i = 1; i <= 3 && results.length < limit; i++) {
    try {
      const song = await searchMigu(searchKeyword, i)
      if (song) {
        results.push(song)
      }
    } catch (e) {
      
    }
    
    
    if (i < 3) {
      await sleep(100)
    }
  }
  
  if (results.length === 0) {
    throw new Error('\u6ca1\u627e\u5230')
  }
  
  return results
}

async function searchMigu(keyword, page) {
  const encoded = encodeURIComponent(keyword)
  const url = `https://api.xcvts.cn/api/music/migu?gm=${encoded}&n=${page}&num=1&type=json`
  
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('\u8d85\u65f6'))
    }, 2000)
    
    request(url, { method: 'GET', timeout: 2000 }, (err, resp) => {
      clearTimeout(timeout)
      
      if (err) {
        reject(new Error('\u7f51\u7edc\u95ee\u9898'))
        return
      }
      
      try {
        const text = resp.body
        const data = typeof text === 'string' ? JSON.parse(text) : text
        
        if (data.code === 200) {
          const song = {
            name: data.title || keyword,
            singer: data.artist || '',
            albumName: data.album || '',
            id: `mg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
            source: 'mg',
            interval: data.duration || '00:00'
          }
          resolve(song)
        } else {
          reject(new Error('\u6ca1\u641c\u5230'))
        }
      } catch (e) {
        reject(new Error('\u89e3\u6790\u51fa\u9519'))
      }
    })
  })
}

function clean(text) {
  if (!text) return ''
  return text
    .replace(/\(\s*Live\s*\)/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, '')
    .trim()
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: {
    tx: {
      name: 'QQ\u97f3\u4e50',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac', 'flac24bit']
    },
    kw: {
      name: '\u9177\u6211\u97f3\u4e50',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac', 'flac24bit']
    },
    wy: {
      name: '\u7f51\u6613\u4e91\u97f3\u4e50',
      type: 'music',
      actions: ['musicUrl'],
      qualitys: ['128k', '320k', 'flac', 'flac24bit']
    },
    mg: {
      name: '\u54aa\u5495\u97f3\u4e50',
      type: 'music',
      actions: ['musicUrl', 'search'],
      qualitys: ['128k', '320k'],
      supportSearchSuggestions: false
    }
  }
})

console.log('[\u5e7b\u97f3\u97f3\u6e90] \u5c31\u7eea')
});

__register('1010-mobile', function(__lx) {



const { EVENT_NAMES, request, on, send } = __lx


const CFG = {
  reqTimeout: 8000,      
  concurrent: 3,         
  cacheTTL: 3 * 60 * 60 * 1000,  
  cacheMax: 600,         
  failThreshold: 3,      
  cooldown: 10 * 60 * 1000,      
  enablePrecheck: true,  
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'


const PLATFORM_NAMES = { wy: '\u7f51\u6613\u4e91\u97f3\u4e50', tx: 'QQ\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50' }

const PLATFORM_QUALITY = {
  wy: ['flac', '320k', '128k'],
  tx: ['flac', '320k', '128k'],
  kw: ['flac', '320k', '128k'],
  kg: ['flac', '320k', '128k'],
  mg: ['320k', '128k'],
}

const HIRES = new Set(['24bit', 'flac', 'flac24bit', 'hires', 'master', 'atmos'])


function httpGet(url, opts = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      method: opts.method || 'GET',
      timeout: opts.timeout || CFG.reqTimeout,
      headers: Object.assign({ 'User-Agent': UA }, opts.headers || {}),
    }
    if (opts.body) options.body = opts.body
    request(url, options, (err, res) => {
      if (err) return reject(new Error('\u8bf7\u6c42\u5931\u8d25:' + (err && err.message ? err.message : err)))
      const status = (res && res.statusCode) || 0
      if (status >= 400) return reject(new Error('HTTP ' + status))
      let body = res && res.body
      if (typeof body === 'string') {
        const t = body.trim()
        if (t.charAt(0) === '{' || t.charAt(0) === '[' || t.charAt(0) === '"') {
          try { body = JSON.parse(t) } catch (e) {  }
        }
      }
      resolve(body)
    })
  })
}


const BAD_EXT = /\.(jpe?g|png|gif|webp|svg|ico|css|js|json|html?|txt|xml)(\?|$)/i


function pickUrl(body, depth = 0) {
  if (!body || depth > 6) return null
  if (typeof body === 'string') {
    const t = body.trim()
    if (/^https?:\/\/\S+$/.test(t) && !BAD_EXT.test(t)) return t
    const m = /https?:\/\/[\w\-._~:/?#[\]@!$&'()*+,;=%]{20,800}/.exec(t)
    if (m) {
      const u = m[0].replace(/["'\\)\]}>,]+$/g, '')
      if (!BAD_EXT.test(u)) return u
    }
    return null
  }
  if (Array.isArray(body)) {
    for (const v of body) { const r = pickUrl(v, depth + 1); if (r) return r }
    return null
  }
  if (typeof body === 'object') {
    const preferred = ['url', 'musicUrl', 'music_url', 'playUrl', 'play_url', 'link', 'song_url', 'mp3', 'src', 'audio', 'download', 'data']
    for (const k of preferred) if (body[k] != null) { const r = pickUrl(body[k], depth + 1); if (r) return r }
    for (const k of Object.keys(body)) {
      if (preferred.indexOf(k) >= 0) continue
      const r = pickUrl(body[k], depth + 1)
      if (r) return r
    }
  }
  return null
}

function isLikelyAudio(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) && url.length > 15 && !BAD_EXT.test(url)
}


function pickField(obj, names) {
  if (!obj) return ''
  for (const n of names) {
    if (obj[n] !== undefined && obj[n] !== null && String(obj[n]) !== '') return String(obj[n])
  }
  return ''
}


function getSongId(platform, mi) {
  if (!mi) return ''
  switch (platform) {
    case 'kg': return pickField(mi, ['hash', 'songmid', 'id', 'mhash'])
    case 'tx': return pickField(mi, ['songmid', 'mid', 'strMediaMid', 'id'])
    case 'kw': return pickField(mi, ['songmid', 'rid', 'id'])
    case 'mg': return pickField(mi, ['songmid', 'copyrightId', 'id'])
    default: return pickField(mi, ['songmid', 'id'])
  }
}

function getSongName(mi) { return pickField(mi, ['name', 'songName', 'title']) }
function getSinger(mi) {
  const s = pickField(mi, ['singer', 'artist', 'author'])
  if (s && s !== 'Unknown') return s
  const arr = mi && (mi.singers || mi.artists)
  if (Array.isArray(arr) && arr.length) {
    return arr.map(x => (typeof x === 'string' ? x : (x && (x.name || x.singer)) || '')).filter(Boolean).join('\u3001')
  }
  return ''
}


function singerHit(a, b) {
  if (!a || !b) return true
  const norm = s => String(s).replace(/[\s\u3001,\uff0c\u00b7.\u3002&/]/g, '').toLowerCase()
  const A = norm(a), B = norm(b)
  if (!A || !B) return true
  return A.indexOf(B) >= 0 || B.indexOf(A) >= 0
}


function selectQuality(requested, list) {
  const q = String(requested || '128k').toLowerCase()
  if (list.indexOf(q) >= 0) return q
  const order = ['flac24bit', 'flac', '320k', '192k', '128k']
  const idx = order.indexOf(q)
  if (idx >= 0) {
    for (let i = idx; i < order.length; i++) if (list.indexOf(order[i]) >= 0) return order[i]
  }
  return list[list.length - 1]
}


const WY_BR = { flac: '999000', '320k': '320000', '192k': '192000', '128k': '128000' }
const GD_BR = { flac: '999', '320k': '320', '192k': '192', '128k': '128' }
const KW_BR = { flac: '2000kflac', '320k': '320kmp3', '192k': '192kmp3', '128k': '128kmp3' }
const HYW_Q = { flac: 'flac', '320k': '320k', '192k': '192k', '128k': '128k' }

const enc = v => encodeURIComponent(String(v === undefined || v === null ? '' : v))


const CHAIN = {
  wy: [
    {
      name: '\u7f51\u6613\u5b98\u65b9',
      build: c => `https://music.163.com/api/song/enhance/player/url?id=${enc(c.id)}&ids=%5B${enc(c.id)}%5D&br=${WY_BR[c.q] || '320000'}`,
      parse: b => pickUrl(b),
      headers: { Referer: 'https://music.163.com/' },
    },
    {
      name: '\u661f\u6d77GD',
      build: c => `https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=${enc(c.id)}&br=${GD_BR[c.q] || '320'}`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u6eaf\u97f3163',
      build: c => `https://oiapi.net/api/Music_163?id=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u7b12\u9b3c\u9b3c',
      build: c => `https://api.cenguigui.cn/api/netease/music_v1.php?id=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      name: 'HYW',
      build: c => `https://103.79.184.97/api/music/url?source=wy&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      name: 'Bugpk\u5916\u94fe',
      build: c => `https://api.bugpk.com/api/163_music?type=json&ids=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      
      name: 'ikun\u5206\u4eab',
      build: c => `https://api.ikunshare.com/url?source=${c.platform}&songId=${enc(c.id)}&quality=${enc(c.q)}`,
      parse: b => (b && typeof b === 'object' && b.url) ? b.url : pickUrl(b),
      headers: { 'X-Request-Key': '' },
    },
    {
      
      name: '\u5e7b\u97f3\u89e3\u6790',
      build: c => `https://music-dl.sayqz.com/api/?source=netease&id=${enc(c.id)}&type=url&br=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
    {
      
      name: 'FFAPI\u7f51\u6613',
      build: c => `https://ffapi.cn/int/v1/netease_url?id=${enc(c.id)}&quality=exhigh`,
      parse: b => (b && typeof b === 'object' && typeof b.url === 'string' && /^https?:\/\//.test(b.url)) ? b.url : pickUrl(b),
    },
    {
      
      name: 'Lzm\u7f51\u6613',
      build: c => `https://music.lzmhhh.com/api/music/url`,
      opts: c => ({
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Referer: 'https://music.lzmhhh.com/',
        },
        body: `id=${enc(c.id)}&type=wy`,
      }),
      parse: b => (b && typeof b === 'object' && typeof b.data === 'string' && /^https?:\/\//.test(b.data)) ? b.data : pickUrl(b),
    },
  ],
  tx: [
    {
      name: 'Vkeys',
      build: c => `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      name: 'Vkeys\u65e0\u635f',
      build: c => `https://api.vkeys.cn/music/tencent/song/link?mid=${enc(c.id)}`,
      parse: b => pickUrl(b),
      hiresOnly: true, 
    },
    {
      name: 'HYW',
      build: c => `https://103.79.184.97/api/music/url?source=tx&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u6d41\u4e91BaiMusic',
      build: c => `https://api.liuyunidc.cn/baimusic/musicurl.php?source=tx&musicId=${enc(c.id)}`,
      parse: b => pickUrl(b),
    },
    {
      
      name: '\u5e7b\u97f3\u89e3\u6790',
      build: c => `https://music-dl.sayqz.com/api/?source=qq&id=${enc(c.id)}&type=url&br=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
    {
      
      
      name: '\u5de1\u56de\u5bfaQQ',
      build: c => `https://api.xunhuisi.store/API/QQMusic/Song.php?mid=${enc(c.id)}&type=json`,
      parse: b => (b && typeof b === 'object' && typeof b.music_url === 'string' && /^https?:\/\//.test(b.music_url.trim())) ? b.music_url.trim() : pickUrl(b),
    },
  ],
  kw: [
    {
      name: '\u9177\u6211\u5b98\u65b9nmobi',
      build: c => `https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=${enc(c.id)}&br=${KW_BR[c.q] || '320kmp3'}`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u9177\u6211\u5b98\u65b9mobi',
      build: c => `https://mobi.kuwo.cn/mobi.s?f=web&type=convert_url_with_sign&rid=${enc(c.id)}&br=${KW_BR[c.q] || '320kmp3'}`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u9177\u6211antiserver',
      build: c => `https://antiserver.kuwo.cn/anti.s?type=convert_url&rid=${enc(c.id)}&format=mp3&response=url`,
      parse: b => pickUrl(b),
    },
    {
      name: 'HYW',
      build: c => `https://103.79.184.97/api/music/url?source=kw&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      
      name: 'ikun\u5206\u4eab',
      build: c => `https://api.ikunshare.com/url?source=${c.platform}&songId=${enc(c.id)}&quality=${enc(c.q)}`,
      parse: b => (b && typeof b === 'object' && b.url) ? b.url : pickUrl(b),
      headers: { 'X-Request-Key': '' },
    },
    {
      
      name: '\u5e7b\u97f3\u89e3\u6790',
      build: c => `https://music-dl.sayqz.com/api/?source=kuwo&id=${enc(c.id)}&type=url&br=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
  ],
  kg: [
    {
      name: 'HYW',
      build: c => `https://103.79.184.97/api/music/url?source=kg&songId=${enc(c.id)}&quality=${HYW_Q[c.q] || '320k'}&key=6C1F-53W0-GRKI-EVFG`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u6d77\u68e0\u5907\u7528',
      build: c => `https://music.haitangw.cc/kgqq/kg.php?type=mp3&id=${enc(c.id)}&level=${enc(c.q)}`,
      parse: b => pickUrl(b),
    },
    {
      name: '\u5ff5\u5fc3\u5907\u7528',
      build: c => `https://music.nxinxz.com/kgqq/kg.php?id=${enc(c.id)}&level=${enc(c.q)}&type=mp3`,
      parse: b => pickUrl(b),
    },
  ],
  mg: [
    {
      name: '\u6eaf\u97f3\u54aa\u5495',
      build: c => `https://oiapi.net/api/MiGu_Music?msg=${enc(c.name)}&n=1&type=json`,
      
      parse: (b, c) => {
        const d = b && b.data
        if (!d) return pickUrl(b)
        const got = pickField(d, ['singer', 'singers', 'artist'])
        if (!singerHit(got, c.singer)) return null
        return pickField(d, ['url', 'musicUrl', 'playUrl']) || pickUrl(d)
      },
    },
    {
      name: '\u6eaf\u97f3\u54aa\u5495(\u6b4c\u624b)',
      build: c => `https://oiapi.net/api/MiGu_Music?msg=${enc(c.name + ' ' + c.singer)}&n=1&type=json`,
      parse: (b, c) => {
        const d = b && b.data
        if (!d) return pickUrl(b)
        return pickField(d, ['url', 'musicUrl', 'playUrl']) || pickUrl(d)
      },
    },
    {
      name: 'XCVTS\u54aa\u5495',
      build: c => `https://api.xcvts.cn/api/music/migu?gm=${enc(c.name)}`,
      parse: b => pickUrl(b),
    },
  ],
}


const health = Object.create(null)   
function isCooling(name) {
  const h = health[name]
  if (!h) return false
  return h.fail >= CFG.failThreshold && Date.now() < h.until
}
function markOk(name) { if (health[name]) health[name].fail = 0 }
function markFail(name) {
  const h = health[name] || (health[name] = { fail: 0, until: 0 })
  h.fail += 1
  if (h.fail >= CFG.failThreshold) h.until = Date.now() + CFG.cooldown
}


const cache = new Map()
function cacheGet(key) {
  const hit = cache.get(key)
  if (!hit) return null
  if (Date.now() - hit.t > CFG.cacheTTL) { cache.delete(key); return null }
  return hit.url
}
function cacheSet(key, url) {
  cache.set(key, { url, t: Date.now() })
  if (cache.size > CFG.cacheMax) {
    const first = cache.keys().next().value
    cache.delete(first)
  }
}


function precheck(url) {
  if (!CFG.enablePrecheck) return Promise.resolve(true)
  return new Promise(resolve => {
    let settled = false
    const done = v => { if (!settled) { settled = true; resolve(v) } }
    const timer = setTimeout(() => done(true), 4000) 
    try {
      request(url, { method: 'GET', timeout: 3500, headers: { 'User-Agent': UA, Range: 'bytes=0-511' } }, (err, res) => {
        clearTimeout(timer)
        if (err) return done(true)
        const code = (res && res.statusCode) || 0
        if (code === 0 || code >= 400) return done(false)
        const body = res && res.body
        if (typeof body === 'string' && (/^\s*<(!doctype|html)/i.test(body) || /^\s*\{/.test(body))) return done(false)
        done(true)
      })
    } catch (e) { clearTimeout(timer); done(true) }
  })
}


async function runLink(link, ctx) {
  const url = link.build(ctx)
  
  
  const o = (typeof link.opts === 'function' ? link.opts(ctx) : link.opts) || {}
  const body = await httpGet(url, {
    method: o.method,
    body: o.body,
    headers: Object.assign({}, link.headers || {}, o.headers || {}),
    timeout: CFG.reqTimeout,
  })
  const direct = link.parse ? link.parse(body, ctx) : pickUrl(body)
  if (!isLikelyAudio(direct)) throw new Error('\u672a\u53d6\u5230\u76f4\u94fe')
  if (!(await precheck(direct))) throw new Error('\u76f4\u94fe\u4e0d\u53ef\u64ad\u653e')
  return direct
}


async function getUrl(platform, musicInfo, requestedQuality) {
  const qualitys = PLATFORM_QUALITY[platform]
  if (!qualitys) throw new Error('\u4e0d\u652f\u6301\u7684\u5e73\u53f0: ' + platform)
  const q = selectQuality(requestedQuality, qualitys)
  const id = getSongId(platform, musicInfo)
  const name = getSongName(musicInfo)
  const singer = getSinger(musicInfo)
  if (!id && platform !== 'mg') throw new Error('\u7f3a\u5c11\u6b4c\u66f2 ID')
  if (!name && platform === 'mg') throw new Error('\u7f3a\u5c11\u6b4c\u66f2\u540d')

  const ctx = { id, name, singer, q, platform, hires: HIRES.has(String(requestedQuality || '').toLowerCase()) }

  const ck = platform + ':' + id + ':' + q
  const cached = cacheGet(ck)
  if (cached) return cached

  let links = (CHAIN[platform] || []).filter(l => !isCooling(l.name))
  
  if (ctx.hires) {
    links = links.filter(l => l.hiresOnly).concat(links.filter(l => !l.hiresOnly))
  } else {
    links = links.filter(l => !l.hiresOnly) 
  }
  if (!links.length) links = (CHAIN[platform] || []).slice()

  const errors = []
  const batch = links.slice(0, CFG.concurrent)
  if (batch.length) {
    const results = await Promise.allSettled(batch.map(l =>
      runLink(l, ctx).then(u => { markOk(l.name); return { link: l, url: u } })
    ))
    
    for (let i = 0; i < results.length; i++) {
      const r = results[i]
      if (r.status === 'fulfilled') { cacheSet(ck, r.value.url); return r.value.url }
      markFail(batch[i].name)
      errors.push(batch[i].name + ':' + ((r.reason && r.reason.message) || '\u5931\u8d25'))
    }
  }
  
  for (const l of links.slice(CFG.concurrent)) {
    try {
      const u = await runLink(l, ctx)
      markOk(l.name)
      cacheSet(ck, u)
      return u
    } catch (e) {
      markFail(l.name)
      errors.push(l.name + ':' + (e.message || '\u5931\u8d25'))
    }
  }
  throw new Error('\u5168\u90e8\u94fe\u8def\u5931\u8d25 \u2192 ' + errors.join(' | '))
}


const sourceConfig = {}
Object.keys(PLATFORM_QUALITY).forEach(p => {
  sourceConfig[p] = {
    name: PLATFORM_NAMES[p],
    type: 'music',
    actions: ['musicUrl'],
    qualitys: PLATFORM_QUALITY[p],
  }
})

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== 'musicUrl') return Promise.reject(new Error('action not support'))
  if (!sourceConfig[source]) return Promise.reject(new Error('source not support'))
  const musicInfo = info && info.musicInfo
  if (!musicInfo) return Promise.reject(new Error('\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574'))
  return getUrl(source, musicInfo, (info && info.type) || '128k')
})

send(EVENT_NAMES.inited, { openDevTools: false, sources: sourceConfig })

console.log('1010\ud83c\udfb5\u97f3\u6e90 v1.2.0 \u5df2\u52a0\u8f7d \u2014\u2014 \u5e73\u53f0: wy/tx/kw/kg/mg')

});

__register('changqing', function(__lx) {

const{EVENT_NAMES:_pVHY,request:_Upx,on:_ej,send:_MBDf}=__lx,_jd=((r,e,t)=>{let n="",l=18306;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([-12019,35139,4763,23612,-13317],[20096,49526,19164,38015,1087,41218,5281,59913],14374),_qw=(((r,e,t)=>[-27579,-3624,-3882,36109,-28559,-7248,-28915,-3615,-3953,-29284,-28547,-7246,35795,-3613,-3947,36171,35430,-7187,35801,-3613,-3949,36170,35438,14073,35737,10481,10831,-29226,-28512].reduce((r,n,l)=>{let o=(n+t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:1944}).r)(0,[65121,25714,40152,65497,781,22080],29328)+((r,e,t)=>[69612,48089,64052,73976,34653,45699,70685,41529,66949,48101,64047,73981,78385,45701,42342,71558,46147,64930,64051,73978,34662,45678].reduce((r,n,l)=>{let o=(n-t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:58586}).r)(0,[43195,41191,40293,15311,54624,43590,18586,17734],23751)).slice(3,-1),_dab={kg:{"128k":((r,e,t)=>{let n="",l=47683;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([31797,60625,58683,34324,60622,58667,34328,60610],[41858,51551,49319],9607),"320k":((r,e,t)=>[31045,28879,-1487,-14968,-19240,32122].map((r,n)=>String.fromCharCode(r+t^e[n%e.length])).join(""))(0,[57176,54975,24641,11241,6839,58138,3164],26104),flac:(((r,e,t)=>[73700,23627,31143].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:32851}).r)(0,[23876,6610,14103,63412,49477,60840,13412],17063)+((r,e,t)=>[4294905653,4294939500,4294918863,4294905650,4294939503].reduce((r,n,l)=>r+String.fromCharCode((n^e[l%e.length])+t),""))(0,[41845,16175,61064],21548)+((r,e,t)=>[22590,4294927095,4294906889].reduce((r,n,l)=>{let o=(n^e[l%e.length])+t+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:5305}).r)(0,[53275,65136,34928],25479)+((r,e,t)=>{let n="",l=51147;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([33112,71248,61986,56634],[38660,58829,49577,44214],12402)).slice(3,-4)},tx:{"128k":(((r,e,t)=>[4294922051].map((r,n)=>String.fromCharCode((r^e[n%e.length])+t)).join(""))(0,[52227,59698,55782,25548],32051)+((r,e,t)=>{let n="",l=63249;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([40126,13180,74737,2529],[57164,2541,6540,13180,23298,58683,57616,19692],14992)+((r,e,t)=>[4294960094,4294923457].reduce((r,n,l)=>{let o=(n^e[l%e.length])+t^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:19364}).r)(0,[6815,63815,49021,18185],21119)+((r,e,t)=>{let n="",l=57991;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([29404,29665,-14194,25318,13319],[56083,14351,58180,46894,30712,44966,53656,52753],21532)).slice(1,-3),"320k":((r,e,t)=>[30663,76028,61114,23378,74765,76046].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:62881}).r)(0,[53523,54801,39898,2147],21232),flac:(((r,e,t)=>[4294918722,4294946746].reduce((r,n,l)=>{let o=(n^e[l%e.length])+t^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:2560}).r)(0,[52456,11040,3634,56489,62954],31643)+((r,e,t)=>{let n="",l=63658;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([82647,23994,27675,62380],[59681,2456,6107,40845,23632],21534)+((r,e,t)=>{let n="",l=44229;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([38643,721,82180,114339,59996,50501],[59713,11989,27385,38238,50766],11268)+((r,e,t)=>[26266,27769].reduce((r,n,l)=>r+String.fromCharCode((n^e[l%e.length])-t),""))(0,[31060,29695,33776,33010,41746,42701,58592],8036)).slice(4,-2)},wy:{"128k":(((r,e,t)=>{let n="",l=40217;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([65043,27202],[56732,43585,2593,56471,54840,12229,5327],16317)+((r,e,t)=>[29351,71575].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:27251}).r)(0,[20794,57389,20702],14189)+((r,e,t)=>{let n="",l=38146;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([57625,15971,55368],[33022,18662,7462,54883,10988,18224],2696)+((r,e,t)=>[29033,53620,88915,28998].reduce((r,n,l)=>r+String.fromCharCode(n-t^e[l%e.length]),""))(0,[4697,29233,64582],24369)).slice(2,-1),"320k":((r,e,t)=>[23780,40257,41692,23792,40258,41692].reduce((r,n,l)=>r+String.fromCharCode(n+t^e[l%e.length]),""))(0,[40439,56727,58338],16558),flac:(((r,e,t)=>{let n="",l=53812;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([50615,41360,40555,16902,1285],[6364,42678,41836,18179,2531,12484,25837,11223],1274)+((r,e,t)=>{let n="",l=42276;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([60691,47880,15946],[63078,31511,65109],16346)+((r,e,t)=>{let n="",l=44818;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([40785,14487,57518],[16679,6018,53222,25206,22006],12053)+((r,e,t)=>[28405,37293,57994].reduce((r,n,l)=>{let o=(n+t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:51150}).r)(0,[20068,39348,5441,36239,7639],2055)).slice(2,-4)},kw:{"128k":(((r,e,t)=>[4294919150,4294962251,4294903905,4294922233,4294919125,4294962264,4294903884,4294922198,4294919131].map((r,n)=>String.fromCharCode((r^e[n%e.length])+t)).join(""))(0,[42873,2298,60627,43878],7106)+((r,e,t)=>{let n="",l=1499;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([43686],[48896,8215,3707,49407,50059,37576],4100)).slice(1,-1),"320k":((r,e,t)=>{let n="",l=14379;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([55440,34383,84049,67139,54932,79326],[17072,10400,60079,43184,30988,55363,51058],23954),flac:(((r,e,t)=>[38404,62944,31330].reduce((r,n,l)=>r+String.fromCharCode(n-t^e[l%e.length]),""))(0,[27962,52550,20975,44438],10403)+((r,e,t)=>[66130,36049,64579,2285,40921,31356].reduce((r,n,l)=>{let o=(n^e[l%e.length])-t^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:55198}).r)(0,[10839,56518,44108,22725,53205],20492)+((r,e,t)=>[44163,-10439].reduce((r,n,l)=>{let o=n+t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:14399}).r)(0,[50365,10123,6043],20580)+((r,e,t)=>{let n="",l=54868;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([70616,799,39740],[7501,15321,41952,11570,10594,4446,39281,41419],14446)).slice(4,-2)},mg:{"128k":(((r,e,t)=>{let n="",l=54823;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([33114,62707,76910],[10540,35150,20936,733,22769,34334],32329)+((r,e,t)=>{let n="",l=8063;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([13792,45367,28051,6885],[652,39167,21824],6220)+((r,e,t)=>{let n="",l=3720;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([59182,34742,77996,82258],[38985,62913,19664,50114,52730],32127)+((r,e,t)=>[64141,71780,40004].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:52641}).r)(0,[1199,59209,27419,40875],12579)).slice(4,-2),"320k":((r,e,t)=>[41370,12309,41204,34636,140,5825].reduce((r,n,l)=>{let o=(n+t^e[l%e.length])+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:44670}).r)(0,[33950,25575,11043,47914,52117,19105],13279),flac:((r,e,t)=>{let n="",l=53828;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([15491,48974,48603,7593,50957,29454,3090,4659],[46061,58515,58113,17131,60496,39001,12610,14197],9538)}},_ru={kg:{musicUrl(r,e){let t="";const n=r.hash;return console.log(e,n),t=`http://yinyue.haitangw.net/kg/kg_song_kw.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},tx:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/qq/qq_kw.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},wy:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/wy/wy.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},kw:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/kw/kw.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}},mg:{musicUrl(r,e){let t="";const n=r.songmid;return console.log(e,n),t=`http://yinyue.haitangw.net/mg/migu.php?type=mp3&id=${n}&level=${e}`,new Promise(r=>{r(t)})}}},_nzi=(r,e)=>{const t=r.split(((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode(r[n]+t^e[n%e.length])+l;return l})([28528],[43730,50390,36764,24934,6264,37200],15244)).map(Number),n=e.split(((r,e,t)=>{let n="",l=26716;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([13822],[62765,57060,16736,31878,17439],26465)).map(Number);for(let r=0;r<Math.max(t.length,n.length);r++){const e=t[r]||0,l=n[r]||0;if(e>l)return 1;if(e<l)return-1}return 0},_ui=async()=>new Promise((r,e)=>{var t,n;_Upx(_qw,{method:(t=[5984,46691,64106,18135,43054,24446,64421],n=675,[40449,111810,63704].reduce((r,e,l)=>{let o=(e^t[l%t.length])-n+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:31113}).r),timeout:3e3},(e,t)=>{if(e||t.statusCode!==99924+99724-99724)return console.log((n=[31241,50954,25722,36285],l=26134,[4294946959,4294929925,4294966913,4294906003,4294945890,43764,17267].reduce((r,e,t)=>{let o=(e^n[t%n.length])+l^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:22620}).r),e||t.statusMessage),void r(null);var n,l,o,g;try{const e=t.body;_nzi(_jd,e.version)<0?r({version:e.version,updateUrl:e.updateUrl,description:e.description||""}):r(null)}catch(e){console.log((((r,e,t)=>{let n="",l=14636;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([18506,19041,11183,-6585],[27388,20491,28406,49785],25983)+((r,e,t)=>{let n="",l=617;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([6806,35855,79494],[39149,41987,9406,15004,54244,53500,4002,5596],7508)+(o=[32034,43333,50685,62558,40048,30532,31340,38983],g=20720,[32566,26843,-5041,30394].reduce((r,e,t)=>{let n=(e+g^o[t%o.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:41693}).r)+((r,e,t)=>{let n="",l=29273;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([16290,10773,24328],[34705,27682,6871,27245,13958],17872)).slice(3,-2),e),r(null)}})});_ej(_pVHY.request,({source:r,action:e,info:t})=>{if(e===((r,e,t)=>{let n="",l=50602;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([4811,-5508,-24438,-22566,-10332,10550,29479,-22578],[45619,24745,59729,57865],30245))return console.log(_ru[r].musicUrl(t.musicInfo,_dab[r][t.type]),r),_ru[r].musicUrl(t.musicInfo,_dab[r][t.type])}),_ui().then(r=>{if(r){const e=`\u53d1\u73b0\u65b0\u7248\u672c v${r.version}\n${r.description?(E=[1197,22908,59164,138,34923],z=17761,[29078,5335,36296,-15019,36487,-16554].reduce((r,e,t)=>{let n=e+z^E[t%E.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:54446}).r+r.description+(N=[663,47639,44837,35575,53319,17753,22587,20151],T=15611,[2474].reduce((r,e,t)=>{let n=(e^N[t%N.length])+T^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:18482}).r)):""}\u8bf7\u66f4\u65b0\u540e\u4f7f\u7528`;return _MBDf(_pVHY.updateAlert,{log:e,updateUrl:r.updateUrl}),void console.log(((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode((r[n]^e[n%e.length])+t)+l;return l})([4294922338,37571,4294927335,45803,4294927951,4294908011,38227,34962,4294926627,4294920067,4294909775,34653,4294919439,4294933269,4294920778,4294929721,4294930814,4294934028,4294922533,4294909785],[45931,36907,38671],28872),r)}var e,t,n,l,o,g,h,C,i,u,p,d,f,a,m,c,S,s,y,_,w,k,q,v,U,j,$,x,b,M,D,P,V,H,Y,B,N,T,E,z;console.log(((r,e,t)=>{let n="",l=47455;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([-2975,48916,26137,57241,944,12197,2226,24794,20086,12170,11074,48669,29220,-4561],[46412,10641,35285,62413,8406],7255)),_MBDf(_pVHY.inited,{openDevTools:!1,sources:{kg:{name:((r,e,t)=>{let n="",l=2179;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([5087,32601,16900,19657],[35771,6193,15860,864,57452,22072],26740),type:((r,e,t)=>{let n="",l=40859;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([33168,5644,81914,85549,95007],[20629,26167,20427,15876,818,64896,4186],28723),actions:[(Y=[22202,7893,59220,31302,453,32352,32317],B=18724,[32653,-10846,40531,12537,-18310].reduce((r,e,t)=>{let n=e+B^Y[t%Y.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:40534}).r+(V=[57088,17587,17563,8324,14802],H=3398,[53947,18698,18740,11565,13385].map((r,e)=>String.fromCharCode((r^V[e%V.length])-H)).join(""))+(D=[17093,29549,5096,44939],P=14853,[52053,50844,75316,59795].reduce((r,e,t)=>{let n=(e-P^D[t%D.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:11485}).r)).slice(4,-2)],qualitys:[(b=[41970,51754,22874,61137,17831,11705,37907,61704],M=25490,[5459,43455,15046,36148].reduce((r,e,t)=>{let n=(e^b[t%b.length])-M^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:21310}).r),($=[6158,14165,51602],x=20876,[18865,26347,38958,18937].reduce((r,e,t)=>r+String.fromCharCode((e^$[t%$.length])-x),"")),((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode((r[n]^e[n%e.length])+t)+l;return l})([4294933143,4294913668,4294906080,4294907723],[37411,50750,63567,65530],6066)]},tx:{name:(U=[15377,6279,25210,32031,45765,51640,33772,13165],j=8981,[77162,15262,55530,42093].reduce((r,e,t)=>{let n=(e^U[t%U.length])-j+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:4622}).r),type:(q=[26104,17983,35047,10188,2076,55945,12952],v=26992,[4294940094,4294955175,7785,45386,40598].reduce((r,e,t)=>{let n=(e^q[t%q.length])+v+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:42679}).r),actions:[(((r,e,t)=>{let n="",l=51681;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([4294960211,4294947929,24038,4294936818,4294961938],[22873,12971,56143,3632,28157],31038)+(w=[5221,63017,42253,50061,2278],k=23114,[25891,86137,65377,73169].reduce((r,e,t)=>{let n=e-k^w[t%w.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:7881}).r)+((r,e,t)=>{let n="",l=31703;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([25459,15376],[64075,8653,63392,10667,37637],7606)+(y=[41981,43205,8928,60917,17968,7485,50432,49699],_=32333,[120960,120532,23739].reduce((r,e,t)=>{let n=(e^y[t%y.length])-_+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:828}).r)).slice(4,-2)],qualitys:[((r,e,t)=>{let n="",l=28001;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([33389,4294935672,4294903649,4294907758],[60217,30847,64367],1020),(S=[51141,49905,57530,17853],s=24095,[34595,4294927123,4294918489,4294961025].reduce((r,e,t)=>{let n=(e^S[t%S.length])+s^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:40758}).r),((r,e,t)=>{let n="",l=4300;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([8609,35084,45461,48242],[28989,46832,36458,33670],16370)]},wy:{name:(m=[48059,17075,11103],c=32742,[81958,49827,81083,57854].reduce((r,e,t)=>{let n=e-c^m[t%m.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:31628}).r),type:((r,e,t)=>{let n="",l=60889;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([127920,40746,55785,33034,40740],[51163,55781,40788],18103),actions:[(f=[19947,42042,38308,7584,62495,60256],a=24177,[4294962199,4294903358,4294916006,4294949976,4294923757,4294920836,4294963178,4294903233].reduce((r,e,t)=>r+String.fromCharCode((e^f[t%f.length])+a),""))],qualitys:[((r,e,t)=>{let n="",l=50307;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([32995,23896,41586,51516],[21783,28185,45886,55725,20478,26410],4290),((r,e,t)=>{let n="";for(let l=0;l<r.length;l++)n+=String.fromCharCode((r[l]^e[l%e.length])+t);return n})([4294911217,4294963169,4294954569,4294940379],[55571,4608,13206,26817,23617,57555,53321,34621],593),(p=[25091,9227,11163,44421,33020,3831],d=12485,[70570,21702,23643,56908].reduce((r,e,t)=>{let n=e-d^p[t%p.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:32896}).r)]},kw:{name:(i=[27591,44663,48145,16848,8007,27851,17059,54975],u=29386,[-4172,15281,-18269,33987].reduce((r,e,t)=>{let n=(e+u^i[t%i.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:63154}).r),type:((r,e,t)=>{let n="",l=16404;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([-11448,10271,38459,-1211,19647],[52473,24959,12397,52075,31213],14680),actions:[(((r,e,t)=>{let n="",l=56957;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([12255,114565,37172,431,114675],[18426,63928,55105],17997)+((r,e,t)=>{let n="",l=5849;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([29857,34912,62334,66253,50878,25128],[8720,18517,45899,49899,34467],16385)).slice(2,-1)],qualitys:[(h=[59013,6162,54928,53646,10398,45580],C=18863,[44901,20979,40823,39828].reduce((r,e,t)=>r+String.fromCharCode((e^h[t%h.length])-C),"")),((r,e,t)=>{let n="",l=16380;for(let o=0;o<r.length;o++){let g=r[o]-t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([70684,67544,11828,24170],[50965,60567,4848,17267,48781,19709,13771,61750],6978),((r,e,t)=>{let n="",l=42792;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([7110,51208,65786,20857],[17572,52770,1763,22367],1572)]},mg:{name:((r,e,t)=>{let n="",l=49946;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t+l;n+=String.fromCharCode(g),l=g}return n})([4294953710,30939,11618,32036],[11249,56093,5690,9997,44343,11217,41749],23604),type:(o=[57564,16906,25676,46886,58549,4092,12729,31147],g=11242,[37028,28140,51100,29882,18233].reduce((r,e,t)=>{let n=(e-g^o[t%o.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:31751}).r),actions:[(n=[20412,21624,16334,40850,36569,9549,31935],l=10237,[10986,31837,26565,51077,46800,19832,42133,30623].reduce((r,e,t)=>{let o=e-l^n[t%n.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:19772}).r)],qualitys:[((r,e,t)=>{let n="",l=57688;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([27504,4294932571,4294966196,4294950395],[7232,60817,28261,11233],27193),(e=[43211,36068,237,59257,15722,41839],t=9914,[39943,26155,-9675,49256].reduce((r,n,l)=>{let o=n+t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:27193}).r),((r,e,t)=>{let n="",l=40800;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([50075,-1090,40817,-3433],[40297,13460,10160,11113,14576,30864,25256,54556],14548)]}}})}).catch(r=>{var e,t,n,l,o,g,h,C,i,u,p,d,f,a,m,c,S,s,y,_,w,k,q,v,U,j,$,x,b,M,D,P,V,H,Y,B,N,T,E,z,A,I,F,G,J,K,L,O;console.log((o=[45837,23739,18260],g=31773,[26309,-18252,15444,-12315,9706,12033,29685,-17525].reduce((r,e,t)=>{let n=(e+g^o[t%o.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:44647}).r+(n=[33381,38695,53139,49225,42375,62148],l=1159,[5998,31081,8397,50030,20803].reduce((r,e,t)=>{let o=(e^n[t%n.length])+l+r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:53713}).r)+(e=[13654,61443,23050],t=4263,[43482,65731,27319,17873,65821].reduce((r,n,l)=>{let o=n-t^e[l%e.length]^r.p;return r.r+=String.fromCharCode(o),r.p=o,r},{r:"",p:44127}).r)).slice(1,-4),r),_MBDf(_pVHY.inited,{openDevTools:!1,sources:{kg:{name:((r,e,t)=>{let n="",l=6113;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([23582,4294931535,12889,60596],[22766,39229,46755,11197,38891,64431,43736],4762),type:(L=[44199,12099,58697],O=19020,[4408,25895,44827,59073,25877].reduce((r,e,t)=>{let n=(e^L[t%L.length])-O^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:29502}).r),actions:[(J=[26388,24997,6376,46403,21217,13117],K=16661,[25388,23891,-10315,29750,27658,35766].reduce((r,e,t)=>{let n=(e+K^J[t%J.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:15657}).r+((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode(r[n]+t^e[n%e.length])+l;return l})([40982,-855,16296,7414,54897],[49118,7173,24381,15601,63098,32982,46146,15046],8103)).slice(2,-1)],qualitys:[(F=[9028,50131,31067,59037,62523,27123,7076,11092],G=19286,[-10209,30859,11789,39840].map((r,e)=>String.fromCharCode(r+G^F[e%F.length])).join("")),(A=[33332,30142,34456,4286,883],I=1803,[32830,31946,36261,6128].reduce((r,e,t)=>{let n=e-I^A[t%A.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:64308}).r),(E=[17029,40490,65453],z=18499,[47324,54887,47101,2752].reduce((r,e,t)=>{let n=(e^E[t%E.length])-z^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:45680}).r)]},tx:{name:(N=[7997,22428,16710,56258,37545,17503],T=11544,[70776,33960,66533,12153].reduce((r,e,t)=>{let n=e-T^N[t%N.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:63529}).r),type:((r,e,t)=>{let n="",l=6133;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([-23330,16115,13136,-1077,1909],[258,45239,42250,28061,31035],29116),actions:[(Y=[31965,51510,64256,49804,55230],B=6296,[44697,53717,58304,55879,53030,25709].reduce((r,e,t)=>{let n=(e^Y[t%Y.length])-B^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:47505}).r+((r,e,t)=>{let n="",l=48162;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([67012,61265,36004,38331,16830],[7703,45261,54056,51715],24450)+((r,e,t)=>{let n="",l=43706;for(let o=0;o<r.length;o++){let g=(r[o]-t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([57111,23699,37988,57051,71217],[61131,50981,36648,47879,62090,16733,15926,18906],9118)).slice(4,-4)],qualitys:[((r,e,t)=>{let n="";for(let l=0;l<r.length;l++)n+=String.fromCharCode((r[l]^e[l%e.length])-t);return n})([17442,18385,60889,46933],[24788,25382,51492,37477,47151,3306,24121,8622],9413),(V=[15359,2197,40988,58094],H=20632,[32733,22828,61622,78669].reduce((r,e,t)=>{let n=e-H^V[t%V.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:5257}).r),((r,e,t)=>{let n="",l=59758;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([14268,59218,67450,31301],[28602,42566,18041,15189,40038,42029,22629,5830],16654)]},wy:{name:(D=[53125,53408,6484,56475,43458,37471],P=21424,[74658,74889,57943,59003].map((r,e)=>String.fromCharCode(r-P^D[e%D.length])).join("")),type:((r,e,t)=>{let n="",l=61615;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t+l;n+=String.fromCharCode(g),l=g}return n})([28161,919,77467,77499,118352],[61278,29246,24324,24364,49099,40868,23382],29089),actions:[((r,e,t)=>{let n="",l=19068;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([2985,-18177,-7030,-11868,-18195,-7014,-11913,-18175],[15597,9290,20443],27475)],qualitys:[(b=[55567,50824,21258,27683,34858],M=28747,[83117,79574,49995,56507].reduce((r,e,t)=>{let n=e-M^b[t%b.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:3420}).r),($=[16988,97,9508,62330],x=23621,[4294959538,4294943628,4294936271,4294924124].map((r,e)=>String.fromCharCode((r^$[e%$.length])+x)).join("")),((r,e,t)=>{let n="",l=54159;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])+t^l;n+=String.fromCharCode(g),l=g}return n})([50927,4294947141,4294921769,4294939334],[31473,22906,42603],6091)]},kw:{name:((r,e,t)=>{let n="",l=42934;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([92795,18825,50263,85266],[24951,10946,16100,29120,39328,56544],25391),type:(U=[61967,44729,53995],j=20410,[2261,24295,33587,41563,24313].reduce((r,e,t)=>{let n=e+j^U[t%U.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:43757}).r),actions:[(((r,e,t)=>{let n="";for(let l=0;l<r.length;l++)n+=String.fromCharCode((r[l]^e[l%e.length])+t);return n})([4294906562,4294907206,4294939390,4294966210],[56577,55979,23819,13361,49343,19421,38884,24743],12416)+(q=[49550,44795,57346,52494,20012,49897],v=5851,[36077,38934,51545].reduce((r,e,t)=>{let n=e+v^q[t%q.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:25135}).r)+(w=[33387,24883,48770,11476,27179],k=30657,[4294904538,4294961560,4294915617].map((r,e)=>String.fromCharCode((r^w[e%w.length])+k)).join(""))+((r,e,t)=>{let n=r.length,l="";for(;n--;)l=String.fromCharCode(r[n]+t^e[n%e.length])+l;return l})([31287,13699],[32187,14605,53799],934)).slice(1,-3)],qualitys:[((r,e,t)=>{let n="",l=15964;for(let o=0;o<r.length;o++){let g=(r[o]+t^e[o%e.length])+l;n+=String.fromCharCode(g),l=g}return n})([3621,26364,8320,28386],[54128,27517,9478,29521],1152),(y=[32549,48063,56664,55870,30393,57738,46022,42247],_=24249,[78332,124167,99311,33994].reduce((r,e,t)=>{let n=(e^y[t%y.length])-_+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:4115}).r),(S=[33625,12343,59474,44e3,62822,7675,28302],s=31519,[83768,43856,37574,75521].reduce((r,e,t)=>{let n=(e-s^S[t%S.length])+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:45350}).r)]},mg:{name:(m=[19185,62375,43949,48169,32195,39354,33394],c=5713,[38988,4294908446,10990,32635].reduce((r,e,t)=>{let n=(e^m[t%m.length])+c^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:59747}).r),type:(f=[60801,57556,60860,65417,61394,50092],a=6850,[21801,50698,54008,58577,54550].reduce((r,e,t)=>{let n=e+a^f[t%f.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:33287}).r),actions:[(((r,e,t)=>{let n="",l=26019;for(let o=0;o<r.length;o++){let g=r[o]+t^e[o%e.length]^l;n+=String.fromCharCode(g),l=g}return n})([40772,-7123,41530,6149,31095],[43035,4780,53468,18057],11914)+(p=[61464,31919,9590],d=23207,[35558,8690,-13654,38239,8686].reduce((r,e,t)=>{let n=e+d^p[t%p.length]^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:5622}).r)+((r,e,t)=>{let n="",l=24775;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([11859],[22844,3758,859],5745)).slice(1,-2)],qualitys:[(i=[40527,25030,42478,20812,47441,8919],u=23333,[45035,4294952218,4294902031,4294964290].reduce((r,e,t)=>{let n=(e^i[t%i.length])+u+r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:29544}).r),(h=[61043,54563,38322,54106,63803,26877,15889,44568],C=19816,[18993,4294928314,4294911784,4294926761].reduce((r,e,t)=>{let n=(e^h[t%h.length])+C^r.p;return r.r+=String.fromCharCode(n),r.p=n,r},{r:"",p:61849}).r),((r,e,t)=>{let n="",l=2372;for(let o=0;o<r.length;o++){let g=(r[o]^e[o%e.length])-t^l;n+=String.fromCharCode(g),l=g}return n})([22140,35199,41279,54397],[14448,60811,50632,45201,4460,27755],25834)]}}})});
});

function __probeUrl(url) {
  return new Promise(function(resolve) {
    let done = false;
    const finish = function(ok) { if (!done) { done = true; resolve(ok); } };
    setTimeout(function() { finish(false); }, 5000);
    try {
      __realLx.request(url, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0' } }, function(err, resp) {
        if (err || !resp) return finish(false);
        const sc = resp.statusCode || 0;
        finish(sc === 200 || sc === 206 || sc === 301 || sc === 302 || sc === 403 || sc === 405);
      });
    } catch (e) { finish(false); }
  });
}
__realLx.on(__EVENT_NAMES.request, async function(req) {
  const action = req && req.action;
  let lastErr = null;
  let firstUrl = null;
  for (const h of __handlers) {
    try {
      const res = await __withTimeout(Promise.resolve().then(function() { return h.fn(req); }), 8000);
      if (!res) continue;
      if (action === 'musicUrl' && typeof res === 'string' && /^https?:\/\//i.test(res)) {
        if (!firstUrl) firstUrl = res;
        const ok = await __probeUrl(res);
        if (!ok) { lastErr = new Error(h.name + ' \u8fd4\u56de\u7684\u94fe\u63a5\u4e0d\u53ef\u7528'); continue; }
      }
      return res;
    } catch (e) { lastErr = e; }
  }
  if (firstUrl) return firstUrl;
  throw lastErr || new Error('\u6240\u6709\u97f3\u6e90\u5747\u5931\u8d25');
});

for (const k of ['kw','kg','tx','wy','mg']) {
  if (!__allSources[k]) __allSources[k] = { name: k, type: 'music', actions: ['musicUrl'], qualitys: ['128k','320k','flac','flac24bit'] };
  if (!__allSources[k].actions.length) __allSources[k].actions = ['musicUrl'];
  if (!__allSources[k].qualitys.length) __allSources[k].qualitys = ['128k','320k','flac','flac24bit'];
}
__realLx.send(__EVENT_NAMES.inited, { status: true, openDevTools: false, sources: __allSources });
try { console.log('[\u5408\u5e76\u6e90] \u5c31\u7eea\uff0c\u5b50\u6e90\u6570=' + __handlers.length); } catch (_) {}
