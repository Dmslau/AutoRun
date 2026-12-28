const CACHE_TTL_MS = 21600000;
const CACHE_MAX_SIZE = 500;
const HTTP_URL_REGEX = /^https?:\/\//i;

const SUYIN_KUWO_API = "https://oiapi.net/api/Kuwo";
const SUYIN_MIGU_API = "https://api.xcvts.cn/api/music/migu";
const SUYIN_163_API = "https://oiapi.net/api/Music_163";

const CHANGQING_IP_TEMPLATES = {
  tx: "http://175.27.166.236/kgqq/qq.php?type=mp3&id={id}&level={level}",
  wy: "http://175.27.166.236/wy/wy.php?type=mp3&id={id}&level={level}",
  kw: "https://musicapi.haitangw.net/music/kw.php?type=mp3&id={id}&level={level}",
  kg: "https://music.haitangw.cc/kgqq/kg.php?type=mp3&id={id}&level={level}",
  mg: "https://music.haitangw.cc/musicapi/mg.php?type=mp3&id={id}&level={level}"
};

const XINGHAI_MAIN_API = "https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light";
const XINGHAI_BACKUP_API = "https://music-dl.sayqz.com/api/";
const HUIBQ_API = "https://api.huibq.com";
const HUIBQ_REQUEST_KEY = "";
const LINGCHUAN_API = "https://api.lingchuan.top";

const PLATFORM_QUALITIES = {
  wy: ["128k", "320k", "flac", "flac24bit"],
  tx: ["128k", "320k", "flac", "flac24bit"],
  kw: ["128k", "320k", "flac", "flac24bit"],
  kg: ["128k", "320k", "flac", "flac24bit"],
  mg: ["128k", "320k", "flac", "flac24bit"]
};

const PLATFORM_NAMES = {
  wy: "\u7f51\u6613\u4e91\u97f3\u4e50",
  tx: "QQ\u97f3\u4e50",
  kw: "\u9177\u6211\u97f3\u4e50",
  kg: "\u9177\u72d7\u97f3\u4e50",
  mg: "\u54aa\u5495\u97f3\u4e50"
};

const PLATFORM_TO_XINGHAI = { wy: "netease", tx: "tencent", kw: "kuwo", kg: "kugou", mg: "migu" };
const PLATFORM_TO_XINGHAI_BACKUP = { wy: "netease", tx: "qq", kw: "kuwo" };

const QUALITY_TO_BR = {
  "128k": "128", "192k": "192", "320k": "320",
  flac: "740", flac24bit: "999", "24bit": "999"
};

const QUALITY_TO_KUWO_BR = { flac: 1, "320k": 5, "128k": 7, "24bit": 1 };

const HIRES_QUALITY_SET = new Set(["flac24bit", "flac", "hires", "master", "atmos", "24bit"]);

const urlCache = new Map();

const { EVENT_NAMES, request, on, send } = globalThis.lx;

function noop() {}

function httpRequest(url, options = { method: "GET" }) {
  return new Promise((resolve, reject) => {
    request(url, { timeout: 2000, ...options }, (err, res) => {
      if (err) return reject(new Error("\u8bf7\u6c42\u9519\u8bef: " + err.message));
      let body = res?.body;
      if (typeof body === "string") {
        const trimmed = body.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith("\"")) {
          try { body = JSON.parse(trimmed); } catch (e) {}
        }
      }
      resolve({ statusCode: res?.statusCode ?? 0, headers: res?.headers || {}, body });
    });
  });
}

async function httpGet(url, params = {}) {
  const queryStr = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null)
    .map(k => encodeURIComponent(k) + "=" + encodeURIComponent(params[k]))
    .join("&");
  const sep = url.includes("?") ? "&" : "?";
  const fullUrl = "" + url + (queryStr ? sep + queryStr : "");
  const res = await httpRequest(fullUrl, { method: "GET", timeout: 5000 });
  if (res.statusCode >= 400) throw new Error("HTTP " + res.statusCode);
  return res.body;
}

function buildQueryString(params = {}) {
  const parts = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null)
    .map(k => encodeURIComponent(String(k)) + "=" + encodeURIComponent(String(params[k])));
  return parts.length ? "?" + parts.join("&") : "";
}

