const UPDATE_CONFIG = {
  versionApiUrl: 'https://zrcdy.dpdns.org/lx/version.php',
  latestScriptUrl: 'https://zrcdy.dpdns.org/lx/index.html',
  currentVersion: 'v2.3.0'
};

const STABLE_SOURCES_API_URL = 'https://zrcdy.dpdns.org/lx/stable_sources.php';

const MAIN_API_BASE = 'https://music-api.gdstudio.xyz/api.php?use_xbridge3=true&loader_name=forest&need_sec_link=1&sec_link_scene=im&theme=light';

const BACKUP_API_BASE = 'https://zrcdy.dpdns.org/lx/api/api.php';

let musicSourceEnabled = true;
let serverCheckCompleted = false;
let backupApiAvailable = false;

let stableSourcesList = null;
let mainApiSourceMap = {};
let availablePlatforms = [];

const ALL_PLATFORMS = ['wy', 'tx', 'kw', 'kg', 'mg'];

const MUSIC_QUALITY_FULL = {
  wy: ['128k', '192k', '320k', 'flac', 'flac24bit'],
  tx: ['128k', '192k', '320k', 'flac', 'flac24bit'],
  kw: ['128k', '192k', '320k', 'flac', 'flac24bit'],
  kg: ['128k', '192k', '320k', 'flac', 'flac24bit'],
  mg: ['128k', '192k', '320k', 'flac', 'flac24bit']
};

const PLATFORM_NAME_MAP = {
  wy: '\u7f51\u6613\u4e91\u97f3\u4e50',
  tx: 'QQ\u97f3\u4e50',
  kw: '\u9177\u6211\u97f3\u4e50',
  kg: '\u9177\u72d7\u97f3\u4e50',
  mg: '\u54aa\u5495\u97f3\u4e50'
};

const BACKUP_SOURCE_MAP = {
  kg: 'kg',
  tx: 'qq',
  mg: 'migu'
};

const { EVENT_NAMES, request, on, send } = globalThis.lx;

function log(...args) { console.log('[\u661f\u6d77]', ...args); }
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function logSimple(action, source, musicInfo, status, extra = '') {
  const songName = musicInfo.name || '\u672a\u77e5\u6b4c\u66f2';
  log(`[${action}] \u5e73\u53f0:${source} | \u6b4c\u66f2:${songName} | \u72b6\u6001:${status}${extra ? ' | ' + extra : ''}`);
}

function buildQueryString(params) {
  const parts = [];
  for (const key in params) {
    if (params.hasOwnProperty(key)) {
      const value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
      }
    }
  }
  return parts.join('&');
}

function mapQuality(targetQuality, availableQualities) {
  const priorityMap = {
    '\u81fb\u54c1\u6bcd\u5e26': 'flac24bit', '\u81fb\u54c1\u97f3\u8d282.0': 'flac24bit', '\u81fb\u54c1\u97f3\u8d28': 'flac24bit',
    'Hires \u65e0\u635f24-Bit': 'flac24bit', 'FLAC': 'flac', '320k': '320k', '192k': '192k', '128k': '128k'
  };
  if (availableQualities.includes(targetQuality)) return targetQuality;
  const mapped = priorityMap[targetQuality];
  if (mapped && availableQualities.includes(mapped)) return mapped;
  const order = ['flac24bit', 'flac', '320k', '192k', '128k'];
  for (const q of order) if (availableQualities.includes(q)) return q;
  return availableQualities[0] || '128k';
}

const httpFetch = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    const cancelRequest = request(url, options, (err, resp) => {
      if (err) return reject(new Error(`\u7f51\u7edc\u8bf7\u6c42\u5f02\u5e38\uff1a${err.message}`));
      let body = resp.body;
      if (typeof body === 'string') {
        const trimmed = body.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"')) {
          try { body = JSON.parse(trimmed); } catch (e) {}
        }
      }
      resolve({ body, statusCode: resp.statusCode, headers: resp.headers || {} });
    });
  });
};

