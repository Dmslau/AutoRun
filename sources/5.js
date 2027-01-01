'use strict'

const MUSIC_QUALITY = {
  wy: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
  tx: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
  kw: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
  kg: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
  mg: ['128k', '320k', 'flac', 'flac24bit'],
  qs: ['128k', '320k', 'flac', 'flac24bit'],
}

;(function () {
  const { EVENT_NAMES, on, send, request, utils } = globalThis.lx

  
  const HUB_SOURCES = [
    {
      "id": "lumen",
      "name": "\u62fe\u5149\u97f3\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/lumen/lumen.js"
    },
    {
      "id": "cosmos",
      "name": "\u5b87\u5b99\u97f3\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/cosmos/latest.js"
    },
    {
      "id": "xinghai",
      "name": "\u661f\u6d77\u97f3\u4e50\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/xinghai/latest.js"
    },
    {
      "id": "feichangdao",
      "name": "\u975e\u5e38\u5200\u97f3\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/feichangdao/latest.js"
    },
    {
      "id": "hebijunge",
      "name": "\u516d\u6e90\u5408\u4e00",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/hebijunge/lx.plugin.js"
    },
    {
      "id": "molan",
      "name": "\u58a8\u6f9c\u97f3\u4e50\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/molan/latest.js"
    },
    {
      "id": "flower",
      "name": "\u91ce\u82b1\u97f3\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/flower/latest.js"
    },
    {
      "id": "grass",
      "name": "\u91ce\u8349\u97f3\u6e90",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/grass/latest.js"
    },
    {
      "id": "fish",
      "name": "fish_music",
      "url": "https://raw.githubusercontent.com/ryxiang/music-source-hub/main/lx/fish/latest.js"
    }
  ]
  

  const CFG = {
    loadTimeoutMs: 20000,        
    refreshMs: 30 * 60 * 1000,   
    resolveTimeoutMs: 12000,     
    hedgeDelayMs: 1500,          
    maxConcurrent: 3,            
    totalTimeoutMs: 25000,       
    failThreshold: 2,            
    cooldownMs: 5 * 60 * 1000,   
    validateTimeoutMs: 3500,     
    cacheTtlMs: 60 * 1000,       
    minKbps: { '128k': 64, '320k': 160, flac: 320, flac24bit: 450, hires: 450, atmos: 240, master: 240 },
    UA: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  }

  
  const instances = new Map()  
  let loadingPromise = null
  let lastLoadAt = 0
  const health = new Map()     
  const linkCache = new Map()  
  const pending = new Map()    

  
  function req(url, options) {
    return new Promise((resolve, reject) => {
      request(url, options || {}, (err, resp) => {
        if (err) return reject(err instanceof Error ? err : new Error(String(err && err.message || err)))
        resolve({ status: resp && resp.statusCode || 0, headers: (resp && resp.headers) || {}, body: resp && resp.body })
      })
    })
  }

  function withTimeout(promise, ms, what) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(what + '\u8d85\u65f6')), ms)
      promise.then((v) => { clearTimeout(t); resolve(v) }, (e) => { clearTimeout(t); reject(e) })
    })
  }

  function parseIntervalSec(v) {
    const m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(String(v || '').trim())
    if (!m) return 0
    return m[3] ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2])
  }

  
  function instantiateChild(child, code) {
    const captured = { handler: null, sources: null }
    const childLx = {
      VERSION: globalThis.lx.VERSION,
      EVENT_NAMES,
      request,
      utils,
      on(name, handler) {
        if (name === EVENT_NAMES.request && typeof handler === 'function') captured.handler = handler
      },
      send(name, payload) {
        if (name === EVENT_NAMES.inited && payload && payload.sources) captured.sources = payload.sources
      },
    }
    const fakeGlobal = { lx: childLx }
    
    const factory = new Function('globalThis', 'window', 'self', code + '\n//# sourceURL=' + child.id + '.js')
    factory(fakeGlobal, fakeGlobal, fakeGlobal)
    if (!captured.handler) throw new Error('\u5b50\u6e90\u672a\u6ce8\u518c request \u5904\u7406\u5668')
    return captured
  }

  async function fetchCode(url) {
    const r = await req(url, { method: 'GET', timeout: CFG.loadTimeoutMs, headers: { 'User-Agent': CFG.UA } })
    if (r.status >= 400) throw new Error('HTTP ' + r.status)
    return String(r.body)
  }

  async function loadAll() {
    const results = await Promise.allSettled(HUB_SOURCES.map(async (child) => {
      const code = await fetchCode(child.url)
      return instantiateChild(child, code)
    }))
    results.forEach((r, i) => {
      const child = HUB_SOURCES[i]
      const prev = instances.get(child.id)
      if (r.status === 'fulfilled') {
        instances.set(child.id, {
          name: child.name,
          handler: r.value.handler,
          sources: r.value.sources,
          loadedAt: Date.now(),
        })
      } else if (!prev || prev.loadError) {
        
        instances.set(child.id, {
          name: child.name,
          handler: null,
          sources: null,
          loadError: String(r.reason && r.reason.message || r.reason).slice(0, 100),
          loadedAt: prev && prev.loadedAt || 0,
        })
      }
    })
    lastLoadAt = Date.now()
  }

  function ensureLoaded() {
    if (!loadingPromise && (instances.size === 0 || Date.now() - lastLoadAt > CFG.refreshMs)) {
      loadingPromise = loadAll().catch(() => {}).finally(() => { loadingPromise = null })
    }
    
    return instances.size === 0 ? (loadingPromise || Promise.resolve()) : Promise.resolve()
  }

  
  function healthOf(id) {
    if (!health.has(id)) health.set(id, { fails: 0, cooldownUntil: 0 })
    return health.get(id)
  }
  function noteSuccess(id) { health.set(id, { fails: 0, cooldownUntil: 0 }) }
  function noteFailure(id) {
    const h = healthOf(id)
    h.fails += 1
    if (h.fails >= CFG.failThreshold) {
      h.cooldownUntil = Date.now() + CFG.cooldownMs
      h.fails = 0
    }
  }

  
  async function validateUrl(url, quality, musicInfo) {
    try {
      const r = await req(url, { method: 'HEAD', timeout: CFG.validateTimeoutMs, headers: { 'User-Agent': CFG.UA } })
      const st = r.status
      if (st >= 400) return { ok: false, why: 'HTTP ' + st }
      const ct = String(r.headers['content-type'] || '').toLowerCase()
      if (/html|json|xml|^text\/(plain|html)/.test(ct)) return { ok: false, why: '\u975e\u97f3\u9891\u54cd\u5e94(' + (ct.split(';')[0] || 'unknown') + ')' }
      const len = Number(r.headers['content-length']) || 0
      const sec = parseIntervalSec(musicInfo && musicInfo.interval)
      const min = CFG.minKbps[quality]
      if (len > 0 && sec > 0 && min && (len * 8) / sec / 1000 < min) return { ok: false, why: '\u7801\u7387\u4e0d\u8db3(\u7591\u4f3c\u964d\u7ea7/\u5047\u65e0\u635f)' }
      return { ok: true }
    } catch (e) {
      
      return { ok: true }
    }
  }

  
  function candidatesFor(source) {
    const now = Date.now()
    const all = []
    instances.forEach((inst, id) => {
      if (!inst.handler) return
      
      const declared = inst.sources && inst.sources[source]
      if (inst.sources && !declared) return
      all.push({ id, name: inst.name, handler: inst.handler, onCooldown: healthOf(id).cooldownUntil > now })
    })
    const available = all.filter((c) => !c.onCooldown)
    return available.length ? available : all 
  }

  function attempt(cand, source, quality, musicInfo) {
    return withTimeout(
      Promise.resolve().then(() => cand.handler({ action: 'musicUrl', source, info: { musicInfo, type: quality } })),
      CFG.resolveTimeoutMs,
      cand.name + '\u53d6\u94fe',
    ).then(async (url) => {
      const u = typeof url === 'string' && url.trim()
      if (!u) throw new Error('\u8fd4\u56de\u7a7a\u94fe\u63a5')
      const v = await validateUrl(u, quality, musicInfo)
      if (!v.ok) throw new Error('\u94fe\u63a5\u6821\u9a8c\u5931\u8d25:' + v.why)
      return u
    })
  }

  function resolveUncached(source, quality, musicInfo) {
    const candidates = candidatesFor(source)
    if (!candidates.length) return Promise.reject(new Error('\u6ca1\u6709\u5df2\u52a0\u8f7d\u7684\u5b50\u97f3\u6e90'))
    return new Promise((resolve, reject) => {
      const errors = []
      let nextIdx = 0
      let active = 0
      let finished = false
      let hedgeTimer = null
      let totalTimer = null

      const finish = (err, val) => {
        if (finished) return
        finished = true
        clearTimeout(totalTimer)
        if (hedgeTimer) clearTimeout(hedgeTimer)
        if (err) reject(err)
        else resolve(val)
      }
      const allFailed = () => finish(new Error('\u5168\u90e8\u5b50\u6e90\u672a\u53d6\u5230\u94fe\u63a5\uff1a' + errors.join('\uff1b')))
      const maybeDone = () => { if (active === 0 && nextIdx >= candidates.length) allFailed() }
      const scheduleHedge = () => {
        if (finished) return
        if (hedgeTimer) clearTimeout(hedgeTimer)
        if (nextIdx < candidates.length && active < CFG.maxConcurrent) {
          hedgeTimer = setTimeout(() => { hedgeTimer = null; launch(); scheduleHedge() }, CFG.hedgeDelayMs)
        }
      }
      function launch() {
        if (finished || active >= CFG.maxConcurrent || nextIdx >= candidates.length) return
        const cand = candidates[nextIdx++]
        active += 1
        attempt(cand, source, quality, musicInfo).then(
          (url) => { if (finished) return; active -= 1; noteSuccess(cand.id); finish(null, { url, by: cand.name }) },
          (e) => {
            if (finished) return
            active -= 1
            noteFailure(cand.id)
            errors.push(cand.name + '(' + String(e && e.message || e).slice(0, 60) + ')')
            launch()
            scheduleHedge()
            maybeDone()
          },
        )
      }
      totalTimer = setTimeout(() => finish(new Error('\u89e3\u6790\u8d85\u65f6\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5')), CFG.totalTimeoutMs)
      launch()
      scheduleHedge()
    })
  }

  async function resolve(source, quality, musicInfo) {
    const key = String(source) + '|' + String(musicInfo && (musicInfo.songmid || musicInfo.songId || musicInfo.hash || '')) + '|' + String(quality)
    if (pending.has(key)) return pending.get(key)
    const work = (async () => {
      await ensureLoaded()
      const cached = linkCache.get(key)
      if (cached && Date.now() - cached.at <= CFG.cacheTtlMs) return cached
      linkCache.delete(key)
      const r = await resolveUncached(source, quality, musicInfo)
      linkCache.set(key, { url: r.url, by: r.by, at: Date.now() })
      return r
    })()
    pending.set(key, work)
    try {
      return await work
    } finally {
      pending.delete(key)
    }
  }

  
  on(EVENT_NAMES.request, (event) => {
    if (!event || event.action !== 'musicUrl') return Promise.reject(new Error('\u4ec5\u652f\u6301 musicUrl'))
    const info = event.info || {}
    return resolve(event.source, info.type || '128k', info.musicInfo || {}).then((r) => r.url)
  })

  const ALL_Q = ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master']
  send(EVENT_NAMES.inited, {
    status: true,
    sources: {
      wy: { name: '\u7f51\u6613\u4e91', type: 'music', actions: ['musicUrl'], qualitys: ALL_Q },
      tx: { name: 'QQ\u97f3\u4e50', type: 'music', actions: ['musicUrl'], qualitys: ALL_Q },
      kw: { name: '\u9177\u6211', type: 'music', actions: ['musicUrl'], qualitys: ALL_Q },
      kg: { name: '\u9177\u72d7', type: 'music', actions: ['musicUrl'], qualitys: ALL_Q },
      mg: { name: '\u54aa\u5495', type: 'music', actions: ['musicUrl'], qualitys: ALL_Q },
      qs: { name: '\u6c7d\u6c34', type: 'music', actions: ['musicUrl'], qualitys: ALL_Q },
    },
  })
})()
