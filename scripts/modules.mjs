import nodeCrypto from 'node:crypto'
import nodeZlib from 'node:zlib'
import nodeHttp from 'node:http'
import nodeHttps from 'node:https'
import nodeNet from 'node:net'
import nodeTls from 'node:tls'
import nodeDns from 'node:dns'
import nodePath from 'node:path'
import nodeOs from 'node:os'
import nodeUtil from 'node:util'
import nodeEvents from 'node:events'
import nodeStream from 'node:stream'
import nodeStringDecoder from 'node:string_decoder'
import nodeAssert from 'node:assert'
import nodeTimers from 'node:timers'
import nodePerf from 'node:perf_hooks'
import nodeVm from 'node:vm'
import nodeQuerystring from 'node:querystring'
import { Buffer } from 'node:buffer'

/**
 * 脚本里 require 到的东西，尽量都给它。
 * 真实网络模块（http/https/net/tls/dns）给真的——反正本来就要联网取歌；
 * 文件系统只给"空的"实现：从 GitHub 抓来的脚本不该读你机器上的文件，真需要读文件的源会在取链接阶段自己失败。
 */
const fsStub = {
  existsSync: () => false,
  readFileSync: () => { throw Object.assign(new Error('沙箱不提供文件读取'), { code: 'ENOENT' }) },
  writeFileSync: () => {},
  appendFileSync: () => {},
  mkdirSync: () => {},
  readdirSync: () => [],
  statSync: () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }) },
  unlinkSync: () => {},
  createReadStream: () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }) },
  createWriteStream: () => { throw new Error('沙箱不提供文件写入') },
  constants: { F_OK: 0, R_OK: 4, W_OK: 2 },
  promises: {
    readFile: async () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }) },
    writeFile: async () => {},
    readdir: async () => [],
    stat: async () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }) },
    mkdir: async () => {},
    unlink: async () => {}
  }
}

// 有些源用 axios 发请求，这里给个基于 fetch 的薄壳，返回 axios 风格的 { status, headers, data }
function createAxios () {
  async function request (config = {}) {
    const { url, method = 'GET', headers = {}, data, params, timeout = 15_000, responseType } = config
    if (!url) throw new Error('axios: 缺少 url')
    const target = new URL(String(url))
    if (params && typeof params === 'object') {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) target.searchParams.set(key, String(value))
      }
    }

    const init = {
      method: String(method).toUpperCase(),
      headers: { ...headers },
      redirect: 'follow',
      signal: AbortSignal.timeout(Math.min(Number(timeout) || 15_000, 30_000))
    }
    if (data !== undefined && data !== null) {
      init.body = typeof data === 'string' || data instanceof Uint8Array ? data : JSON.stringify(data)
    }

    const res = await fetch(target, init)
    const raw = Buffer.from(await res.arrayBuffer())
    let body = raw.toString('utf8')
    if (responseType === 'arraybuffer') body = raw
    else if (responseType !== 'text') {
      try { body = JSON.parse(body) } catch { /* 保留原文 */ }
    }
    return {
      status: res.status,
      statusText: res.statusText,
      headers: Object.fromEntries(res.headers.entries()),
      data: body,
      config
    }
  }

  const axios = (config) => request(config)
  axios.request = request
  axios.get = (url, config = {}) => request({ ...config, url, method: 'GET' })
  axios.post = (url, data, config = {}) => request({ ...config, url, data, method: 'POST' })
  axios.create = () => axios
  axios.defaults = { headers: { common: {} } }
  axios.default = axios
  return axios
}

const MODULES = {
  crypto: nodeCrypto,
  zlib: nodeZlib,
  buffer: { Buffer, atob, btoa },
  url: { URL, URLSearchParams },
  querystring: nodeQuerystring,
  path: nodePath,
  os: nodeOs,
  util: nodeUtil,
  events: nodeEvents,
  stream: nodeStream,
  'string_decoder': nodeStringDecoder,
  http: nodeHttp,
  https: nodeHttps,
  net: nodeNet,
  tls: nodeTls,
  dns: nodeDns,
  assert: nodeAssert,
  'assert/strict': nodeAssert.strict,
  vm: nodeVm,
  timers: nodeTimers,
  perf_hooks: nodePerf,
  fs: fsStub,
  'fs/promises': fsStub.promises,
  axios: createAxios()
}

export function pickRequire (name) {
  const key = String(name).replace(/^node:/, '')
  if (Object.hasOwn(MODULES, key)) return MODULES[key]
  throw new Error(`沙箱未提供模块：${name}`)
}