const compareVersions = (remoteVer, currentVer) => {
  const parse = (v) => {
    const cleaned = v.replace(/^v/, '');
    return cleaned.split('.').map(part => {
      const num = parseInt(part, 10);
      return isNaN(num) ? part : num;
    });
  };
  const r = parse(remoteVer);
  const c = parse(currentVer);
  const maxLen = Math.max(r.length, c.length);
  for (let i = 0; i < maxLen; i++) {
    const rv = r[i] !== undefined ? r[i] : (typeof c[i] === 'number' ? 0 : '');
    const cv = c[i] !== undefined ? c[i] : (typeof r[i] === 'number' ? 0 : '');
    if (typeof rv === 'number' && typeof cv === 'number') {
      if (rv > cv) return true;
      if (rv < cv) return false;
    } else if (typeof rv === 'string' && typeof cv === 'string') {
      if (rv > cv) return true;
      if (rv < cv) return false;
    } else {
      
      if (typeof rv === 'number' && typeof cv === 'string') return true;
      if (typeof rv === 'string' && typeof cv === 'number') return false;
    }
  }
  return false;
};

function trimSpacesOnly(rawName) {
  if (!rawName) return '';
  return rawName.replace(/\s+/g, ' ').trim();
}

function removeBracketsContent(rawName) {
  if (!rawName) return '';
  let cleaned = rawName.replace(/[\uff08(][^\uff09)]*[\uff09)]/g, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  return cleaned;
}

function removeSpecialChars(rawName) {
  if (!rawName) return '';
  let cleaned = removeBracketsContent(rawName);
  cleaned = cleaned.replace(/[^\u4e00-\u9fa5\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af\u1100-\u11ff\u3130-\u318fa-zA-Z0-9\s]/g, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  return cleaned;
}

function cleanStrict(rawName) {
  if (!rawName) return '';
  let cleaned = removeSpecialChars(rawName);
  cleaned = cleaned.replace(/\s+/g, '');
  return cleaned.trim();
}

const fetchStableSources = async () => {
  log('\u6b63\u5728\u83b7\u53d6\u670d\u52a1\u5668\u7a33\u5b9a\u6e90\u5217\u8868...');
  try {
    const resp = await httpFetch(STABLE_SOURCES_API_URL, {
      method: 'GET', timeout: 5000,
      headers: { 'User-Agent': 'lx-\u006dusic-Mobile/\u661f\u6d77\u97f3\u4e50\u6e90' }
    });
    if (resp.statusCode !== 200) throw new Error(`HTTP ${resp.statusCode}`);
    let data = resp.body;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { throw new Error('JSON\u89e3\u6790\u5931\u8d25'); }
    }
    if (!Array.isArray(data) || data.length === 0) throw new Error('\u8fd4\u56de\u6570\u636e\u975e\u6570\u7ec4\u6216\u4e3a\u7a7a');
    stableSourcesList = data;
    log('\u2705 \u83b7\u53d6\u7a33\u5b9a\u6e90\u6210\u529f:', stableSourcesList);
  } catch (err) {
    log('\u274c \u83b7\u53d6\u7a33\u5b9a\u6e90\u5931\u8d25\uff0c\u4f7f\u7528\u9ed8\u8ba4\u503c [netease, kuwo]:', err.message);
    stableSourcesList = ['netease', 'kuwo'];
  }
};

const buildPlatformsFromStableSources = () => {
  const sourceToCode = {
    netease: 'wy',
    tencent: 'tx',
    kuwo: 'kw',
    kugou: 'kg',
    migu: 'mg'
  };

  mainApiSourceMap = {};
  stableSourcesList.forEach(src => {
    const code = sourceToCode[src];
    if (code) mainApiSourceMap[code] = src;
  });

  availablePlatforms = [...ALL_PLATFORMS];

  log('\u4e3bAPI\u652f\u6301\u6620\u5c04:', mainApiSourceMap);
  log('\u6700\u7ec8\u53ef\u7528\u5e73\u53f0:', availablePlatforms);
};

