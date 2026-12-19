import http from 'node:http'
import assert from 'node:assert/strict'

import { SourceRunner } from './sandbox.mjs'
import { probeAudio } from './probe.mjs'
import { parseMeta, looksLikeLxSource, identityOf, normalizeName } from './meta.mjs'
import { dedupe } from './dedupe.mjs'
import { selectSources, assignSlots } from './select.mjs'
import { obfuscate } from './obfuscate.mjs'

// ── 本地假 CDN：返回 40KB 的音频字节，用来验证链接探测逻辑 ──────────
function startServer () {
  const payload = Buffer.concat([
    Buffer.from('ID3'),
    Buffer.alloc(40 * 1024, 0x55)
  ])
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/ok')) {
      res.writeHead(206, { 'content-type': 'audio/mpeg', 'content-length': payload.length })
      res.end(payload)
      return
    }
    if (req.url.startsWith('/html')) {
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end('<html>blocked</html>')
      return
    }
    res.writeHead(404)
    res.end()
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

// ── 一个「标准格式」的假条目：global.lx + on/send ────────────────────
function fakeSource (base) {
  return `
/*!
 * @name 自检条目
 * @description 只在自检里用
 * @version 2.1.0
 * @author auto-check
 */
const { EVENT_NAMES, request, on, send } = global.lx

on(EVENT_NAMES.request, ({ action, source, info }) => {
  if (action !== 'musicUrl') return Promise.reject(new Error('action not supported'))
  // 顺便验证 lx.request 能真的发请求
  return new Promise((resolve, reject) => {
    request('${base}/ok', { method: 'get', timeout: 5000 }, (err, resp) => {
      if (err) return reject(err)
      if (resp.statusCode >= 400) return reject(new Error('bad status'))
      resolve('${base}/ok/' + source + '/' + info.musicInfo.songmid + '.mp3')
    })
  })
})

send(EVENT_NAMES.inited, {
  status: true,
  openDevTools: false,
  sources: {
    kw: { name: '自检条目', type: 'music', actions: ['musicUrl'], qualitys: ['128k', '320k'] }
  }
})
`
}

const legacySource = (base) => `
module.exports = {
  info: { name: '老接口条目', version: '1.0.0', source: 'kw' },
  getMusicUrl: (songInfo, type) => Promise.resolve('${base}/ok/legacy.mp3')
}
`

const results = []
function check (name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { results.push([true, name]) })
    .catch((err) => { results.push([false, name, err.message]) })
}

const { server, base } = await startServer()

