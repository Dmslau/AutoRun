import crypto from 'node:crypto'
import { CONFIG } from './config.mjs'
import { gh, rawUrlOf, budgetLow } from './github.mjs'
import { log } from './log.mjs'

const DAY = 86_400_000
const UA = 'auto-check/1.0'

/**
 * 1) 多关键词搜索仓库，按 full_name 去重
 * 2) 丢掉归档仓库、半年前没 push 的仓库
 * 3) 按 pushed_at 从新到旧排序后返回
 */
export async function searchRepos () {
  const found = new Map()

  const maxPages = Math.max(1, CONFIG.searchPages || 1)
  for (const query of CONFIG.searchQueries) {
    for (let page = 1; page <= maxPages; page++) {
      const url = `/search/repositories?q=${encodeURIComponent(`${query} archived:false`)}` +
        `&sort=updated&order=desc&per_page=${CONFIG.searchPerPage}&page=${page}`
      let data = null
      try {
        data = await gh(url, { search: true, label: query })
      } catch (err) {
        log.warn(`搜索「${query}」第 ${page} 页失败：${err.message}`)
        break
      }
      if (!data || !Array.isArray(data.items)) break

      let added = 0
      for (const item of data.items) {
        if (found.has(item.full_name)) continue
        found.set(item.full_name, item)
        added++
      }
      log.info(`搜索「${query}」第 ${page} 页：命中 ${data.items.length} 个，新增 ${added} 个`)
      if (data.items.length < CONFIG.searchPerPage) break
    }
  }

  const candidates = [...found.values()].filter((repo) => {
    if (repo.archived) return false
    const fullName = String(repo.full_name || '').toLowerCase()
    if (CONFIG.selfRepos.some((name) => name.toLowerCase() === fullName)) return false
    if (CONFIG.excludeRepos.some((re) => re.test(repo.full_name))) return false
    const pushed = Date.parse(repo.pushed_at || repo.updated_at || 0)
    return Number.isFinite(pushed) && Date.now() - pushed <= CONFIG.maxRepoAgeDays * DAY
  })

  // 种子仓库：搜索不一定能搜到的活跃合集仓，单独补齐（每个只花 1 次 API）
  const known = new Set(candidates.map((repo) => repo.full_name))
  for (const fullName of CONFIG.seedRepos) {
    if (known.has(fullName)) continue
    if (budgetLow()) break
    try {
      const repo = await gh(`/repos/${fullName}`)
      if (!repo || repo.archived || !repo.default_branch) continue
      repo.seeded = true
      candidates.push(repo)
      known.add(fullName)
    } catch (err) {
      log.warn(`种子仓库 ${fullName} 不可用：${err.message}`)
    }
  }
  log.info(`候选仓库 ${candidates.length} 个（含种子仓库 ${CONFIG.seedRepos.length} 个）`)

  // 相关性优先、更新时间次之：搜索按 updated 排序时头部会混进「awesome 收藏夹」这类噪音
  return candidates
    .map((repo) => ({ repo, score: repoScore(repo) + (repo.seeded ? 6 : 0) }))
    .sort((a, b) => b.score - a.score ||
      Date.parse(b.repo.pushed_at || 0) - Date.parse(a.repo.pushed_at || 0))
    .map((item) => item.repo)
}

// 判定用的中文词写成 \u 转义，源码里不留明文
const SRC_WORD = '\u97f3\u6e90' // 条目
const BRAND_WORD = '\u6d1b\u96ea' // LX
const SRC_RE = new RegExp(SRC_WORD)

function repoScore (repo) {
  const name = String(repo.name || '').toLowerCase()
  const desc = String(repo.description || '').toLowerCase()
  const text = `${name} ${desc}`
  let score = 0
  if (SRC_RE.test(text)) score += 6
  if (/music[-_\s]?source|lx-?source|lxmusic[-_]?source/.test(text)) score += 5
  if (/\u6e90/.test(name)) score += 2
  if (new RegExp(`lx-?music|lxmusic|${BRAND_WORD}`).test(text)) score += 4
  if (repo.stargazers_count > 0) score += Math.min(3, Math.log10(repo.stargazers_count + 1))
  // 客户端本体 / 换皮客户端的 fork：名字或简介像 desktop、mobile、播放器，基本没有脚本文件
  if (/lx-?music[-_.]?(desktop|mobile|android|ios|web)|electron|客户端|换皮|界面美化|安装包/.test(text)) score -= 8
  // 「支持本站源」的第三方播放器/App：自身不产出脚本，命中后基本是空跑
  if (/播放器|player|安卓版|ios|macos|windows|flutter|swiftui|kotlin|compose|app\b/.test(text) && !SRC_RE.test(name)) score -= 5
  // 收藏夹/导航/笔记类仓库通常没有可用的脚本文件
  if (/awesome|导航|stars|笔记|note|blog|教程|tutorial/.test(text) && !SRC_RE.test(desc)) score -= 6
  return score
}