const checkServerStatus = async () => {
  log('\u6b63\u5728\u68c0\u67e5\u670d\u52a1\u5668\u8fde\u63a5\u72b6\u6001...');
  for (let attempt = 0; attempt <= 2; attempt++) {
    if (attempt > 0) await delay(1000);
    try {
      const resp = await httpFetch('https://zrcdy.dpdns.org/lx/status.php', {
        method: 'GET', timeout: 5000,
        headers: { 'User-Agent': 'lx-\u006dusic-Mobile/\u661f\u6d77\u97f3\u4e50\u6e90', 'Accept': 'application/json' }
      });
      if (resp.statusCode !== 200) throw new Error(`HTTP\u72b6\u6001\u7801\u5f02\u5e38: ${resp.statusCode}`);
      let data = resp.body;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) { throw new Error('JSON\u89e3\u6790\u5931\u8d25'); }
      }
      if (!data || typeof data !== 'object') throw new Error('\u65e0\u6548\u6570\u636e\u683c\u5f0f');
      const enabled = data.enabled !== false;
      log(`\u670d\u52a1\u5668\u8fde\u63a5\u72b6\u6001: ${enabled ? '\u670d\u52a1\u6b63\u5e38' : '\u670d\u52a1\u53d7\u9650'}`);
      return { enabled, message: data.message || (enabled ? '\u670d\u52a1\u6b63\u5e38' : '\u670d\u52a1\u6682\u65f6\u4e0d\u53ef\u7528'), error: null };
    } catch (err) {
      log(`\u670d\u52a1\u5668\u8fde\u63a5\u68c0\u67e5\u5931\u8d25(\u7b2c${attempt + 1}\u6b21):`, err.message);
      if (attempt === 2) {
        log('\u670d\u52a1\u5668\u8fde\u63a5\u68c0\u67e5\u591a\u6b21\u5931\u8d25\uff0c\u4f7f\u7528\u672c\u5730\u6a21\u5f0f');
        return { enabled: true, message: `\u670d\u52a1\u5668\u8fde\u63a5\u5931\u8d25\uff0c\u4f7f\u7528\u672c\u5730\u6a21\u5f0f: ${err.message}`, error: err.message };
      }
    }
  }
  return { enabled: true, message: '\u672a\u77e5\u9519\u8bef\uff0c\u4f7f\u7528\u672c\u5730\u6a21\u5f0f', error: '\u672a\u77e5\u9519\u8bef' };
};

async function handleSearch(source, info) {
  if (!backupApiAvailable) {
    throw new Error('\u641c\u7d22\u529f\u80fd\u6682\u4e0d\u53ef\u7528\uff08\u670d\u52a1\u5668\u8fde\u63a5\u5f02\u5e38\uff09');
  }
  if (!['kg', 'tx', 'mg'].includes(source)) {
    throw new Error(`\u5e73\u53f0 ${source} \u6682\u4e0d\u652f\u6301\u641c\u7d22`);
  }

  const backupSource = BACKUP_SOURCE_MAP[source];
  const keyword = info.key || info.keyword || '';
  if (!keyword) throw new Error('\u8bf7\u8f93\u5165\u641c\u7d22\u5173\u952e\u8bcd');

  const limit = info.limit || 20;

  const params = {
    source: backupSource,
    msg: keyword,
    n: '0',
    g: String(limit)
  };
  if (backupSource === 'migu') {
    params.num = String(limit);
    delete params.g;
  }

  const url = `${BACKUP_API_BASE}?${buildQueryString(params)}`;
  log(`\u641c\u7d22\u8bf7\u6c42: ${url}`);

  const resp = await httpFetch(url);
  if (resp.statusCode !== 200) throw new Error(`\u641c\u7d22\u63a5\u53e3 HTTP ${resp.statusCode}`);

  const data = resp.body;
  if (data.code !== 200) throw new Error(data.msg || '\u641c\u7d22\u5931\u8d25');

  const songs = data.data?.songs || [];
  const list = songs.map((item, index) => {
    const songId = item.hash || item.mid || item.id || String(index);
    const name = item.title || item.name || '\u672a\u77e5\u6b4c\u66f2';
    const singer = item.singer || item.author || '\u672a\u77e5\u6b4c\u624b';
    const album = item.album || item.albumname || '';
    const img = item.cover || item.picture || '';
    const interval = item.duration ? Math.floor(parseInt(item.duration) * 1000) : null;

    return {
      singer,
      name,
      album,
      source,
      songmid: songId,
      interval,
      img,
      lrc: null,
      hash: songId,
      albumId: item.albumid || '',
      lyricUrl: null
    };
  });

  return {
    list,
    total: data.data?.total || list.length,
    limit,
    page: info.page || 1,
    source
  };
}

