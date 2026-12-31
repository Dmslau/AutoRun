import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

import { CONFIG } from './config.mjs'
import { log } from './log.mjs'
import { hasToken, apiRemaining, budgetLow } from './github.mjs'
import { searchRepos, collectFromRepo, downloadSource } from './collect.mjs'
import { parseMeta, looksLikeLxSource, identityOf } from './meta.mjs'
import { dedupe } from './dedupe.mjs'
import { loadSamples } from './samples.mjs'
import { testCandidate } from './test.mjs'
import { selectSources, assignSlots } from './select.mjs'
import { obfuscate } from './obfuscate.mjs'
import { fingerprintOf, groupByContent } from './fingerprint.mjs'

// 脚本内部可能有没被 await 的 Promise，拒绝时会打崩整个进程，这里兜住
process.on('unhandledRejection', (reason) => {
  log.warn(`忽略脚本内部的 Promise 拒绝：${reason?.message || String(reason).slice(0, 120)}`)
})

// 允许用 LXW_ROOT 指到别处，方便本地验证输出格式
const ROOT = process.env.LXW_ROOT
  ? path.resolve(process.env.LXW_ROOT)
  : path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const argv = process.argv.slice(2)
const hasFlag = (name) => argv.includes(`--${name}`)
const optValue = (name, fallback) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback
}

const DRY_RUN = hasFlag('dry-run')
const VERBOSE = hasFlag('verbose') || process.env.VERBOSE === 'true'
const LIMIT = Number(optValue('limit', process.env.MAX_CANDIDATES || CONFIG.maxCandidates))
const TARGET = Number(optValue('target', process.env.TARGET_COUNT || CONFIG.targetCount))

async function mapLimit (items, limit, worker) {
  const results = new Array(items.length)
  let cursor = 0
  const size = Math.max(1, Math.min(limit, items.length || 1))
  await Promise.all(Array.from({ length: size }, async () => {
    while (true) {
      const index = cursor++
      if (index >= items.length) return
      results[index] = await worker(items[index], index)
    }
  }))
  return results
}

// 上一轮已经镜像进来的文件也算候选：这一轮照样重新测，测不过自然淘汰，测过就继续占原来的槽位。
// commitDate 记 0：内容没变时才用它顶掉同 id 的新文件，内容变了就让上游的新版本赢。
async function loadExisting () {
  let payload = null
  try {
    payload = JSON.parse(await fs.readFile(path.join(ROOT, 'index.json'), 'utf8'))
  } catch {
    return []
  }
  if (!payload?.items?.length) return []

  const items = []
  for (const item of payload.items) {
    try {
      const code = await fs.readFile(path.join(ROOT, item.file), 'utf8')
      const slot = Number(item.slot) || Number(String(item.file).match(/(\d+)\.js$/)?.[1]) || 0
      items.push({
        repo: { full_name: 'local/mirror' },
        path: item.file,
        commitSha: 'mirror',
        commitDate: 0,
        upstream: 'reused',
        code,
        sha256: item.sha256 || '',
        id: item.id,
        slot,
        meta: { name: '', version: '', author: '', platforms: item.platforms || [] },
        prevCheckedAt: item.checkedAt || '',
        reused: true,
        // 旧文件同样现场算内容指纹，和新候选一起识别同源/套壳/合集
        fingerprint: fingerprintOf(code)
      })
    } catch {
      // 文件被删了，忽略
    }
  }
  log.info(`上一轮结果中可复用的文件 ${items.length} 个`)
  return items
}

// raw 链接按段编码
function encodePath (relativePath) {
  return relativePath.split('/').map(encodeURIComponent).join('/')
}

function sha256Of (text) {
  return crypto.createHash('sha256').update(text).digest('hex')
}