/**
 * 从一个仓库里挑出「半年内更新过的 js 文件」。
 * 文件更新时间用 commits?path= 查最后一次提交，这是唯一能拿到单文件时间的官方办法。
 */
export async function collectFromRepo (repo, state) {
  const picked = []
  if (state.commitLookups >= CONFIG.maxCommitLookups || budgetLow()) {
    log.warn('配额快用完，提前停止收集')
    return picked
  }

  const tree = await gh(`/repos/${repo.full_name}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`)
  if (!tree || !Array.isArray(tree.tree)) return picked
  if (tree.truncated) log.warn(`${repo.full_name} 的文件树被截断，可能有遗漏`)

  const files = tree.tree
    .filter((node) => node.type === 'blob')
    .filter((node) => /\.(js|mjs|cjs)$/i.test(node.path))
    .filter((node) => (node.size ?? 0) >= CONFIG.minFileBytes && (node.size ?? 0) <= CONFIG.maxFileBytes)
    .filter((node) => !CONFIG.excludePathPatterns.some((re) => re.test(node.path)))
    // 文件名像脚本的排前面，避免一上来就是一堆工具脚本
    .sort((a, b) => Number(/源|source|lx/i.test(b.path)) - Number(/源|source|lx/i.test(a.path)))
    .slice(0, CONFIG.maxFilesPerRepo * 3)

  // 同一仓库内的 commits?path 查询并发跑（默认 8 路）：原来串行时 1680 次查询要 6 分多钟
  const concurrency = Math.max(1, Math.min(CONFIG.collectConcurrency || 1, files.length))
  const found = []
  let cursor = 0
  const worker = async () => {
    while (true) {
      if (found.length >= CONFIG.maxFilesPerRepo) return
      if (state.commitLookups >= CONFIG.maxCommitLookups || budgetLow()) return
      const index = cursor++
      if (index >= files.length) return
      const file = files[index]

      state.commitLookups++
      let commits = null
      try {
        commits = await gh(`/repos/${repo.full_name}/commits?path=${encodeURIComponent(file.path)}&per_page=1`)
      } catch (err) {
        log.warn(`查 ${repo.full_name}/${file.path} 提交记录失败：${err.message}`)
        continue
      }
      const commit = Array.isArray(commits) ? commits[0] : null
      if (!commit) continue

      const iso = commit.commit?.committer?.date || commit.commit?.author?.date
      const date = Date.parse(iso || 0)
      if (!Number.isFinite(date) || date === 0) continue
      if (Date.now() - date > CONFIG.maxFileAgeDays * DAY) continue

      found.push({
        order: index,
        repo,
        path: file.path,
        size: file.size,
        commitSha: commit.sha,
        commitDate: date
      })
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))

  // 并发完成后按原文件顺序排好，截到每仓库上限
  found.sort((a, b) => a.order - b.order)
  for (const item of found.slice(0, CONFIG.maxFilesPerRepo)) {
    const { order, ...rest } = item
    picked.push(rest)
  }

  return picked
}

// raw 直连 → ghproxy → jsDelivr：国内网络直连 raw 经常抽风，多一条线路就多一次机会
function mirrorUrls (fullName, sha, filePath) {
  const encoded = filePath.split('/').map(encodeURIComponent).join('/')
  return [
    `https://raw.githubusercontent.com/${fullName}/${sha}/${encoded}`,
    `https://ghproxy.net/https://raw.githubusercontent.com/${fullName}/${sha}/${encoded}`,
    `https://cdn.jsdelivr.net/gh/${fullName}@${sha}/${encoded}`
  ]
}

export async function downloadSource (entry) {
  const urls = mirrorUrls(entry.repo.full_name, entry.commitSha, entry.path)
  let code = ''
  let usedUrl = ''
  let lastError = null

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': UA },
        signal: AbortSignal.timeout(30_000)
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const text = await res.text()
      if (text.length < 500) throw new Error(`内容过短（${text.length} 字节）`)
      code = text
      usedUrl = url
      break
    } catch (err) {
      lastError = err
    }
  }
  if (!code) throw new Error(lastError?.message || '所有线路都下载失败')

  return {
    repo: entry.repo,
    path: entry.path,
    size: entry.size,
    commitSha: entry.commitSha,
    commitDate: entry.commitDate,
    sourceUrl: usedUrl,
    code,
    sha256: crypto.createHash('sha256').update(code).digest('hex')
  }
}