const getMusicUrlFromMainAPI = async (source, songId, apiQuality) => {
  const apiSource = mainApiSourceMap[source];
  if (!apiSource) throw new Error('\u4e3bAPI\u4e0d\u652f\u6301\u6b64\u5e73\u53f0');
  const url = `${MAIN_API_BASE}&types=url&source=${apiSource}&id=${songId}&br=${apiQuality}`;
  const resp = await httpFetch(url, {
    method: 'GET',
    headers: { 'User-Agent': 'lx-\u006dusic-Mobile', 'Accept': 'application/json' }
  });
  const data = typeof resp.body === 'object' ? resp.body : JSON.parse(resp.body);
  if (!data.url) throw new Error('\u4e3bAPI\u672a\u8fd4\u56de\u97f3\u9891\u5730\u5740');
  return data.url;
};

function stringMatchScore(str1, str2) {
  if (!str1 || !str2) return 0;
  const s1 = str1.toLowerCase().replace(/\s+/g, ' ').trim();
  const s2 = str2.toLowerCase().replace(/\s+/g, ' ').trim();
  if (s1 === s2) return 1.0;
  if (s1.includes(s2) || s2.includes(s1)) return 0.9;
  const maxLen = Math.max(s1.length, s2.length);
  let matches = 0;
  for (let i = 0; i < Math.min(s1.length, s2.length); i++) {
    if (s1[i] === s2[i]) matches++;
  }
  return matches / maxLen;
}

function findBestMatchSong(originalName, originalSinger, songs) {
  if (!songs || songs.length === 0) return null;
  
  let bestIndex = 1;
  let bestScore = -1;

  songs.forEach((song, idx) => {
    const songName = song.title || song.name || '';
    const songSinger = song.singer || song.author || '';
    
    const nameScore = stringMatchScore(originalName, songName);
    const singerScore = stringMatchScore(originalSinger, songSinger);
    const totalScore = nameScore * 0.6 + singerScore * 0.4;
    
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestIndex = idx + 1;
    }
  });

  return bestScore >= 0.3 ? bestIndex : null;
}

