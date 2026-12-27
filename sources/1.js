const { EVENT_NAMES, request, on, send } = globalThis.lx;


const USER_CONFIG = {
    requestTimeoutMs: 2500,        
    
    
    raceMaxWaitMs: 3000,
    cacheTtlMs: 6 * 60 * 60 * 1000,
    
    xinghai: {
        enabled: true,
        
        
        primary: 'yy.kxwa.top',
        fallbacks: [],
    },
    
    primaryChannels: {
        wy: 'xinghaiWeb',    
        tx: 'xinghaiWeb',    
        kw: 'mobi',          
        kg: 'xinghaiWeb',    
        mg: 'xinghaiWeb',    
    },
};


const SCRIPT_NAME = '\u62fe\u97f3\u6574\u5408';
const SCRIPT_VERSION = '1.7.0';

const PLATFORM_NAMES = {
    wy: '\u7f51\u6613\u4e91\u97f3\u4e50', tx: 'QQ\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50',
    qs: '\u6c7d\u6c34\u97f3\u4e50',
};

const MUSIC_QUALITIES = {
    wy: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
    tx: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
    kw: ['128k', '320k', 'flac', 'flac24bit'],
    kg: ['128k', '320k', 'flac', 'flac24bit'],
    mg: ['128k', '320k', 'flac'],
    qs: ['128k', '320k', 'flac'],
};

const QUALITY_ORDER = ['hires', 'flac24bit', 'flac', '320k', '128k'];


const GD_BR = { '128k': '128', '320k': '320', 'flac': '740', 'flac24bit': '999', 'hires': '999' };
const VK_Q = { '128k': '6', '320k': '8', 'flac': '10', 'flac24bit': '11', 'hires': '11' };
const KW_BR = { '128k': '128kmp3', '320k': '320kmp3', 'flac': '2000kflac', 'flac24bit': '4000kflac' };
const XH_SOURCE = { tx: 'qq', kg: 'kg', kw: 'kw', mg: 'migu', wy: 'wy' };

const MSG = {
    unsupported: (s) => `\u4e0d\u652f\u6301\u7684\u97f3\u4e50\u6e90: ${s}`,
    unsupportedAction: (a) => `\u4e0d\u652f\u6301\u7684\u64cd\u4f5c: ${a}`,
    incomplete: '\u53c2\u6570\u4e0d\u5b8c\u6574',
    missingId: '\u7f3a\u5c11\u6b4c\u66f2\u6807\u8bc6',
    allFailed: (p, e) => `${p} \u4e3b\u901a\u9053\u4e0e\u5168\u90e8\u5907\u7528\u901a\u9053\u5747\u5931\u8d25\uff5c${e}`,
    invalidUrl: '\u8fd4\u56de\u7684\u64ad\u653e\u94fe\u63a5\u65e0\u6548',
};


function isBuffer(o) {
    return o && typeof o === 'object' &&
        ((typeof Buffer !== 'undefined' && Buffer.isBuffer(o)) ||
            (typeof o.constructor === 'function' && o.constructor.name === 'Buffer'));
}