function getSongId(songInfo) {
  return (songInfo?.id || songInfo?.songmid || songInfo?.songId || songInfo?.hash || songInfo?.rid || songInfo?.mid || "").toString();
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

function getPlatformSongId(platform, songInfo) {
  if (platform === "kg") {
    return songInfo?.hash || songInfo?.songmid || songInfo?.id || songInfo?.rid || songInfo?.mid || null;
  }
  if (platform === "tx") {
    const qqId = getQQSongId(songInfo);
    if (qqId?.value) return qqId.value;
  }
  return songInfo?.songmid || songInfo?.id || songInfo?.songId || songInfo?.rid || songInfo?.hash || null;
}

function selectQuality(requestedQuality, supportedQualities) {
  const qualityList = Array.isArray(supportedQualities) ? supportedQualities : ["128k"];
  const normalized = String(requestedQuality || "128k").toLowerCase();
  if (qualityList.includes(normalized)) return normalized;
  const order = ["flac24bit", "flac", "320k", "192k", "128k"];
  let idx = order.indexOf(normalized);
  if (idx < 0) idx = order.length - 1;
  for (let i = idx; i < order.length; i++) {
    if (qualityList.includes(order[i])) return order[i];
  }
  return qualityList[0] || "128k";
}

function qualityToNetease(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac" || q === "flac24bit" || q === "hires" || q === "master" || q === "atmos") {
    return "lossless";
  }
  if (q === "320k" || q === "192k") return "exhigh";
  if (q === "128k") return "standard";
  return "standard";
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

function titleMatch(a, b) {
  const na = normalizeKeyword(a), nb = normalizeKeyword(b);
  if (!na || !nb) return true;
  return na.includes(nb) || nb.includes(na);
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
  for (const line of String(message).split("\n")) {
    if (line.startsWith("\u6b4c\u540d\uff1a")) result.song = line.replace("\u6b4c\u540d\uff1a", "").trim();
    if (line.startsWith("\u6b4c\u624b\uff1a")) result.singer = line.replace("\u6b4c\u624b\uff1a", "").trim();
    if (line.startsWith("\u4e13\u8f91\uff1a")) result.album = line.replace("\u4e13\u8f91\uff1a", "").trim();
  }
  return result.song ? result : null;
}

function buildTemplateUrl(platform, quality, songInfo, templates, sourceName) {
  const template = templates[platform];
  if (!template) throw new Error(sourceName + "\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const songId = getPlatformSongId(platform, songInfo);
  if (!songId) throw new Error(sourceName + "\u7f3a\u5c11songId");
  const level = qualityToNetease(quality);
  return template
    .replace("{id}", encodeURIComponent(String(songId)))
    .replace("{level}", encodeURIComponent(level));
}

function buildCacheKey(prefix, songInfo, quality = "") {
  return prefix + "_" + (songInfo?.name || "") + "_" + (songInfo?.singer || "") + "_" + (songInfo?.albumName || songInfo?.album || "") + "_" + quality;
}
function getCachedUrl(cacheKey) {
  const entry = urlCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.timestamp >= CACHE_TTL_MS) { urlCache.delete(cacheKey); return null; }
  return entry.url;
}
function setCachedUrl(cacheKey, url) {
  urlCache.set(cacheKey, { url, timestamp: Date.now() });
  if (urlCache.size > CACHE_MAX_SIZE) {
    const oldestKey = urlCache.keys().next().value;
    if (oldestKey !== undefined) urlCache.delete(oldestKey);
  }
}

function validateUrl(url, sourceName) {
  if (!url || typeof url !== "string") throw new Error(sourceName + "\u8fd4\u56de\u7a7aURL");
  if (!HTTP_URL_REGEX.test(url.trim())) throw new Error(sourceName + "\u975e\u6cd5URL\u683c\u5f0f");
  return url;
}

function getMobileUserAgent() {
  return "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
}

async function suyinKuwoSearch(keyword, br, songInfo = null) {
  const res = await httpGet(SUYIN_KUWO_API, { msg: keyword, n: 1, br });
  if (res?.data?.url) {
    if (songInfo && !songInfoMatch(res, songInfo)) throw new Error("\u6eaf\u97f3\u9177\u6211\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d");
    return res.data.url;
  }
  if (res?.message) {
    const match = String(res.message).match(/\u97f3\u4e50\u94fe\u63a5[\uff1a:](\S+)/);
    if (match?.[1]) {
      if (songInfo) {
        const parsed = parseMessageSongInfo(res.message);
        if (parsed && !songInfoMatch(parsed, songInfo)) throw new Error("\u6eaf\u97f3\u9177\u6211\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5339\u914d");
      }
      return match[1];
    }
  }
  throw new Error("\u6eaf\u97f3\u9177\u6211\u672a\u627e\u5230\u94fe\u63a5: " + (res?.message || "\u65e0\u54cd\u5e94"));
}

async function suyinKuwoGetUrl(platform, songId, quality, songInfo) {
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
      if (url) { setCachedUrl(cacheKey, url); return validateUrl(url, "\u6eaf\u97f3\u9177\u6211"); }
    } catch (e) { lastError = e; }
  }
  throw new Error("\u6eaf\u97f3\u9177\u6211\u5931\u8d25: " + (lastError?.message || "unknown"));
}

