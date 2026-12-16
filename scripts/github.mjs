import { log, sleep } from './log.mjs'

// 优先用用户自建 PAT（SOURCE_TOKEN），没有就退回 Actions 自带的 GITHUB_TOKEN
const TOKEN = (process.env.SOURCE_TOKEN || process.env.GITHUB_TOKEN || '').trim()
export const hasToken = Boolean(TOKEN)

const API = 'https://api.github.com'
const UA = 'auto-check/1.0'

let searchHits = []
let remaining = null
let limit = null

export const apiRemaining = () => remaining

function headers () {
  const h = {
    accept: 'application/vnd.github+json',
    'user-agent': UA,
    'x-github-api-version': '2022-11-28'
  }
  if (TOKEN) h.authorization = `Bearer ${TOKEN}`
  return h
}

// search 接口配额是独立计算的：认证后 30 次/分钟，未认证 10 次/分钟
async function searchGate () {
  const limit = hasToken ? 26 : 8
  const now = Date.now()
  searchHits = searchHits.filter((t) => now - t < 60_000)
  if (searchHits.length >= limit) {
    const wait = 60_000 - (now - searchHits[0]) + 800
    log.warn(`search 接口接近配额上限，等待 ${Math.round(wait / 1000)}s`)
    await sleep(wait)
    searchHits = []
  }
  searchHits.push(Date.now())
}

export async function gh (path, { search = false, label = '' } = {}) {
  if (search) await searchGate()
  const url = path.startsWith('http') ? path : `${API}${path}`

  for (let attempt = 0; attempt < 4; attempt++) {
    let res
    try {
      res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(30_000) })
    } catch (err) {
      log.warn(`请求失败 ${url}（${err.message}），准备重试`)
      await sleep(1500 * (attempt + 1))
      continue
    }

    const left = res.headers.get('x-ratelimit-remaining')
    if (left !== null) remaining = Number(left)
    const max = res.headers.get('x-ratelimit-limit')
    if (max !== null) limit = Number(max)

    if (res.ok) return res.json()
    // 404 代表这个文件/提交已经不在了，属于正常情况
    if (res.status === 404) return null

    if (res.status === 403 || res.status === 429) {
      const body = await res.text()
      const resetAt = Number(res.headers.get('x-ratelimit-reset') || 0) * 1000
      const retryAfter = Number(res.headers.get('retry-after') || 0) * 1000
      const wait = Math.max(retryAfter, resetAt ? resetAt - Date.now() + 3000 : 0, 5000)
      if (wait > 15 * 60_000) {
        throw new Error(`GitHub 配额耗尽且恢复时间过长（${label || url}）：${body.slice(0, 160)}`)
      }
      log.warn(`被限流（${label || url}），等待 ${Math.round(wait / 1000)}s 后重试`)
      await sleep(wait)
      continue
    }

    if (res.status >= 500) {
      await sleep(2000 * (attempt + 1))
      continue
    }

    throw new Error(`GitHub API ${res.status} ${url}：${(await res.text()).slice(0, 200)}`)
  }

  throw new Error(`请求多次失败：${url}`)
}

// 配额不多时提前收手，避免把仓库的其它自动化也拖死。
// 阈值按实际配额比例算：5000/h 留 150，1000/h（Actions 内置 token）留 30，60/h（未认证）留 8。
export function budgetLow () {
  if (remaining === null) return false
  const floor = limit ? Math.max(8, Math.floor(limit * 0.03)) : 20
  return remaining < floor
}

// 钉死 commit sha 的 raw 地址：上游以后再改文件也不影响我们测过的这一版
export function rawUrlOf (fullName, ref, filePath) {
  const encoded = filePath.split('/').map(encodeURIComponent).join('/')
  return `https://raw.githubusercontent.com/${fullName}/${ref}/${encoded}`
}
