var __realLx = globalThis.lx;
if (!__realLx || !__realLx.on || !__realLx.send) throw new Error('\u64ad\u653e\u5668\u672a\u63d0\u4f9b LX \u97f3\u6e90\u63a5\u53e3');
var __EVENT = __realLx.EVENT_NAMES;
var __loaded = [];
var __ALLOW = ['tx', 'wy', 'kw', 'kg', 'mg', 'qs'];

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u5b87\u5b99\u97f3\u6e90","version":"1.0.3","author":"Toskysun","description":"\u8d85\u7ea7\u65e0\u654c\u7a76\u6781\u81f3\u5c0a\u62fc\u597d\u6e90\uff01\u4ea4\u6d41\u7fa4\uff1a1064805856\u3002","homepage":"","rawScript":""}
  });
  try {


;(function () {
  'use strict'
  const { EVENT_NAMES, on, send, request, utils } = globalThis.lx
  const enc = encodeURIComponent
  const names = { tx: 'QQ\u97f3\u4e50', wy: '\u7f51\u6613\u4e91\u97f3\u4e50', kw: '\u9177\u6211\u97f3\u4e50', kg: '\u9177\u72d7\u97f3\u4e50', mg: '\u54aa\u5495\u97f3\u4e50', qs: '\u6c7d\u6c34\u97f3\u4e50' }
  const qqLevels = { '128k': 6, '320k': 8, flac: 10, flac24bit: 10, hires: 14, atmos: 13, atmos_plus: 16, master: 14 }
  const rates = { '128k': 128, '320k': 320, flac: 740 }
  const cache = new Map()
  const pending = new Map()
  const cooldown = new Map()

  function get(url, headers = {}) {
    const timeout = url.startsWith(xhBase) ? 8500 : /vkeys\.cn|haitangw\./.test(url) ? 6000 : 4000
    return new Promise((resolve, reject) => {
      let cancel
      const timer = setTimeout(() => {
        reject(Error('\u8bf7\u6c42\u8d85\u65f6'))
        if (typeof cancel === 'function') cancel()
      }, timeout)
      try {
        cancel = request(url, { method: 'GET', headers, timeout }, (err, response, body) => {
          clearTimeout(timer)
          if (err || response?.statusCode >= 400) {
            if (url.startsWith(xhBase) && [401, 403].includes(response?.statusCode)) cache.delete('xh-session')
            return reject(Error('\u63a5\u53e3\u4e0d\u53ef\u7528'))
          }
          let data = response?.body ?? body
          if (typeof data === 'string') {
            try { data = JSON.parse(data) } catch {}
          }
          resolve(data)
        })
      } catch (err) {
        clearTimeout(timer)
        reject(err)
      }
    })
  }

  function audioResult(root, url) {
    const data = root?.data
    const parts = [data?.data, data, root, data?.extra, root?.extra].filter(Boolean)
    url = url || parts.find(x => typeof x.url === 'string')?.url
    const param = name => {
      const match = typeof url === 'string' && url.match(new RegExp('[?&]' + name + '=([^&#]+)', 'i'))
      if (!match) return ''
      try { return decodeURIComponent(match[1]) } catch { return '' }
    }
    const ekey = parts.map(x => x.ekey || x.eKey).find(x => typeof x === 'string' && x.trim()) || param('ekey')
    const format = parts.find(x => typeof x.format === 'string' && x.format)?.format || param('format')
    const protectedStream = parts.some(x => [1, '1', true, 'true'].includes(x.encrypted))
    return { url, ekey, format, protectedStream }
  }

  function validate(value, q) {
    const { url, ekey, format, protectedStream } = typeof value === 'string' ? audioResult(null, value) : value
    if (typeof url !== 'string' || url.length > 2048 || !/^https?:\/\/[^\s/?#]+\/[^\s]+$/i.test(url)) throw Error('\u65e0\u64ad\u653e\u5730\u5740')
    const ext = url.split(/[?#]/)[0].match(/\.([\w]+)$/)?.[1]?.toLowerCase() || ''
    const declared = String(format || '').toLowerCase().replace(/^\./, '')
    const encrypted = [ext, declared].find(f => /^(mflac0?|mgg[01]?|mmp[34]|qmc(flac|ogg|[023]))$/.test(f))
    if (/^(jpg|jpeg|png|webp|gif|html?|json|lrc)$/.test(ext)) throw Error('\u975e\u97f3\u9891')
    if (!q.endsWith('k') && [ext, declared].some(f => /^(mp3|aac|m4a|ogg|mgg[01]?|mmp[34]|qmcogg|wma|opus|mp4)$/.test(f))) throw Error('\u97f3\u8d28\u4e0d\u7b26')
    const key = typeof ekey === 'string' ? ekey.trim() : ''
    if ((encrypted || protectedStream) && key.length < 32) throw Error('\u52a0\u5bc6\u97f3\u9891\u7f3a\u5c11\u6709\u6548 ekey')
    if (key.length >= 32) return { url, ekey: key, format: encrypted || declared || ext, quality: q }
    return url
  }

  function cached(key, load) {
    const hit = cache.get(key)
    if (hit && hit.until > Date.now()) return hit.url
    if (!pending.has(key)) {
      const result = load().then(url => {
        if (cache.size >= 160) cache.delete(cache.keys().next().value)
        cache.set(key, { url, until: Date.now() + 120000 })
        return url
      }).finally(() => pending.delete(key))
      pending.set(key, result)
    }
    return pending.get(key)
  }

  function qq(id, q, level = qqLevels[q]) {
    return cached(JSON.stringify(['vkeys', id, level]), async () => {
      const item = await qqUrl(id, q, level)
      validate(item, q)
      return item
    })
  }

  async function qqUrl(id, q, level) {
    const result = await get('https://api.vkeys.cn/music/tencent/song/link?mid=' + id + '&quality=' + level)
    const data = result.data
    if (data?.songMID && enc(data.songMID) !== id) throw Error('\u6b4c\u66f2\u4e0d\u7b26')
    const kbps = parseInt(data?.kbps, 10)
    if (kbps && kbps < (q === '128k' ? 110 : q === '320k' ? 270 : 330)) throw Error('\u7801\u7387\u504f\u4f4e')
    return audioResult(result, data?.url || data?.link)
  }

  function normalize(value) {
    return String(value || '').replace(/&amp;/g, '&').replace(/\s+/g, '').toLowerCase()
  }

  function matches(m, name, singer, seconds) {
    const duration = /^\d+:\d+$/.test(m.interval) ? m.interval.split(':').reduce((a,b) => a * 60 + Number(b), 0) : 0
    return normalize(name) === normalize(m.name) && normalize(singer) === normalize(m.singer) &&
      (!duration || !seconds || Math.abs(duration - seconds) <= 5)
  }

  async function matchNetease(m) {
    const query = '?type=1&limit=20&s=' + enc(m.name + ' ' + m.singer)
    for (const path of ['get', 'get/web']) {
      try {
        const data = await get('https://music.163.com/api/search/' + path + query)
        const hit = data.result.songs.find(x => matches(m, x.name, x.artists.map(a => a.name).join('\u3001'), x.duration / 1000))
        if (hit?.id) return enc(hit.id)
      } catch {}
    }
    throw Error('\u7f51\u6613\u4e91\u65e0\u5339\u914d\u7248\u672c')
  }

  async function miguInfo(m) {
    const id = m.copyrightId
    if (!id || (m.name && m.singer)) return m
    const data = await get('https://c.musicapp.migu.cn/MIGUM2.0/v1.0/content/resourceinfo.do?resourceType=2&copyrightId=' + enc(id))
    const song = data.resource?.find(x => String(x.copyrightId) === String(id))
    if (!song?.songName || !song.singer) throw Error('\u54aa\u5495\u6b4c\u66f2\u4fe1\u606f\u4e0d\u5b8c\u6574')
    if ((m.name && normalize(m.name) !== normalize(song.songName)) ||
        (m.singer && normalize(m.singer) !== normalize(song.singer))) throw Error('\u54aa\u5495\u6b4c\u66f2\u4fe1\u606f\u4e0d\u7b26')
    return { ...m, name: song.songName, singer: song.singer }
  }

  async function matchKugou(m, q) {
    const data = await get('https://songsearch.kugou.com/song_search_v2?page=1&pagesize=20&keyword=' + enc(m.name + ' ' + m.singer))
    const hit = data.data.lists.find(x => matches(m, x.SongName, x.SingerName, x.Duration))
    const field = { '128k': 'FileHash', '320k': 'HQFileHash', flac: 'SQFileHash' }[q]
    if (!hit?.[field] || (m.hash && normalize(m.hash) !== normalize(hit.FileHash))) throw Error('\u9177\u72d7\u65e0\u5339\u914d\u7248\u672c')
    return kugou({ _types: { [q]: { hash: hit[field] } } }, q)
  }

  async function matchQQ(m) {
    if (!m.name || !m.singer) throw Error('\u7f3a\u5c11\u5339\u914d\u4fe1\u606f')
    const data = await get('https://c.y.qq.com/soso/fcgi-bin/client_search_cp?format=json&p=1&n=10&w=' + enc(m.name + ' ' + m.singer))
    const hit = data.data.song.list.find(x => matches(m, x.songname, x.singer.map(a => a.name).join('\u3001'), x.interval))
    if (!hit?.songmid) throw Error('\u672a\u627e\u5230\u540c\u4e00\u7248\u672c')
    return enc(hit.songmid)
  }

  async function luna(id, q, endpoint) {
    const data = await get('https://beta-luna.douyin.com/luna/h5/' + endpoint + '?track_id=' + id + '&device_platform=web')
    const player = (data.seo_track || data).track_player
    const raw = player.video_model || player.videoModel
    const model = typeof raw === 'string' ? JSON.parse(raw) : raw
    const quality = q === '320k' ? 'highest' : 'higher'
    const item = model.video_list.find(x => x.video_meta?.quality === quality)
    return item?.main_url || item?.backup_url
  }

  async function kugou(m, q) {
    const hash = m._types?.[q]?.hash || (q === '128k' ? m.hash : null)
    if (!hash) throw Error('\u7f3a\u5c11\u5bf9\u5e94\u97f3\u8d28\u54c8\u5e0c')
    const key = utils.crypto.md5(hash + 'kgcloudv2')
    const data = await get('https://trackercdn.kugou.com/i/v2/?cdnBackup=1&behavior=download&pid=1&cmd=21&appid=1001&hash=' + enc(hash) + '&key=' + enc(key))
    const urls = data.mp3Url || data.url || data.data?.url
    return audioResult(data, Array.isArray(urls) ? urls[0] : urls)
  }

  const xhBase = 'https://yy.kxwa.top/lx/api/'
  const xhHeaders = { 'User-Agent': 'lx-\u006dusic', 'X-Client': 'lx-\u006dusic-Mobile' }
  const device = 'lx-online-' + Math.random().toString(36).slice(2, 12)

  async function xinghai(source, m, q) {
    const songmid = m.songmid || m.id || m.hash
    const params = source === 'kg'
      ? { source, quality: q, songmid, albumId: m.albumId || '', mainHash: m.hash || '' }
      : { source, name: m.name || '', singer: m.singer || '', songmid, interval: m.interval || '', albumName: m.albumName || '', quality: q }
    const hash = m._types?.[q]?.hash
    if (source === 'kg' && hash) params.hash = hash
    const query = Object.keys(params).map(k => k + '=' + enc(params[k])).join('&')
    const token = await cached('xh-session', async () => {
      const ticket = await get(xhBase + 'token.php?device_id=' + device, xhHeaders)
      if (!ticket?.data?.token) throw Error('\u4f1a\u8bdd\u4e0d\u53ef\u7528')
      return ticket.data.token
    })
    return cached('xh:' + query, async () => {
      const result = await get(xhBase + '?' + query, { ...xhHeaders, 'X-Token': token })
      if (result.code === 401 || result.code === 403) cache.delete('xh-session')
      if (result.code !== 200 || (result.quality && result.quality !== q) || (source === 'kw' && q === 'hires' && result.quality !== q)) throw Error('\u672a\u53d6\u5f97\u6307\u5b9a\u97f3\u8d28')
      const item = audioResult(result)
      if (source === 'kw' && !item.ekey && item.url?.startsWith(xhBase + 'kwplay.php?') &&
          (result.encrypted || item.format === 'mflac')) {
        const header = await get(item.url, { Range: 'bytes=0-3' })
        const magic = typeof header === 'string' ? header.slice(0, 4)
          : String.fromCharCode(...new Uint8Array(header).slice(0, 4))
        if (magic !== 'fLaC') throw Error('\u65e0\u6cd5\u786e\u8ba4\u4ee3\u7406\u97f3\u9891\u683c\u5f0f')
        item.format = 'flac'
        item.protectedStream = false
      }
      validate(item, q)
      return item
    })
  }

  async function originalTrack(id) {
    const page = await get('https://beta-luna.douyin.com/luna/h5/seo_track?track_id=' + id + '&device_platform=web')
    const vid = page.seo_track?.track?.vid
    if (!vid) throw Error('\u6ca1\u6709\u6c7d\u6c34\u8d44\u6e90\u7f16\u53f7')
    const ticket = await get('https://api-vehicle.volcengine.com/v1/video/url?video_id=' + enc(vid) + '&codec_type=6&format_type=0',
      { 'User-Agent': 'okhttp/3.12.13', Accept: 'application/json' })
    const data = ticket.data
    const model = typeof data.video_model === 'string' ? JSON.parse(data.video_model) : data.video_model
    const tracks = Object.values(model.video_list || {})
    const urls = Object.values(data.video_list || {})
    const index = tracks.findIndex(x => x.quality === 'original' && x.vtype === 'wav' && (!x.encryption_method || x.encryption_method === 'none'))
    if (index < 0 || tracks.length !== urls.length) throw Error('\u6ca1\u6709\u539f\u59cb WAV')
    return urls[index]?.main_url || urls[index]?.backup_url
  }

  async function miguNative(m, q) {
    const song = m.songmid || m.songId
    const tone = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ' }[q]
    const result = await get('https://app.c.nf.migu.cn/MIGUM2.0/strategy/listen-url/v2.4?netType=01&resourceType=2&songId=' + enc(song) + '&toneFlag=' + tone,
      { 'User-Agent': 'okhttp/3.12.12', channel: '014000D' })
    if (result.data?.audioFormatType !== tone) throw Error('\u54aa\u5495\u672a\u8fd4\u56de\u6307\u5b9a\u6863\u4f4d')
    return audioResult(result)
  }

  const netease = {
    official: async (id, q) => {
      const result = await get('https://music.163.com/api/song/enhance/player/url?ids=%5B' + id + '%5D&br=' + rates[q] * 1000)
      const row = result.data[0]
      if (row.freeTrialInfo || row.br < rates[q] * 1000) throw Error('\u8bd5\u542c\u6216\u964d\u6863')
      return audioResult(result, row.url)
    },
    bai: async (id, q) => audioResult(await get('http://106.55.0.102/baimusic/musicurl.php?source=wy&musicId=' + id + '&quality=' + q)),
    gd: async (id, q) => audioResult(await get('https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id=' + id + '&br=' + rates[q])),
    haitang: async id => audioResult(await get('https://musicapi.haitangw.net/music/wy_song_kw.php?id=' + id + '&level=lossless')),
    bugpk: async id => audioResult(await get('https://api.bugpk.com/api/163_music?ids=' + id + '&level=standard&type=json')),
    meting: (id, q) => 'https://api.qijieya.cn/meting/?server=netease&type=url&id=' + id + '&br=' + rates[q],
    outer: id => 'https://music.163.com/song/media/outer/url?id=' + id + '.mp3'
  }

  const byQuality = {
    '128k': ['official', 'gd', 'bai', 'bugpk', 'outer', 'meting'],
    '320k': ['bai', 'official', 'gd', 'meting'],
    flac: ['gd', 'bai', 'haitang']
  }

  function routes(source, m, q) {
    const list = []
    const add = (name, run) => list.push({ name, run })
    const raw = m.songmid || m.trackId || m.songId || m.id
    const id = enc(source === 'kw' ? String(raw || '').replace(/^MUSIC_/, '') : raw || '')
    if (source === 'mg' && (m.songmid || m.songId)) add('miguNative', () => miguNative(m, q))
    if (id && source === 'wy' && !rates[q]) {
      const level = q === 'master' ? 'master' : 'atmos'
      add('baiHD', () => netease.bai(id, level))
      add('xinghai', () => xinghai(source, m, level))
      return list
    }
    if (source === 'kg' && !rates[q]) {
      const level = q === 'hires' || q === 'flac24bit' ? 'master' : q
      if (m.hash) add('xinghai', () => xinghai(source, m, level))
      return list
    }
    if (id && source === 'qs' && q === 'master') {
      add('original', () => originalTrack(id))
      return list
    }
    if (id && source === 'wy') {
      for (const name of byQuality[q] || []) add(name, () => netease[name](id, q))
    }
    if (id && source === 'kw' && !rates[q]) {
      add('xinghaiKw', () => xinghai('kw', { ...m, songmid: decodeURIComponent(id) }, q === 'flac24bit' ? 'hires' : q))
      return list
    }
    if (id && source === 'kw') {
      const br = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac' }[q]
      const mobile = async url => {
        const result = await get(url)
        const data = result.data
        if (data.rid && enc(String(data.rid).replace(/^MUSIC_/, '')) !== id) throw Error('\u6b4c\u66f2\u4e0d\u7b26')
        if (!(Number(data.bitrate) >= (q === '128k' ? 120 : q === '320k' ? 280 : 400))) throw Error('\u7801\u7387\u504f\u4f4e')
        return audioResult(result)
      }
      add('jiakong', () => mobile('https://mobi.kuwo.cn/mobi.s?f=web&rid=' + id + '&br=' + br + '&source=jiakong&type=convert_url_with_sign&surl=1'))
      add('kuwoMobile', () => mobile('https://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + id + '&br=' + br))
      add('kuwo', () => mobile('http://mobi.kuwo.cn/mobi.s?f=web&user=0&source=__8_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + id + '&br=' + br))
      if (q === 'flac') {
        const lossless = async host => {
          const result = await get('https://' + host + '/music/kw.php?type=json&id=' + id + '&level=lossless')
          const data = result.data || result
          if (data.rid && enc(String(data.rid).replace(/^MUSIC_/, '')) !== id) throw Error('\u6b4c\u66f2\u4e0d\u7b26')
          const item = audioResult(result)
          if (!item.ekey && !/\.flac(?:[?#]|$)/i.test(item.url) && item.format !== 'flac') throw Error('\u672a\u786e\u8ba4\u65e0\u635f\u683c\u5f0f')
          return item
        }
        add('haitangFlac', () => lossless('musicapi.haitangw.net'))
        add('haitangMirrorFlac', () => lossless('music.haitangw.cc'))
        add('xinghaiKw', () => xinghai('kw', { ...m, songmid: decodeURIComponent(id) }, q))
      }
      if (q === '128k') {
        add('haitangMirror', async () => (await get('https://music.haitangw.cc/music/kw.php?type=json&id=' + id)).data.url)
        add('nmobiBackup', () => mobile('http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + id + '&br=' + br))
        add('kuwoAnti', async () => (await get('http://antiserver.kuwo.cn/anti.s?type=convert_url3&rid=MUSIC_' + id + '&format=mp3')).url)
        if (m.name && m.singer) add('oiKuwo', async () => {
          const query = enc(m.name + ' ' + m.singer)
          const { data } = await get('https://oiapi.net/api/Kuwo?msg=' + query + '&n=1&br=7')
          if (enc(String(data.rid).replace(/^MUSIC_/, '')) !== id || !matches(m, data.song, data.singer, Number(data.time))) throw Error('\u7248\u672c\u4e0d\u7b26')
          if (Number(data.bitrate) < 120) throw Error('\u7801\u7387\u504f\u4f4e')
          return data.url
        })
        add('haitangKw', async () => (await get('https://musicapi.haitangw.net/music/kw.php?type=json&id=' + id + '&level=standard')).data.url)
      }
    }
    if (source === 'kg' && (m._types?.[q]?.hash || (q === '128k' && m.hash))) add('kugou', () => kugou(m, q))
    if (source === 'qs' && id) {
      for (const endpoint of ['track_v2', 'seo_track']) add(endpoint, () => luna(id, q, endpoint))
      if (q === '128k') add('share', async () => {
        const html = await get('https://music.douyin.com/qishui/share/track?track_id=' + id)
        const raw = html.match(/_ROUTER_DATA\s*=\s*(\{[\s\S]*?\});/)
        return JSON.parse(raw[1]).loaderData.track_page.audioWithLyricsOption.url
      })
    }
    if (source === 'tx' && id) {
      add('qq', () => qq(id, q))
      if (q === '320k') add('qqOgg', () => qq(id, q, 9))
    }
    if (source !== 'tx' && source !== 'qs' && m.name && m.singer) {
      let matched
      const match = () => matched || (matched = matchQQ(m))
      add('sameSong', async () => qq(await match(), q))
      if (q === '320k') add('sameSongOgg', async () => qq(await match(), q, 9))
    }
    if (m.name && m.singer && rates[q] && source !== 'qs') {
      if (source !== 'wy') {
        let match
        const wyId = () => match || (match = matchNetease(m))
        for (const name of byQuality[q].slice(0, 2)) add('wy-' + name, async () => netease[name](await wyId(), q))
      }
      if (!m._types?.[q]?.hash && (source !== 'kg' || q !== '128k')) add('kgMatch', () => matchKugou(m, q))
    }
    return list
  }

  async function resolve(source, m, q) {
    const key = source + ':' + q + ':'
    const song = source === 'mg' ? await miguInfo(m) : m
    const chain = routes(source, song, q)
    const active = item => (cooldown.get(key + item.name) || 0) > Date.now()
    chain.sort((a,b) => Number(active(a)) - Number(active(b)))
    const deadline = Date.now() + 14000
    for (const item of chain) {
      if (Date.now() > deadline) break
      try {
        const url = validate(await item.run(), q)
        cooldown.delete(key + item.name)
        return url
      } catch {
        cooldown.set(key + item.name, Date.now() + 30000)
      }
    }
    throw Error(names[source] + ' ' + q + ' \u65e0\u53ef\u7528\u94fe\u63a5')
  }

  const sources = {}
  for (const source of Object.keys(names)) {
    const qualitys = source === 'qs' ? ['128k', '320k', 'master']
      : source === 'tx' ? Object.keys(qqLevels)
      : source === 'kw' ? [...Object.keys(rates), 'flac24bit', 'hires']
      : ['wy', 'kg'].includes(source) ? [...Object.keys(rates), 'flac24bit', 'hires', 'atmos', 'master']
      : Object.keys(rates)
    sources[source] = { name: names[source], type: 'music', actions: ['musicUrl'], qualitys }
  }
  on(EVENT_NAMES.request, async ({ source, action, info }) => {
    const q = info?.type || '320k'
    if (action !== 'musicUrl' || !sources[source]?.qualitys?.includes(q)) throw Error('\u4e0d\u652f\u6301\u7684\u8bf7\u6c42')
    const m = info.musicInfo || {}
    const key = JSON.stringify([source,q,m.songmid,m.songId,m.id,m.hash,m.trackId,m.copyrightId,m.albumId,m.name,m.singer,m.interval,m._types?.[q]?.hash])
    return cached(key, () => resolve(source, m, q))
  })
  send(EVENT_NAMES.inited, { status: true, sources })
})()

  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: cosmic - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "cosmic", name: "\u5b87\u5b99\u97f3\u6e90", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: cosmic [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u8f7b\u91cf\u97f3\u6e90\uff08\u56db\u5e73\u53f0\u591a\u6e90\u5e76\u884c\uff09","version":"2.1.0","author":"\u672c\u5730\u5b9a\u5236","description":"QQ/\u7f51\u6613/\u9177\u72d7/\u9177\u6211\u591a\u7ebf\u8def\u5e76\u53d1\u53d6\u94fe\uff0c\u8c01\u5148\u901a\u8fc7\u97f3\u9891\u5934\u6821\u9a8c\u7528\u8c01\uff1b\u542b\u8d85\u65f6\u53d6\u6d88\u4e0e\u51b7\u5374\u3002","homepage":"","rawScript":""}
  });
  try {

(function () {
  'use strict';
  var lx = globalThis.lx;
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

  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: qingliang - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "qingliang", name: "\u8f7b\u91cf\u97f3\u6e90\uff08\u56db\u5e73\u53f0\u591a\u6e90\u5e76\u884c\uff09", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: qingliang [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u6eaf\u97f3\u97f3\u6e90","version":"v1","author":"\u7af9\u4f40","description":"\u96c6\u6210QQ\u3001\u7f51\u6613\u3001\u9177\u6211\u3001\u54aa\u5495\u97f3\u4e50\u5e73\u53f0 \uff0cQQ\u7fa41078955749","homepage":"","rawScript":""}
  });
  try {

const { EVENT_NAMES, request, on, send } = globalThis.lx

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
  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: suyin - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "suyin", name: "\u6eaf\u97f3\u97f3\u6e90", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: suyin [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u5e7b\u97f3\u97f3\u6e90","version":"v3","author":"\u7af9\u4f40","description":"","homepage":"","rawScript":""}
  });
  try {

const { EVENT_NAMES, request, on, send } = globalThis.lx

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
  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: huanyin - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "huanyin", name: "\u5e7b\u97f3\u97f3\u6e90", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: huanyin [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u975e\u5e38\u5200","version":"v5","author":"\u7fa4\u4e3b\u8981\u8fdb\u53bb","description":"\u805a\u5408\u97f3\u6e90\uff0c\u8fdb\u7fa4\u94fe\u63a5 https://t.me/gydjlfk","homepage":"","rawScript":""}
  });
  try {

const { EVENT_NAMES, request, on, send } = globalThis.lx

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
  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: feichangdao - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "feichangdao", name: "\u975e\u5e38\u5200", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: feichangdao [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u5168\u8c46\u8981[\u805a\u5408\u97f3\u6e90]","version":"9.7 \u4fee\u590d\u4f18\u5316\u7248","author":"\u5168\u8c46\u8981 & Gemini & Toskysun & TZB679 & DeepSeek\u4f18\u5316","description":"\u8fed\u4ee39.7\u7248\u672c\uff0c\u805a\u5408 \u661f\u6d77/\u6eaf\u97f3/\u5ff5\u5fc3/\u957f\u9752/\u6b4c\u4e00\u5200\u4e13\u5c5e\u6c7d\u6c34\u97f3\u4e50\uff0c\u591a\u94fe\u8def\u81ea\u52a8\u56de\u9000","homepage":"","rawScript":""}
  });
  try {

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

const HUIBQ_API = "";            
const HUIBQ_REQUEST_KEY = "";    
const LINGCHUAN_API = "";        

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

const urlCache = new Map();

const { EVENT_NAMES, request, on, send } = globalThis.lx;

function noop() {}

function httpRequest(url, options = { method: "GET" }) {
  return new Promise((resolve, reject) => {
    request(url, {
      timeout: 20000,
      ...options
    }, (err, res) => {
      if (err) {
        return reject(new Error("\u8bf7\u6c42\u9519\u8bef: " + err.message));
      }
      let body = res?.body;
      if (typeof body === "string") {
        const trimmed = body.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith("\"")) {
          try {
            body = JSON.parse(trimmed);
          } catch (e2) {}
        }
      }
      resolve({
        statusCode: res?.statusCode ?? 0,
        headers: res?.headers || {},
        body: body
      });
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
  const res = await httpRequest(fullUrl, { method: "GET", timeout: 10000 });
  if (res.statusCode >= 400) {
    throw new Error("HTTP\u9519\u8bef: " + res.statusCode);
  }
  return res.body;
}

function buildQueryString(params = {}) {
  const parts = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null)
    .map(k => encodeURIComponent(String(k)) + "=" + encodeURIComponent(String(params[k])));
  return parts.length ? "?" + parts.join("&") : "";
}

async function httpGetWithFallback(url, params = {}, timeout = 15000) {
  const urls = url === QISHUI_API_HTTPS ? [QISHUI_API_HTTPS, QISHUI_API_HTTP] : [url];
  let lastError = null;
  for (const u of urls) {
    try {
      const fullUrl = "" + u + buildQueryString(params);
      const res = await httpRequest(fullUrl, { method: "GET", timeout: timeout });
      if (res.statusCode >= 400) throw new Error("HTTP " + res.statusCode);
      return res.body;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("\u8bf7\u6c42\u5931\u8d25");
}

async function httpPost(url, body = {}, timeout = 20000) {
  const res = await httpRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body,
    timeout: timeout
  });
  if (res.statusCode >= 400) throw new Error("HTTP\u9519\u8bef: " + res.statusCode);
  return res.body;
}

function getSongId(songInfo) {
  return (songInfo?.id || songInfo?.songmid || songInfo?.songId || songInfo?.hash || songInfo?.rid || songInfo?.mid || songInfo?.strMediaMid || songInfo?.mediaId || "").toString();
}

function normalizeQuality(quality) {
  switch (String(quality || "").toLowerCase()) {
    case "128k": return "low";
    case "320k": return "standard";
    case "flac": return "lossless";
    case "flac24bit": return "flac24bit";
    default: return "128k";
  }
}

function normalizeSongInfo(raw) {
  const id = raw?.id || raw?.vid ? String(raw.id || raw.vid) : "";
  return {
    id: id,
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

async function qishuiSearch(keyword, page = 1, pageSize = 30) {
  if (!keyword) return { isEnd: true, list: [] };
  const res = await httpGetWithFallback(QISHUI_API_HTTPS, {
    act: "search", keywords: keyword, page: page, pagesize: pageSize, type: "music"
  }, 15000);
  const list = Array.isArray(res?.data?.lists) ? res.data.lists : [];
  return {
    isEnd: list.length < pageSize,
    list: list.map(normalizeSongInfo),
    total: res?.data?.total ? Number(res.data.total) : list.length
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
      url: data.url, key: data.ekey, filename: data.filename || "KMusic", ext: data.fileExtension ? String(data.fileExtension) : "aac"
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

function selectQuality(requestedQuality, supportedQualities) {
  const qualityOrder = ["24bit", "flac", "flac24bit", "320k", "192k", "128k"];
  const req = String(requestedQuality || "128k").toLowerCase();
  if (supportedQualities.includes(req)) return req;
  
  let startIndex = qualityOrder.indexOf(req);
  if (startIndex === -1) startIndex = qualityOrder.length - 1;
  for (let i = startIndex; i < qualityOrder.length; i++) {
    if (supportedQualities.includes(qualityOrder[i])) return qualityOrder[i];
  }
  
  for (let i = qualityOrder.length - 1; i >= 0; i--) {
    if (supportedQualities.includes(qualityOrder[i])) return qualityOrder[i];
  }
  return supportedQualities[0] || "128k";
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
  const na = normalizeKeyword(a);
  const nb = normalizeKeyword(b);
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
  const lines = String(message).split("\n");
  for (const line of lines) {
    if (line.startsWith("\u6b4c\u540d\uff1a")) result.song = line.replace("\u6b4c\u540d\uff1a", "").trim();
    if (line.startsWith("\u6b4c\u624b\uff1a")) result.singer = line.replace("\u6b4c\u624b\uff1a", "").trim();
    if (line.startsWith("\u4e13\u8f91\uff1a")) result.album = line.replace("\u4e13\u8f91\uff1a", "").trim();
  }
  return result.song ? result : null;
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

function qualityToNetease(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac" || q === "flac24bit" || q === "hires" || q === "master" || q === "atmos") return "lossless";
  if (q === "320k" || q === "192k") return "exhigh";
  return "standard";
}

function getPlatformSongId(platform, songInfo) {
  if (platform === "kg") return songInfo?.hash || songInfo?.songmid || songInfo?.id || songInfo?.rid || songInfo?.mid || null;
  if (platform === "tx") {
    const qqId = getQQSongId(songInfo);
    if (qqId?.value) return qqId.value;
  }
  return songInfo?.songmid || songInfo?.id || songInfo?.songId || songInfo?.rid || songInfo?.hash || null;
}

function buildTemplateUrl(platform, quality, songInfo, templates, sourceName) {
  const template = templates[platform];
  if (!template) throw new Error(sourceName + "\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const songId = getPlatformSongId(platform, songInfo);
  if (!songId) throw new Error(sourceName + "\u7f3a\u5c11songId");
  const level = qualityToNetease(quality);
  return template.replace("{id}", encodeURIComponent(String(songId))).replace("{level}", encodeURIComponent(level));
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
  urlCache.set(cacheKey, { url: url, timestamp: Date.now() });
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

async function xinghaiMainGetUrl(platform, songId, quality, songInfo) {
  const source = PLATFORM_TO_XINGHAI[platform];
  if (!source) throw new Error("\u661f\u6d77\u4e3bAPI\u4e0d\u652f\u6301\u8be5\u5e73\u53f0");
  const id = songId ?? getHashOrMid(songInfo);
  if (!id) throw new Error("\u7f3a\u5c11songId");
  const selectedQuality = selectQuality(quality, ["128k", "192k", "320k", "flac", "flac24bit"]);
  const br = QUALITY_TO_BR[selectedQuality];
  if (!br) throw new Error("\u661f\u6d77\u4e3bAPI\u97f3\u8d28\u6620\u5c04\u5931\u8d25");
  const url = `${XINGHAI_MAIN_API}&types=url&source=${source}&id=${encodeURIComponent(id)}&br=${br}`;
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
  const reqUrl = `${XINGHAI_BACKUP_API}?source=${encodeURIComponent(source)}&id=${encodeURIComponent(id)}&type=url&br=${encodeURIComponent(selectedQuality)}`;
  const res = await httpGet(reqUrl);
  if (!res?.url) throw new Error("\u661f\u6d77\u5907API\u672a\u8fd4\u56deurl\u5b57\u6bb5");
  return res.url;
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
  if (!body || typeof body !== "object" || isNaN(Number(body.code))) throw new Error("Huibq\u8fd4\u56de\u65e0\u6548");
  switch (Number(body.code)) {
    case 0: if (!body.url) throw new Error("Huibq\u8fd4\u56de\u7a7aURL"); return body.url;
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
  const res = await httpRequest(url, { method: "GET", headers: { "Content-Type": "application/json", "User-Agent": getMobileUserAgent() }, follow_max: 5 });
  const body = res.body;
  if (!body || typeof body !== "object" || isNaN(Number(body.code))) throw new Error("\u8046\u5ddd\u8fd4\u56de\u65e0\u6548");
  switch (Number(body.code)) {
    case 200: if (!body.url) throw new Error("\u8046\u5ddd\u8fd4\u56de\u7a7aURL"); return body.url;
    case 403: throw new Error("\u8046\u5ddd403 forbidden");
    case 429: throw new Error("\u8046\u5ddd429 rate limit");
    case 500: throw new Error("\u8046\u5ddd500 " + (body.message || "server error"));
    default: throw new Error(body.message || "\u8046\u5ddd\u672a\u77e5\u9519\u8bef");
  }
}

function extractQQUrl(responseData) {
  if (responseData?.music) return responseData.music;
  if (responseData?.url) return responseData.url;
  if (responseData?.message) {
    const match = String(responseData.message).match(/\u97f3\u9891\u94fe\u63a5[\uff1a:](.+?)(?:\n|$)/);
    if (match && match[1]) return match[1].trim();
  }
  throw new Error("\u6eaf\u97f3QQ\u672a\u627e\u5230\u97f3\u9891\u94fe\u63a5");
}

function qualityToSuyinQQ(quality) {
  const q = String(quality || "128k").toLowerCase();
  if (q === "flac24bit") return "hires";
  if (q === "192k") return "320k";
  if (QUALITY_TO_SUYIN_QQ_BR[q]) return q;
  return "128k";
}

async function suyinQQGetUrl(songInfo, quality) {
  const qqId = getQQSongId(songInfo);
  if (!qqId) throw new Error("\u6eaf\u97f3QQ\u7f3a\u5c11songmid/id");
  const normalizedQuality = qualityToSuyinQQ(quality);
  const startBr = QUALITY_TO_SUYIN_QQ_BR[normalizedQuality] || QUALITY_TO_SUYIN_QQ_BR["128k"];
  const brList = [startBr, 4, 5, 7].filter((v, i, a) => a.indexOf(v) === i && v >= startBr).sort((a, b) => a - b);
  let lastError = null;
  for (const br of brList) {
    try {
      const reqParams = { key: SUYIN_QQ_KEY, type: "json", br: br, n: 1 };
      if (qqId.type === "mid") reqParams.mid = qqId.value;
      else reqParams.songid = qqId.value;
      const res = await httpGet(SUYIN_QQ_API, reqParams);
      return extractQQUrl(res);
    } catch (e) { lastError = e; }
  }
  throw new Error("\u6eaf\u97f3QQ\u5168\u90e8\u97f3\u8d28\u5c1d\u8bd5\u5931\u8d25: " + (lastError?.message || "unknown"));
}

async function suyin163GetUrl(songInfo) {
  const id = songInfo?.songmid || songInfo?.id;
  if (!id) throw new Error("\u6eaf\u97f3163\u7f3a\u5c11songmid/id");
  const res = await httpGet(SUYIN_163_API, { id: id });
  if (res?.code === 0 && res?.data) {
    const item = Array.isArray(res.data) ? res.data[0] : res.data;
    if (item?.url) return item.url;
  }
  throw new Error("\u6eaf\u97f3163\u83b7\u53d6\u5931\u8d25");
}

async function suyinKuwoSearch(keyword, br, songInfo = null) {
  const res = await httpGet(SUYIN_KUWO_API, { msg: keyword, n: 1, br: br });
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
      if (url) { setCachedUrl(cacheKey, url); return url; }
    } catch (e) { lastError = e; }
  }
  throw new Error("\u6eaf\u97f3\u9177\u6211\u5931\u8d25: " + (lastError?.message || "unknown"));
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
        const url = res.musicInfo; 
        if (url && HTTP_URL_REGEX.test(url)) {
          setCachedUrl(cacheKey, url);
          return url;
        }
      }
    } catch (e) { lastError = e; }
  }
  throw new Error("\u6eaf\u97f3\u54aa\u5495\u5931\u8d25: " + (lastError?.message || "unknown"));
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
  return buildTemplateUrl(platform, quality, songInfo, CHANGQING_URL_TEMPLATES, "\u957f\u9752SVIP");
}

async function nianxinGetUrl(platform, songId, quality, songInfo) {
  return buildTemplateUrl(platform, quality, songInfo, NIANXIN_URL_TEMPLATES, "\u5ff5\u5fc3SVIP");
}

const SOURCE_HANDLERS = {};

function initSourceHandlers() {
  const handlers = {
    xinghai: { name: "\u661f\u6d77\u4e3b", fn: xinghaiMainGetUrl, required: true },
    xinghaiBackup: { name: "\u661f\u6d77\u5907", fn: xinghaiBackupGetUrl, required: true },
    suyinQQ: { name: "\u6eaf\u97f3QQ", fn: (p, sid, q, si) => suyinGetUrl("tx", sid, q, si), required: true },
    suyin163: { name: "\u6eaf\u97f3163", fn: (p, sid, q, si) => suyinGetUrl("wy", sid, q, si), required: true },
    suyinSearch: { name: "\u6eaf\u97f3\u641c\u7d22", fn: (p, sid, q, si) => suyinGetUrl("kw", sid, q, si), required: true },
    suyinMigu: { name: "\u6eaf\u97f3\u54aa\u5495", fn: (p, sid, q, si) => suyinGetUrl("mg", sid, q, si), required: true },
    changqingVip: { name: "\u957f\u9752SVIP", fn: changqingGetUrl, required: true },
    nianxinVip: { name: "\u5ff5\u5fc3SVIP", fn: nianxinGetUrl, required: true }
  };
  
  if (HUIBQ_API && HUIBQ_REQUEST_KEY) handlers.huibq = { name: "Huibq", fn: huibqGetUrl, required: false };
  if (LINGCHUAN_API) handlers.lingchuan = { name: "\u8046\u5ddd", fn: lingchuanGetUrl, required: false };
  Object.assign(SOURCE_HANDLERS, handlers);
}
initSourceHandlers();

function buildSourceChain(platform, isHires, quality) {
  const chain = [];
  const order = ["xinghai", "huibq", "suyin163", "suyinQQ", "suyinSearch", "suyinMigu", "lingchuan", "changqingVip", "nianxinVip", "xinghaiBackup"];
  for (const key of order) {
    const handler = SOURCE_HANDLERS[key];
    if (!handler) continue;
    
    if (key === "suyin163" && platform !== "wy") continue;
    if (key === "suyinQQ" && platform !== "tx") continue;
    if (key === "suyinSearch" && platform !== "kw") continue;
    if (key === "suyinMigu" && platform !== "mg") continue;
    chain.push(handler);
  }
  return chain;
}

async function getUrlWithFallback(platform, songInfo, quality) {
  if (!platform || typeof platform !== "string" || !PLATFORM_QUALITIES[platform]) throw new Error("\u65e0\u6548\u7684\u5e73\u53f0\u53c2\u6570");
  if (!songInfo || typeof songInfo !== "object") throw new Error("\u65e0\u6548\u7684\u6b4c\u66f2\u4fe1\u606f");
  const resolvedQuality = quality || "128k";
  const selectedQuality = selectQuality(resolvedQuality, PLATFORM_QUALITIES[platform]);
  const songId = getHashOrMid(songInfo);
  const isHires = HIRES_QUALITY_SET.has(resolvedQuality.toLowerCase());
  const chain = buildSourceChain(platform, isHires, selectedQuality);
  if (!chain.length) throw new Error("\u672a\u627e\u5230\u53ef\u7528fallback\u94fe");
  const errors = [];
  
  try {
    const url = await Promise.any(chain.slice(0, 3).map(async handler => {
      const result = await handler.fn(platform, songId, selectedQuality, songInfo);
      return validateUrl(result, handler.name);
    }));
    if (url) return url;
  } catch (e) {
    if (e.errors) e.errors.forEach(err => errors.push(err.message));
    else errors.push(e.message);
  }
  
  for (const handler of chain.slice(3)) {
    try {
      const result = await handler.fn(platform, songId, selectedQuality, songInfo);
      return validateUrl(result, handler.name);
    } catch (e) {
      errors.push(`${handler.name}: ${e.message}`);
      continue;
    }
  }
  throw new Error("\u6240\u6709\u6e90\u5747\u5931\u8d25: " + errors.join("; "));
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
  if (source === QISHUI_SOURCE_ID) return qishuiHandler(action, info);
  if (action !== "musicUrl") return Promise.reject(new Error("action not support"));
  if (!info?.musicInfo) return Promise.reject(new Error("\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574"));
  return getUrlWithFallback(source, info.musicInfo, info.type || "128k")
    .then(url => Promise.resolve(url))
    .catch(err => Promise.reject(err));
});

send(EVENT_NAMES.inited, {
  openDevTools: false,
  sources: sourceConfig
});

noop("\u521d\u59cb\u5316\u5b8c\u6210\uff0c\u805a\u5408\u97f3\u6e90 v9.7 \u5df2\u5c31\u7eea");
  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: qdy - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "qdy", name: "\u5168\u8c46\u8981[\u805a\u5408\u97f3\u6e90]", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: qdy [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"HYWmusic_\u516c\u76ca\u7248","version":"v1.3.2","author":"Ryn","description":"qq\u7fa4\uff1a1094095648\uff1b965503129","homepage":"","rawScript":""}
  });
  try {

'use strict'

const DEV_ENABLE = false
const UPDATE_ENABLE = true

const { EVENT_NAMES, request, on, send, env, version: LX_VERSION } = globalThis.lx

const MUSIC_QUALITY = JSON.parse('{"kw":["128k","320k","flac","flac24bit"],"tx":["128k","320k","flac","flac24bit"],"kg":["128k","320k","flac","flac24bit"],"wy":["128k","320k","flac","flac24bit"],"mg":["128k","320k","flac","flac24bit"],"xm":["128k","320k"],"ytb":["128k","320k"],"bili":["128k","320k"],"qs":["128k","320k","flac"]}')
const MUSIC_SOURCE = Object.keys(MUSIC_QUALITY)

const API_BASE = 'https://23.254.145.153'

const API_SERVERS = JSON.parse('["https://23.254.145.153","http://23.254.145.153"]')
const CARD_KEY = '6C1F-53W0-GRKI-EVFG'

const log = {
  info: (...args) => { try { console.log('[HYWmusic]', ...args) } catch(e) {} },
  error: (...args) => { try { console.error('[HYWmusic ERROR]', ...args) } catch(e) {} },
  warn: (...args) => { try { console.warn('[HYWmusic WARN]', ...args) } catch(e) {} },
}

if (!API_BASE || !/^https?:\/\//.test(API_BASE)) {
  log.error('API_BASE \u672a\u914d\u7f6e\u6216\u683c\u5f0f\u975e\u6cd5: "' + API_BASE + '"\uff0c\u6240\u6709\u8bf7\u6c42\u90fd\u5c06\u5931\u8d25')
  log.error('\u8bf7\u8054\u7cfb\u53d1\u884c\u7248\u7ba1\u7406\u5458\u5728\u521b\u5efa\u53d1\u884c\u7248\u65f6\u8bbe\u7f6e metadata.apiUrl')
}

const httpFetchOnce = (url, options = { method: 'GET' }) => {
  return new Promise((resolve, reject) => {
    if (!API_BASE || !/^https?:\/\//.test(API_BASE)) {
      return reject(new Error('API_BASE \u672a\u914d\u7f6e\u6216\u683c\u5f0f\u975e\u6cd5'))
    }
    const headers = {
      ...(options.headers || {}),
      'User-Agent': env ? `lx-\u006dusic-${env}/${LX_VERSION}` : `lx-\u006dusic-request/${LX_VERSION || '1.0.0'}`,
    }
    
    
    
    if (CARD_KEY) headers['X-Card-Key'] = /^[\x20-\x7E]*$/.test(CARD_KEY) ? CARD_KEY : 'utf8:' + encodeURIComponent(CARD_KEY)
    const reqOptions = { ...options, headers }
    if (!reqOptions.method) reqOptions.method = 'GET'
    
    
    
    
    request(url, reqOptions, (err, resp, body) => {
      if (err) return reject(err)
      const respBody = (resp && resp.body !== undefined && resp.body !== null)
        ? resp.body
        : body
      resolve({
        statusCode: resp ? resp.statusCode : undefined,
        headers: resp ? resp.headers : undefined,
        body: respBody,
      })
    })
  })
}

let _srvIdx = 0
const srvUrl = (u) => {
  const cur = API_SERVERS[_srvIdx % API_SERVERS.length]
  if (_srvIdx === 0 || !API_BASE || u.indexOf(API_BASE) !== 0) return u
  return cur + u.slice(API_BASE.length)
}
const httpFetch = (url, options) => {
  if (!Array.isArray(API_SERVERS) || API_SERVERS.length <= 1) return httpFetchOnce(srvUrl(url), options)
  return new Promise((resolve, reject) => {
    let tried = 0
    const attempt = () => {
      httpFetchOnce(srvUrl(url), options).then((resp) => {
        
        
        const st = resp && resp.statusCode
        if (st >= 500 && tried < API_SERVERS.length - 1) {
          tried++
          _srvIdx = (_srvIdx + 1) % API_SERVERS.length
          log.warn('\u8c03\u5ea6\u670d\u52a1\u5668\u8fd4\u56de ' + st + '\uff0c\u5207\u6362\u5230\u5907\u7528: ' + API_SERVERS[_srvIdx])
          attempt()
          return
        }
        resolve(resp)
      }).catch((e) => {
        tried++
        if (tried >= API_SERVERS.length) { reject(e); return }
        _srvIdx = (_srvIdx + 1) % API_SERVERS.length
        log.warn('\u8c03\u5ea6\u670d\u52a1\u5668\u7f51\u7edc\u5931\u8d25\uff0c\u5207\u6362\u5230\u5907\u7528: ' + API_SERVERS[_srvIdx])
        attempt()
      })
    }
    attempt()
  })
}

const EMBED_APIS = JSON.parse('[]')
const SCRIPT_TAG = 'HYWmusic_\u516c\u76ca\u7248@v1.3.2'

const pickEmbedApis = (source) => {
  if (!Array.isArray(EMBED_APIS) || EMBED_APIS.length === 0) return []
  const pool = EMBED_APIS.filter((a) => a && a.enabled !== false && a.platform === source
    && typeof a.url === 'string' && a.url.indexOf('http') === 0)
  const wOf = (a) => { const n = Math.round(Number(a.weight)); return Number.isFinite(n) ? Math.min(999, Math.max(0, n)) : 100 }
  const pos = pool.filter((a) => wOf(a) > 0).map((a) => ({ a, w: wOf(a) }))
  const zero = pool.filter((a) => wOf(a) <= 0)
  const out = []
  while (pos.length > 0) {
    const total = pos.reduce((s, x) => s + x.w, 0)
    let r = Math.random() * total
    let idx = pos.length - 1
    for (let i = 0; i < pos.length; i++) { r -= pos[i].w; if (r <= 0) { idx = i; break } }
    out.push(pos[idx].a)
    pos.splice(idx, 1)
  }
  return out.concat(zero)
}

const getEmbedField = (obj, path) => {
  try {
    return String(path || 'data.url').split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
  } catch (e) { return null }
}

const tryEmbedApi = async (api, songId, quality, songName, singer) => {
  
  if (api.mode === 'code' && api.code) {
    let fnsC = null
    try {
      fnsC = new Function(api.code + '\n;return { buildRequest: (typeof buildRequest === "function") ? buildRequest : null, parseResponse: (typeof parseResponse === "function") ? parseResponse : null }')()
    } catch (e) { throw new Error('\u4ee3\u7801\u7ea7\u63a5\u53e3\u52a0\u8f7d\u5931\u8d25: ' + ((e && e.message) || e)) }
    if (!fnsC || !fnsC.buildRequest) throw new Error('\u4ee3\u7801\u7ea7\u63a5\u53e3\u7f3a\u5c11 buildRequest')
    const ctxC = { url: api.url || '', params: null, platform: api.platform, songId: String(songId || ''), quality: String(quality || ''), songName: String(songName || ''), singer: String(singer || ''), songname: String(songName || '') }
    const reqC = fnsC.buildRequest(ctxC)
    if (!reqC || !reqC.url || !/^https?:\/\//.test(String(reqC.url))) throw new Error('\u4ee3\u7801\u7ea7\u63a5\u53e3\u672a\u4ea7\u51fa\u5408\u6cd5\u8bf7\u6c42')
    const respC = await httpFetch(String(reqC.url), { method: reqC.method || 'GET', headers: reqC.headers || {} })
    let jsonC = null
    try { jsonC = JSON.parse((respC && respC.body) || '{}') } catch (e) { jsonC = null }
    if (fnsC.parseResponse) {
      let outC = null
      try { outC = fnsC.parseResponse({ json: jsonC, body: respC && respC.body, statusCode: respC ? Number(respC.statusCode) : 0, headers: respC && respC.headers }) } catch (e) { throw new Error('\u4ee3\u7801\u7ea7\u63a5\u53e3\u89e3\u6790\u5931\u8d25: ' + ((e && e.message) || e)) }
      const finalC = (outC && (outC.url || outC.musicUrl)) || (typeof outC === 'string' ? outC : '')
      if (!finalC || !/^https?:\/\//.test(String(finalC))) throw new Error('\u4ee3\u7801\u7ea7\u63a5\u53e3\u672a\u89e3\u6790\u51fa\u76f4\u94fe')
      return String(finalC)
    }
    const stackC = [jsonC]
    while (stackC.length) {
      const curC = stackC.shift()
      if (typeof curC === 'string' && /^https?:\/\//.test(curC)) return curC
      if (curC && typeof curC === 'object') { for (const k in curC) stackC.push(curC[k]) }
    }
    throw new Error('\u4ee3\u7801\u7ea7\u63a5\u53e3\u672a\u627e\u5230\u76f4\u94fe')
  }
  
  const qToken = (api.qualityMap && api.qualityMap[String(quality || '').toLowerCase()]) || String(quality || '')
  const url = api.url
    .replace('{id}', encodeURIComponent(String(songId || '')))
    .replace('{quality}', encodeURIComponent(String(quality || '')))
    .replace(/{q}/g, encodeURIComponent(qToken))
  if (!/^https?:\/\//.test(url)) throw new Error('\u76f4\u8fde\u63a5\u53e3URL\u975e\u6cd5')
  const resp = await httpFetch(url, { method: 'GET' })
  if (api.mode === 'direct') {
    
    const st = resp ? Number(resp.statusCode) : 0
    if (st === 403 || st === 404 || st === 410 || st === 451) throw new Error('\u76f4\u8fde\u63a5\u53e3\u62d2\u7edd(' + st + ')')
    const finalUrl = (resp && resp.url)
      || (resp && resp.headers && (resp.headers.location || resp.headers.Location))
      || url
    if (!/^https?:\/\//.test(String(finalUrl))) throw new Error('\u76f4\u8fde\u63a5\u53e3\u672a\u53d6\u5f97\u76f4\u94fe')
    return String(finalUrl)
  }
  let body = resp && resp.body
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch (e) { throw new Error('\u76f4\u8fde\u63a5\u53e3\u8fd4\u56de\u975e JSON') }
  }
  const out = getEmbedField(body, api.field)
  if (!out || !/^https?:\/\//.test(String(out))) throw new Error('\u76f4\u8fde\u63a5\u53e3\u65e0\u76f4\u94fe')
  return String(out)
}

const reportEmbedStats = (source, apiName, quality, songId, ok, errMsg) => {
  
  
  try {
    const q = 'v=' + encodeURIComponent(SCRIPT_TAG)
      + '&platform=' + encodeURIComponent(source)
      + '&s=' + encodeURIComponent(String(apiName || '').slice(0, 60))
      + '&q=' + encodeURIComponent(String(quality || '').slice(0, 20))
      + '&id=' + encodeURIComponent(String(songId || '').slice(0, 80))
      + '&ok=' + (ok === false ? '0' : '1')
      + (errMsg ? '&err=' + encodeURIComponent(String(errMsg).slice(0, 120)) : '')
    request(API_BASE + '/api/music/script-stats?' + q, { method: 'GET', timeout: 4000 }, () => {})
  } catch (e) {}
}

const tryEmbedApis = async (source, songId, quality, songName, singer) => {
  const apis = pickEmbedApis(source)
  for (const api of apis) {
    try {
      const out = await tryEmbedApi(api, songId, quality, songName, singer)
      log.info('\u5185\u7f6e\u76f4\u8fde\u547d\u4e2d[' + (api.name || api.platform) + '] ' + source + ' ' + quality)
      reportEmbedStats(source, api.name || api.platform, quality, songId, true)
      return out
    } catch (e) {
      
      reportEmbedStats(source, api.name || api.platform, quality, songId, false, (e && e.message) || String(e || ''))
    }
  }
  return null
}

const collectMusicInfoParams = (musicInfo, platform) => {
  if (!musicInfo) return {}
  const params = {}
  const songId = musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash
    || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid || ''
  if (songId) params.songId = songId
  if (musicInfo.songmid) params.songmid = musicInfo.songmid
  if (musicInfo.hash) params.hash = musicInfo.hash

  const fields = ['albumAudioId', 'strMediaMid', 'mediaMid', 'copyrightId', 'rid', 'musicId',
    'albumId', 'albumName', 'albumMid', 'songname', 'songName', 'name', 'singer', 'singers', 'artist',
    'interval', 'duration'] 
  for (const f of fields) {
    if (musicInfo[f] !== undefined && musicInfo[f] !== null && musicInfo[f] !== '') params[f] = musicInfo[f]
    if (musicInfo.meta && musicInfo.meta[f] !== undefined && musicInfo.meta[f] !== null && musicInfo.meta[f] !== '') params[f] = musicInfo.meta[f]
  }
  params.platform = platform
  params.source = platform  
  return params
}

const handleGetMusicUrl = async (source, musicInfo, quality) => {
  
  
  const embedSongId = musicInfo
    ? (musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.hash
      || musicInfo.rid || musicInfo.copyrightId || musicInfo.songid || '')
    : ''
  if (embedSongId && EMBED_APIS.length > 0) {
    
    const embedSingerRaw = musicInfo && musicInfo.singer
    const embedUrl = await tryEmbedApis(source, embedSongId, quality,
      String((musicInfo && (musicInfo.name || musicInfo.songname)) || ''),
      Array.isArray(embedSingerRaw) ? embedSingerRaw.join(',') : String((embedSingerRaw || '')))
    if (embedUrl) return embedUrl
  }
  const params = collectMusicInfoParams(musicInfo, source)
  if (quality) params.quality = quality
  if (CARD_KEY) params.key = CARD_KEY

  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
    .join('&')
  const url = API_BASE + '/api/music/url' + (query ? '?' + query : '')

  const resp = await httpFetch(url, { method: 'GET' })
  let respBody = resp && resp.body
  if (typeof respBody === 'string') {
    try { respBody = JSON.parse(respBody) } catch (e) {
      throw new Error('\u670d\u52a1\u7aef\u8fd4\u56de\u975e JSON \u6570\u636e')
    }
  }
  if (!respBody || typeof respBody !== 'object') {
    throw new Error('\u7a7a\u54cd\u5e94')
  }
  switch (respBody.code) {
    case 200:
      return respBody.url || respBody.data || respBody
    case 401:
    case 403:
      throw new Error(respBody.message || '\u9274\u6743\u5931\u8d25')
    case 429:
      throw new Error('\u8bf7\u6c42\u8fc7\u901f')
    case 500:
      throw new Error(respBody.message || '\u670d\u52a1\u5668\u9519\u8bef')
    default:
      throw new Error(respBody.message || ('\u672a\u77e5\u9519\u8bef code=' + respBody.code))
  }
}

const GD_SOURCE_MAP = { wy: 'netease', tx: 'qqmusic', kw: 'kuwo', kg: 'kugou', mg: 'migu' }
const tryDirectLyric = async (source, musicInfo) => {
  const songId = musicInfo ? (musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.rid || musicInfo.copyrightId || musicInfo.songid || '') : ''
  const gd = GD_SOURCE_MAP[source]
  if (!songId || !gd) return null
  try {
    const url = 'https://music-api.gdstudio.xyz/api.php?types=lyric&source=' + encodeURIComponent(gd) + '&id=' + encodeURIComponent(String(songId))
    const resp = await httpFetch(url, { method: 'GET', timeout: 6000 })
    let body = resp && resp.body
    if (typeof body === 'string') { try { body = JSON.parse(body) } catch (e) { body = null } }
    if (body && typeof body.lyric === 'string' && body.lyric.trim()) {
      log.info('\u6b4c\u8bcd\u76f4\u8fde\u547d\u4e2d[GD] ' + source)
      return { lyric: body.lyric, tlyric: body.tlyric || null, rlyric: body.romalrc || body.rlyric || null, lxlyric: null }
    }
  } catch (e) {  }
  return null
}
const handleGetLyric = async (source, musicInfo) => {
  const direct = await tryDirectLyric(source, musicInfo)
  if (direct) return direct
  const params = collectMusicInfoParams(musicInfo, source)
  params.action = 'lyric'
  if (CARD_KEY) params.key = CARD_KEY
  try {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
      .join('&')
    const url = API_BASE + '/api/music/info' + (query ? '?' + query : '')
    const resp = await httpFetch(url, { method: 'GET' })
    let respBody = resp && resp.body
    if (typeof respBody === 'string') {
      try { respBody = JSON.parse(respBody) } catch (e) { respBody = null }
    }
    if (!respBody || respBody.code !== 200) return { lyric: '', tlyric: null, rlyric: null, lxlyric: null }
    const data = respBody.data || respBody
    return {
      lyric: data.lyric || '',
      tlyric: data.tlyric || null,
      rlyric: data.rlyric || null,
      lxlyric: data.lxlyric || null,
    }
  } catch (e) {
    return { lyric: '', tlyric: null, rlyric: null, lxlyric: null }
  }
}

const tryDirectPic = async (source, musicInfo) => {
  const songId = musicInfo ? (musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.rid || musicInfo.copyrightId || musicInfo.songid || '') : ''
  const gd = GD_SOURCE_MAP[source]
  if (!songId || !gd) return ''
  try {
    const url = 'https://music-api.gdstudio.xyz/api.php?types=pic&source=' + encodeURIComponent(gd) + '&id=' + encodeURIComponent(String(songId)) + '&size=500'
    const resp = await httpFetch(url, { method: 'GET', timeout: 6000 })
    let body = resp && resp.body
    if (typeof body === 'string') { try { body = JSON.parse(body) } catch (e) { body = null } }
    const pic = body && (body.url || body.pic)
    if (pic && /^https?:\/\//.test(String(pic))) {
      log.info('\u5c01\u9762\u76f4\u8fde\u547d\u4e2d[GD] ' + source)
      return String(pic)
    }
  } catch (e) {  }
  return ''
}
const handleGetPic = async (source, musicInfo) => {
  const direct = await tryDirectPic(source, musicInfo)
  if (direct) return direct
  const params = collectMusicInfoParams(musicInfo, source)
  params.action = 'pic'
  if (CARD_KEY) params.key = CARD_KEY
  try {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => k + '=' + encodeURIComponent(String(v)))
      .join('&')
    const url = API_BASE + '/api/music/info' + (query ? '?' + query : '')
    const resp = await httpFetch(url, { method: 'GET' })
    let respBody = resp && resp.body
    if (typeof respBody === 'string') {
      try { respBody = JSON.parse(respBody) } catch (e) { return '' }
    }
    if (!respBody || respBody.code !== 200) return ''
    const data = respBody.data || respBody
    return data.pic || data.url || ''
  } catch (e) { return '' }
}

on(EVENT_NAMES.request, ({ action, source, info }) => {
  switch (action) {
    case 'musicUrl':
      return handleGetMusicUrl(source, info.musicInfo, info.type)
    case 'lyric':
      return handleGetLyric(source, info.musicInfo)
    case 'pic':
      return handleGetPic(source, info.musicInfo)
    default:
      return Promise.reject('action not support: ' + action)
  }
})

const musicSources = {}
MUSIC_SOURCE.forEach((item) => {
  musicSources[item] = {
    name: item,
    type: 'music',
    actions: ['musicUrl'],
    qualitys: MUSIC_QUALITY[item],
  }
})

send(EVENT_NAMES.inited, {
  status: true,
  openDevTools: DEV_ENABLE,
  sources: musicSources,
})

const SCRIPT_VERSION = 'v1.3.2'
const UPDATE_URL = 'https://23.254.145.153/api/releases?script=HYWmusic_%E5%85%AC%E7%9B%8A%E7%89%88&scriptType=gongyi&releaseType=lx&version=' + SCRIPT_VERSION

const parseVer = (s) => {
  const m = String(s || '').match(/\d+(?:\.\d+)+/)
  if (!m) return null
  return m[0].split('.').map((n) => parseInt(n, 10))
}

const cmpVer = (a, b) => {
  const va = parseVer(a)
  const vb = parseVer(b)
  if (!va || !vb) return 0
  const len = Math.max(va.length, vb.length)
  for (let i = 0; i < len; i++) {
    const x = va[i] || 0
    const y = vb[i] || 0
    if (x > y) return 1
    if (x < y) return -1
  }
  return 0
}

const checkUpdate = async () => {
  try {
    if (!UPDATE_ENABLE) return
    log.info('\u68c0\u67e5\u66f4\u65b0: ' + UPDATE_URL)
    
    
    
    
    const resp = await httpFetch(UPDATE_URL, { method: 'GET' })
    if (!resp || resp.statusCode !== 200) return
    let respBody = resp.body
    if (typeof respBody === 'string') {
      try { respBody = JSON.parse(respBody) } catch (e) { return }
    }
    if (!respBody || typeof respBody !== 'object') return
    if (respBody.code !== 200 || !respBody.data || !respBody.data.version) return
    const latestVersion = respBody.data.version
    if (cmpVer(latestVersion, SCRIPT_VERSION) > 0) {
      
      const absUrl = respBody.data.url && String(respBody.data.url).indexOf('http') === 0
        ? respBody.data.url
        : API_BASE + (respBody.data.url || '')
      log.info('\u53d1\u73b0\u65b0\u7248\u672c ' + latestVersion + ' -> ' + absUrl)
      send(EVENT_NAMES.updateAlert, {
        log: respBody.data.updateLog || ('\u53d1\u73b0\u65b0\u7248\u672c ' + latestVersion),
        updateUrl: absUrl,
      })
    } else {
      log.info('\u5f53\u524d\u5df2\u662f\u6700\u65b0\u7248\u672c: ' + SCRIPT_VERSION)
    }
  } catch (e) {
    log.warn('\u66f4\u65b0\u68c0\u67e5\u5931\u8d25: ' + (e && e.message))
  }
}

checkUpdate()

  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: hyw - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "hyw", name: "HYWmusic_\u516c\u76ca\u7248", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: hyw [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u661f\u6f9c\u805a\u5408\u97f3\u6e90 (StellarWave)","version":"v4.0.2","author":"\u661f\u6f9c\u56e2\u961f","description":"\u661f\u6f9c v4.0.2 \u4e0e\u58a8\u6f9c v2.3.6 \u878d\u5408\u7248\uff1a\u843d\u6708 QQ \u4e3b\u7ebf\u8def + \u4e91\u8bb0\uff08\u6d77\u5802\uff09/HYWmusic/\u661f\u6d77/\u5ff5\u5fc3\u7b49\u5907\u7528\u540e\u7aef\uff0c\u652f\u6301\u6bcd\u5e26/\u5168\u666f\u58f0/\u6c7d\u6c34\u97f3\u4e50","homepage":"","rawScript":""}
  });
  try {

const { EVENT_NAMES, request, on, send, utils, env, version, currentScriptInfo } = globalThis.lx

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
      const text = globalThis.lx?.utils?.buffer?.bufToString
        ? globalThis.lx.utils.buffer.bufToString(body, 'utf-8')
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
  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: xinglan - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "xinglan", name: "\u661f\u6f9c\u805a\u5408\u97f3\u6e90 (StellarWave)", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: xinglan [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

;(function () {
  var __collected = { handler: null, sources: {} };
  var __saved = globalThis.lx;
  globalThis.lx = Object.assign({}, __saved, {
    on: function (n, h) { if (n === __EVENT.request) __collected.handler = h; },
    send: function (n, p) { if (n === __EVENT.inited && p && p.sources) __collected.sources = p.sources; },
    currentScriptInfo: {"name":"\u661f\u5c18\u97f3\u4e50\u6e90","version":"1.1.0","author":"","description":"\u5168\u5e73\u53f0\u591a\u6e90\u97f3\u6e90 \u00b7 \u661f\u5c18\u81ea\u7814\u8c03\u5ea6\u5185\u6838\uff0c\u591a\u63a5\u53e3\u7ade\u901f\u3001\u6821\u9a8c\u3001\u7f13\u5b58\u3001\u6253\u5206","homepage":"","rawScript":""}
  });
  try {

const { EVENT_NAMES, request, on, send } = globalThis.lx;
const XINGCHEN_KEY = '199c87dfb00e56ff8fd604c8adadafcece8f08d490a327ba78067bc1a3736663';
const NKI_KEY = 'ed34917b6e3ca97d609a82e73c82599c176a07a4bcad5f5f7ab4ee95b3fa90ba';
const HYW_KEY = '6C1F-53W0-GRKI-EVFG';
const CUNYU_TOKEN= 'mwu4zgfLyMiYmMzIzdm5mZiYnZbLzwm4';
const MIGU_KEY = '60b0413e3e00aecbd56257f60e803e02';
const IKUN_KEY = 'IKM-P18300001-HBtJk8EzMwCBW1v6-t4';
const IKUN_KEY2 = 'IKM-P79900001-787LKHVGzFxOQFIc-vM';
const CACHE_TTL = 20 * 60 * 1000;
const CACHE_MAX = 300;
const INFLIGHT_MAX = 5;
const PENDING_MAX = 6;
const PENDING_MAX_AGE = 120 * 1000;
const STATS_DECAY = 0.99;
const STATS_LIMIT = 200;
const MIN_SAMPLES = 3;
const NO_SOURCE_TTL = 30 * 60 * 1000;
const PLAY_LEVEL = '320k';
const STRICT_LEVELS = ['master', 'jymaster', 'hires', 'flac24bit', 'flac', 'atmos', 'atmos_plus', 'sky', 'jyeffect'];
const PLAY_TOTAL_TIMEOUT = 8000;
const DOWNLOAD_TOTAL_TIMEOUT = 10000;
const SIZE_PROBE_TIMEOUT = 5000;
const LOG_SUBSOURCE = false;
const STRICT_HOST = false;
const STRICT_SUFFIX = true;
const ENABLE_SIZE_CHECK = true;
const LOG_SIZE_CHECK = true;
const SOURCE_STEP_GAP = 0;
const KW_FALLBACK = {
tx: true,
wy: true,
kg: true,
mg: true,
};
const KW_FALLBACK_DELAY = 500;
const ENABLE_MIGU_MAGIC = true;
const MIGU_REVERSE_RULES = {
'hires': [
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit/', ext: '.flac' },
{ re: /\/\u6807\u6e05\u9ad8\u6e05\/MP3_(128|320)_16_Stero\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit/', ext: '.flac' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/MP3_(128|320)_16_Stero\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit/', ext: '.flac' },
],
'flac24bit': [
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit/', ext: '.flac' },
{ re: /\/\u6807\u6e05\u9ad8\u6e05\/MP3_(128|320)_16_Stero\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit/', ext: '.flac' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/MP3_(128|320)_16_Stero\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac_24bit/', ext: '.flac' },
],
'flac': [
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac_24bit\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac/', ext: '.flac' },
{ re: /\/\u6807\u6e05\u9ad8\u6e05\/MP3_(128|320)_16_Stero\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac/', ext: '.flac' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/MP3_(128|320)_16_Stero\//i, to: '/\u6b4c\u66f2\u4e0b\u8f7d/flac/', ext: '.flac' },
],
'320k': [
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac_24bit\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_320_16_Stero/', ext: '.mp3' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_320_16_Stero/', ext: '.mp3' },
{ re: /\/\u6807\u6e05\u9ad8\u6e05\/MP3_128_16_Stero\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_320_16_Stero/', ext: '.mp3' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/MP3_(128|320)_16_Stero\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_320_16_Stero/', ext: '.mp3' },
],
'128k': [
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac_24bit\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_128_16_Stero/', ext: '.mp3' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/flac\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_128_16_Stero/', ext: '.mp3' },
{ re: /\/\u6807\u6e05\u9ad8\u6e05\/MP3_320_16_Stero\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_128_16_Stero/', ext: '.mp3' },
{ re: /\/\u6b4c\u66f2\u4e0b\u8f7d\/MP3_(128|320)_16_Stero\//i, to: '/\u6807\u6e05\u9ad8\u6e05/MP3_128_16_Stero/', ext: '.mp3' },
],
'master': [],
'atmos': [],
'atmos_plus': [],
};
const PLAY_ORDER = {
tx: ['tx_cy', 'tx_ly', 'tx_yx', 'tx_ht', 'tx_ikun', 'tx_nki', 'tx_tang', 'tx_xhs', 'tx_hyw', 'tx_ikun2', 'tx_zddyr', 'tx_anime'],
wy: ['wy_cy', 'wy_ikun', 'wy_ikun_key', 'wy_nx', 'wy_hyw', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_anime', 'wy_cy2'],
kg: ['kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun', 'kg_ikun2', 'kg_anime'],
kw: ['kw_mobi', 'kw_car', 'kw_zx', 'kw_ht', 'kw_ikun', 'kw_ikun2', 'kw_anime'],
mg: ['mg_sy', 'mg_wen', 'mg_zddyr', 'mg_zddyr2'],
};
const DOWNLOAD_ORDER = {
tx: {
master: ['tx_yx', 'tx_ly', 'tx_ht', 'tx_zddyr', 'tx_ikun', 'tx_ikun2', 'tx_anime'],
atmos_plus: ['tx_ly', 'tx_yx', 'tx_ht', 'tx_ikun', 'tx_ikun2'],
atmos: ['tx_ly', 'tx_yx', 'tx_ht', 'tx_ikun', 'tx_ikun2', 'tx_anime', 'tx_tang'],
jyeffect: ['tx_ly'],
sky: ['tx_ly'],
hires: ['tx_ly', 'tx_yx', 'tx_ikun', 'tx_ikun2', 'tx_tang'],
flac24bit: ['tx_ly', 'tx_ht', 'tx_hyw', 'tx_yx', 'tx_ikun', 'tx_ikun2', 'tx_tang'],
flac: ['tx_ly', 'tx_ht', 'tx_hyw', 'tx_yx', 'tx_ikun', 'tx_ikun2', 'tx_cy', 'tx_tang', 'tx_anime'],
},
wy: {
master: ['wy_ikun', 'wy_ikun_key', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2',],
jymaster: ['wy_ikun', 'wy_ikun_key', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', ],
atmos: ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_ikun', 'wy_ikun_key', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun2', ],
sky: ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', 'wy_cy2'],
jyeffect: ['wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nanorocky', 'wy_bugpk', ],
atmos_plus: ['wy_cy', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_zddyr', 'wy_nanorocky', 'wy_bugpk', 'wy_ikun', 'wy_ikun_key', 'wy_ikun2', 'wy_cy2'],
hires: ['wy_cy', 'wy_ikun', 'wy_ikun_key', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', ],
flac24bit: ['wy_cy', 'wy_ikun', 'wy_ikun_key', 'wy_nx', 'wy_ht', 'wy_ht2', 'wy_ht3', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', ],
flac: ['wy_ht', 'wy_ht2', 'wy_ht3', 'wy_nx', 'wy_ikun', 'wy_ikun_key', 'wy_cy', 'wy_hyw', 'wy_zddyr', 'wy_qgg', 'wy_nanorocky', 'wy_bugpk', 'wy_xt', 'wy_xtv2', 'wy_ikun2', 'wy_gdstudio', 'wy_cy2'],
},
kg: {
master: ['kg_ht', 'kg_zddyr', 'kg_ikun', 'kg_ikun2', 'kg_anime'],
hires: ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun', 'kg_ikun2'],
atmos: ['kg_ht', 'kg_ikun', 'kg_ikun2'],
flac24bit: ['kg_hyw', 'kg_ht', 'kg_zddyr', 'kg_ikun', 'kg_ikun2'],
flac: ['kg_ht', 'kg_zddyr', 'kg_hyw', 'kg_ikun', 'kg_ikun2', 'kg_anime'],
},
kw: {
master: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],
atmos_plus: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],
atmos: ['kw_zx', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],
hires: ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],
flac24bit: ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2'],
flac: ['kw_car', 'kw_mobi', 'kw_ht', 'kw_ikun', 'kw_ikun2', 'kw_anime'],
},
mg: {
hires: [ 'mg_wen', 'mg_sy','mg_zddyr', 'mg_zddyr2'],
flac24bit: [ 'mg_wen', 'mg_sy','mg_zddyr', 'mg_zddyr2'],
flac: [ 'mg_wen', 'mg_sy','mg_zddyr', 'mg_zddyr2'],
},
};
const PLATFORM_HOSTS = {
tx: ['stream.qqmusic.qq.com', 'qqmusic.qq.com', 'bdycdn.cn', 'bdycdn.com', 'tc.qq.com', 'isure6.ptqqmusic.gitv.tv', 'aqqmusic.tc.qq.com', 'ws.stream.qqmusic.qq.com'],
wy: ['music.126.net', '126.net', 'metingapi.nanorocky.top', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],
kg: ['kugou.com', 'bdycdn.cn', 'bdycdn.com', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],
kw: ['kuwo.cn', 'kuwo.com', '175.27.166.236'],
mg: ['migu.cn', 'freetyst.nf.migu.cn', 'kuwo.cn', 'kuwo.com', '175.27.166.236'],
};
function hostOk(url, platform) {
if (!url || !platform) return false;
const hosts = PLATFORM_HOSTS[platform];
if (!hosts) return true;
const low = String(url).toLowerCase();
for (let i = 0; i < hosts.length; i++) if (low.indexOf(hosts[i]) >= 0) return true;
return false;
}
function suffixOk(url, quality) {
const lowUrl = String(url).toLowerCase();
if (lowUrl.indexOf('.mflac') >= 0 || lowUrl.indexOf('mgg') >= 0) {
return false;
}
const isLossless = STRICT_LEVELS.indexOf(quality) >= 0;
if (!isLossless) return true;
if (quality === 'atmos' || quality === 'atmos_plus') {
if (lowUrl.indexOf('.mp3') >= 0) return false;
return true;
}
if (lowUrl.indexOf('.mp3') >= 0 || lowUrl.indexOf('.m4a') >= 0 || lowUrl.indexOf('m800') >= 0) {
return false;
}
return true;
}
function isTrialUrl(url) {
const low = String(url || '').toLowerCase();
let features = [];
if (/music\.163\.com\/song\/media\/outer\/url/i.test(low)) features.push('\u7f51\u6613\u4e91\u5916\u94fe');
if (/\/outer\/url/i.test(low) || /\/song\/media\/outer/i.test(low)) features.push('\u5916\u94fe\u8df3\u8f6c\u5668');
if (/fcg_pyq_play/i.test(low)) features.push('\u975e\u97f3\u9891\u7f51\u9875');
if (/\/rs02[0-9a-z]+\.mp3/i.test(low)) features.push('QQ\u94c3\u58f0\u622a\u65ad(RS02)');
if (/trial|\u8bd5\u542c|audition|preview|free.?trial/i.test(low)) features.push('trial\u5173\u952e\u8bcd');
if (/_30\.(mp3|flac|m4a|aac)|30s\.(mp3|flac|m4a|aac)|short\.(mp3|flac|m4a)/i.test(low)) features.push('30s\u6587\u4ef6');
if (/cdn-img\.gitcode\.com/i.test(low)) features.push('gitcode\u5047\u8bd5\u542c');
return features.length > 0 ? features.join(', ') : null;
}
function log() {
if (!LOG_SUBSOURCE) return;
try {
const a = Array.prototype.slice.call(arguments);
console.log.apply(console, a);
} catch (e) {}
}
function isValidUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u); }
function httpsToHttp(u) { return String(u || '').replace(/^https:\/\//i, 'http://'); }
function b64Encode(str) {
try {
const lxBuf = globalThis.lx && globalThis.lx.utils && globalThis.lx.utils.buffer;
if (lxBuf && lxBuf.from) return lxBuf.bufToString(lxBuf.from(str, 'utf-8'), 'base64');
} catch (e) {}
try {
if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf-8').toString('base64');
} catch (e) {}
try { return btoa(unescape(encodeURIComponent(str))); } catch (e) { return ''; }
}
function parseSize(s) {
if (!s) return 0;
if (typeof s === 'number') return s > 0 ? s : 0;
const m = String(s).trim().match(/^([\d.]+)\s*([KMGT]?)B?$/i);
if (!m) return 0;
const n = parseFloat(m[1]);
const unit = (m[2] || '').toUpperCase();
const mul = { '': 1, K: 1024, M: 1048576, G: 1073741824, T: 1099511627776 }[unit] || 1;
return n * mul;
}
function fmtMB(n) { return (n / 1048576).toFixed(1) + 'M'; }
function expectedSize(mi, quality) {
if (!mi) return 0;
const aliases = {
'hires': ['hires', 'flac24bit'],
'flac24bit': ['flac24bit', 'hires'],
'master': ['master', 'flac24bit'],
'atmos': ['atmos', 'flac24bit'],
'atmos_plus': ['atmos_plus', 'flac24bit'],
'sky': ['sky', 'flac24bit'],
'jyeffect': ['jyeffect', 'flac24bit']
};
const checkKeys = aliases[quality] || [quality];
if (mi._types) {
for (let i = 0; i < checkKeys.length; i++) {
const k = checkKeys[i];
if (mi._types[k] && mi._types[k].size) {
return parseSize(mi._types[k].size);
}
}
}
if (Array.isArray(mi.types)) {
for (let i = 0; i < checkKeys.length; i++) {
const k = checkKeys[i];
for (let j = 0; j < mi.types.length; j++) {
if (mi.types[j].type === k) return parseSize(mi.types[j].size);
}
}
}
return 0;
}
async function probeUrl(url) {
try {
const finalRes = await httpRequest(url, {
method: 'GET',
headers: { 'Range': 'bytes=0-0', 'User-Agent': 'Mozilla/5.0 (Linux; Android 13)' },
timeout: SIZE_PROBE_TIMEOUT,
});
const h = (finalRes.headers || {});
const cr = String(h['content-range'] || '');
const m = cr.match(/\/(\d+)/);
let size = 0;
if (m) size = parseInt(m[1], 10);
else if (h['content-length']) size = parseInt(h['content-length'], 10) || 0;
return { size: size };
} catch (e) {
return { size: 0 };
}
}
function httpRequest(url, options) {
options = options || { method: 'GET' };
return new Promise(function (resolve, reject) {
request(url, Object.assign({ timeout: 12000 }, options), function (err, res) {
if (err) return reject(new Error('\u8bf7\u6c42\u9519\u8bef: ' + err.message));
let body = res && res.body;
if (typeof body === 'string') {
const t = body.trim();
if (t.charAt(0) === '{' || t.charAt(0) === '[') { try { body = JSON.parse(t); } catch (e) {} }
}
resolve({ statusCode: (res && res.statusCode) || 0, headers: (res && res.headers) || {}, body: body });
});
});
}
async function httpGet(url, params, headers) {
let full = url;
if (params) {
const qs = Object.keys(params).filter(function (k) { return params[k] !== undefined && params[k] !== null; })
.map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
if (qs) full += (url.indexOf('?') >= 0 ? '&' : '?') + qs;
}
const opts = { method: 'GET' };
if (headers) opts.headers = headers;
const res = await httpRequest(full, opts);
if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);
return res.body;
}
async function httpPost(url, body, headers) {
const opts = { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}), body: JSON.stringify(body) };
const res = await httpRequest(url, opts);
if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);
return res.body;
}
function pickField(obj, paths) {
for (let i = 0; i < paths.length; i++) {
const ks = paths[i].split('.');
let v = obj;
for (let j = 0; j < ks.length; j++) {
if (v == null) { v = undefined; break; }
const k = ks[j];
const m = k.match(/^([^\[]+)\[(\d+)\]$/);
if (m) { const t = v[m[1]]; v = t == null ? undefined : t[parseInt(m[2], 10)]; }
else v = v[k];
}
if (isValidUrl(v)) return httpsToHttp(v);
}
return null;
}
function idOf(mi, platform) {
if (!mi) return '';
let cand = '';
if (platform === 'tx') cand = mi.songmid || mi.mid || mi.id || '';
else if (platform === 'kg') cand = mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, '') || '';
else if (platform === 'mg') cand = mi.copyrightId || mi.songmid || mi.id || '';
else cand = mi.songmid || mi.id || '';
return String(cand).replace(/^(kw_|qq_|wy_|kg_|mg_)/, '');
}
function miguCopyrightId(mi) {
if (!mi) return '';
if (mi.copyrightId) return String(mi.copyrightId);
const raw = String(mi.id || mi.songmid || '').replace(/^mg_/, '');
if (raw && /[A-Za-z]/.test(raw)) return raw;
return '';
}
async function miguInternalId(mi) {
const cid = miguCopyrightId(mi);
if (cid) {
try {
const info = await httpGet('http://101.200.224.166/musicfree/index.php',
{ key: MIGU_KEY, action: 'musicInfo', copyright_id: cid });
if (info && info.music && info.music.id) return String(info.music.id);
} catch (e) {}
}
return idOf(mi, 'mg');
}
let xhTk = '', xhTs = 0, xhPrm = null;
async function xhGetTk() {
if (xhTk && Date.now() - xhTs < 240000) return xhTk;
if (xhPrm) return xhPrm;
xhPrm = (async () => {
const r = await httpGet('https://yy.zddyr.top/lx/api/token.php',
{ device_id: 'lx-online-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4) },
{ 'User-Agent': 'lx-\u006dusic', 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)' });
if (!r?.data?.token) throw new Error('token.php \u65e0 token');
xhTk = r.data.token; xhTs = Date.now();
return xhTk;
})().finally(() => { xhPrm = null; });
return xhPrm;
}
const urlCache = new Map();
const sidMap = new Map();
const noSourceMap = new Map();
const inflight = {};
const pending = [];
let currentPlayingKey = null;
const stats = { play: {}, download: {} };
function markNoSource(source, mid) {
if (!mid) return;
noSourceMap.set(source + ':' + mid, Date.now() + NO_SOURCE_TTL);
}
function isNoSource(source, mid) {
if (!mid) return false;
const key = source + ':' + mid;
const expire = noSourceMap.get(key);
if (!expire) return false;
if (Date.now() > expire) { noSourceMap.delete(key); return false; }
return true;
}
function scoreKey(sid, quality) { return quality ? (sid + '@' + quality) : sid; }
function recOk(action, key, ms) {
const s = stats[action];
if (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };
const e = s[key];
if (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; }
e.ok = e.ok * STATS_DECAY + 1;
e.fail *= STATS_DECAY;
e.ms = e.ms * STATS_DECAY + (ms || 0);
e.n = e.n * STATS_DECAY + 1;
}
function recFail(action, key) {
const s = stats[action];
if (!s[key]) s[key] = { ok: 0, fail: 0, ms: 0, n: 0 };
const e = s[key];
if (e.n >= STATS_LIMIT) { e.ok *= .5; e.fail *= .5; e.ms *= .5; e.n *= .5; }
e.fail = e.fail * STATS_DECAY + 1;
e.ok *= STATS_DECAY;
e.n = e.n * STATS_DECAY + 1;
}
function sortByScore(action, list, quality) {
list.sort(function (a, b) {
const sa = stats[action][scoreKey(a, quality)] || stats[action][a];
const sb = stats[action][scoreKey(b, quality)] || stats[action][b];
if (!sa && !sb) return 0;
if (!sa) return -1;
if (!sb) return 1;
const ra = sa.ok / (sa.ok + sa.fail + 1);
const rb = sb.ok / (sb.ok + sb.fail + 1);
if (Math.abs(ra - rb) > 0.1) return rb - ra;
const msA = sa.n > 0 ? sa.ms / sa.n : Infinity;
const msB = sb.n > 0 ? sb.ms / sb.n : Infinity;
return msA - msB;
});
return list;
}
function buildCacheKey(source, mi, quality) {
let id = '';
if (source === 'kg') id = (mi && (mi.hash || mi.songmid || String(mi.id || '').replace(/^kg_/, ''))) || '';
else if (source === 'mg') id = (mi && (mi.copyrightId || mi.songmid || mi.id)) || '';
else id = (mi && (mi.songmid || mi.id || mi.mid)) || '';
const title = (mi && (mi.title || mi.name)) || '';
const artist = (mi && (mi.artist || mi.singer)) || '';
const fb = title + '|' + artist;
return source + ':' + (id || fb) + ':' + quality;
}
function getCachedUrl(key) {
const item = urlCache.get(key);
if (!item) return null;
if (Date.now() > item.expireAt) {
urlCache.delete(key);
sidMap.delete(String(item.url));
return null;
}
return item.url;
}
function setCachedUrl(key, url) {
if (!isValidUrl(url)) return false;
const isPhp = url.toLowerCase().indexOf('.php') >= 0;
urlCache.set(key, { url: url, expireAt: Date.now() + Math.max(60 * 1000, isPhp ? CACHE_TTL - 15 * 60 * 1000 : CACHE_TTL), ts: Date.now() });
if (urlCache.size > CACHE_MAX) {
const arr = [];
urlCache.forEach(function (v, k) { arr.push([k, v]); });
arr.sort(function (a, b) { return a[1].ts - b[1].ts; });
for (let i = 0; i < arr.length - CACHE_MAX; i++) {
const evicted = urlCache.get(arr[i][0]);
if (evicted) sidMap.delete(String(evicted.url));
urlCache.delete(arr[i][0]);
}
}
return true;
}
function cleanupCache() {
const now = Date.now();
const toDel = [];
urlCache.forEach(function (v, k) { if (now > v.expireAt) toDel.push(k); });
for (let i = 0; i < toDel.length; i++) {
const v = urlCache.get(toDel[i]);
if (v) sidMap.delete(String(v.url));
urlCache.delete(toDel[i]);
}
noSourceMap.forEach(function (expire, key) {
if (now > expire) noSourceMap.delete(key);
});
}
function isPendingExpired(e) { return Date.now() - e.pendingTs >= PENDING_MAX_AGE; }
function cleanupExpiredPending() {
for (let i = pending.length - 1; i >= 0; i--) {
if (isPendingExpired(pending[i])) {
const e = pending.splice(i, 1)[0];
if (e.reject) e.reject(new Error('pending timeout'));
}
}
}
function pumpPendingToInflight() {
cleanupExpiredPending();
while (Object.keys(inflight).length < INFLIGHT_MAX && pending.length > 0) {
const e = pending.shift();
if (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); continue; }
startInflight(e);
}
}
function startInflight(entry) {
entry.ts = Date.now();
inflight[entry.id] = entry;
(async function () {
let url = null;
try { url = await fetchUrlBySource(entry.source, entry.musicInfo, entry.quality); }
catch (e) { log(' \u26d4 \u83b7\u53d6\u5931\u8d25 | ' + entry.id + ' | ' + e.message); }
if (isValidUrl(url)) {
setCachedUrl(entry.key, url);
log(' \u2705 \u83b7\u53d6\u6210\u529f | ' + entry.id);
if (entry.resolve) entry.resolve(url);
} else {
if (entry.reject) entry.reject(new Error('\u97f3\u6e90\u8fd4\u56de\u4e86\u65e0\u6548\u7684\u64ad\u653e\u5730\u5740'));
}
if (inflight[entry.id] === entry) delete inflight[entry.id];
pumpPendingToInflight();
})();
}
function evictOldestInflight(protectId) {
while (Object.keys(inflight).length >= INFLIGHT_MAX) {
let oid = null, ots = Infinity;
for (const id in inflight) {
if (id === protectId || id === currentPlayingKey) continue;
if (inflight[id].ts < ots) { ots = inflight[id].ts; oid = id; }
}
if (!oid) break;
const e = inflight[oid]; e.pendingTs = Date.now(); delete inflight[oid];
if (pending.length >= PENDING_MAX) { const d = pending.shift(); if (d.reject) d.reject(new Error('pending overflow')); }
pending.push(e);
}
}
async function getOrFetchUrl(source, mi, quality) {
const key = buildCacheKey(source, mi, quality);
currentPlayingKey = key;
const c = getCachedUrl(key);
if (c) {
log(' \ud83d\udcbe \u547d\u4e2d\u7f13\u5b58 | ' + key);
return Promise.resolve({ _url: c, _fromCache: true });
}
for (const id in inflight) {
if (inflight[id].key === key) {
return inflight[id].promise.then(function (u) { return { _url: u, _fromCache: false }; });
}
}
for (let i = 0; i < pending.length; i++) {
if (pending[i].key === key) {
const e = pending.splice(i, 1)[0];
if (isPendingExpired(e)) { if (e.reject) e.reject(new Error('pending timeout')); break; }
if (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);
startInflight(e);
return e.promise.then(function (u) { return { _url: u, _fromCache: false }; });
}
}
cleanupExpiredPending();
let rp, rf;
const promise = new Promise(function (res, rej) { rp = res; rf = rej; });
const entry = { id: key, key: key, source: source, musicInfo: mi, quality: quality, promise: promise, resolve: rp, reject: rf, ts: 0, pendingTs: 0 };
if (Object.keys(inflight).length >= INFLIGHT_MAX) evictOldestInflight(key);
startInflight(entry);
return promise.then(function (u) { return { _url: u, _fromCache: false }; });
}
async function ikun_common(mi, source, q, useKey) {
const id = idOf(mi, source);
const headers = { 'User-Agent': 'lx-\u006dusic-desktop/2.10.1' };
if (useKey) headers['X-Api-Key'] = IKUN_KEY;
const r = await httpPost('https://c.wwwweb.top/music/url', { source: source, musicId: id, quality: q }, headers);
if (!r || r.code !== 200) throw new Error('ikun\u83b7\u53d6URL\u5931\u8d25');
if (!isValidUrl(r.url)) throw new Error('ikun\u65e0URL');
return httpsToHttp(r.url);
}
async function tx_ikun(mi, q) { return ikun_common(mi, 'tx', q, true); }
async function wy_ikun(mi, q) { return ikun_common(mi, 'wy', q, false); }
async function wy_ikun_key(mi, q) { return ikun_common(mi, 'wy', q, true); }
async function kg_ikun(mi, q) { return ikun_common(mi, 'kg', q, true); }
async function kw_ikun(mi, q) { return ikun_common(mi, 'kw', q, true); }
const IKUN2_QUALITY = {
tx: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'],
wy: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster'],
kg: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master'],
kw: ['128k', '320k', 'flac', 'flac24bit', 'hires'],
};
async function ikun2_common(mi, source, q) {
const supported = IKUN2_QUALITY[source];
if (!supported || supported.indexOf(q) < 0) throw new Error('ikun2\u4e0d\u652f\u6301 ' + q);
const id = idOf(mi, source);
if (!id) throw new Error('ikun2\u7f3aID');
const r = await httpPost('https://c.wwwweb.top/music/url',
{ source: source, musicId: id, quality: q },
{ 'User-Agent': 'lx-\u006dusic-desktop/2.10.1', 'X-Api-Key': IKUN_KEY2 });
if (!r || r.code !== 200) throw new Error('ikun2\u83b7\u53d6URL\u5931\u8d25');
if (!isValidUrl(r.url)) throw new Error('ikun2\u65e0URL');
return httpsToHttp(r.url);
}
async function tx_ikun2(mi, q) { return ikun2_common(mi, 'tx', q); }
async function wy_ikun2(mi, q) { return ikun2_common(mi, 'wy', q); }
async function kg_ikun2(mi, q) { return ikun2_common(mi, 'kg', q); }
async function kw_ikun2(mi, q) { return ikun2_common(mi, 'kw', q); }
async function tx_anime(mi, q) {
const mid = idOf(mi, 'tx');
if (!mid) throw new Error('anime\u7f3amid');
const map = { '128k': '128k', '320k': '192k', 'flac': 'flac', 'master': 'master', 'atmos': '320k' };
const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'tx', musicId: mid, quality: map[q] || q }, { 'User-Agent': 'lx-\u006dusic-desktop/2.10.1', 'X-Api-Key': '' });
if (!r || r.code !== 200) throw new Error('anime\u83b7\u53d6URL\u5931\u8d25');
if (!isValidUrl(r.url)) throw new Error('anime\u65e0URL');
return httpsToHttp(r.url);
}
async function wy_anime(mi, q) {
const id = idOf(mi, 'wy');
if (!id) throw new Error('anime\u7f3aid');
const map = { '128k': '128k' };
const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'wy', musicId: id, quality: map[q] || q }, { 'User-Agent': 'lx-\u006dusic-desktop/2.10.1', 'X-Api-Key': '' });
if (!r || r.code !== 200) throw new Error('anime\u83b7\u53d6URL\u5931\u8d25');
if (!isValidUrl(r.url)) throw new Error('anime\u65e0URL');
return httpsToHttp(r.url);
}
async function kg_anime(mi, q) {
const hash = idOf(mi, 'kg');
if (!hash) throw new Error('anime\u7f3ahash');
const map = { '128k': '128k', '320k': '320k', 'flac': 'flac', 'master': 'master' };
const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kg', musicId: hash, quality: map[q] || q }, { 'User-Agent': 'lx-\u006dusic-desktop/2.10.1', 'X-Api-Key': '' });
if (!r || r.code !== 200) throw new Error('anime\u83b7\u53d6URL\u5931\u8d25');
if (!isValidUrl(r.url)) throw new Error('anime\u65e0URL');
return httpsToHttp(r.url);
}
async function kw_anime(mi, q) {
const rid = idOf(mi, 'kw');
if (!rid) throw new Error('anime\u7f3arid');
const map = { '128k': '128k', '320k': '192k', 'flac': 'flac' };
const r = await httpPost('https://animemusic.bzxhkj.com/v1/index.php/music/url?key=', { source: 'kw', musicId: rid, quality: map[q] || q }, { 'User-Agent': 'lx-\u006dusic-desktop/2.10.1', 'X-Api-Key': '' });
if (!r || r.code !== 200) throw new Error('anime\u83b7\u53d6URL\u5931\u8d25');
if (!isValidUrl(r.url)) throw new Error('anime\u65e0URL');
return httpsToHttp(r.url);
}
async function qq_cy(mi, q) {
const mid = idOf(mi, 'tx');
if (isNoSource('tx_cy', mid)) throw new Error('\u8fdf\u8a00\u5df2\u6807\u8bb0\u65e0\u6e90');
const map = { '128k': 'm4a', '320k': '320k', 'flac': 'flac', 'flac24bit': 'flac' };
const r = await httpGet('https://cyapi.top/API/qq_music.php', { apikey: XINGCHEN_KEY, type: 'json', mid: mid, quality: map[q] || '320k' });
if (!r || !isValidUrl(r.url)) {
markNoSource('tx_cy', mid);
throw new Error('\u8fdf\u8a00\u65e0URL');
}
if (!/stream\.qqmusic\.qq\.com/i.test(r.url)) {
markNoSource('tx_cy', mid);
throw new Error('\u8fdf\u8a00\u5047\u94fe\u63a5');
}
return httpsToHttp(r.url);
}
async function qq_xhs(mi) {
const mid = idOf(mi, 'tx');
const r = await httpGet('https://api.xunhuisi.store/API/QQMusic/Song.php', { id: mid, quality: 'high', type: 'json' });
if (!r || !isValidUrl(r.music_url)) throw new Error('\u5de1\u56de\u5bfa\u65e0URL');
return httpsToHttp(r.music_url);
}
async function qq_hyw(mi, q) {
const mid = idOf(mi, 'tx');
const r = await httpGet('http://103.79.184.97/api/music/url', { source: 'tx', songId: mid, quality: q, key: HYW_KEY }, { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY });
const u = pickField(r, ['url', 'data.url']);
if (!u) throw new Error('HYW\u65e0URL');
return u;
}
async function qq_tang(mi, q) {
const mid = idOf(mi, 'tx');
const r = await httpGet('https://tang.api.s01s.cn/music_open_api.php', { mid: mid });
if (!r || typeof r !== 'object') throw new Error('tang\u65e0\u54cd\u5e94');
const map = {
'master': 'song_play_url_sq',
'jymaster': 'song_play_url_sq',
'atmos_plus': 'song_play_url_pq',
'atmos': 'song_play_url_pq',
'jyeffect': 'song_play_url_pq',
'sky': 'song_play_url_pq',
'flac24bit': 'song_play_url_sq',
'hires': 'song_play_url_sq',
'flac': 'song_play_url_sq',
'320k': 'song_play_url_hq',
'128k': 'song_play_url_standard'
};
const field = map.hasOwnProperty(q) ? map[q] : 'song_play_url_sq';
if (r[field] && typeof r[field] === 'string' && r[field].trim()) {
return httpsToHttp(r[field].trim());
}
throw new Error('tang\u65e0 ' + q + ' \u94fe\u63a5');
}
async function qq_ht(mi, q) {
const mid = idOf(mi, 'tx');
const map = { master: 'jymaster', atmos_plus: '2999', atmos: 'jyeffect', flac: 'lossless', flac24bit: 'lossless', '320k': 'exhigh', '128k': 'standard' };
const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'tx', rid: mid, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });
const u = pickField(r, ['data.url']);
if (!u) throw new Error('\u957f\u9752\u6d77\u68e0\u65e0URL');
return u;
}
async function qq_nki(mi) {
const mid = idOf(mi, 'tx');
const kw = (mi && mi.title) || mid;
const r = await httpGet('https://api.nki.pw/API/music_open_api.php', { apikey: NKI_KEY, msg: kw, mid: mid, n: 1, json: 1 });
const u = pickField(r, ['song_play_url_sq','song_play_url_pq','song_play_url_hq','song_play_url_standard','song_play_url_fq']);
if (!u) throw new Error('\u897f\u74dc\u7cd6\u65e0URL');
return u;
}
async function qq_yx(mi, q) {
const title = (mi && (mi.title || mi.name)) || '';
if (!title) throw new Error('\u4e91\u6c50\u7f3a\u6b4c\u540d');
const wantMid = idOf(mi, 'tx');
const singer = (mi && (mi.artist || mi.singer)) || '';
const mainSinger = singer.split(/[\/&\u3001,\uff0c]/)[0].trim();
const kw = mainSinger ? (title + ' ' + mainSinger) : title;
const map = {
'128k': '1', '192k': '1', '320k': '1',
'flac': '4', 'flac24bit': '4',
'master': '5', 'jymaster': '5', 'hires': '5',
'atmos_plus': '7', 'atmos': '1'
};
const type = map[q] || '1';
log(' [yx] \u25b6 \u4e91\u6c50\u53cc\u8def\u5e76\u53d1 | \u76ee\u6807 mid=' + wantMid + ' | kw="' + kw + '" | type=' + type);
const pFast = httpGet('https://a.aa.cab/qq.music', {
msg: kw, num: 1, n: 1, type: type, html: 'true'
}).catch(e => { throw new Error('\u6781\u901f\u5931\u8d25: ' + e.message); });
const pList = httpGet('https://a.aa.cab/qq.music', {
msg: kw, num: 10, type: type, html: 'true'
}).catch(e => { throw new Error('\u5217\u8868\u5931\u8d25: ' + e.message); });
function isMatch(item) {
if (!item) return false;
const rTitle = String(item.song || '').trim().toLowerCase();
const rSinger = String(item.singer || '').trim().toLowerCase();
const wTitle = title.trim().toLowerCase();
const wSinger = mainSinger.toLowerCase();
const titleMatch = (rTitle === wTitle);
const singerMatch = !wSinger || rSinger.indexOf(wSinger) >= 0 || wSinger.indexOf(rSinger) >= 0;
return titleMatch && singerMatch;
}
let fallbackUrl = null;
try {
const r1 = await pFast;
const item = r1 && r1.data && (Array.isArray(r1.data) ? r1.data[0] : r1.data);
if (item) {
const u = pickField(r1, ['data.music', 'data.data.music', 'music', 'playUrl', 'url', 'data.url']);
if (u) fallbackUrl = u;
if (isMatch(item)) {
log(' [yx] \ud83c\udfaf \u6781\u901f\u547d\u4e2d | ' + item.song + ' - ' + item.singer);
if (fallbackUrl) return fallbackUrl;
}
}
} catch (e) { log(' [yx] \u26a0\ufe0f \u6781\u901f\u9519\u8bef: ' + e.message); }
let list = [];
try {
const r2 = await pList;
if (r2 && Array.isArray(r2.data)) list = r2.data;
else if (r2 && r2.data && r2.data.mid) list = [r2.data];
else if (r2 && Array.isArray(r2.data.list)) list = r2.data.list;
} catch (e) { log(' [yx] \u26a0\ufe0f \u5217\u8868\u9519\u8bef: ' + e.message); }
let hit = null;
if (list.length > 0) {
if (wantMid) {
for (let i = 0; i < list.length; i++) {
if (String(list[i].mid) === String(wantMid)) {
hit = list[i];
log(' [yx] \ud83c\udfaf \u5217\u8868\u547d\u4e2d MID | n=' + hit.num);
break;
}
}
}
if (!hit) {
for (let i = 0; i < list.length; i++) {
if (isMatch(list[i])) {
hit = list[i];
log(' [yx] \ud83c\udfaf \u5217\u8868\u6a21\u7cca\u547d\u4e2d | ' + hit.song + ' | n=' + hit.num);
break;
}
}
}
if (!hit) {
hit = list[0];
log(' [yx] \u26a0\ufe0f \u5f3a\u884c\u515c\u5e95\u53d6\u7b2c 1 \u9996 | ' + hit.song + ' | n=' + hit.num);
}
}
if (hit) {
try {
const targetNum = hit.num;
const r3 = await httpGet('https://a.aa.cab/qq.music', {
msg: kw, num: targetNum, n: targetNum, type: type, html: 'true'
});
const u = pickField(r3, ['data.music', 'data.data.music', 'music', 'playUrl', 'url', 'data.url']);
if (u) {
log(' [yx] \u2705 \u5217\u8868\u53d6\u94fe\u6210\u529f (num=' + targetNum + ', n=' + targetNum + ')');
return u;
}
} catch (e) { log(' [yx] \u26a0\ufe0f \u5217\u8868\u53d6\u94fe\u5931\u8d25: ' + e.message); }
}
if (fallbackUrl) {
log(' [yx] \ud83d\ude91 \u515c\u5e95\u4f7f\u7528\u6781\u901f\u5907\u7528\u94fe\u63a5');
return fallbackUrl;
}
throw new Error('\u4e91\u6c50\u5f7b\u5e95\u65e0\u6e90');
}
async function qq_zddyr(mi, q) {
const mid = idOf(mi, 'tx');
const map = { master: 'master', hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
const quality = map[q] || '320k';
const token = await xhGetTk();
const r = await httpGet('https://yy.zddyr.top/lx/api/',
{ source: 'tx', songmid: mid, quality: quality },
{ 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-\u006dusic' });
const u = pickField(r, ['url', 'data.url']);
if (!u) throw new Error('\u661f\u5c18(tx)\u65e0URL: ' + ((r && r.msg) || ''));
return u;
}
async function tx_ly(mi, q) {
const mid = idOf(mi, 'tx');
const map = { '128k': '4', '320k': '8', flac: '10', flac24bit: '16', hires: '16', atmos: '12', master: '16' };
const quality = map[q] || '8';
const url = `https://api.vkeys.cn/v2/music/tencent/geturl?mid=${mid}&quality=${quality}`;
const r = await httpGet(url);
if (!r || r.code !== 200 || !r.data || !r.data.url) {
throw new Error('\u843d\u6708\u65e0URL');
}
const qualityStr = r.data.quality || '';
if (qualityStr.indexOf('\u8bd5\u542c') >= 0) {
throw new Error('\u843d\u6708\u8fd4\u56de\u4e86\u8bd5\u542c\u7247\u6bb5');
}
return httpsToHttp(r.data.url);
}
async function wy_cy(mi, q) {
const id = idOf(mi, 'wy');
const map = {
master: 'jymaster',
jymaster: 'jymaster',
atmos: 'hires',
atmos_plus: 'lossless',
sky: 'lossless',
jyeffect: 'lossless',
hires: 'hires',
flac24bit: 'hires',
flac: 'lossless',
'320k': 'exhigh',
'128k': 'standard'
};
const r = await httpGet('https://www.cunyuapi.top/163music_play', { id: id, quality: map[q] || 'exhigh', api_token: CUNYU_TOKEN });
const u = r && r.song_file_url;
if (!isValidUrl(u)) throw new Error('\u5b58\u96e8\u65e0URL');
return httpsToHttp(u);
}
async function wy_xt(mi, q) {
const id = idOf(mi, 'wy');
if (!id || !/^\d+$/.test(id)) throw new Error('xt: \u7f3a\u5c11\u6709\u6548\u6570\u5b57 ID');
const map = {
'128k': 1,
'320k': 2,
'flac': 3,
'flac24bit': 4,
'hires': 4,
'atmos': 5,
'atmos_plus': 5,
'master': 7,
'jymaster': 7
};
const yz = map[q] || 7;
const url = `https://api.s0o1.com/API/wyy_music/?id=${id}&yz=${yz}`;
const res = await httpGet(url);
if (!res || !res.data || !res.data.url) {
throw new Error('xt \u63a5\u53e3\u672a\u8fd4\u56de URL');
}
return res.data.url.replace(/^https:\/\//i, 'http://');
}
async function wy_xtv2(mi, q) {
const id = idOf(mi, 'wy');
if (!id || !/^\d+$/.test(id)) throw new Error('xtv2: \u7f3a\u5c11\u6709\u6548\u6570\u5b57 ID');
const map = {
'128k': 'standard',
'320k': 'exhigh',
'flac': 'lossless',
'flac24bit': 'hires',
'hires': 'hires',
'atmos': 'jyeffect',
'atmos_plus': 'jyeffect',
'master': 'jymaster',
'jymaster': 'jymaster'
};
const level = map[q] || 'lossless';
const url = `https://api.s0o1.com/API/wyy_v2/?action=song&url=${id}&level=${level}&type=json`;
const res = await httpGet(url);
if (!res || res.status !== 200 || !res.data || !res.data.url) {
throw new Error('xtv2 \u63a5\u53e3\u672a\u8fd4\u56de URL');
}
return res.data.url.replace(/^https:\/\//i, 'http://');
}
async function wy_nx(mi, q) {
const id = idOf(mi, 'wy');
const map = {
master: 'jymaster',
jymaster: 'jymaster',
atmos: 'jyeffect',
atmos_plus: 'lossless',
sky: 'lossless',
jyeffect: 'lossless',
hires: 'hires',
flac24bit: 'hires',
flac: 'lossless',
'320k': 'exhigh',
'128k': 'standard'
};
const r = await httpGet('https://mcp.nianxinxz.com/share/ceshi/wy.php', { id: id, level: map[q] || 'exhigh' });
if (!r || r.code !== 200) throw new Error('\u5ff5\u5fc3\u65e0\u6570\u636e');
if (!isValidUrl(r.url)) throw new Error('\u5ff5\u5fc3\u65e0URL');
return httpsToHttp(r.url);
}
async function wy_cy2(mi, q) {
const id = idOf(mi, 'wy');
if (!id) throw new Error('\u8fdf\u8a00\u7f3aID');
const songName = (mi && (mi.title || mi.name)) || '';
const singerName = (mi && (mi.artist || mi.singer)) || '';
const msg = `${songName} ${singerName}`.trim();
if (!msg) throw new Error('\u8fdf\u8a00\u7f3a\u641c\u7d22\u8bcd');
const searchData = await httpGet('https://cyapi.top/API/netease.php', {
apikey: XINGCHEN_KEY, msg: msg, type: 'json'
});
const list = searchData && searchData.list ? searchData.list : [];
if (!list.length) throw new Error('\u8fdf\u8a00\u641c\u7d22\u65e0\u7ed3\u679c');
let targetN = 1;
let idIndex = list.findIndex(item => String(item.id) === String(id));
if (idIndex !== -1) {
targetN = idIndex + 1;
} else {
for (let i = 0; i < list.length; i++) {
if ((list[i].name || '').includes(songName) && (list[i].artists || '').includes(singerName)) {
targetN = i + 1; break;
}
}
}
const data = await httpGet('https://cyapi.top/API/netease.php', {
apikey: XINGCHEN_KEY, msg: msg, n: String(targetN), type: 'json'
});
if (!data || !isValidUrl(data.url)) {
throw new Error('\u8fdf\u8a00\u65e0URL');
}
return httpsToHttp(data.url);
}
async function wy_ht(mi, q) {
const id = idOf(mi, 'wy');
const map = {
master: 'jymaster',
jymaster: 'jymaster',
atmos: 'jyeffect',
atmos_plus: 'lossless',
sky: 'lossless',
jyeffect: 'lossless',
hires: 'hires',
flac24bit: 'hires',
flac: 'lossless',
'320k': 'exhigh',
'128k': 'standard'
};
const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'wy', rid: id, level: map[q] || 'exhigh' }, { 'User-Agent': 'Mozilla/5.0' });
const u = pickField(r, ['data.url']);
if (!u) throw new Error('\u957f\u9752\u6d77\u68e0\u65e0URL');
return u;
}
async function wy_ht2(mi, q) {
const id = idOf(mi, 'wy');
const map = {
'master': 'jymaster',
'jymaster': 'jymaster',
'atmos': 'sky',
'atmos_plus': 'lossless',
'sky': 'sky',
'jyeffect': 'jyeffect',
'hires': 'hires',
'flac24bit': 'hires',
'flac': 'lossless',
'320k': 'exhigh',
'128k': 'standard'
};
const level = map[q];
if (!level) throw new Error('\u6d77\u68e0(net)\u4e0d\u652f\u6301 ' + q);
const r = await httpGet('https://musicapi.haitangw.net/music/wy_song_kw.php',
{ type: 'json', id: id, level: level });
const u = r?.data?.url;
if (!isValidUrl(u)) throw new Error('\u6d77\u68e0(net)\u65e0URL');
return httpsToHttp(u);
}
async function wy_ht3(mi, q) {
const id = idOf(mi, 'wy');
const map = {
'master': 'jymaster',
'jymaster': 'jymaster',
'atmos': 'sky',
'atmos_plus': 'lossless',
'sky': 'sky',
'jyeffect': 'jyeffect',
'hires': 'hires',
'flac24bit': 'hires',
'flac': 'lossless',
'320k': 'exhigh',
'128k': 'standard'
};
const level = map[q];
if (!level) throw new Error('\u6d77\u68e0(cc)\u4e0d\u652f\u6301 ' + q);
const r = await httpGet('https://music.haitangw.cc/music/wy_song_kw.php',
{ type: 'json', id: id, level: level });
const u = r?.data?.url;
if (!isValidUrl(u)) throw new Error('\u6d77\u68e0(cc)\u65e0URL');
return httpsToHttp(u);
}
async function wy_hyw(mi, q) {
const id = idOf(mi, 'wy');
const r = await httpGet('http://103.79.184.97/api/music/url', { platform: 'wy', songId: id, quality: q, key: HYW_KEY }, { 'User-Agent': 'lx-\u006dusic-mobile/2.0.0', 'X-Card-Key': HYW_KEY });
const u = pickField(r, ['url', 'data.url', 'data']);
if (!u) throw new Error('HYW\u65e0URL');
return u;
}
async function wy_zddyr(mi, q) {
const id = idOf(mi, 'wy');
const map = { hires: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
const quality = map[q];
if (!quality) throw new Error('\u661f\u5c18(wy)\u4e0d\u652f\u6301 ' + q);
const token = await xhGetTk();
const r = await httpGet('https://yy.zddyr.top/lx/api/',
{ source: 'wy', songmid: id, quality: quality },
{ 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-\u006dusic' });
const u = pickField(r, ['url', 'data.url']);
if (!u) throw new Error('\u661f\u5c18(wy)\u65e0URL');
return u;
}
async function wy_qgg(mi, q) {
const id = idOf(mi, 'wy');
const map = { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires' };
const level = map[q];
if (!level) throw new Error('\u82a9\u9b3c\u9b3c\u4e0d\u652f\u6301 ' + q);
const r = await httpGet('https://api.cenguigui.cn/api/netease/music_v1.php',
{ id: id, type: 'json', level: level });
const u = pickField(r, ['data.url']);
if (!u) throw new Error('\u82a9\u9b3c\u9b3c\u65e0URL');
return u;
}
async function wy_nanorocky(mi, q) {
const id = idOf(mi, 'wy');
const map = {
'128k': '128', '320k': '320', flac: '999', flac24bit: '999',
hires: '1999', atmos: '2999', master: '9999'
};
const br = map[q] || '320';
const url = `https://metingapi.nanorocky.top/?server=netease&type=url&br=${br}&id=${id}`;
return new Promise((resolve, reject) => {
httpRequest(url, {
method: 'GET', timeout: 8000,
headers: { 'Range': 'bytes=0-10', 'User-Agent': 'Mozilla/5.0' }
}, (err, res) => {
if (err) return resolve(url);
if (res.statusCode === 200 || res.statusCode === 206) return resolve(url);
reject(new Error('nanorocky\u72b6\u6001\u7801\u5f02\u5e38: ' + res.statusCode));
});
});
}
async function wy_bugpk(mi, q) {
const id = idOf(mi, 'wy');
const map = {
master: 'jymaster',
atmos: 'sky',
hires: 'hires',
flac24bit: 'lossless',
flac: 'lossless',
'320k': 'exhigh',
'128k': 'standard'
};
const level = map[q] || 'standard';
const res = await httpRequest(`https://api.bugpk.com/api/163_music?type=json&ids=${id}&level=${level}`, {
method: 'GET',
timeout: 15000
});
if (res.body && res.body.status === 200 && res.body.url) {
return httpsToHttp(res.body.url);
}
throw new Error('BugPk\u65e0\u6709\u6548URL');
}
async function wy_gdstudio(mi, q) {
const id = idOf(mi, 'wy');
if (!id) throw new Error('gdstudio\u7f3aID');
const map = {
'128k': 128,
'320k': 320,
flac: 1411,
};
const br = map[q] || 1411;
const base = {
use_xbridge3: 'true', loader_name: 'forest', need_sec_link: '1',
sec_link_scene: 'im', theme: 'light',
types: 'url', source: 'netease', id: id
};
const API = 'https://music-api.gdstudio.xyz/api.php';
async function call(b) {
const r = await httpGet(API, Object.assign({ br: b }, base));
if (!r || !isValidUrl(r.url)) throw new Error('gdstudio\u65e0URL');
return r.url;
}
try { return await call(br); } catch (e) {
await new Promise(function (res) { setTimeout(res, 1200); });
try { return await call(br); } catch (e2) {
if (br !== 320) { try { return await call(320); } catch (e3) {} }
if (br !== 128) { try { return await call(128); } catch (e4) {} }
throw new Error('gdstudio\u5931\u8d25');
}
}
}
async function kg_ht(mi, q) {
const hash = idOf(mi, 'kg');
const map = { master: 'master', jymaster: 'jymaster', hires: 'hires', atmos: 'atmos', flac24bit: 'flac24bit', flac: 'lossless', '320k': '320k', '128k': '128k' };
const level = map[q] || '320k';
const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url',
{ source: 'kg', rid: hash, level: level },
{ 'User-Agent': 'Mozilla/5.0' });
const u = pickField(r, ['data.url']);
if (!u) throw new Error('\u957f\u9752\u6d77\u68e0\u65e0URL');
return u;
}
async function kg_zddyr(mi, q) {
const hash = idOf(mi, 'kg');
const map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
const quality = map[q] || '320k';
const token = await xhGetTk();
const r = await httpGet('https://yy.zddyr.top/lx/api/',
{ source: 'kg', mainHash: hash, quality: quality },
{ 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-\u006dusic' });
if (!r || !isValidUrl(r.url)) throw new Error('\u661f\u5c18\u65e0URL');
return httpsToHttp(r.url);
}
async function kg_hyw(mi, q) {
const hash = idOf(mi, 'kg');
const map = { master: 'master', hires: 'hires', flac24bit: 'hires', flac: 'flac', '320k': '320k', '128k': '128k' };
const quality = map[q] || '320k';
const url = 'http://103.79.184.97/api/music/url?source=kg&songId=' + encodeURIComponent(hash) + '&quality=' + encodeURIComponent(quality) + '&key=' + encodeURIComponent(HYW_KEY);
const res = await httpRequest(url, { method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': HYW_KEY }, timeout: 3000 });
const u = pickField(res.body, ['url', 'data.url']);
if (!u) throw new Error('HYW\u65e0URL');
return u;
}
async function sync_kw(mi, q) {
if (mi.source === 'kw') throw new Error('\u540c\u5e73\u53f0\u65e0\u9700\u515c\u5e95');
await new Promise(resolve => setTimeout(resolve, KW_FALLBACK_DELAY));
if (mi.__is_resolved) throw new Error('\u9759\u9ed8\u9000\u51fa');
let expectedDuration = 0;
if (mi.interval) {
if (typeof mi.interval === 'string' && mi.interval.indexOf(':') > -1) {
const parts = mi.interval.split(':');
if (parts.length === 2) expectedDuration = (parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10)) * 1000;
} else {
expectedDuration = Number(mi.interval || 0);
if (expectedDuration > 0 && expectedDuration < 10000) expectedDuration *= 1000;
}
}
const mainArtist = String(mi.artist || mi.singer || '').split(/[\/&\u3001,\uff0c]/)[0].trim();
const title = mi.title || mi.name || '';
const keywordArr = [];
if (title && mainArtist) keywordArr.push(title + ' ' + mainArtist);
if (title) keywordArr.push(title);
let list = [];
for (const keyword of keywordArr) {
const url = 'http://search.kuwo.cn/r.s?client=kt&all=' + encodeURIComponent(keyword) +
'&pn=0&rn=30&uid=794762570&ver=kwplayer_ar_9.2.2.1&vipver=1' +
'&show_copyright_off=1&newver=1&ft=music&cluster=0&strategy=2012' +
'&encoding=utf8&rformat=json&vermerge=1&mobi=1&issubtitle=1&_=' + Date.now();
try {
let res = await httpGet(url, null, { 'User-Agent': 'Mozilla/5.0' });
if (typeof res === 'string') {
let s = res.trim();
if (s.charAt(0) === '(') s = s.slice(1);
if (s.charAt(s.length - 1) === ')') s = s.slice(0, -1);
try { res = JSON.parse(s); } catch (e) { try { res = JSON.parse(s.replace(/'/g, '"')); } catch (e2) {} } } if (res && res.abslist && res.abslist.length > 0) { list = res.abslist; break; } } catch(e) {} } if (!list.length) throw new Error('\u641c\u7d22\u65e0\u7ed3\u679c'); let rid = ''; const stripHtml = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').trim(); const wT = stripHtml(mi.title || mi.name || '').toLowerCase(); const wA = stripHtml(mainArtist).toLowerCase(); const wTNoSp = wT.replace(/\s+/g, ''); const wANoSp = wA.replace(/\s+/g, ''); let exactMatch = null, durationMatch = null; let closestDurationItem = null; let minDiff = Infinity; for (const o of list) { const curRid = o.MUSICRID ? String(o.MUSICRID).replace(/^MUSIC_/, '') : (o.DC_TARGETID || o.rid || ''); if (!curRid) continue; const rTitle = stripHtml(o.SONGNAME || o.NAME || '').toLowerCase(); const rArtist = stripHtml(o.ARTIST || o.FARTIST || '').toLowerCase(); const rDuration = Number(o.DURATION || 0) * 1000; const rTitleNoSp = rTitle.replace(/\s+/g, ''); const rArtistNoSp = rArtist.replace(/\s+/g, ''); if (expectedDuration && rDuration) { const diff = Math.abs(rDuration - expectedDuration); if (diff < minDiff) { minDiff = diff; closestDurationItem = { rid: curRid, duration: rDuration }; } } let titleOk = false; if (rTitle === wT || rTitle.indexOf(wT) >= 0) { titleOk = true; } else if (rTitleNoSp === wTNoSp || rTitleNoSp.indexOf(wTNoSp) >= 0) { titleOk = true; } else if (wTNoSp.indexOf(rTitleNoSp) >= 0) { if (rTitleNoSp.length >= 2 && rTitleNoSp.length >= wTNoSp.length * 0.5) { titleOk = true; } } let artistOk = false; if (!wA || rArtist.indexOf(wA) >= 0 || wA.indexOf(rArtist) >= 0) { artistOk = true; } else if (wANoSp && (rArtistNoSp.indexOf(wANoSp) >= 0 || wANoSp.indexOf(rArtistNoSp) >= 0)) { artistOk = true; } if (titleOk && artistOk) { const item = { rid: curRid, duration: rDuration }; if (!exactMatch) exactMatch = item; if (expectedDuration && item.duration && Math.abs(item.duration - expectedDuration) < 5000) { durationMatch = item; break; } } } rid = (durationMatch || exactMatch)?.rid; const isLossless = STRICT_LEVELS.indexOf(q) >= 0; if (!rid && !isLossless) { if (closestDurationItem) { rid = closestDurationItem.rid; } else { const firstValid = list.find(o => o.MUSICRID || o.DC_TARGETID || o.rid); if (firstValid) { rid = firstValid.MUSICRID ? String(firstValid.MUSICRID).replace(/^MUSIC_/, '') : (firstValid.DC_TARGETID || firstValid.rid); } } } if (!rid) throw new Error('\u672a\u5339\u914d\u5230\u5408\u9002\u97f3\u6e90'); if (mi.__is_resolved) throw new Error('\u9759\u9ed8\u9000\u51fa'); const kwMi = Object.assign({}, mi, { rid: rid, songmid: rid, id: 'kw_' + rid }); return await kw_mobi(kwMi, q); } async function kw_mobi(mi, q) { const rid = idOf(mi, 'kw'); const map = { master: '20900kmflac', atmos_plus: '20501kmflac', atmos: '20201kmflac', hires: '2000kflac', flac24bit: '2000kflac', flac: '2000kflac', '320k': '320kmp3', '128k': '128kmp3' }; const r = await httpGet('http://nmobi.kuwo.cn/mobi.s', { f: 'web', user: 0, source: 'kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk', type: 'convert_url_with_sign', rid: rid, br: map[q] || '320kmp3' }, { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' }); const u = pickField(r, ['data.url']); if (!u) throw new Error('\u9177\u6211\u624b\u673a\u65e0URL'); return u; } async function kw_car(mi, q) { const rid = idOf(mi, 'kw'); const map = { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '2000kflac', hires: '2000kflac' }; const r = await httpGet('http://mobi.kuwo.cn/mobi.s', { f: 'web', user: 0, source: 'kwplayercar_ar_6.0.0.9_B_jiakong_vh.apk', type: 'convert_url_with_sign', br: map[q] || '320kmp3', sig: 0, rid: rid }, { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' }); const u = pickField(r, ['data.url']); if (!u) throw new Error('\u9177\u6211\u8f66\u673a\u65e0URL'); return u; } async function kw_zx(mi, q) { const rid = idOf(mi, 'kw'); const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' }; const level = map[q]; if (!level) throw new Error('\u9177\u6211\u4e13\u7ebf\u4e0d\u652f\u6301 ' + q); return 'http://175.27.166.236:8928/kwstream?id=' + encodeURIComponent(rid) + '&level=' + encodeURIComponent(level) + '&stream=1'; } async function kw_ht(mi, q) { const rid = idOf(mi, 'kw'); const map = { master: 'master', atmos_plus: 'atmos_plus', atmos: 'atmos' }; const level = map[q]; if (!level) throw new Error('\u957f\u9752\u6d77\u68e0(kw)\u4e0d\u652f\u6301 ' + q); const r = await httpPost('https://musicserver.haitangw.cc/v1/music/resolve-url', { source: 'kw', rid: rid, level: level }, { 'User-Agent': 'Mozilla/5.0' }); const u = pickField(r, ['data.url']); if (!u) throw new Error('\u957f\u9752\u6d77\u68e0(kw)\u65e0URL'); return u; } async function mg_wen(mi, q) { const map = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'SQ', hires: 'SQ', master: 'SQ', atmos: 'SQ', atmos_plus: 'SQ' }; const quality = map[q] || 'HQ'; const realId = await miguInternalId(mi); const r = await httpGet('http://101.200.224.166/musicfree/index.php', { key: MIGU_KEY, action: 'musicSource', id: realId, quality: quality }); if (!r || !isValidUrl(r.url)) throw new Error('\u6e29\u90e8\u7f72\u65e0URL'); return httpsToHttp(r.url); } async function mg_sy(mi, q) { const rawTitle = (mi && (mi.title || mi.name)) || ''; const rawArtist = (mi && (mi.artist || mi.singer)) || ''; const title = String(rawTitle) .replace(/[\uff08(][^\uff09)]*[\uff09)]/g, '') .replace(/[-\u2014]\s*/g, ' ') .replace(/\s+/g, ' ') .trim(); const kw = [title, rawArtist].filter(Boolean).join(' ').trim(); const map = { '128k': 'PQ', '320k': 'HQ', flac: 'SQ', flac24bit: 'ZQ24', hires: 'ZQ24', master: 'ZQ32', atmos: 'ZQ24', atmos_plus: 'ZQ32', }; const br = map[q] || 'HQ'; if (!kw) throw new Error('\u661f\u5c18\u6eaf\u97f3\u7f3a\u5173\u952e\u8bcd(' + br + ')'); const r = await httpGet('https://oiapi.net/api/MiGu_Music', { msg: kw, br: br, n: 1 }); if (!r || r.code !== 1 || !r.data || !r.data.url) { throw new Error('\u661f\u5c18\u6eaf\u97f3\u65e0URL(' + br + ') code=' + (r && r.code) + ' kw="' + kw + '"'); } return r.data.url; } async function mg_zddyr(mi, q) { const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' }; const quality = map[q] || '320k'; const realId = await miguInternalId(mi); const token = await xhGetTk(); const name = (mi && (mi.title || mi.name)) || ''; const singer = (mi && (mi.artist || mi.singer)) || ''; const url = 'https://yy.zddyr.top/lx/api/?source=migu' + '&name=' + encodeURIComponent(name) + '&singer=' + encodeURIComponent(singer) + '&songmid=' + encodeURIComponent(realId) + '&quality=' + encodeURIComponent(quality); const r = await httpGet(url, null, { 'X-Token': token, 'X-Client': 'XingChenMusicSource/v3.2.17 (Android)', 'User-Agent': 'lx-\u006dusic', }); if (!r || !isValidUrl(r.url)) throw new Error('\u661f\u5c18\u65e0URL'); return httpsToHttp(r.url); } async function mg_zddyr2(mi, q) { const map = { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac', hires: 'flac' }; const quality = map[q] || '320k'; const realId = await miguInternalId(mi); const url = 'https://yy.zddyr.top/lx/api/?source=migu' + '&songmid=' + encodeURIComponent(realId) + '&quality=' + encodeURIComponent(quality); const r = await httpGet(url); if (!r || !isValidUrl(r.url)) throw new Error('\u661f\u5c182\u65e0URL'); return httpsToHttp(r.url); } async function serialTry(candidates, mi, q, platform, action, totalTimeoutMs) { if (candidates.length === 0) throw new Error('\u65e0\u5019\u9009\u6e90'); const startTs = Date.now(); const isLossless = STRICT_LEVELS.indexOf(q) >= 0; const expSize = isLossless ? expectedSize(mi, q) : 0; return new Promise(function (resolve, reject) { let done = false; let activeCount = 0; let firedCount = 0; const totalCount = candidates.length; const errors = []; const timers = []; timers.push(setTimeout(function () { if (done) return; done = true; clearTimers(); reject(new Error(platform + (action === 'download' ? '\u4e25\u683c\u6a21\u5f0f' : '\u64ad\u653e') + '\u5168\u90e8\u5931\u8d25: ' + errors.join(' | '))); }, totalTimeoutMs)); function clearTimers() { for (let i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers.length = 0; } function recordFail(cand, reason) { if (done) return; errors.push(cand.sid + ':' + reason); recFail(action, scoreKey(cand.sid, q)); } function checkAllFailed() { if (!done && firedCount === totalCount && activeCount === 0) { done = true; clearTimers(); reject(new Error(platform + (action === 'download' ? '\u4e25\u683c\u6a21\u5f0f' : '\u64ad\u653e') + '\u5168\u90e8\u5931\u8d25: ' + errors.join(' | '))); } } function fireAll() { if (done) return; for (let i = 0; i < candidates.length; i++) { const cand = candidates[i]; timers.push(setTimeout(function () { if (done) { firedCount++; checkAllFailed(); return; } firedCount++; activeCount++; handleCandidate(cand).finally(() => { activeCount--; checkAllFailed(); }); }, i * SOURCE_STEP_GAP)); } } async function handleCandidate(cand) { const elapsed = Date.now() - startTs; const left = totalTimeoutMs - elapsed; if (left <= 800) { recordFail(cand, '\u603b\u8d85\u65f6'); return; } const perTimeout = left; if (!done) log(' \ud83d\udd04 [' + cand.sid + '] \u5c1d\u8bd5 | ' + q + ' | \u5269\u4f59\u603b\u8d85\u65f6 ' + perTimeout + 'ms'); const t0 = Date.now(); let url; try { url = await Promise.race([ cand.fn(mi, q), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('\u603b\u8d85\u65f6')); }, perTimeout); }), ]); } catch (e) { if (done) return; recordFail(cand, e.message); log(' \u274c [' + cand.sid + '] \u5931\u8d25 | ' + e.message); return; } if (done) return; if (!isValidUrl(url)) { recordFail(cand, '\u65e0\u6548URL'); log(' \u274c [' + cand.sid + '] \u65e0\u6548URL'); return; } let isMiguFixed = false; if (platform === 'mg' && ENABLE_MIGU_MAGIC) { const rules = MIGU_REVERSE_RULES[q] || []; if (rules.length > 0) { let decoded = decodeURIComponent(url); for (let i = 0; i < rules.length; i++) { const rule = rules[i]; if (rule.re.test(decoded)) { decoded = decoded.replace(rule.re, rule.to); decoded = decoded.replace(/\.(mp3|m4a|flac|wav)(?=\?|$)/i, rule.ext); url = encodeURI(decoded); isMiguFixed = true; log(` \ud83d\udd04 [${cand.sid}] \u53cd\u63a8\u547d\u4e2d: ${q}`); break; } } } } if (STRICT_HOST && !hostOk(url, platform)) { recordFail(cand, '\u4e32\u53f0'); log(' \u274c [' + cand.sid + '] \u4e32\u53f0 | ' + url.slice(0, 80)); return; } if (STRICT_SUFFIX && !suffixOk(url, q)) { recordFail(cand, '\u683c\u5f0f\u4e0d\u7b26'); let suffix = 'unknown'; const lowUrl = url.toLowerCase(); if (lowUrl.includes('.mflac')) suffix = 'mflac'; else if (lowUrl.includes('mgg')) suffix = 'mgg'; else if (lowUrl.includes('.mp3')) suffix = 'mp3'; else if (lowUrl.includes('.m4a')) suffix = 'm4a'; else if (lowUrl.includes('m800')) suffix = 'm800'; else { const match = lowUrl.match(/\.([a-z0-9]+)(?:\?|$)/); if (match) suffix = match[1]; } log(' \ud83d\udeab [' + cand.sid + '] \u683c\u5f0f\u4e0d\u7b26 ' + q + ' \u2192 ' + suffix); return; } const trialFeature = isTrialUrl(url); if (trialFeature) { recordFail(cand, trialFeature); log(' \ud83d\udeab [' + cand.sid + '] \u62e6\u622a: ' + trialFeature + ' \u2192 ' + url.slice(0, 80)); return; } if (ENABLE_SIZE_CHECK && isLossless) { let finalProbe = await probeUrl(url); if (finalProbe.size === 0) { recordFail(cand, '\u6d4b\u4e0d\u51fa\u4f53\u79ef'); if (LOG_SIZE_CHECK) log(' \ud83d\udcc9 [' + cand.sid + '] \u6d4b\u4e0d\u51fa\u4f53\u79ef \u5224\u5b9a\u4e3a\u5047\u8d27/\u5916\u94fe \u76f4\u63a5\u8e22\u6389'); return; } if (expSize > 0) { const actualMB = finalProbe.size / 1048576; const expMB = expSize / 1048576; const minRule1 = Math.max(0, expMB - 5); const maxRule1 = expMB + 5; const baseTen = Math.floor(expMB / 10) * 10; const minRule2 = baseTen === 0 ? 0 : baseTen; const maxRule2 = baseTen + 10; const minMB = Math.min(minRule1, minRule2); const maxMB = Math.max(maxRule1, maxRule2); if (actualMB < minMB || actualMB > maxMB) { recordFail(cand, '\u4f53\u79ef\u4e0d\u7b26'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u4f53\u79ef\u5f02\u5e38 | \u5b9e\u9645: ' + actualMB.toFixed(1) + 'MB | \u9884\u671f: ' + expMB.toFixed(1) + 'MB | \u5408\u6cd5\u533a\u95f4: ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB | \u76f4\u63a5\u8e22\u6389'); return; } else { if (LOG_SIZE_CHECK) log(' \ud83c\udfaf [' + cand.sid + '] \u4f53\u79ef\u901a\u8fc7 | \u5b9e\u9645: ' + actualMB.toFixed(1) + 'MB | \u843d\u5728 ' + minMB.toFixed(1) + '~' + maxMB.toFixed(1) + 'MB'); } } else { const actualMB = finalProbe.size / 1048576; const lowUrl = url.toLowerCase(); let isInvalid = false; if (q === 'atmos' || q === 'atmos_plus') { if (lowUrl.includes('.mp3')) { recordFail(cand, '\u5047\u5168\u666f\u58f0(MP3)'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u4f53\u79ef\u6821\u9a8c\u5931\u8d25: \u8bf7\u6c42\u5168\u666f\u58f0\u5374\u8fd4\u56de\u4e86 MP3'); isInvalid = true; } else if (actualMB < 5) { recordFail(cand, '\u4f53\u79ef\u8fc7\u5c0f(\u76f2\u6d4b)'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u672a\u77e5\u9884\u671f\u4f53\u79ef \u4f46\u5b9e\u9645\u53ea\u6709 ' + actualMB.toFixed(1) + 'MB \u76f4\u63a5\u8e22\u6389'); isInvalid = true; } else if (actualMB > 250) { recordFail(cand, '\u4f53\u79ef\u8fc7\u5927(\u76f2\u6d4b)'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u672a\u77e5\u9884\u671f\u4f53\u79ef \u4f46\u5b9e\u9645\u9ad8\u8fbe ' + actualMB.toFixed(1) + 'MB \u76f4\u63a5\u8e22\u6389'); isInvalid = true; } } else { if (lowUrl.includes('.mp3') || lowUrl.includes('.m4a')) { recordFail(cand, '\u5047\u65e0\u635f(MP3/M4A)'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u4f53\u79ef\u6821\u9a8c\u5931\u8d25: \u8bf7\u6c42\u65e0\u635f\u5374\u8fd4\u56de\u4e86 MP3/M4A'); isInvalid = true; } else if (actualMB < 10) { recordFail(cand, '\u4f53\u79ef\u8fc7\u5c0f(\u76f2\u6d4b)'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u672a\u77e5\u9884\u671f\u4f53\u79ef \u4f46\u5b9e\u9645\u53ea\u6709 ' + actualMB.toFixed(1) + 'MB \u76f4\u63a5\u8e22\u6389'); isInvalid = true; } else if (actualMB > 600) { recordFail(cand, '\u4f53\u79ef\u8fc7\u5927(\u76f2\u6d4b)'); if (LOG_SIZE_CHECK) log(' \ud83d\udeab [' + cand.sid + '] \u672a\u77e5\u9884\u671f\u4f53\u79ef \u4f46\u5b9e\u9645\u9ad8\u8fbe ' + actualMB.toFixed(1) + 'MB \u76f4\u63a5\u8e22\u6389'); isInvalid = true; } } if (isInvalid) return; if (LOG_SIZE_CHECK) log(' \ud83c\udfaf [' + cand.sid + '] \u76f2\u6d4b\u901a\u8fc7 | \u5b9e\u9645: ' + actualMB.toFixed(1) + 'MB (\u672a\u77e5\u9884\u671f)'); } } if (done) return; const ms = Date.now() - t0; recOk(action, scoreKey(cand.sid, q), ms); log(' \u2705 [' + cand.sid + '] \u6210\u529f | ' + q + ' | ' + ms + 'ms | ' + url.slice(0, 120)); sidMap.set(String(url), cand.sid); done = true; mi.__is_resolved = true; clearTimers(); resolve(url); } fireAll(); }); } async function txGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { tx_cy: qq_cy, tx_xhs: qq_xhs, tx_hyw: qq_hyw, tx_tang: qq_tang, tx_ht: qq_ht, tx_nki: qq_nki, tx_yx: qq_yx, tx_zddyr: qq_zddyr, tx_ly: tx_ly, tx_ikun: tx_ikun, tx_ikun2: tx_ikun2, tx_anime: tx_anime, sync_kw: sync_kw }; xcCandidates('tx', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.tx[q] || DOWNLOAD_ORDER.tx.flac || []).slice() : PLAY_ORDER.tx.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('tx', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.tx) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'tx', action, timeout); } async function wyGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { wy_cy: wy_cy, wy_cy2: wy_cy2, wy_ikun: wy_ikun, wy_ikun_key: wy_ikun_key, wy_nx: wy_nx, wy_ht: wy_ht, wy_ht2: wy_ht2, wy_ht3: wy_ht3, wy_hyw: wy_hyw, wy_zddyr: wy_zddyr, wy_qgg: wy_qgg, wy_nanorocky: wy_nanorocky, wy_bugpk: wy_bugpk, wy_xt: wy_xt, wy_xtv2: wy_xtv2, wy_ikun2: wy_ikun2, wy_gdstudio: wy_gdstudio, wy_anime: wy_anime, sync_kw: sync_kw }; xcCandidates('wy', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.wy[q] || DOWNLOAD_ORDER.wy.flac || []).slice() : PLAY_ORDER.wy.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('wy', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.wy) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) { if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); } const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'wy', action, timeout); } async function kgGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { kg_ht: kg_ht, kg_zddyr: kg_zddyr, kg_hyw: kg_hyw, kg_ikun: kg_ikun, kg_ikun2: kg_ikun2, kg_anime: kg_anime, sync_kw: sync_kw }; xcCandidates('kg', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.kg[q] || DOWNLOAD_ORDER.kg.flac || []).slice() : PLAY_ORDER.kg.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('kg', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.kg) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'kg', action, timeout); } async function kwGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { kw_mobi: kw_mobi, kw_car: kw_car, kw_zx: kw_zx, kw_ht: kw_ht, kw_ikun: kw_ikun, kw_ikun2: kw_ikun2, kw_anime: kw_anime }; xcCandidates('kw', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.kw[q] || DOWNLOAD_ORDER.kw.flac || []).slice() : PLAY_ORDER.kw.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('kw', q, _own).map(function (c) { return c.sid; })); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'kw', action, timeout); } async function mgGetUrl(mi, quality) { const isStrict = STRICT_LEVELS.indexOf(quality) >= 0; const q = isStrict ? quality : PLAY_LEVEL; const action = isStrict ? 'download' : 'play'; const FN_MAP = { mg_sy: mg_sy, mg_wen: mg_wen, mg_zddyr: mg_zddyr, mg_zddyr2: mg_zddyr2, sync_kw: sync_kw }; xcCandidates('mg', q).forEach(function (_c) { FN_MAP[_c.sid] = _c.fn; }); let list = isStrict ? (DOWNLOAD_ORDER.mg[q] || DOWNLOAD_ORDER.mg.flac || []).slice() : PLAY_ORDER.mg.slice(); list = sortByScore(action, list, q); var _own = {}; for (var _i = 0; _i < list.length; _i++) _own[list[_i]] = 1; list = list.concat(xcCandidates('mg', q, _own).map(function (c) { return c.sid; })); if (KW_FALLBACK.mg) list.push('sync_kw'); const candidates = []; for (let i = 0; i < list.length; i++) if (FN_MAP[list[i]]) candidates.push({ sid: list[i], fn: FN_MAP[list[i]] }); const timeout = isStrict ? DOWNLOAD_TOTAL_TIMEOUT : PLAY_TOTAL_TIMEOUT; return await serialTry(candidates, mi, q, 'mg', action, timeout); } const SOURCE_GETTERS = { tx: txGetUrl, wy: wyGetUrl, kg: kgGetUrl, kw: kwGetUrl, mg: mgGetUrl, }; async function fetchUrlBySource(source, mi, quality) { const getter = SOURCE_GETTERS[source]; if (!getter) throw new Error('\u672a\u77e5\u97f3\u6e90: ' + source); return await getter(mi, quality); } function cleanupCache() { const now = Date.now(); if (urlCache.size > CACHE_MAX) { const keys = Array.from(urlCache.keys()); for (let i = 0; i < keys.length && urlCache.size > CACHE_MAX; i++) { const v = urlCache.get(keys[i]); if (!v || (v.expire || 0) < now) urlCache.delete(keys[i]); } } const ks = Array.from(noSourceMap.keys()); for (let i = 0; i < ks.length; i++) { const v = noSourceMap.get(ks[i]); if (v && v.expire && v.expire < now) noSourceMap.delete(ks[i]); } } const XC_CONFIG = { kw: { name: '\u9177\u6211\u97f3\u4e50', apis: [ { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['hash', 'rid', 'songId', 'songmid', 'id'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'kw', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { atmos: 'atmos', atmos_plus: 'atmos_plus', master: 'master' } }, { api: 'http://nmobi.kuwo.cn/mobi.s?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid={id}&br={quality}', idField: ['rid', 'hash', 'songId', 'id', 'songmid'], urlField: ['data.url'], quality: { '128k': '128kmp3', '320k': '320kmp3', flac: '2000kflac', flac24bit: '4000kflac', hires: '4000kflac', atmos: '20201kmflac', atmos_plus: '20501kmflac', master: '20900kmflac' }, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' } } ] }, kg: { name: '\u9177\u72d7\u97f3\u4e50', apis: [ { api: 'http://103.79.184.97/api/music/url?source=kg&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG', idField: ['hash', 'songmid', 'id', 'rid'], headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' }, urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac' } }, { api: 'https://yy.zddyr.top/lx/api/?source=kg&quality={quality}&mainHash={id}', idField: ['hash', 'songmid', 'id', 'rid'], urlField: ['url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['hash', 'songmid', 'id', 'rid'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'kg', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', hires: 'hires', atmos: 'atmos', master: 'clear' } } ] }, tx: { name: 'QQ\u97f3\u4e50', apis: [ { api: 'http://103.79.184.97/api/music/url?source=tx&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG', idField: ['songmid', 'id', 'hash'], headers: { 'User-Agent': 'Mozilla/5.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' }, urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit' } }, { api: 'https://yy.zddyr.top/lx/api/?source=tx&songmid={id}&quality={quality}', idField: ['songmid', 'id', 'hash'], urlField: ['url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://tang.api.s01s.cn/music_open_api.php?mid={id}', idField: ['songmid', 'id', 'hash'], urlField: ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq'], quality: { '128k': 'song_play_url_standard', '320k': 'song_play_url_hq', flac: 'song_play_url_sq', flac24bit: 'song_play_url_pq', atmos: 'song_play_url_pq' }, after: (data) => { if (!data) throw new Error('tang \u65e0\u54cd\u5e94'); const fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url', 'song_play_url_fq']; for (const f of fields) { if (typeof data[f] === 'string' && data[f].trim()) return data[f].trim(); } throw new Error('tang \u65e0\u94fe\u63a5'); } }, { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['songmid', 'id', 'hash'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'tx', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: '1999', atmos_plus: '2999', master: 'jymaster' } }, { api: 'https://a.aa.cab/qq.music?msg={keyword}&n=1&type={quality}', idField: ['songmid', 'id', 'hash'], urlField: ['data.music', 'playUrl', 'url', 'data.url'], quality: { '128k': '0', '320k': '1', flac: '4', master: '5' } } ] }, wy: { name: '\u7f51\u6613\u4e91\u97f3\u4e50', apis: [ { api: 'https://c.wwwweb.top/music/url', idField: ['hash', 'songmid'], urlField: ['url'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-desktop/2.10.1' }, body: { source: 'wy', musicId: '{id}', quality: '{quality}' }, quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires', atmos: 'atmos', master: 'master' }, after: (data) => { if (data && data.code === 200 && data.url) return data.url; throw new Error((data && data.message) || '\u65e0\u6570\u636e'); } }, { api: 'https://musicserver.haitangw.cc/v1/music/resolve-url', idField: ['songmid', 'id', 'hash'], method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' }, body: { source: 'wy', rid: '{id}', level: '{quality}' }, urlField: ['data.url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', atmos: 'jyeffect', master: 'jymaster' } }, { api: 'https://yy.zddyr.top/lx/api/?source=wy&songmid={id}&quality={quality}', idField: ['hash', 'songmid', 'id'], urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}', idField: ['hash', 'songmid', 'id'], urlField: ['url'], quality: { '128k': 'standard', '320k': 'exhigh', flac: 'lossless', flac24bit: 'hires', hires: 'hires', master: 'jymaster', atmos: 'jyeffect' }, after: (data) => { if (data && data.code === 200 && data.url) return data.url; throw new Error((data && data.message) || 'mcp \u65e0\u6570\u636e'); } }, { api: 'http://103.79.184.97/api/music/url?platform=wy&songId={id}&quality={quality}&key=6C1F-53W0-GRKI-EVFG', idField: ['songmid', 'songId', 'id', 'hash'], urlField: ['url', 'data.url', 'data'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'flac24bit', hires: 'hires' }, headers: { 'User-Agent': 'lx-\u006dusic-mobile/2.0.0', 'X-Card-Key': '6C1F-53W0-GRKI-EVFG' } } ] }, mg: { name: '\u54aa\u5495\u97f3\u4e50', apis: [ { api: 'https://yy.zddyr.top/lx/api/?source=migu&songmid={id}&quality={quality}', idField: ['songmid', 'id', 'hash'], urlField: ['url', 'data.url'], quality: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' } }, { api: 'https://oiapi.net/api/MiGu_Music?msg={keyword}&br={quality}&n=1', idField: ['songmid', 'id', 'hash'], urlField: ['data.url', 'url'], quality: { '128k': 'LQ', '320k': 'HQ', flac: 'SQ', hires: 'SQ' } } ] } }; const XC_CHAIN = { master: ['master', 'atmos_plus', 'atmos'], jymaster: ['master', 'atmos_plus', 'atmos', 'jymaster'], atmos_plus: ['atmos_plus', 'atmos'], atmos: ['atmos'], sky: ['atmos_plus', 'atmos'], jyeffect: ['atmos'], hires: ['hires', 'flac24bit', 'flac'], flac24bit: ['flac24bit', 'flac'], flac: ['flac'], '320k': ['320k'], '128k': ['128k'] }; const xcSubst = (val, map) => typeof val === 'string' ? val.replace(/\{(id|quality|keyword)\}/g, (_, k) => map[k] ?? '') : Array.isArray(val) ? val.map(v => xcSubst(v, map)) : (val && typeof val === 'object') ? Object.fromEntries(Object.entries(val).map(([k, v]) => [k, xcSubst(v, map)])) : val; const xcHas = (api, name) => [api.api, api.body, api.headers].some(v => v && JSON.stringify(v).includes('{' + name + '}')); function xcMakeFn(platform, api, levelMap) { return async function xcApi(mi, q) { const level = levelMap[q]; if (!level) throw new Error('\u4e0d\u652f\u6301 ' + q); const needId = xcHas(api, 'id'); const needKw = xcHas(api, 'keyword'); const id = needId ? idOf(mi, platform) : ''; if (needId && !id) throw new Error('\u7f3a\u5c11ID'); const kw = needKw ? encodeURIComponent(mi.name || mi.title || mi.songname || '') : ''; if (needKw && !kw) throw new Error('\u7f3a\u5c11\u6b4c\u66f2\u540d'); const map = { id: id, keyword: kw, quality: api.quality[level] }; const url = xcSubst(api.api, map); const headers = api.headers ? xcSubst(api.headers, map) : { 'User-Agent': 'Mozilla/5.0' }; let data; if ((api.method || 'GET') === 'POST') { data = await httpPost(url, api.body ? xcSubst(api.body, map) : {}, headers); } else { data = await httpGet(url, null, headers); } let out = null; if (typeof api.after === 'function') { const parsed = api.after(data); out = typeof parsed === 'string' ? parsed : pickField(parsed, api.urlField || ['url']); } else { out = pickField(data, api.urlField || ['url', 'data.url']); } if (!out) throw new Error('\u65e0URL'); return httpsToHttp(out); }; } const XC_SOURCES = (function compile() { const out = {}; Object.keys(XC_CONFIG).forEach(function (p) { const byLevel = {}; XC_CONFIG[p].apis.forEach(function (api, i) { const sid = 'std_' + p + '_' + (api.method === 'POST' ? 'p' : 'g') + i; const declared = Object.keys(api.quality || {}); const levelMap = {}; Object.keys(XC_CHAIN).forEach(function (want) { for (let i = 0; i < XC_CHAIN[want].length; i++) { const lv = XC_CHAIN[want][i]; if (declared.indexOf(lv) >= 0) { levelMap[want] = lv; break; } } }); if (!Object.keys(levelMap).length) return; const fn = xcMakeFn(p, api, levelMap); Object.keys(levelMap).forEach(function (lv) { (byLevel[lv] = byLevel[lv] || []).push({ sid: sid, fn: fn }); }); }); out[p] = byLevel; }); return out; })(); function xcCandidates(platform, q, existingSids) { const arr = (XC_SOURCES[platform] || {})[q] || []; const seen = {}, list = []; for (let i = 0; i < arr.length; i++) { if (seen[arr[i].sid]) continue; if (existingSids && existingSids[arr[i].sid]) continue; seen[arr[i].sid] = 1; list.push(arr[i]); } return list; } function syncQualityTable() { const ORDER = ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster', 'sky', 'jyeffect']; Object.keys(XC_SOURCES).forEach(function (p) { if (!sourceConfig[p]) return; const set = {}; sourceConfig[p].qualitys.forEach(function (q) { set[q] = 1; }); Object.keys(XC_SOURCES[p]).forEach(function (lv) { if ((XC_SOURCES[p][lv] || []).length) set[lv] = 1; }); sourceConfig[p].qualitys = ORDER.filter(function (q) { return set[q]; }); }); } const sourceConfig = { tx: { name: 'QQ\u97f3\u4e50', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jyeffect', 'sky', 'jymaster'] }, wy: { name: '\u7f51\u6613\u4e91', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master', 'jymaster', 'sky', 'jyeffect'] }, kg: { name: '\u9177\u72d7', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'master', 'jymaster', 'sky'] }, kw: { name: '\u9177\u6211', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'] }, mg: { name: '\u54aa\u5495', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k', 'flac', 'flac24bit', 'hires', 'atmos', 'atmos_plus', 'master'] }, }; syncQualityTable(); const handleGetMusicUrl = async (source, musicInfo, quality) => { const songId = musicInfo.hash ?? musicInfo.songmid ?? musicInfo.id; if (!songId) throw new Error('\u65e0\u6cd5\u83b7\u53d6\u6b4c\u66f2ID'); const title = musicInfo.title || musicInfo.name || '\u672a\u77e5\u6b4c\u66f2'; const singer = musicInfo.artist || musicInfo.singer || '\u672a\u77e5\u6b4c\u624b'; const t0 = Date.now(); const supported = sourceConfig[source] ? sourceConfig[source].qualitys : ['128k']; const targetQuality = supported.indexOf(quality) >= 0 ? quality : (supported[supported.length - 1] || '128k'); const hostSize = expectedSize(musicInfo, targetQuality); const expLog = hostSize > 0 ? (hostSize / 1048576).toFixed(2) + 'mb' : '\u672a\u77e5'; log('--- \u5f00\u59cb | ' + source + ' | ' + targetQuality + ' | ' + title + ' - ' + singer + ' | id=' + songId + ' | ' + expLog); try { const pack = await getOrFetchUrl(source, musicInfo, targetQuality); const url = pack._url; const fromCache = pack._fromCache; const cost = Date.now() - t0; const sid = sidMap.get(String(url)) || (fromCache ? '\u7f13\u5b58' : '\u672a\u77e5'); log('--- \u7ed3\u675f | ' + (fromCache ? '\u547d\u4e2d\u7f13\u5b58' : '\u6210\u529f') + ' | ' + cost + 'ms | \u6700\u7ec8\u4f7f\u7528\u6e90: ' + sid + (fromCache ? ' | ' + String(url) : '')); return url; } catch (e) { log('--- \u7ed3\u675f | \u5931\u8d25 | ' + (Date.now() - t0) + 'ms | ' + (e && e.message ? e.message : String(e)).slice(0, 160)); throw e; } }; on(EVENT_NAMES.request, function (payload) { const action = payload.action, source = payload.source, info = payload.info; if (action !== 'musicUrl') return Promise.reject(new Error('action not support')); if (!info || !info.musicInfo) return Promise.reject(new Error('\u8bf7\u6c42\u53c2\u6570\u4e0d\u5b8c\u6574'));
cleanupCache();
const q = info.type || PLAY_LEVEL;
return handleGetMusicUrl(source, info.musicInfo, q);
});
send(EVENT_NAMES.inited, {
openDevTools: false,
sources: sourceConfig,
});

  } catch (e) {
    try { console.log("[merged] \u5b50\u6e90\u52a0\u8f7d\u5931\u8d25: xingchen - " + (e && e.message)); } catch (_) {}
  } finally {
    globalThis.lx = __saved;
  }
  if (__collected.handler && __collected.sources && Object.keys(__collected.sources).length) {
    __loaded.push({ key: "xingchen", name: "\u661f\u5c18\u97f3\u4e50\u6e90", handler: __collected.handler, sources: __collected.sources });
    try { console.log("[merged] \u5b50\u6e90\u5c31\u7eea: xingchen [" + Object.keys(__collected.sources).join(",") + "]"); } catch (_) {}
  }
})();

var __platformSubs = {};
for (var __i = 0; __i < __loaded.length; __i++) {
  var __s = __loaded[__i];
  var __ps = Object.keys(__s.sources);
  for (var __j = 0; __j < __ps.length; __j++) {
    var __p = __ps[__j];
    var __meta = __s.sources[__p] || {};
    if (__ALLOW.indexOf(__p) < 0) continue;
    
    if (__meta.actions && __meta.actions.indexOf('musicUrl') < 0) continue;
    if (!__platformSubs[__p]) __platformSubs[__p] = [];
    __platformSubs[__p].push(__s);
  }
}

function __mergeSources() {
  var merged = {};
  for (var __i = 0; __i < __loaded.length; __i++) {
    var __s = __loaded[__i];
    var __entries = Object.entries(__s.sources);
    for (var __j = 0; __j < __entries.length; __j++) {
      var __p = __entries[__j][0];
      var __meta = __entries[__j][1] || {};
      if (__ALLOW.indexOf(__p) < 0) continue;
      if (__meta.actions && __meta.actions.indexOf('musicUrl') < 0) continue;
      if (!merged[__p]) merged[__p] = { name: __meta.name || __p, type: 'music', actions: ['musicUrl'], qualitys: [] };
      var __qs = __meta.qualitys || [];
      for (var __k = 0; __k < __qs.length; __k++) {
        if (merged[__p].qualitys.indexOf(__qs[__k]) < 0) merged[__p].qualitys.push(__qs[__k]);
      }
    }
  }
  return merged;
}

function __probe(__url) {
  return new Promise(function (resolve) {
    var __done = false;
    var __t = setTimeout(function () { if (!__done) { __done = true; resolve(false); } }, 6000);
    try {
      __realLx.request(__url, { method: 'GET', headers: { Range: 'bytes=0-2047', 'User-Agent': 'Mozilla/5.0' }, timeout: 6000 }, function (__err, __resp) {
        if (__done) return;
        __done = true;
        clearTimeout(__t);
        if (__err || !__resp) return resolve(false);
        var __sc = __resp.statusCode || 0;
        if (__sc !== 200 && __sc !== 206) return resolve(false);
        var __h = __resp.headers || {};
        var __ct = String(__h['content-type'] || __h['Content-Type'] || '').toLowerCase();
        if (__ct && (__ct.indexOf('text/html') >= 0 || __ct.indexOf('application/json') >= 0 || __ct.indexOf('text/plain') >= 0)) return resolve(false);
        resolve(true);
      });
    } catch (e) { if (!__done) { __done = true; clearTimeout(__t); resolve(false); } }
  });
}

function __normalizeResult(__r) {
  if (typeof __r === 'string' && __r) return __r;
  if (__r && typeof __r === 'object' && typeof __r.url === 'string' && __r.url) return __r;
  return null;
}

function __handleRequest(__req) {
  var __action = __req && __req.action;
  var __source = __req && __req.source;
  var __info = __req && __req.info;
  if (__action !== 'musicUrl') return Promise.reject(new Error('action not support'));
  var __subs = __platformSubs[__source] || [];
  if (!__subs.length) return Promise.reject(new Error('\u5408\u5e76\u6e90\u4e0d\u652f\u6301\u7684\u97f3\u6e90: ' + __source));
  return new Promise(function (resolve, reject) {
    var __settled = false;
    var __failures = 0;
    var __errors = [];
    var __timer = setTimeout(function () {
      if (!__settled) { __settled = true; reject(new Error('\u5408\u5e76\u53d6\u94fe\u8d85\u65f6(25s)')); }
    }, 25000);
    for (var __i = 0; __i < __subs.length; __i++) {
      (function (__s) {
        Promise.resolve()
          .then(function () { return __s.handler({ action: __action, source: __source, info: __info }); })
          .then(function (__r) {
            var __ok = __normalizeResult(__r);
            if (!__ok) throw new Error('empty result');
            var __u = typeof __ok === 'string' ? __ok : __ok.url;
            return __probe(__u).then(function (__good) {
              if (!__good) throw new Error('probe failed: ' + String(__u).slice(0, 90));
              if (!__settled) {
                __settled = true;
                clearTimeout(__timer);
                try { console.log('[merged] ' + __source + ' \u547d\u4e2d\u5b50\u6e90: ' + __s.key); } catch (_) {}
                resolve(__ok);
              }
            });
          })
          .catch(function (__e) {
            __failures++;
            __errors.push(__s.key + ':' + (__e && __e.message ? __e.message : 'fail'));
            if (__failures >= __subs.length && !__settled) {
              __settled = true;
              clearTimeout(__timer);
              reject(new Error('\u5408\u5e76\u53d6\u94fe\u5931\u8d25: ' + __source + ' \u5168\u90e8 ' + __subs.length + ' \u4e2a\u5b50\u6e90\u5747\u5931\u8d25 [' + __errors.join(' | ') + ']'));
            }
          });
      })(__subs[__i]);
    }
  });
}
__realLx.on(__EVENT.request, __handleRequest);

__realLx.send(__EVENT.inited, {
  status: true,
  openDevTools: false,
  sources: __mergeSources(),
});
