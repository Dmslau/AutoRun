import vm from 'node:vm'
import nodeCrypto from 'node:crypto'
import nodeZlib from 'node:zlib'
import { Buffer } from 'node:buffer'
import { pickRequire } from './modules.mjs'

// 沙箱里的脚本经常有没被 await 的 Promise，一拒绝就会把整个进程打崩。
// 这里是测试工具，统一兜住，具体原因由调用方在日志里说明。
if (!globalThis.__lxwRejectionGuard) {
  globalThis.__lxwRejectionGuard = true
  process.on('unhandledRejection', () => {})
}

// LX脚本里用到的三个事件名
const EVENT_NAMES = { request: 'request', inited: 'inited', updateAlert: 'updateAlert' }

const SILENT = new Proxy({}, { get: () => () => {} })
const noop = () => {}

function aesAlgo (mode, key) {
  const text = String(mode || '').toLowerCase()
  const bits = Math.max(128, Math.round((Buffer.byteLength(key) * 8) / 64) * 64)
  const kind = /ecb/.test(text) ? 'ecb' : /ctr/.test(text) ? 'ctr' : 'cbc'
  return `aes-${bits}-${kind}`
}

// 模拟 lx.utils，够大多数条目跑起来（md5 / AES / RSA / 随机字节）
function buildUtils () {
  return {
    buffer: {
      bufToString: (buf, format = 'utf8') => Buffer.from(buf).toString(format),
      from: (value, encoding) => Buffer.from(value, encoding),
      concat: (list) => Buffer.concat(list.map((item) => Buffer.from(item))),
      toBase64: (buf) => Buffer.from(buf).toString('base64'),
      fromBase64: (str) => Buffer.from(str, 'base64')
    },
    crypto: {
      md5: (input) => nodeCrypto.createHash('md5').update(input).digest('hex'),
      sha1: (input) => nodeCrypto.createHash('sha1').update(input).digest('hex'),
      randomBytes: (size) => nodeCrypto.randomBytes(size),
      aesEncrypt: (buffer, mode, key, iv) => {
        const cipher = nodeCrypto.createCipheriv(aesAlgo(mode, key), key, iv || null)
        cipher.setAutoPadding(true)
        return Buffer.concat([cipher.update(Buffer.from(buffer)), cipher.final()])
      },
      aesDecrypt: (buffer, mode, key, iv) => {
        const decipher = nodeCrypto.createDecipheriv(aesAlgo(mode, key), key, iv || null)
        decipher.setAutoPadding(true)
        return Buffer.concat([decipher.update(Buffer.from(buffer)), decipher.final()])
      },
      rsaEncrypt: (buffer, publicKey) => {
        return nodeCrypto.publicEncrypt(
          { key: publicKey, padding: nodeCrypto.constants.RSA_PKCS1_PADDING },
          Buffer.from(buffer)
        )
      }
    }
  }
}

// LX主程序返回的 resp.body：有的源直接当字符串再 JSON.parse，有的源直接读 body.code。
// 这里用 String 包装对象 + 挂上解析后的字段，两种写法都能跑。
function decorateBody (text, contentType) {
  if (!text || !/json/i.test(contentType)) return text
  try {
    const parsed = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return text
    return Object.assign(new String(text), parsed)
  } catch {
    return text
  }
}