try {
  await check('标准格式条目：初始化 + 取链接', async () => {
    const runner = new SourceRunner({ code: fakeSource(base), timeoutMs: 8000 })
    try {
      const inited = await runner.init()
      assert.equal(inited.status, true)
      assert.deepEqual(Object.keys(inited.sources), ['kw'])
      const url = await runner.getUrl({ source: 'kw', musicInfo: { songmid: '123' }, quality: '128k' })
      assert.match(url, /\/ok\/kw\/123\.mp3$/)
    } finally {
      runner.dispose()
    }
  })

  await check('老格式条目（module.exports.getMusicUrl）', async () => {
    const runner = new SourceRunner({ code: legacySource(base), timeoutMs: 8000 })
    try {
      const inited = await runner.init()
      assert.ok(inited.sources.kw)
      const url = await runner.getUrl({ source: 'kw', musicInfo: {}, quality: '128k' })
      assert.match(url, /legacy\.mp3$/)
    } finally {
      runner.dispose()
    }
  })

  await check('坏条目：执行报错要被捕获', async () => {
    const runner = new SourceRunner({ code: 'throw new Error("boom")', timeoutMs: 3000 })
    await assert.rejects(() => runner.init(), /boom/)
    runner.dispose()
  })

  await check('坏条目：不调 send(inited) 要报错', async () => {
    const runner = new SourceRunner({ code: 'const a = 1', timeoutMs: 3000 })
    await assert.rejects(() => runner.init(), /inited/)
    runner.dispose()
  })

  await check('链接探测：音频通过，网页/404 不通过', async () => {
    assert.equal((await probeAudio(`${base}/ok/a.mp3`)).ok, true)
    assert.equal((await probeAudio(`${base}/html/a.mp3`)).ok, false)
    assert.equal((await probeAudio(`${base}/missing.mp3`)).ok, false)
    assert.equal((await probeAudio('not-a-url')).ok, false)
  })

  await check('元信息解析：名称/版本/平台', async () => {
    const meta = parseMeta(fakeSource(base), 'fallback')
    assert.equal(meta.name, '自检条目')
    assert.equal(meta.version, '2.1.0')
    assert.deepEqual(meta.platforms, ['kw'])
  })

  await check('异步初始化 + console.group 之类的调用不该报错', async () => {
    const code = `
const { EVENT_NAMES, on, send } = global.lx
console.group('init')
console.log('loading')
console.groupEnd()
on(EVENT_NAMES.request, () => '${base}/ok/async.mp3')
Promise.resolve().then(() => {
  send(EVENT_NAMES.inited, { status: true, sources: { wy: { name: '异步源', qualitys: ['128k'] } } })
})
`
    const runner = new SourceRunner({ code, timeoutMs: 5000 })
    try {
      const inited = await runner.init()
      assert.deepEqual(Object.keys(inited.sources), ['wy'])
      const url = await runner.getUrl({ source: 'wy', musicInfo: {}, quality: '128k' })
      assert.match(url, /async\.mp3$/)
    } finally {
      runner.dispose()
    }
  })

  await check('平台识别：压缩成一行的代码也要认出来', async () => {
    const code = 'const{EVENT_NAMES:o,on:n,send:s}=global.lx;n(o.request,()=>1);s(o.inited,{status:!0,sources:{kw:{qualitys:["128k"]},tx:{qualitys:["320k"]}}})'
    const meta = parseMeta(code, 'x')
    assert.deepEqual(meta.platforms.sort(), ['kw', 'tx'])
  })

  await check('沙箱模块：fs / http / https / axios / assert 都能 require', async () => {
    const code = `
const fs = require('fs')
const fs2 = require('node:fs')
const https = require('https')
const http = require('node:http')
const axios = require('axios')
const assert = require('node:assert')
const { EVENT_NAMES, on, send } = global.lx
assert.ok(typeof https.get === 'function')
assert.ok(typeof http.request === 'function')
assert.ok(typeof axios.get === 'function')
assert.equal(fs.existsSync('/etc/passwd'), false)
assert.equal(fs2.readdirSync('.').length, 0)
on(EVENT_NAMES.request, () => '${base}/ok/mod.mp3')
send(EVENT_NAMES.inited, { status: true, sources: { kw: { name: '模块源', qualitys: ['128k'] } } })
`
    const runner = new SourceRunner({ code, timeoutMs: 5000 })
    try {
      const inited = await runner.init()
      assert.deepEqual(Object.keys(inited.sources), ['kw'])
      const url = await runner.getUrl({ source: 'kw', musicInfo: {}, quality: '128k' })
      assert.match(url, /mod\.mp3$/)
    } finally {
      runner.dispose()
    }
  })

  await check('内容过滤：脚本要通过，仓库里的 ESM/工具脚本要被挡掉', async () => {
    assert.equal(looksLikeLxSource(fakeSource(base)), true)
    assert.equal(looksLikeLxSource(legacySource(base)), true)
    assert.equal(looksLikeLxSource('import fs from "node:fs"\nexport default function build () {}'), false)
    assert.equal(looksLikeLxSource('const http = require("http")\nhttp.createServer().listen(3000)'), false)
  })

  await check('去重：同名不同版本只留最新版本', async () => {
    const make = (name, version, date) => ({
      meta: { name, version, platforms: ['kw', 'tx'] },
      commitDate: date,
      sha256: `${name}-${version}`
    })
    const out = dedupe([
      make('某源', '1.0.0', 100),
      make('某源（修复版）', '1.10.0', 50),
      make('某源 v1', '1.9.0', 900)
    ])
    assert.equal(out.length, 1)
    assert.equal(out[0].meta.version, '1.10.0')
    assert.ok(out[0].id)
  })

  await check('匿名 id：名字一样作者不一样要算两个', async () => {
    const a = identityOf({ name: '同名源', author: '张三' })
    const b = identityOf({ name: '同名源', author: '李四' })
    assert.notEqual(a, b)
    assert.equal(a.length, 12)
  })

  await check('去重：不同名字但内容相同的镜像只留一份', async () => {
    const make = (name, sha) => ({
      meta: { name, version: '1.0.0', platforms: ['kw'] },
      commitDate: 100,
      sha256: sha
    })
    const out = dedupe([make('甲源', 'same'), make('乙源', 'same')])
    assert.equal(out.length, 1)
  })

  await check('混淆：注释删掉、中文转义、行为不变', async () => {
    const src = [
      '/*!',
      ' * @name 测试源',
      ' * @author 某人',
      ' */',
      '// 这是一行注释',
      /* eslint-disable-next-line no-template-curly-in-string */
      'module.exports = { getMusicUrl () { return `中文${1 + 1}` } }',
      ''
    ].join('\n')
    const out = obfuscate(src)
    assert.equal(/测试源|某人|这是一行注释/.test(out), false)
    assert.equal(out.includes('\u4e2d\u6587'), false)
    assert.ok(out.includes('\\u4e2d\\u6587'))
    const mod = { exports: {} }
    // eslint-disable-next-line no-new-func
    new Function('module', out)(mod)
    assert.equal(mod.exports.getMusicUrl(), '中文2')
  })

  await check('选源：只留通过测试的，且不超过目标条数', async () => {
    const make = (name, platforms, pass) => ({
      meta: { name, version: '1.0.0', platforms },
      commitDate: Date.now(),
      report: { ok: pass > 0, pass: Array.from({ length: pass }, (_, i) => ({ platform: platforms[i] || 'kw' })) }
    })
    const picked = selectSources([
      make('a', ['kw'], 1), make('b', ['kg', 'tx'], 2), make('c', ['wy'], 0),
      make('d', ['kw'], 1), make('e', ['kw'], 1)
    ], 3)
    assert.ok(picked.length <= 3)
    assert.ok(picked.every((item) => item.report.ok))
    assert.ok(!picked.some((item) => item.meta.name === 'c'))
  })

  await check('选源：上一轮仍能通过的优先占位，新源只补空位', async () => {
    const carried = (slot) => ({
      meta: { name: '', platforms: ['kw'] },
      commitDate: 0,
      reused: true,
      slot,
      report: { ok: true, pass: [{ platform: 'kw' }] }
    })
    const fresh = (name, platforms, pass) => ({
      meta: { name, platforms },
      commitDate: Date.now(),
      report: { ok: true, pass: Array.from({ length: pass }, (_, i) => ({ platform: platforms[i] || 'kw' })) }
    })
    const picked = selectSources([fresh('新甲', ['kg', 'tx'], 2), fresh('新乙', ['wy', 'mg'], 2), carried(1)], 3)
    assert.equal(picked.length, 3)
    assert.equal(picked[0].reused, true)
    assert.equal(picked[0].slot, 1)
  })

  await check('复用：同一个源内容没变时保留复用份，槽位不动', async () => {
    const meta = { name: '某源', author: '甲', version: '', platforms: ['kw'] }
    const id = identityOf(meta)
    const out = dedupe([
      { meta, id, commitDate: 0, sha256: 'same', reused: true, slot: 3 },
      { meta, id, commitDate: Date.now(), sha256: 'same' }
    ])
    assert.equal(out.length, 1)
    assert.equal(out[0].reused, true)
    assert.equal(out[0].slot, 3)
  })

  await check('选源：本轮大量误杀时用上一轮结果兜底，仓库不缩水', async () => {
    const oldItem = (id, slot, platforms = ['kw', 'tx']) => ({
      id, slot, reused: true, commitDate: 0, code: id, meta: { name: '', platforms }
    })
    const failedCarried = { ...oldItem('old1', 1), report: { ok: false, pass: [], fail: [{ platform: 'kw', reason: '取链接超时' }] } }
    const freshOk = { id: 'new1', commitDate: Date.now(), meta: { name: '', platforms: ['wy', 'kg'] }, report: { ok: true, pass: [{ platform: 'wy' }] } }
    const previous = [oldItem('old1', 1), oldItem('old2', 2), oldItem('old3', 3)]
    const picked = selectSources([failedCarried, freshOk], 4, previous)
    assert.equal(picked.length, 4)
    assert.equal(picked[0].id, 'new1')
    assert.deepEqual(picked.filter((p) => p.fallback).map((p) => p.id), ['old1', 'old2', 'old3'])
    const placed = assignSlots(picked, 4)
    assert.deepEqual(placed.map((p) => `${p.slot}:${p.candidate.id}`), ['1:old1', '2:old2', '3:old3', '4:new1'])
  })

  await check('槽位：文件名固定 1..N，复用的守原槽位，新源补空位', async () => {
    const make = (extra) => ({ code: 'x', meta: { platforms: ['kw'] }, ...extra })
    const placed = assignSlots([
      make({ id: 'a', reused: true, slot: 5 }),
      make({ id: 'b' }),
      make({ id: 'c' })
    ], 10)
    assert.deepEqual(placed.map((p) => p.slot), [1, 2, 5])
    assert.deepEqual(placed.map((p) => p.candidate.id), ['b', 'c', 'a'])
  })
} finally {
  server.close()
}

let failed = 0
for (const [ok, name, message] of results) {
  if (ok) console.log(`✅ ${name}`)
  else { failed++; console.error(`❌ ${name} —— ${message}`) }
}
console.log(`\n自检结果：${results.length - failed}/${results.length} 通过`)
if (failed) process.exitCode = 1