const getMusicUrlFromBackup = async (source, musicInfo, quality) => {
  if (!backupApiAvailable) {
    throw new Error('\u5907\u7528\u63a5\u53e3\u6682\u4e0d\u53ef\u7528\uff08\u670d\u52a1\u5668\u8fde\u63a5\u5f02\u5e38\uff09');
  }

  const backupSource = BACKUP_SOURCE_MAP[source];
  if (!backupSource) throw new Error('\u5907\u7528\u63a5\u53e3\u4e0d\u652f\u6301\u6b64\u5e73\u53f0');

  const songName = musicInfo.name || '';
  const songSinger = musicInfo.singer || '';
  if (!songName) throw new Error('\u6b4c\u66f2\u4fe1\u606f\u7f3a\u5931\uff0c\u65e0\u6cd5\u4f7f\u7528\u5907\u7528\u63a5\u53e3');

  
  const keywords = [];
  const kw1 = trimSpacesOnly(songName);
  const kw2 = removeBracketsContent(songName);
  const kw3 = removeSpecialChars(songName);
  const kw4 = cleanStrict(songName);
  
  if (kw1 && !keywords.includes(kw1)) keywords.push(kw1);
  if (kw2 && !keywords.includes(kw2)) keywords.push(kw2);
  if (kw3 && !keywords.includes(kw3)) keywords.push(kw3);
  if (kw4 && !keywords.includes(kw4)) keywords.push(kw4);
  if (!keywords.includes(songName)) keywords.push(songName);

  let searchData = null;
  let usedKeyword = '';

  for (const kw of keywords) {
    const searchParams = {
      source: backupSource,
      msg: kw,
      n: '0',
      g: '10'
    };
    if (backupSource === 'migu') {
      searchParams.num = '10';
      delete searchParams.g;
    }

    const searchUrl = `${BACKUP_API_BASE}?${buildQueryString(searchParams)}`;
    log(`\u5907\u7528API\u641c\u7d22 (\u5173\u952e\u8bcd: "${kw}"): ${searchUrl}`);

    try {
      const searchResp = await httpFetch(searchUrl);
      if (searchResp.statusCode !== 200) {
        log(`\u5173\u952e\u8bcd "${kw}" HTTP ${searchResp.statusCode}\uff0c\u5c1d\u8bd5\u4e0b\u4e00\u4e2a`);
        continue;
      }
      const data = searchResp.body;
      if (data.code !== 200) {
        log(`\u5173\u952e\u8bcd "${kw}" \u4e1a\u52a1code ${data.code} (${data.msg || ''})\uff0c\u5c1d\u8bd5\u4e0b\u4e00\u4e2a`);
        continue;
      }
      const songs = data.data?.songs || [];
      if (songs.length > 0) {
        searchData = data;
        usedKeyword = kw;
        break;
      } else {
        log(`\u5173\u952e\u8bcd "${kw}" \u8fd4\u56de0\u6761\u7ed3\u679c\uff0c\u5c1d\u8bd5\u4e0b\u4e00\u4e2a`);
      }
    } catch (e) {
      log(`\u5173\u952e\u8bcd "${kw}" \u641c\u7d22\u5f02\u5e38:`, e.message);
    }
  }

  if (!searchData) {
    throw new Error('\u6240\u6709\u5173\u952e\u8bcd\u5747\u672a\u641c\u7d22\u5230\u6b4c\u66f2\uff08\u53ef\u80fd\u63a5\u53e3\u5f02\u5e38\u6216\u6b4c\u66f2\u4e0d\u5b58\u5728\uff09');
  }

  const songs = searchData.data?.songs || [];
  log(`\u4f7f\u7528\u5173\u952e\u8bcd "${usedKeyword}" \u641c\u7d22\u5230 ${songs.length} \u6761\u7ed3\u679c`);

  const bestN = findBestMatchSong(songName, songSinger, songs);
  if (bestN === null) throw new Error('\u672a\u627e\u5230\u5339\u914d\u7684\u6b4c\u66f2');

  log(`\u5907\u7528API\u5339\u914d\u7ed3\u679c: n=${bestN}, \u6b4c\u66f2: ${songs[bestN-1]?.title || songs[bestN-1]?.name}`);

  const detailParams = {
    source: backupSource,
    msg: usedKeyword,
    n: String(bestN)
  };

  if (backupSource === 'kg') {
    const qMap = { '128k': '128', '192k': '192', '320k': '320', 'flac': 'flac', 'flac24bit': 'flac' };
    detailParams.quality = qMap[quality] || '320';
  } else if (backupSource === 'qq') {
    detailParams.size = 'hq';
  }

  const detailUrl = `${BACKUP_API_BASE}?${buildQueryString(detailParams)}`;
  log(`\u5907\u7528API\u8be6\u60c5\u8bf7\u6c42: ${detailUrl}`);

  const detailResp = await httpFetch(detailUrl);
  if (detailResp.statusCode !== 200) throw new Error(`\u8be6\u60c5\u63a5\u53e3 HTTP ${detailResp.statusCode}`);

  const detailData = detailResp.body;
  if (detailData.code !== 200) throw new Error(detailData.msg || '\u83b7\u53d6\u8be6\u60c5\u5931\u8d25');

  
  const data = detailData.data;
  let musicUrl = '';
  if (backupSource === 'kg') {
    musicUrl = data?.play_url || data?.music_url || data?.url || data?.musicurl;
  } else if (backupSource === 'qq') {
    musicUrl = data?.musicurl || data?.music_url?.url || data?.url || data?.play_url;
  } else if (backupSource === 'migu') {
    musicUrl = data?.music_url || data?.url || data?.play_url;
  }

  if (!musicUrl) throw new Error('\u5907\u7528API\u8fd4\u56de\u6570\u636e\u4e2d\u672a\u627e\u5230\u97f3\u9891\u5730\u5740');
  return musicUrl;
};