async function suyinMiguGetUrl(platform, songId, quality, songInfo) {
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
        return validateUrl(res.musicInfo, "\u6eaf\u97f3\u54aa\u5495");
      }
    } catch (e) { lastError = e; }
  }
  throw new Error("\u6eaf\u97f3\u54aa\u5495\u5931\u8d25: " + (lastError?.message || "unknown"));
}

async function suyin163GetUrl(platform, songId, quality, songInfo) {
  const id = songInfo?.songmid || songInfo?.id;
  if (!id) throw new Error("\u6eaf\u97f3163\u7f3a\u5c11songmid/id");
  const res = await httpGet(SUYIN_163_API, { id });
  if (res?.code === 0 && res?.data) {
    const item = Array.isArray(res.data) ? res.data[0] : res.data;
    if (item?.url) return validateUrl(item.url, "\u6eaf\u97f3163");
  }
  throw new Error("\u6eaf\u97f3163\u83b7\u53d6\u5931\u8d25: " + (res?.message || "\u65e0URL"));
}

async function suyinGetUrl(platform, songId, quality, songInfo) {
  switch (platform) {
    case "tx": return suyinKuwoGetUrl(platform, songId, quality, songInfo);
    case "wy": return suyin163GetUrl(platform, songId, quality, songInfo);
    case "kw": return suyinKuwoGetUrl(platform, songId, quality, songInfo);
    case "kg": return suyinKuwoGetUrl(platform, songId, quality, songInfo);
    case "mg": return suyinMiguGetUrl(platform, songId, quality, songInfo);
    default: throw new Error("\u6eaf\u97f3\u4e0d\u652f\u6301\u8be5\u5e73\u53f0: " + platform);
  }
}

async function changqingGetUrl(platform, songId, quality, songInfo) {
  return buildTemplateUrl(platform, quality, songInfo, CHANGQING_IP_TEMPLATES, "\u957f\u9752SVIP");
}

async function xinghaiMainGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI[platform];
  if (!source) throw new Error("\u661f\u6d77\u4e3bAPI\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("\u7f3a\u5c11songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  const br = QUALITY_TO_BR[selectedQuality];
  if (!br) throw new Error("\u661f\u6d77\u4e3bAPI\u97f3\u8d28\u6620\u5c04\u5931\u8d25");
  const url = XINGHAI_MAIN_API + "&types=url&source=" + source + "&id=" + encodeURIComponent(id) + "&br=" + br;
  const res = await httpRequest(url, { method: "GET", headers: { "User-Agent": "lx-\u006dusic-Mobile", Accept: "application/json" } });
  const body = res.body;
  if (!body || typeof body !== "object" || !body.url) {
    throw new Error(body?.message || "\u661f\u6d77\u4e3bAPI\u672a\u8fd4\u56de\u53ef\u7528URL");
  }
  return validateUrl(body.url, "\u661f\u6d77\u4e3b");
}

async function xinghaiBackupGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI_BACKUP[platform];
  if (!source) throw new Error("\u661f\u6d77\u5907API\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("\u7f3a\u5c11songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  return validateUrl(
    XINGHAI_BACKUP_API + "?source=" + encodeURIComponent(source) + "&id=" + encodeURIComponent(id) + "&type=url&br=" + encodeURIComponent(selectedQuality),
    "\u661f\u6d77\u5907"
  );
}

async function huibqGetUrl(platform, songId, quality, songInfo) {
  if (!HUIBQ_REQUEST_KEY) throw new Error("Huibq\u672a\u914d\u7f6eKey");
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error("Huibq\u7f3a\u5c11hash/songmid");
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = HUIBQ_API + "/url/" + platform + "/" + encodeURIComponent(hashOrMid) + "/" + encodeURIComponent(selectedQuality);
  const res = await httpRequest(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent(), "X-Request-Key": HUIBQ_REQUEST_KEY }
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error("Huibq\u8fd4\u56de\u65e0\u6548");
  if (Number(body.code) === 0 && body.url) return validateUrl(body.url, "Huibq");
  throw new Error("Huibq\u9519\u8bef: " + (body.message || "code=" + body.code));
}

async function lingchuanGetUrl(platform, songId, quality, songInfo) {
  const hashOrMid = songInfo?.hash ?? songInfo?.songmid;
  if (!hashOrMid) throw new Error("\u8046\u5ddd\u7f3a\u5c11hash/songmid");
  const selectedQuality = selectQuality(quality, ["320k", "128k"]);
  const url = LINGCHUAN_API + "/url?source=" + encodeURIComponent(platform) + "&songId=" + encodeURIComponent(hashOrMid) + "&quality=" + encodeURIComponent(selectedQuality);
  const res = await httpRequest(url, {
    method: "GET",
    headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent() },
    follow_max: 5
  });
  const body = res.body;
  if (!body || typeof body !== "object" || Number.isNaN(Number(body.code))) throw new Error("\u8046\u5ddd\u8fd4\u56de\u65e0\u6548");
  if (Number(body.code) === 200 && body.url) return validateUrl(body.url, "\u8046\u5ddd");
  throw new Error("\u8046\u5ddd\u9519\u8bef: " + (body.message || "code=" + body.code));
}