function safeParse(body) {
    if (typeof body === 'string') {
        const t = body.trim();
        if (/^[{["]/.test(t)) { try { return JSON.parse(t); } catch (e) {} }
        return body;
    }
    if (typeof body === 'object' && body !== null) {
        try {
            if (typeof body.toString === 'function' && body.toString() !== '[object Object]') body = body.toString('utf-8');
        } catch (e) {}
        if (typeof body === 'object' && !isBuffer(body)) return body;
    }
    try {
        if (isBuffer(body)) {
            if (globalThis.lx?.utils?.buffer?.bufToString) body = globalThis.lx.utils.buffer.bufToString(body, 'utf-8');
            else if (typeof Buffer !== 'undefined') body = Buffer.from(body).toString('utf-8');
            else body = String(body);
        }
    } catch (e) {}
    if (typeof body === 'string') {
        const t = body.trim();
        if (/^[{["]/.test(t)) { try { return JSON.parse(t); } catch (e) {} }
    }
    return body;
}

function buildQuery(params) {
    return Object.keys(params)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k] ?? '')}`)
        .join('&');
}

function mapQuality(q, avail) {
    if (avail.includes(q)) return q;
    for (const c of QUALITY_ORDER) if (avail.includes(c)) return c;
    return avail[0] || '128k';
}


const TX_TRIAL_RE = /\/(RS\d{2})[0-9A-Za-z]+\.(?:mp3|flac|m4a|aac)/i;
const isValidUrl = (u) => {
    if (typeof u !== 'string') return false;
    const s = u.trim();
    if (!/^https?:\/\/.+/i.test(s)) return false;
    
    if (/[\u4e00-\u9fa5]/.test(s)) return false;
    
    if (TX_TRIAL_RE.test(s)) return false;
    
    if (/(?:error|failed|forbidden|null|undefined)/i.test(s)) return false;
    return true;
};

const httpGet = (url, options = {}) => new Promise((resolve, reject) => {
    request(url, { method: 'GET', timeout: USER_CONFIG.requestTimeoutMs, ...options }, (err, resp) => {
        if (err) return reject(err instanceof Error ? err : new Error(String(err)));
        resolve({ statusCode: resp.statusCode, headers: resp.headers || {}, body: safeParse(resp.body) });
    });
});


async function httpGetRetry(url, options = {}, retries = 1) {
    let lastErr;
    for (let i = 0; i <= retries; i++) {
        try {
            const r = await httpGet(url, options);
            
            if (r.statusCode === 429 || r.statusCode === 404) return r;
            if (r.statusCode >= 200 && r.statusCode < 500) return r;
            lastErr = new Error(`HTTP ${r.statusCode}`);
        } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('request failed');
}

const httpPost = (url, body, options = {}) => new Promise((resolve, reject) => {
    request(url, {
        method: 'POST', timeout: USER_CONFIG.requestTimeoutMs,
        ...options,
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    }, (err, resp) => {
        if (err) return reject(err instanceof Error ? err : new Error(String(err)));
        resolve({ statusCode: resp.statusCode, headers: resp.headers || {}, body: safeParse(resp.body) });
    });
});


const XH_HOSTS = [USER_CONFIG.xinghai.primary, ...USER_CONFIG.xinghai.fallbacks];
let xhToken = '';
let xhTokenAt = 0;
const XH_TTL = 4 * 60 * 1000;

async function xhEnsureToken(force = false) {
    if (!force && xhToken && Date.now() - xhTokenAt <= XH_TTL) return;
    for (const host of XH_HOSTS) {
        try {
            const r = await httpGet(`https://${host}/lx/api/token.php?device_id=lx-${Math.random().toString(36).slice(2, 10)}`, {
                headers: { 'User-Agent': 'lx-\u006dusic' }, timeout: 2000,
            });
            const tk = r.body?.data?.token;
            if (typeof tk === 'string' && tk) {
                xhToken = tk; xhTokenAt = Date.now();
                return;
            }
        } catch (e) {  }
    }
}

function xhNeedRefresh(resp) {
    const a = resp?.body?.auth;
    return !!a && (a.tk_mismatch === true || a.device_id === 'untrusted-token' || !!a.tk_error);
}

async function xhFetch(pathWithQuery, retried = false) {
    await xhEnsureToken();
    if (!xhToken) throw new Error('\u661f\u6d77\u4ee4\u724c\u83b7\u53d6\u5931\u8d25');
    const headers = { 'User-Agent': 'lx-\u006dusic', 'X-Token': xhToken, 'X-Client': 'lx-\u006dusic-Mobile' };
    let lastErr;
    for (const host of XH_HOSTS) {
        try {
            const r = await httpGet(`https://${host}${pathWithQuery}`, { headers });
            if (!retried && xhNeedRefresh(r)) {
                xhToken = ''; xhTokenAt = 0;
                await xhEnsureToken(true);
                return xhFetch(pathWithQuery, true);
            }
            return r;
        } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('\u661f\u6d77\u540e\u7aef\u4e0d\u53ef\u8fbe');
}


const XH_WEB_HOSTS = ['yy.kxwa.top'];   

async function chXinghaiWeb(platform, info, quality) {
    const id = info.songmid || info.id || info.urlId || info.rid || '';
    const hash = info.hash || info.SQFileHash || info.HQFileHash || info.FileHash || '';
    if (!id && !hash) throw new Error(MSG.missingId);

    
    const parts = [
        `source=${encodeURIComponent(platform)}`,
        `id=${encodeURIComponent(id || hash)}`,
        `quality=${encodeURIComponent(quality)}`,
    ];
    const optional = { name: info.name, singer: info.singer, albumName: info.albumName || info.album, hash, albumId: info.albumId };
    Object.keys(optional).forEach((k) => {
        const v = optional[k];
        if (v === undefined || v === null || String(v) === '') return;
        parts.push(`${k}=${encodeURIComponent(v)}`);
    });

    
    let lastErr;
    for (const host of XH_WEB_HOSTS) {
        try {
            const r = await httpGet(`https://${host}/web/api/play.php?${parts.join('&')}`, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Referer': `https://${host}/web/`,
                    'Accept': 'application/json, text/plain, */*',
                },
                timeout: 1500,
            });
            if (r.statusCode === 200) {
                const d = r.body?.data;
                if (r.body?.code === 200 && d?.url) return String(d.url).trim();
                throw new Error(r.body?.msg || '\u661f\u6d77Web\u65e0\u94fe\u63a5');
            }
            lastErr = new Error(`\u661f\u6d77Web HTTP ${r.statusCode}`);
        } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('\u661f\u6d77Web\u4e0d\u53ef\u8fbe');
}


async function chXinghai(platform, info, quality) {
    const src = XH_SOURCE[platform] || platform;
    const p = { source: src, quality: quality || '' };
    
    p.songmid = info.songmid || info.id || info.rid || '';
    p.name = info.name || '';
    p.singer = info.singer || '';
    p.albumName = info.albumName || info.album || '';
    p.interval = info.interval || '';
    if (platform === 'kg') {
        
        const h = info.hash || info.SQFileHash || info.HQFileHash || info.FileHash || info.songmid;
        p.mainHash = h;
        p.hash = h;
        p.albumId = info.albumId || '';
    }
    const r = await xhFetch(`/lx/api/?${buildQuery(p)}`);
    if (r.statusCode !== 200) throw new Error(`\u661f\u6d77\u540e\u7aef HTTP ${r.statusCode}`);
    const d = r.body;
    if (String(d?.code) !== '200' || !d?.url) throw new Error(d?.msg || '\u661f\u6d77\u540e\u7aef\u65e0\u94fe\u63a5');
    return d.url;
}


const chGdWangyi = async (info, q) => {
    const id = info.songmid || info.id || info.hash;
    if (!id) throw new Error(MSG.missingId);
    
    const r = await httpGetRetry(
        `https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=${encodeURIComponent(id)}&br=${GD_BR[q] || '320'}`,
        { headers: { 'User-Agent': 'lx-\u006dusic' } }, 2);
    
    if (r.statusCode === 200 && isValidUrl(r.body?.url)) return r.body.url;
    throw new Error(`GD\u5931\u8d25(${r.statusCode}${r.body?.url === '' ? ' \u7a7a\u94fe\u63a5' : ''})`);
};

const chVkeysQQ = async (info, q) => {
    const mid = info.songmid || info.id;
    if (!mid) throw new Error(MSG.missingId);
    const r = await httpGetRetry(
        `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${encodeURIComponent(mid)}&quality=${VK_Q[q] || '6'}`,
        { headers: { 'User-Agent': 'lx-\u006dusic' } }, 1);
    if (r.body?.code === 200 && r.body?.data?.url) return r.body.data.url;
    throw new Error(r.body?.message || `vkeys\u5931\u8d25(${r.body?.code})`);
};

const chKuwoMobi = async (info, q) => {
    const rid = info.rid || info.hash || info.songmid || info.id;
    if (!rid) throw new Error(MSG.missingId);
    const br = KW_BR[q];
    if (!br) throw new Error(`\u9177\u6211\u4e0d\u652f\u6301\u97f3\u8d28 ${q}`);
    const r = await httpGet(
        `http://nmobi.kuwo.cn/mobi.s?` + buildQuery({
            f: 'web', user: '0',
            source: 'kwplayerhd_ar_4.3.0.8_tianbao_T1A_qirui.apk',
            type: 'convert_url_with_sign', rid, br,
        }), { headers: { 'User-Agent': 'lx-\u006dusic' } });
    if (r.body?.code === 200 && r.body?.data?.url) return r.body.data.url;
    throw new Error(r.body?.msg || `\u9177\u6211mobi\u5931\u8d25(${r.body?.code})`);
};


const KG_SONGINFO = [
    'http://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=',
    'http://mobile.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=',
];
const KG_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) ' +
    'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';