export async function writeOutputs (picked) {
  const repository = process.env.GITHUB_REPOSITORY || 'YOUR_NAME/YOUR_REPO'
  const branch = process.env.GITHUB_REF_NAME || 'main'
  const rawBase = (process.env.RAW_BASE || `https://raw.githubusercontent.com/${repository}/${branch}`).replace(/\/+$/, '')

  const dir = path.join(ROOT, 'sources')
  await fs.mkdir(dir, { recursive: true })
  // 整个目录重建：只保留这一轮的 10 个文件，历史版本不留
  for (const name of await fs.readdir(dir)) {
    await fs.rm(path.join(dir, name), { force: true })
  }

  // 文件名固定成槽位号：1.js、2.js…… 复用的条目守住原槽位，链接跨天不变
  const placed = assignSlots(picked, TARGET)
  const items = []
  for (const { slot, candidate } of placed) {
    const relative = `sources/${slot}.js`
    await fs.writeFile(path.join(ROOT, relative), candidate.code, 'utf8')

    // 兜底保留的旧条目：本轮没有实测通过，verified=false，checkedAt 沿用上次通过的时间
    const verified = candidate.fallback ? false : candidate.report ? !!candidate.report.ok : true
    items.push({
      slot,
      file: relative,
      url: `${rawBase}/${encodePath(relative)}`,
      id: candidate.id || identityOf(candidate.meta),
      platforms: candidate.meta?.platforms || [],
      sha256: sha256Of(candidate.code),
      checkedAt: verified ? new Date().toISOString() : (candidate.prevCheckedAt || new Date().toISOString()),
      verified
    })
  }

  const payload = { updatedAt: new Date().toISOString(), count: items.length, items }

  // index.json 只留机器要用的字段；links.txt 就是那 10 条 raw 链接，方便整段复制
  await fs.writeFile(path.join(ROOT, 'index.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  await fs.writeFile(path.join(ROOT, 'links.txt'), `${items.map((item) => item.url).join('\n')}\n`, 'utf8')
  return { ...payload, links: items.map((item) => item.url) }
}

async function main () {
  log.step('0 / 环境检查')
  if (!hasToken) {
    log.warn('没有找到 GitHub token（SOURCE_TOKEN 或 GITHUB_TOKEN），未认证时核心接口只有 60 次/小时，抓取会半路失败')
  } else {
    log.info('已检测到 GitHub token，走认证配额')
  }
  log.info(`目标条数 ${TARGET}，最多测试 ${LIMIT} 个候选${DRY_RUN ? '（dry-run，不写文件）' : ''}`)

  log.step('1 / 搜索候选仓库')
  const repos = await searchRepos()
  log.info(`近 ${CONFIG.maxRepoAgeDays} 天有更新、非归档的仓库 ${repos.length} 个`)
  if (!repos.length) throw new Error('一个仓库都没搜到，检查关键词或网络')

  log.step('2 / 收集半年内更新过的脚本文件')
  const state = { commitLookups: 0 }
  const reposToScan = repos.slice(0, CONFIG.maxRepos)
  // 仓库之间并行（4 路，每路内部再 16 路查 commits），结果按原仓库顺序拼回去
  const repoResults = new Array(reposToScan.length)
  let repoCursor = 0
  let collectedCount = 0
  const collectWorker = async () => {
    while (true) {
      if (collectedCount >= LIMIT * 5) return
      if (state.commitLookups >= CONFIG.maxCommitLookups || budgetLow()) return
      const index = repoCursor++
      if (index >= reposToScan.length) return
      const repo = reposToScan[index]
      try {
        const files = await collectFromRepo(repo, state)
        repoResults[index] = files
        collectedCount += files.length
        log.info(`${repo.full_name}（${repo.pushed_at?.slice(0, 10)}）：${files.length} 个文件`)
      } catch (err) {
        repoResults[index] = []
        log.warn(`${repo.full_name} 收集失败：${err.message}`)
      }
    }
  }
  const repoWorkers = Math.max(1, Math.min(CONFIG.repoConcurrency || 1, reposToScan.length || 1))
  await Promise.all(Array.from({ length: repoWorkers }, collectWorker))
  const entries = repoResults.flat().filter(Boolean)
  log.info(`共 ${entries.length} 个候选文件，查询提交记录 ${state.commitLookups} 次，剩余配额 ${apiRemaining() ?? '未知'}`)
  if (!entries.length) throw new Error('没有符合时效要求的文件')

  log.step('3 / 下载、读元信息、混淆')
  // 下载不消耗 API 配额，能下多少下多少，别让队列长度把真东西挡在外面
  const downloadQueue = entries.slice(0, Math.min(entries.length, 1500))
  const downloaded = []
  let notSource = 0
  let broken = 0
  await mapLimit(downloadQueue, CONFIG.downloadConcurrency || 6, async (entry) => {
    try {
      const item = await downloadSource(entry)
      // 仓库里一大半 .js 是构建脚本/前端 demo/ESM 工具，先按内容特征剔掉
      if (!looksLikeLxSource(item.code)) {
        notSource++
        return
      }
      const fallback = path.basename(item.path).replace(/\.(mjs|cjs|js)$/i, '')
      item.meta = parseMeta(item.code, fallback)
      item.id = identityOf(item.meta)
      item.upstream = `${entry.repo.full_name}@${entry.commitSha.slice(0, 10)}:${entry.path}`

      // 发布出去的就是测过的那一份：先去注释、再转义非 ASCII，混淆后语法不通直接丢
      const masked = obfuscate(item.code)
      try {
        // eslint-disable-next-line no-new-func
        new Function(masked)
      } catch {
        broken++
        return
      }
      item.code = masked
      item.sha256 = sha256Of(masked)
      item.fingerprint = fingerprintOf(masked)
      downloaded.push(item)
    } catch (err) {
      log.warn(`下载失败 ${entry.repo.full_name}/${entry.path}：${err.message}`)
    }
  })
  log.info(`可用脚本 ${downloaded.length} 个（跳过 ${notSource} 个非脚本、${broken} 个混淆后语法异常）`)

  const previous = await loadExisting()
  // 复用条目排在前面：内容没变时去重会留下它们，槽位和链接都不动
  const deduped = dedupe([...previous, ...downloaded])
  log.info(`按名字/内容哈希去重后剩 ${deduped.length} 个（复用 ${previous.length} + 下载 ${downloaded.length}）`)
  if (!deduped.length) throw new Error('去重后没有候选')

  // 内容指纹去重：不同仓库里的同一份源（改名、套壳、合集）只留一个，合集包让位给单个源
  const grouped = groupByContent(deduped)
  const gs = grouped.stats
  log.info(`内容去重：识别到 ${gs.duplicateSingles} 个同源重复、${gs.bundleCovered} 个被单源覆盖的合集包、${gs.duplicateBundles} 个同源合集，保留 ${grouped.kept.length} 个独立源`)
  const contentDeduped = grouped.kept
  if (!contentDeduped.length) throw new Error('内容去重后没有候选')

  log.step('4 / 请求真实播放链接并验证')
  const samples = await loadSamples()
  // 复用的条目一定要测（它们决定老链接还活不活），抓来的按提交时间从新到旧排队
  const queue = [
    ...contentDeduped.filter((c) => c.reused),
    ...contentDeduped.filter((c) => !c.reused).sort((a, b) => (b.commitDate || 0) - (a.commitDate || 0))
  ].slice(0, LIMIT)
  // 兜底只保留上一轮真正占过槽位、且本轮没有被内容去重合并掉的条目
  const fallbackPool = contentDeduped.filter((c) => c.reused)
  let finished = 0
  // 测试总预算：到点就不再开新的候选，已经开始的跑完，避免死源把整轮拖成半小时
  const testDeadline = Date.now() + CONFIG.testBudgetMs
  const tested = await mapLimit(queue, CONFIG.testConcurrency, async (candidate) => {
    if (Date.now() > testDeadline) {
      return { ...candidate, report: { ok: false, platforms: [], pass: [], fail: [], errors: ['本轮测试预算用完，跳过'], ms: 0 } }
    }
    const report = await testCandidate(candidate, samples, { verbose: VERBOSE })
    finished++
    // 日志是公开的，只打匿名 id 和平台，不打名字
    const title = `#${candidate.id}`
    if (report.ok) {
      log.info(`[${finished}/${queue.length}] ✅ ${title} → ${report.pass.map((p) => `${p.platform}/${p.quality}`).join(' ')}（${report.ms}ms）`)
    } else {
      const why = report.errors[0] || report.fail.map((f) => `${f.platform}: ${f.reason}`).join('；') || '原因未知'
      log.info(`[${finished}/${queue.length}] ❌ ${title} → ${why.slice(0, 120)}`)
    }
    // 头部注释里没写平台时，用实战里注册到的平台补上，后面打分/去重要用
    if (!candidate.meta.platforms?.length && report.platforms.length) {
      candidate.meta.platforms = report.platforms
    }
    return { ...candidate, report }
  })

  const passed = tested.filter((item) => item.report.ok)
  log.info(`测试完成：通过 ${passed.length} 个，失败 ${tested.length - passed.length} 个`)

  log.step(`5 / 选出 ${TARGET} 条并生成 raw 链接`)
  const picked = selectSources(tested, TARGET, fallbackPool)
  if (!picked.length) {
    log.error('本轮没有任何脚本通过测试，且没有可兜底的上一轮结果，保留仓库原样，不覆盖')
    process.exitCode = 1
    return
  }
  const keptFallback = picked.filter((item) => item.fallback).length
  const freshPassed = picked.length - keptFallback
  if (keptFallback) log.warn(`本轮实测通过 ${freshPassed} 条，其余 ${keptFallback} 条沿用上一轮结果兜底（本轮未通过，可能是网络波动）`)
  if (picked.length < TARGET) {
    log.warn(`只选到 ${picked.length} 条，不足 ${TARGET} 条：本轮通过的脚本本身不够，且上一轮结果也不够补`)
  }

  for (const [index, item] of picked.entries()) {
    const how = item.fallback
      ? '上轮保留（本轮未通过）'
      : item.report.pass.map((p) => p.platform).join(',')
    log.info(`${String(index + 1).padStart(2, '0')}. #${item.id} [${item.meta.platforms.join('/')}] ${how}`)
  }

  if (DRY_RUN) {
    log.info('dry-run：以上为选中结果，未写入文件')
    return
  }

  const payload = await writeOutputs(picked)
  log.info(`已写入 sources/、index.json、links.txt，共 ${payload.count} 条 raw 链接`)
  log.info(`示例：${payload.links[0]}`)
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

// 第三方脚本可能留下沙箱管不到的真实句柄（极少数情况），
// main() 跑完后等 stdout/stderr 刷干净就显式退出，别让进程被吊到 workflow 超时。
function flushAndExit (code) {
  let exited = false
  const done = () => {
    if (exited) return
    exited = true
    process.exit(code)
  }
  let pending = 2
  const finish = () => { if (--pending <= 0) done() }
  for (const stream of [process.stdout, process.stderr]) {
    try {
      if (stream.destroyed || stream.writableEnded) finish()
      else stream.write('', finish)
    } catch {
      finish()
    }
  }
  setTimeout(done, 300).unref()
}

if (invokedDirectly) {
  main().then(
    () => flushAndExit(process.exitCode ?? 0),
    (err) => {
      log.error(err.stack || err.message)
      flushAndExit(1)
    }
  )
}