function settle (fn, timeoutMs, label = '处理') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}超时（${timeoutMs}ms）`)), timeoutMs)
    Promise.resolve()
      .then(fn)
      .then(
        (value) => { clearTimeout(timer); resolve(value) },
        (err) => { clearTimeout(timer); reject(err) }
      )
  })
}

// 兼容两种返回：'http://...' 与 { url: 'http://...' }
function normalizeUrl (result) {
  if (!result) return ''
  if (typeof result === 'string') return result.startsWith('http') ? result.trim() : ''
  if (typeof result === 'object') {
    if (typeof result.url === 'string' && result.url.startsWith('http')) return result.url.trim()
    if (typeof result.data === 'string' && result.data.startsWith('http')) return result.data.trim()
  }
  return ''
}

/**
 * 在 node:vm 沙箱里跑一个脚本，模拟LX主程序的 global.lx。
 * 用法：
 *   const runner = new SourceRunner({ code, filename })
 *   const inited = await runner.init()          // { status, sources: { kw: {...} } }
 *   const url = await runner.getUrl({ source: 'kw', musicInfo, quality: '128k' })
 */
export class SourceRunner {
  constructor ({ code, filename = 'source.js', timeoutMs = 12_000, verbose = false }) {
    this.code = code
    this.filename = filename
    this.timeoutMs = timeoutMs
    this.requestTimeoutMs = timeoutMs
    this.verbose = verbose
    this.inited = null
    this.handlers = []
    this.legacy = null
    this.timers = new Set()
    this.requests = new Set()
    this.sockets = new Set()
    this.servers = new Set()
    this.sandbox = null
  }

  async init () {
    const sandbox = this.#createSandbox()
    vm.createContext(sandbox)
    // 让脚本里的 global 指向沙箱自己的 globalThis，否则 global.lx 取不到
    vm.runInContext('globalThis.global = globalThis;', sandbox)
    sandbox.lx = this.#createLx()

    try {
      vm.runInContext(this.code, sandbox, {
        filename: this.filename,
        timeout: this.timeoutMs,
        displayErrors: true
      })
    } catch (err) {
      throw new Error(`脚本执行异常：${err.message}`)
    }

    // 老式 API：module.exports = { info, getMusicUrl }
    const exported = sandbox.module?.exports
    if (exported && typeof exported.getMusicUrl === 'function') {
      this.legacy = exported
    }

    // 有些源是异步初始化的（先 await 一次请求再 send(inited)），给它一点时间
    if (!this.inited && !this.legacy) await this.#waitForInit(6000)

    if (!this.inited && this.legacy) {
      const info = this.legacy.info || {}
      const platform = info.source || this.#guessPlatform()
      this.inited = {
        status: true,
        sources: { [platform]: { name: info.name || 'legacy', qualitys: ['128k', '320k'] } }
      }
    }

    if (!this.inited) throw new Error('脚本没有调用 send(inited)，无法确认是否初始化成功')
    if (this.inited.status === false) throw new Error(this.inited.msg || '条目自检返回失败')
    return this.inited
  }

  async getUrl ({ source, musicInfo, quality = '128k', timeoutMs }) {
    const payload = { action: 'musicUrl', source, info: { type: quality, musicInfo } }
    const limit = timeoutMs || this.timeoutMs

    if (this.legacy) {
      const ret = await settle(() => this.legacy.getMusicUrl(musicInfo, quality), limit, '取链接')
      return normalizeUrl(ret)
    }

    let lastError = null
    for (const handler of this.handlers) {
      try {
        const ret = await settle(() => handler(payload), limit, '取链接')
        const url = normalizeUrl(ret)
        if (url) return url
      } catch (err) {
        lastError = err
      }
    }
    if (lastError) throw lastError
    return ''
  }

  dispose () {
    for (const id of this.timers) {
      clearTimeout(id)
      clearInterval(id)
    }
    this.timers.clear()
    // 脚本通过 require('http') / net / timers 拿到的真实句柄不归上面的沙箱定时器管，
    // 统一在收尾时销毁，否则残留的 socket / interval 会把 Node 进程吊住不退出。
    for (const req of [...this.requests]) {
      try { req.destroy() } catch {}
    }
    this.requests.clear()
    for (const sock of [...this.sockets]) {
      try { sock.destroy() } catch {}
    }
    this.sockets.clear()
    for (const srv of [...this.servers]) {
      try { srv.close() } catch {}
    }
    this.servers.clear()
  }

  #guessPlatform () {
    const m = this.code.match(/['"](kw|kg|tx|wy|mg)['"]/)
    return m ? m[1] : 'kw'
  }

  async #waitForInit (timeoutMs) {
    const deadline = Date.now() + timeoutMs
    while (!this.inited && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }

  #trackSocket (sock) {
    if (!sock || typeof sock.on !== 'function') return sock
    this.sockets.add(sock)
    sock.on('error', noop)
    sock.once('close', () => this.sockets.delete(sock))
    return sock
  }

  #trackRequest (req) {
    if (!req) return req
    this.requests.add(req)
    // 销毁时可能触发 error，挂个空监听免得把整个进程打崩
    req.on('error', noop)
    req.once('socket', (sock) => this.#trackSocket(sock))
    req.once('close', () => this.requests.delete(req))
    return req
  }

  #trackServer (srv) {
    if (!srv) return srv
    this.servers.add(srv)
    srv.on('error', noop)
    srv.on('connection', (sock) => this.#trackSocket(sock))
    srv.once('close', () => this.servers.delete(srv))
    return srv
  }

  #createSandbox () {
    const self = this
    const setTimeoutTracked = (fn, ms, ...args) => {
      const id = setTimeout(fn, Math.min(Number(ms) || 0, 30_000), ...args)
      self.timers.add(id)
      return id
    }
    const clearTimeoutTracked = (id) => { clearTimeout(id); self.timers.delete(id) }
    const setIntervalTracked = (fn, ms, ...args) => {
      const id = setInterval(fn, Math.max(Number(ms) || 1000, 200), ...args)
      self.timers.add(id)
      return id
    }
    const clearIntervalTracked = (id) => { clearInterval(id); self.timers.delete(id) }
    const sandbox = {
      console: this.verbose ? console : SILENT,
      Buffer,
      URL,
      URLSearchParams,
      TextEncoder,
      TextDecoder,
      AbortController,
      module: { exports: {} },
      exports: null,
      process: { env: {}, platform: 'linux', version: process.version },
      setTimeout: setTimeoutTracked,
      clearTimeout: clearTimeoutTracked,
      setInterval: setIntervalTracked,
      clearInterval: clearIntervalTracked,
      queueMicrotask
    }

    // 包装真实网络/定时器模块：脚本通过 require 拿到的句柄也要能被 dispose 清掉
    const timersBase = pickRequire('timers')
    const timersShim = {
      ...timersBase,
      setTimeout: setTimeoutTracked,
      clearTimeout: clearTimeoutTracked,
      setInterval: setIntervalTracked,
      clearInterval: clearIntervalTracked
    }
    if (timersBase.promises) {
      const promisesShim = Object.create(timersBase.promises)
      promisesShim.setTimeout = (ms = 0, value, options = {}) => new Promise((resolve, reject) => {
        const signal = options?.signal
        if (signal?.aborted) return reject(signal.reason || new Error('Aborted'))
        let id = null
        const onAbort = () => {
          if (id !== null) clearTimeoutTracked(id)
          reject(signal?.reason || new Error('Aborted'))
        }
        id = setTimeoutTracked(() => {
          signal?.removeEventListener?.('abort', onAbort)
          resolve(value)
        }, ms)
        signal?.addEventListener?.('abort', onAbort, { once: true })
      })
      timersShim.promises = promisesShim
    }

    const httpWrap = (mod) => {
      const wrapped = Object.create(mod)
      wrapped.request = (...args) => self.#trackRequest(mod.request(...args))
      wrapped.get = (...args) => self.#trackRequest(mod.get(...args))
      wrapped.createServer = (...args) => self.#trackServer(mod.createServer(...args))
      return wrapped
    }
    const netWrap = (mod) => {
      const wrapped = Object.create(mod)
      const connect = (...args) => self.#trackSocket(mod.connect(...args))
      wrapped.connect = connect
      wrapped.createConnection = connect
      wrapped.createServer = (...args) => self.#trackServer(mod.createServer(...args))
      return wrapped
    }
    const wrappedModules = new Map()
    const sandboxRequire = (name) => {
      const key = String(name).replace(/^node:/, '')
      if (key === 'timers') return timersShim
      if (key === 'http' || key === 'https' || key === 'net' || key === 'tls') {
        if (!wrappedModules.has(key)) {
          const mod = pickRequire(name)
          wrappedModules.set(key, key === 'http' || key === 'https' ? httpWrap(mod) : netWrap(mod))
        }
        return wrappedModules.get(key)
      }
      return pickRequire(name)
    }
    sandbox.require = sandboxRequire
    sandbox.exports = sandbox.module.exports
    return sandbox
  }

  #createLx () {
    const self = this
    return {
      EVENT_NAMES,
      env: 'desktop',
      version: '2.0.0',
      currentScriptInfo: { name: 'auto-check', description: '', version: '0.0.0', author: '', homepage: '' },

      on (name, handler) {
        if ((name === EVENT_NAMES.request || name === 'request') && typeof handler === 'function') {
          self.handlers.push(handler)
        }
      },

      send (name, data) {
        if (name === EVENT_NAMES.inited || name === 'inited') self.inited = data
      },

      // LX主程序暴露的 request：回调式 (err, resp)，resp 里有 statusCode/headers/body/raw。
      // 不传 callback 时返回 Promise，兼容少数用 await 写法的源。
      request (url, options, callback) {
        const opts = options || {}
        const hasCallback = typeof callback === 'function'
        const cb = hasCallback ? callback : () => {}
        const headers = { 'user-agent': 'lx-music/2.0.0', ...(opts.headers || {}) }
        let body

        try {
          if (opts.form) {
            body = new URLSearchParams(opts.form).toString()
            headers['content-type'] = headers['content-type'] || 'application/x-www-form-urlencoded'
          } else if (opts.body !== undefined && opts.body !== null) {
            if (opts.body instanceof Uint8Array) {
              body = opts.body
            } else if (typeof opts.body === 'object') {
              body = JSON.stringify(opts.body)
              headers['content-type'] = headers['content-type'] || 'application/json'
            } else {
              body = String(opts.body)
            }
          }
        } catch (err) {
          if (hasCallback) {
            cb(err, null)
            return
          }
          return Promise.reject(err)
        }

        // 固定 20s：不跟外层等待时间挂钩，避免并发测试时多个调用互相改状态
        const timeout = Number(opts.timeout) > 0 ? Math.min(Number(opts.timeout), 30_000) : 20_000
        const task = fetch(url, {
          method: String(opts.method || 'GET').toUpperCase(),
          headers,
          body,
          redirect: 'follow',
          signal: AbortSignal.timeout(timeout)
        }).then(async (res) => {
          const raw = Buffer.from(await res.arrayBuffer())
          const contentType = res.headers.get('content-type') || ''
          return {
            statusCode: res.status,
            statusMessage: res.statusText,
            headers: Object.fromEntries(res.headers.entries()),
            bytes: raw.length,
            raw,
            body: decorateBody(raw.toString('utf8'), contentType)
          }
        })

        if (!hasCallback) return task
        task.then((resp) => cb(null, resp), (err) => cb(err, null))
        return undefined
      },

      utils: buildUtils(),
      zlib: nodeZlib
    }
  }
}