const handleGetMusicUrl = async (source, musicInfo, quality) => {
  if (!musicSourceEnabled) throw new Error('\u670d\u52a1\u6682\u65f6\u4e0d\u53ef\u7528');
  if (!serverCheckCompleted) throw new Error('\u670d\u52a1\u521d\u59cb\u5316\u4e2d\uff0c\u8bf7\u7a0d\u540e');

  const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id;
  if (!songId) throw new Error('\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5b8c\u6574');

  logSimple('\u89e3\u6790\u97f3\u9891\u5730\u5740', source, musicInfo, '\u5f00\u59cb');

  const avail = MUSIC_QUALITY_FULL[source] || ['128k', '192k', '320k', 'flac'];
  const actual = mapQuality(quality, avail);
  if (actual !== quality) log(`\u97f3\u8d28\u81ea\u52a8\u6620\u5c04: ${quality} -> ${actual}`);

  let finalUrl = null;
  let lastErr = null;

  if (mainApiSourceMap[source]) {
    try {
      const brMap = { '128k': '128', '192k': '192', '320k': '320', 'flac': '740', 'flac24bit': '999' };
      const apiBr = brMap[actual] || '320';
      finalUrl = await getMusicUrlFromMainAPI(source, songId, apiBr);
      logSimple('\u89e3\u6790\u97f3\u9891\u5730\u5740', source, musicInfo, '\u6210\u529f(GDAPI)');
    } catch (err) {
      lastErr = err;
      logSimple('\u89e3\u6790\u97f3\u9891\u5730\u5740', source, musicInfo, 'GDAPI\u5931\u8d25\uff0c\u5c1d\u8bd5\u5907\u7528API', err.message);
    }
  } else {
    log(`\u4e3bAPI\u4e0d\u652f\u6301\u5e73\u53f0 ${source}\uff0c\u76f4\u63a5\u4f7f\u7528\u5907\u7528API`);
  }

  if (!finalUrl && backupApiAvailable && BACKUP_SOURCE_MAP[source]) {
    try {
      finalUrl = await getMusicUrlFromBackup(source, musicInfo, actual);
      logSimple('\u89e3\u6790\u97f3\u9891\u5730\u5740', source, musicInfo, '\u6210\u529f(\u5907\u7528API)');
    } catch (err) {
      lastErr = err;
      logSimple('\u89e3\u6790\u97f3\u9891\u5730\u5740', source, musicInfo, '\u5907\u7528API\u5931\u8d25', err.message);
    }
  }

  if (!finalUrl) {
    const msg = `\u65e0\u6cd5\u83b7\u53d6\u97f3\u9891\u5730\u5740\uff1a${lastErr ? lastErr.message : '\u672a\u77e5\u9519\u8bef'}`;
    logSimple('\u89e3\u6790\u97f3\u9891\u5730\u5740', source, musicInfo, '\u5b8c\u5168\u5931\u8d25', msg);
    throw new Error(msg);
  }
  return finalUrl;
};

const buildMusicSources = (platforms) => {
  const sources = {};
  platforms.forEach(code => {
    sources[code] = {
      name: PLATFORM_NAME_MAP[code] || code,
      type: 'music',
      actions: ['musicUrl'],
      qualitys: MUSIC_QUALITY_FULL[code]
    };
  });
  return sources;
};

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action === 'musicUrl') {
    if (!info?.musicInfo || !info.type) return Promise.reject(new Error('\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574'));
    return handleGetMusicUrl(source, info.musicInfo, info.type);
  } else if (action === 'search') {
    if (!info) return Promise.reject(new Error('\u641c\u7d22\u53c2\u6570\u7f3a\u5931'));
    return handleSearch(source, info);
  } else {
    return Promise.reject(new Error('\u4e0d\u652f\u6301\u7684\u64cd\u4f5c\u7c7b\u578b'));
  }
});

