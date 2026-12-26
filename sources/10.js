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
