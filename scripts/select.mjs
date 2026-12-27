import { CONFIG } from './config.mjs'

const DAY = 86_400_000

// 打分：通过的平台越多越好，覆盖平台越全越好，文件越新越好
export function scoreOf (candidate) {
  const passCount = candidate.report?.pass?.length || 0
  const platformCount = candidate.meta?.platforms?.length || 0
  const ageDays = Math.max(0, (Date.now() - (candidate.commitDate || 0)) / DAY)
  const recency = Math.max(0, 30 - ageDays) / 10
  return passCount * 40 + platformCount * 6 + recency
}

function overlaps (a, b) {
  const setA = new Set(a || [])
  const setB = new Set(b || [])
  const shared = [...setA].filter((x) => setB.has(x)).length
  return shared > 0 && shared === Math.min(setA.size, setB.size)
}

/**
 * 选源顺序：
 * 1) 上一轮就已经在仓库里、这一轮仍然能通过的，优先占位（同一个链接继续有效，客户端不用换）
 * 2) 不够 target 条时，用本轮新发现且通过测试的补齐，先按分数排，再卡「平台组合重复度」
 * 3) 从新条目里硬补剩下的空位
 * 4) 还不够就拿上一轮的旧条目原样兜底（可能只是 runner 网络抽风导致的误杀），
 *    宁可留旧的也不让仓库缩水；等以后有足够多的新条目通过，旧的自然被挤掉
 */
export function selectSources (candidates, target = CONFIG.targetCount, fallback = []) {
  const pool = candidates.filter((c) => c.report?.ok)
  const groupOf = (c) => c.contentGroup || ''
  const usedGroups = new Set()
  const picked = []
  const take = (c) => {
    picked.push(c)
    if (groupOf(c)) usedGroups.add(groupOf(c))
  }
  const blocked = (c) => Boolean(groupOf(c)) && usedGroups.has(groupOf(c))

  const carried = pool
    .filter((c) => c.reused)
    .sort((a, b) => (Number(a.slot) || 99) - (Number(b.slot) || 99))
  const fresh = pool
    .filter((c) => !c.reused)
    .sort((a, b) => scoreOf(b) - scoreOf(a))

  // 内容指纹相同的簇只占一个槽位
  for (const candidate of carried) {
    if (picked.length >= Math.min(target, CONFIG.carryOverMax)) break
    if (blocked(candidate)) continue
    take(candidate)
  }

  for (const candidate of fresh) {
    if (picked.length >= target) break
    if (blocked(candidate)) continue
    const same = picked.filter((p) => overlaps(p.meta.platforms, candidate.meta.platforms)).length
    if (same >= CONFIG.softPlatformOverlap) continue
    take(candidate)
  }

  for (const candidate of fresh) {
    if (picked.length >= target) break
    if (picked.includes(candidate)) continue
    if (blocked(candidate)) continue
    take(candidate)
  }

  // 保底：上一轮的文件原样保留在空位上（同样不能和已选条目是同一个音源）
  if (picked.length < target && fallback.length) {
    const have = new Set(picked.map((c) => c.id).filter(Boolean))
    const olds = fallback
      .filter((c) => c && c.id && !have.has(c.id))
      .sort((a, b) => (Number(a.slot) || 99) - (Number(b.slot) || 99))
    for (const candidate of olds) {
      if (picked.length >= target) break
      if (have.has(candidate.id)) continue
      if (blocked(candidate)) continue
      have.add(candidate.id)
      take({ ...candidate, report: null, fallback: true })
    }
  }

  return picked.slice(0, target)
}

/**
 * 分配槽位：文件名就是 1.js、2.js……
 * 复用的条目守住原来的槽位，新条目按空位从小到大补，槽位不会来回跳。
 * 返回 [{ slot, candidate }]，按 slot 升序。
 */
export function assignSlots (picked, target = CONFIG.targetCount) {
  const used = new Map()
  const rest = []

  for (const candidate of picked) {
    const slot = Number(candidate.slot)
    if (candidate.reused && Number.isInteger(slot) && slot >= 1 && slot <= target && !used.has(slot)) {
      used.set(slot, candidate)
    } else {
      rest.push(candidate)
    }
  }

  let next = 1
  for (const candidate of rest) {
    while (used.has(next)) next++
    used.set(next, candidate)
  }

  return [...used.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([slot, candidate]) => ({ slot, candidate }))
}