const SOURCE_HANDLERS = {
  
  suyinKuwo: { name: "\u6eaf\u97f3\u9177\u6211", fn: suyinKuwoGetUrl },
  suyinMigu: { name: "\u6eaf\u97f3\u54aa\u5495", fn: suyinMiguGetUrl },
  suyin163: { name: "\u6eaf\u97f3163", fn: suyin163GetUrl },
  
  changqingVip: { name: "\u957f\u9752SVIP", fn: changqingGetUrl },
  
  xinghai: { name: "\u661f\u6d77\u4e3b", fn: xinghaiMainGetUrl },
  xinghaiBackup: { name: "\u661f\u6d77\u5907", fn: xinghaiBackupGetUrl },
  lingchuan: { name: "\u8046\u5ddd", fn: lingchuanGetUrl },
  huibq: { name: "Huibq", fn: huibqGetUrl }
};

function buildSourceChain(platform, quality) {
  const chain = [];
  
  if (platform === "kw" || platform === "kg" || platform === "tx") {
    chain.push(SOURCE_HANDLERS.suyinKuwo);
  }
  if (platform === "mg") chain.push(SOURCE_HANDLERS.suyinMigu);
  if (platform === "wy") chain.push(SOURCE_HANDLERS.suyin163);
  
  chain.push(SOURCE_HANDLERS.changqingVip);
  
  chain.push(SOURCE_HANDLERS.xinghai);
  chain.push(SOURCE_HANDLERS.xinghaiBackup);
  chain.push(SOURCE_HANDLERS.lingchuan);
  chain.push(SOURCE_HANDLERS.huibq);
  
  return chain.filter((h, i, arr) => arr.indexOf(h) === i);
}

async function getUrlWithFallback(platform, songInfo, quality) {
  if (!platform || typeof platform !== "string" || !PLATFORM_QUALITIES[platform]) {
    throw new Error("\u65e0\u6548\u7684\u5e73\u53f0\u53c2\u6570: " + platform);
  }
  if (!songInfo || typeof songInfo !== "object") throw new Error("\u65e0\u6548\u7684\u6b4c\u66f2\u4fe1\u606f");
  const resolvedQuality = quality || "128k";
  const selectedQuality = selectQuality(resolvedQuality, PLATFORM_QUALITIES[platform]);
  const songId = getHashOrMid(songInfo);
  const chain = buildSourceChain(platform, selectedQuality);
  if (!chain.length) throw new Error("\u672a\u627e\u5230\u53ef\u7528\u97f3\u6e90\u94fe");

  const errors = [];
  
  try {
    const url = await Promise.any(chain.slice(0, 3).map(async handler => {
      const result = await handler.fn(platform, songId, selectedQuality, songInfo);
      return validateUrl(result, handler.name);
    }));
    if (url) return url;
  } catch (e) {
    if (e.errors) e.errors.forEach(err => errors.push(err.message));
  }
  
  for (const handler of chain.slice(3)) {
    try {
      const result = await handler.fn(platform, songId, selectedQuality, songInfo);
      return validateUrl(result, handler.name);
    } catch (e) {
      errors.push(handler.name + ": " + e.message);
    }
  }
  throw new Error("\u6240\u6709\u6e90\u5747\u5931\u8d25: " + errors.join("; "));
}

const sourceConfig = {};
Object.keys(PLATFORM_QUALITIES).forEach(platform => {
  sourceConfig[platform] = {
    name: PLATFORM_NAMES[platform],
    type: "music",
    actions: ["musicUrl"],
    qualitys: PLATFORM_QUALITIES[platform]
  };
});

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== "musicUrl") return Promise.reject(new Error("action not support: " + action));
  if (!info?.musicInfo) return Promise.reject(new Error("\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574"));
  return getUrlWithFallback(source, info.musicInfo, info.type || "128k")
    .then(url => Promise.resolve(url))
    .catch(err => Promise.reject(err));
});

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: sourceConfig
});

noop("\u805a\u5408\u97f3\u6e90v5.0 \u521d\u59cb\u5316\u5b8c\u6210 | \u6eaf\u97f3\u9177\u6211+\u6eaf\u97f3\u54aa\u5495+\u6eaf\u97f3163+\u957f\u9752IP\u76f4\u8fde+\u661f\u6d77+\u8046\u5ddd+Huibq \u591a\u5c42\u56de\u9000");