(async () => {
  log('========================================');
  log('\u661f\u6d77\u97f3\u4e50\u6e90 v2.3.0 \u521d\u59cb\u5316\uff08GDAPI\u52a8\u6001\u7a33\u5b9a\u6e90 + \u5907\u7528\u805a\u5408\u63a5\u53e3\uff09');
  log('========================================');

  try {
    const server = await checkServerStatus();
    musicSourceEnabled = server.enabled;
    backupApiAvailable = server.enabled;
    
    if (!musicSourceEnabled) {
      log('\u26a0\ufe0f \u670d\u52a1\u5668\u72b6\u6001\u5f02\u5e38\uff0c\u670d\u52a1\u53d7\u9650\uff0c\u7981\u7528\u641c\u7d22\u548c\u5907\u7528\u64ad\u653e:', server.message);
    } else {
      log('\u2705 \u670d\u52a1\u5668\u72b6\u6001\u6b63\u5e38\uff0c\u641c\u7d22\u548c\u5907\u7528\u64ad\u653e\u5df2\u542f\u7528');
    }

    await fetchStableSources();
    buildPlatformsFromStableSources();
    serverCheckCompleted = true;

    const sources = buildMusicSources(availablePlatforms);
    send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources, initStatus: 'ready' });

    log('\u2705 \u521d\u59cb\u5316\u5b8c\u6210\uff0c\u5168\u90e8\u5e73\u53f0:', availablePlatforms.join(', '));
    setTimeout(() => checkAutoUpdate(), 3000);
  } catch (err) {
    log('\u274c \u521d\u59cb\u5316\u5f02\u5e38\uff0c\u8fdb\u5165\u964d\u7ea7\u6a21\u5f0f:', err.message);
    stableSourcesList = ['netease', 'kuwo'];
    buildPlatformsFromStableSources();
    musicSourceEnabled = true;
    backupApiAvailable = false;
    serverCheckCompleted = true;
    const sources = buildMusicSources(availablePlatforms);
    send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources, initStatus: 'degraded' });
    log('\u964d\u7ea7\u6a21\u5f0f\u5b8c\u6210\uff0c\u5168\u90e8\u5e73\u53f0\u4ecd\u663e\u793a\uff0c\u4f46\u4ec5\u4e3bAPI\u652f\u6301\u7684\u53ef\u7528');
    setTimeout(() => checkAutoUpdate(), 3000);
  }
})();

async function checkAutoUpdate() {
  if (!musicSourceEnabled) return;
  try {
    const resp = await httpFetch(UPDATE_CONFIG.versionApiUrl, {
      timeout: 10000,
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-Mobile' }
    });
    if (resp.statusCode !== 200) return;
    let data = resp.body;
    if (typeof data === 'string') {
      try { data = JSON.parse(data.trim().replace(/^\uFEFF/, '')); } catch (e) { return; }
    }
    if (!data || typeof data !== 'object') return;
    const remoteVer = data.version || data.VERSION || data.ver;
    if (!remoteVer) return;
    const changelog = data.changelog || data.changelog || '\u6682\u65e0\u66f4\u65b0\u65e5\u5fd7';
    const minReq = data.min_required || data.minRequired || 'v1.0.0';
    const updateUrl = data.update_url || data.updateUrl || UPDATE_CONFIG.latestScriptUrl;
    const needUpdate = compareVersions(remoteVer, UPDATE_CONFIG.currentVersion);
    if (needUpdate) {
      log('\u53d1\u73b0\u65b0\u7248\u672c:', remoteVer, '\u5f53\u524d\u7248\u672c:', UPDATE_CONFIG.currentVersion);
      const force = compareVersions(remoteVer, minReq) && compareVersions(minReq, UPDATE_CONFIG.currentVersion);
      const msg = `\u3010\u661f\u6d77\u97f3\u4e50\u6e90\u66f4\u65b0\u901a\u77e5\u3011\n\u5f53\u524d\u7248\u672c\uff1a${UPDATE_CONFIG.currentVersion}\n\u6700\u65b0\u7248\u672c\uff1a${remoteVer}\n\n\u66f4\u65b0\u5185\u5bb9\uff1a\n${changelog}${force ? '\n\n\u26a0\ufe0f \u6b64\u7248\u672c\u9700\u8981\u5f3a\u5236\u66f4\u65b0\uff0c\u8bf7\u7acb\u5373\u66f4\u65b0\u4ee5\u6b63\u5e38\u4f7f\u7528' : ''}`;
      send(EVENT_NAMES.updateAlert, {
        log: msg, updateUrl,
        confirmText: '\u7acb\u5373\u66f4\u65b0',
        cancelText: force ? '\u9000\u51fa\u5e94\u7528' : '\u6682\u4e0d\u66f4\u65b0'
      });
    }
  } catch (err) { log('\u66f4\u65b0\u68c0\u67e5\u5931\u8d25:', err.message); }
}