const chKugouOfficial = async (info) => {
    const hash = info.hash || info.SQFileHash || info.HQFileHash || info.FileHash || '';
    if (!hash) throw new Error(MSG.missingId);
    let lastErr;
    for (const base of KG_SONGINFO) {
        try {
            const r = await httpGet(base + encodeURIComponent(hash), {
                headers: { 'User-Agent': KG_UA }, timeout: 2000,
            });
            let d = r.body;
            
            if (typeof d === 'string') {
                const s = d.replace(/^\uFEFF/, '').trim();
                const i = s.indexOf('{');
                if (i >= 0) { try { d = JSON.parse(s.slice(i)); } catch (e) {} }
            }
            if (d && typeof d === 'object' && isValidUrl(d.url)) return d.url;
            if (d && typeof d === 'object' && (d.pay_type === 3 || d.privilege === 10)) {
                throw new Error('\u9177\u72d7\u8be5\u66f2\u9700\u4ed8\u8d39');
            }
            lastErr = new Error('\u9177\u72d7\u65e0\u94fe\u63a5');
        } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('\u9177\u72d7\u5b98\u65b9\u63a5\u53e3\u4e0d\u53ef\u8fbe');
};


async function chMing(platform, info, quality) {
    return chBridge(platform, info, quality);
}


async function chQSoda(info, quality) {
    try {
        return await chMing('qs', info, quality);
    } catch (e) {
        const name = String(info.name || '').trim();
        if (!name) throw e;
        
        const p = {
            source: 'qs',
            quality: quality || '320k',
            songmid: name + (info.singer ? ' ' + info.singer : ''),
            name,
            singer: info.singer || '',
        };
        if (BRIDGE_KEY) p.key = BRIDGE_KEY;
        const r = await httpGet(`${BRIDGE_URL}/musicUrl?${buildQuery(p)}`, { timeout: 5000 });
        const b = r.body;
        if (r.statusCode === 200 && b && typeof b === 'object' && isValidUrl(b.url)) return b.url;
        throw e;
    }
}


const VKEYS_NEW_Q = { '128k': '6', '320k': '8', flac: '10', flac24bit: '14', hires: '13' };

async function chVkeysNew(info, quality) {
    const mid = info.songmid || info.strMediaMid || info.id || '';
    if (!mid) throw new Error(MSG.missingId);
    const q = VKEYS_NEW_Q[quality] || '8';
    const r = await httpGet(
        `https://api.vkeys.cn/music/tencent/song/link?mid=${encodeURIComponent(mid)}&quality=${q}`,
        { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' }, timeout: 1800 }
    );
    const d = r.body;
    if (d && Number(d.code) === 0) {
        const u = d.data && d.data.url;
        if (isValidUrl(u)) return u;
    }
    throw new Error((d && (d.message || d.msg)) || 'vkeys \u65e0\u94fe\u63a5');
}


const HTW_BASE = 'https://musicapi.haitangw.net/music/';

const HTW_LEVELS = {
    '128k': ['standard'],
    '320k': ['exhigh'],
    'flac': ['lossless'],
    'flac24bit': ['jymaster', 'hires', 'lossless'],
    'hires': ['jymaster', 'hires', 'lossless'],
};

async function chHaitangw(platform, info, quality) {
    const epMap = { wy: 'wy_song_kw.php', kw: 'kw.php', kg: 'kg_song_kw.php' };
    const ep = epMap[platform];
    if (!ep) throw new Error('haitangw \u4e0d\u652f\u6301\u8be5\u5e73\u53f0');
    const id = info.songmid || info.id || info.rid || info.hash || '';
    if (!id) throw new Error(MSG.missingId);

    const levels = HTW_LEVELS[quality] || ['lossless'];
    let lastErr = '';
    for (const level of levels) {
        const r = await httpGet(HTW_BASE + ep + '?' + buildQuery({ id, type: 'json', level }), {
            headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' },
            timeout: 2500,
        });
        const d = r.body;
        const url = d && d.data && (d.data.url || d.data.music_url);
        if (Number(d && d.code) === 200 && url && isValidUrl(url)) {
            
            if ((quality === 'flac' || quality === 'flac24bit') &&
                /(?:M500|M800|C2000|C4000|C6000|O6000)/i.test(String(url))) {
                lastErr = level + ' \u4ec5\u8fd4\u56de\u6709\u635f';
                continue;
            }
            return String(url);
        }
        lastErr = (d && (d.msg || d.message)) || '\u65e0\u6570\u636e';
    }
    throw new Error('haitangw: ' + lastErr);
}


const BRIDGE_URL = 'http://111.230.238.223:8719';
const BRIDGE_KEY = '48c6e644867c9f2b3c84589828b4d423a392481c610cf314';

async function chBridge(platform, info, quality) {
    if (!/^https?:\/\/.+/.test(BRIDGE_URL)) throw new Error('\u6865\u63a5\u672a\u914d\u7f6e');
    const p = {
        source: platform,
        quality: quality || '320k',
        songmid: info.songmid || info.id || info.rid || info.track_id || '',
        hash: info.hash || info.SQFileHash || info.HQFileHash || '',
        name: info.name || '',
        singer: info.singer || '',
    };
    if (BRIDGE_KEY) p.key = BRIDGE_KEY;
    Object.keys(p).forEach((k) => { if (!p[k]) delete p[k]; });

    
    const budget = { tx: 5000, wy: 3500, kw: 3500, kg: 5000, mg: 3000, qs: 5000 }[platform] || 4000;
    const r = await httpGet(`${BRIDGE_URL}/musicUrl?${buildQuery(p)}`, { timeout: budget });
    const b = r.body;
    if (r.statusCode === 200 && b && typeof b === 'object' && isValidUrl(b.url)) return b.url;
    throw new Error(b?.detail || b?.msg || `\u6865\u63a5\u5931\u8d25(${r.statusCode})`);
}


const CHAIN = {
    wy: [
        
        { name: '\u661f\u6d77Web', fn: (info, q) => chXinghaiWeb('wy', info, q) },
        { name: '\u6d77\u68e0w', fn: (info, q) => chHaitangw('wy', info, q) },
        { name: '\u6155\u540d\u7f51\u6613', fn: (info, q) => chMing('wy', info, q) },
        { name: 'Bridge', fn: (info, q) => chBridge('wy', info, q) },
        { name: 'GD', fn: (info, q) => chGdWangyi(info, q) },
    ],
    tx: [
        
        { name: 'vkeys\u65b0', fn: (info, q) => chVkeysNew(info, q) },
        
        { name: '\u6155\u540dQQ', fn: (info, q) => chMing('tx', info, q) },
        { name: 'Bridge', fn: (info, q) => chBridge('tx', info, q) },
        { name: '\u661f\u6d77Web', fn: (info, q) => chXinghaiWeb('tx', info, q) },
        { name: '\u661f\u6d77\u540e\u7aef', fn: (info, q) => chXinghai('tx', info, q) },
    ],
    kw: [
        
        { name: '\u661f\u6d77Web', fn: (info, q) => chXinghaiWeb('kw', info, q) },
        { name: '\u6d77\u68e0w', fn: (info, q) => chHaitangw('kw', info, q) },
        { name: 'Bridge', fn: (info, q) => chBridge('kw', info, q) },
        { name: '\u9177\u6211mobi', fn: (info, q) => chKuwoMobi(info, q) },
    ],
    kg: [
        
        { name: '\u661f\u6d77Web', fn: (info, q) => chXinghaiWeb('kg', info, q) },
        { name: '\u6d77\u68e0w', fn: (info, q) => chHaitangw('kg', info, q) },
        { name: '\u6155\u540d\u9177\u72d7', fn: (info, q) => chMing('kg', info, q) },
        { name: 'Bridge', fn: (info, q) => chBridge('kg', info, q) },
        { name: '\u9177\u72d7\u5b98\u65b9', fn: (info, q) => chKugouOfficial(info, q) },
    ],
    mg: [
        
        
        { name: '\u661f\u6d77Web', fn: (info, q) => chXinghaiWeb('mg', info, q) },
        { name: 'Bridge', fn: (info, q) => chBridge('mg', info, q) },
    ],
    
    qs: [
        
        { name: '\u661f\u6d77Web', fn: (info, q) => chXinghaiWeb('qs', info, q) },
        { name: '\u6155\u540d\u6c7d\u6c34', fn: (info, q) => chQSoda(info, q) },
        { name: '\u6155\u540d\u6c7d\u6c34\u641c\u7d22', fn: (info, q) => chQSoda(info, q) },
    ],
};


const urlCache = new Map();
const MAX_CACHE = 800;

function cacheGet(key) {
    const e = urlCache.get(key);
    if (!e) return null;
    if (Date.now() - e.t > USER_CONFIG.cacheTtlMs) { urlCache.delete(key); return null; }
    return e.url;
}
function cacheSet(key, url) {
    urlCache.set(key, { url, t: Date.now() });
    if (urlCache.size > MAX_CACHE) urlCache.delete(urlCache.keys().next().value);
}


async function fetchMusicUrl(platform, info, quality) {
    if (!MUSIC_QUALITIES[platform]) throw new Error(MSG.unsupported(platform));
    if (!info) throw new Error(MSG.incomplete);

    
    const id = info.songmid || info.id || info.rid || info.hash || '';
    if (!id) throw new Error(MSG.missingId);

    const q = mapQuality(quality, MUSIC_QUALITIES[platform]);
    const cacheKey = `${platform}|${id}|${q}`;
    const hit = cacheGet(cacheKey);
    if (hit) return hit;

    const chain = CHAIN[platform] || [];
    if (!chain.length) throw new Error(MSG.unsupported(platform));

    
    
    const budgetMs = ({ kg: 5000, mg: 5000 })[platform] || USER_CONFIG.raceMaxWaitMs;
    const deadline = Date.now() + budgetMs;
    const errors = [];

    for (const ch of chain) {
        const left = deadline - Date.now();
        if (left <= 300) { errors.push('\u9884\u7b97\u8017\u5c3d'); break; }
        try {
            const u = await ch.fn(info, q);
            if (isValidUrl(u)) {
                const url = String(u).trim();
                cacheSet(cacheKey, url);
                console.log(`[${SCRIPT_NAME}] ${platform}/${q} \u547d\u4e2d\u901a\u9053: ${ch.name}`);
                return url;
            }
            errors.push(`${ch.name}: \u94fe\u63a5\u65e0\u6548`);
        } catch (e) {
            errors.push(`${ch.name}: ${e?.message || e}`);
        }
    }

    throw new Error(MSG.allFailed(PLATFORM_NAMES[platform] || platform, errors.join('\uff1b')));
}


on(EVENT_NAMES.request, async ({ action, source, info }) => {
    if (!source || !MUSIC_QUALITIES[source]) throw new Error(MSG.unsupported(source));

    if (action === 'musicUrl') {
        if (!info?.musicInfo || !info.type) throw new Error(MSG.incomplete);
        return fetchMusicUrl(source, info.musicInfo, info.type);
    }

    const id = info?.musicInfo?.hash ?? info?.musicInfo?.songmid ?? info?.musicInfo?.id;
    if (action === 'lyric' || action === 'pic') {
        
        return null;
    }
    throw new Error(MSG.unsupportedAction(action));
});


(async () => {
    const sources = {};
    Object.keys(MUSIC_QUALITIES).forEach((p) => {
        sources[p] = {
            name: PLATFORM_NAMES[p],
            type: 'music',
            actions: ['musicUrl'],
            qualitys: MUSIC_QUALITIES[p],
        };
    });
    send(EVENT_NAMES.inited, { status: true, openDevTools: false, sources });
    console.log(`[${SCRIPT_NAME}] v${SCRIPT_VERSION} \u5c31\u7eea\uff5c\u5355\u901a\u9053\u4f18\u5148 + \u9010\u7ea7\u964d\u7ea7`);
})();
