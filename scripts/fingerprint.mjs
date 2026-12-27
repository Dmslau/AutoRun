// 内容指纹：不看 @name/@author，只按代码本身判断「是不是同一个音源」。
// 场景：同一个源被搬到多个仓库，包装成合集、套壳、改名、换作者后，id 和 sha256 都会变，
// 必须从代码内容上认出它们，否则同一份源会占掉多个槽位。

const LITERAL_MIN = 16 // 参与比对的长字面量最短长度
const LITERAL_MAX = 250 // 单个字面量取样长度，避免超大 base64 撑爆内存
const SHINGLE = 48 // 代码窗口大小
const SHINGLE_STEP = 8
const SHINGLE_MIN_SHARED = 50
const SHINGLE_CONTAINMENT = 0.5
const LITERAL_MIN_SHARED = 25
const LITERAL_CONTAINMENT = 0.6

// 混淆后的代码里中文是 \uXXXX，先还原再取指纹，保证新旧文件口径一致
function decodeUnicode (text) {
  return String(text || '').replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
}

// 32 位 FNV-1a：只用于 shingle 指纹，不用于安全场景
function hash32 (str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// 统计一个脚本内部注册了几份子源：5.js 这类「套壳打包」、4.js 这类「合集」都会 >= 2
function countSubSources (text) {
  const sendInited = (text.match(/send\(\s*(?:EVENT_NAMES\.inited|['"]inited['"])\s*,/g) || []).length
  const onRequest = (text.match(/on\(\s*(?:EVENT_NAMES\.request|['"]request['"])\s*,/g) || []).length
  return Math.max(sendInited, onRequest)
}

export function fingerprintOf (code) {
  const text = decodeUnicode(code)
  const literals = new Set()
  for (const m of text.matchAll(/'([^'\n]{16,})'|"([^"\n]{16,})"|`([^`]{16,})`/g)) {
    const value = (m[1] ?? m[2] ?? m[3] ?? '').slice(0, LITERAL_MAX)
    if (value.trim()) literals.add(value)
  }

  const normalized = text.replace(/\s+/g, '')
  const shingles = new Set()
  for (let i = 0; i + SHINGLE <= normalized.length; i += SHINGLE_STEP) {
    shingles.add(hash32(normalized.slice(i, i + SHINGLE)))
  }

  const subSources = countSubSources(text)
  return {
    literals,
    shingles,
    subSources,
    bundle: subSources >= 2
  }
}

// 交集 / 较小集合：A 是 B 的「改名版」或「套壳版」时，小集合会被大集合几乎完全覆盖
function containment (a, b) {
  if (!a || !b || !a.size || !b.size) return { shared: 0, ratio: 0 }
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  let shared = 0
  for (const value of small) if (large.has(value)) shared++
  return { shared, ratio: shared / small.size }
}

/**
 * 两条指纹是不是同一个音源：
 * - 代码窗口（shingle）几乎被完全覆盖：套壳、加 wrapper、改变量名 → 同一份代码
 * - 长字面量（密钥、接口地址）高度重合且数量够多：同源改写版、合并变体
 * 需要「共享条数」门槛，避免两个无关源因为共用几条公共 API 地址被误判。
 */
export function isSameSource (a, b) {
  if (!a || !b) return false

  const sh = containment(a.shingles, b.shingles)
  if (sh.shared >= SHINGLE_MIN_SHARED && sh.ratio >= SHINGLE_CONTAINMENT) return true

  const lit = containment(a.literals, b.literals)
  if (lit.shared >= LITERAL_MIN_SHARED && lit.ratio >= LITERAL_CONTAINMENT) return true

  return false
}

/**
 * 首轮候选对生成（避免 N² 全量两两比对）：
 * - 长字面量倒排：共享 ≥25 条字面量的对才可能命中字面量规则
 * - shingle 抽样倒排（1/8 抽样）：近似命中的对再去比全量 shingle
 * 没被任何规则命中的对不进入后续昂贵的集合包含度计算。
 */
function sampleShingles (shingles) {
  const out = []
  for (const h of shingles) if (h % 8 === 0) out.push(h)
  return out
}

function candidatePairs (group) {
  const pairs = new Set()

  // 倒排 + 共享次数统计：只保留共享数达到阈值的 pair
  const countShared = (featuresOf, minShared) => {
    const postings = new Map()
    for (let i = 0; i < group.length; i++) {
      for (const feature of featuresOf(group[i].fp)) {
        const posting = postings.get(feature)
        if (posting) posting.push(i)
        else postings.set(feature, [i])
      }
    }
    const counts = new Map()
    for (const posting of postings.values()) {
      if (posting.length < 2) continue
      for (let a = 0; a < posting.length; a++) {
        for (let b = a + 1; b < posting.length; b++) {
          const key = (posting[a] << 16) | posting[b]
          counts.set(key, (counts.get(key) || 0) + 1)
        }
      }
    }
    for (const [key, count] of counts) {
      if (count >= minShared) pairs.add(key)
    }
  }

  countShared((fp) => fp.literals, LITERAL_MIN_SHARED)
  countShared((fp) => sampleShingles(fp.shingles), 5)

  return [...pairs].map((key) => [key >>> 16, key & 0xffff])
}

// 同一簇里选代表：上一轮已占槽位的优先（链接不变），再比版本、提交时间、槽位
function betterRepresentative (a, b) {
  if (Boolean(a.reused) !== Boolean(b.reused)) return Boolean(a.reused)
  const va = String(a.meta?.version || '')
  const vb = String(b.meta?.version || '')
  if (va !== vb) {
    const cmp = va.localeCompare(vb, undefined, { numeric: true })
    if (cmp !== 0) return cmp > 0
  }
  const da = Number(a.commitDate) || 0
  const db = Number(b.commitDate) || 0
  if (da !== db) return da > db
  return (Number(a.slot) || 99) < (Number(b.slot) || 99)
}

/**
 * 按内容把候选分成「独立源」和「聚合包」：
 * - 独立源之间按指纹并查集聚簇，每簇只留一个代表（其余同源的直接淘汰）
 * - 聚合包（内含多份子源）：如果它包含的单源也在候选里，淘汰聚合包，优先保留单源
 * - 只剩聚合包之间重比较时，再按同样规则簇内去重
 * 给每个候选写上 contentGroup，选源阶段按这个字段去重。
 */
export function groupByContent (items) {
  const list = (items || []).map((item) => ({
    item,
    fp: item.fingerprint || fingerprintOf(item.code || '')
  }))

  const singles = []
  const bundles = []
  for (const entry of list) {
    if (entry.fp.bundle) bundles.push(entry)
    else singles.push(entry)
  }

  // 并查集
  const parent = new Map()
  const find = (x) => {
    let root = x
    while (parent.get(root) !== root) root = parent.get(root)
    while (parent.get(x) !== root) {
      const next = parent.get(x)
      parent.set(x, root)
      x = next
    }
    return root
  }
  const union = (a, b) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }
  const cluster = (group) => {
    parent.clear()
    for (const entry of group) parent.set(entry, entry)
    const candidates = candidatePairs(group)
    for (const [i, j] of candidates) {
      if (find(group[i]) === find(group[j])) continue
      if (isSameSource(group[i].fp, group[j].fp)) union(group[i], group[j])
    }
    const buckets = new Map()
    for (const entry of group) {
      const root = find(entry)
      if (!buckets.has(root)) buckets.set(root, [])
      buckets.get(root).push(entry)
    }
    return [...buckets.values()]
  }

  const kept = []
  const dropped = []
  let groupId = 0
  const assign = (members, winner) => {
    const gid = `g${++groupId}`
    for (const entry of members) {
      entry.item.contentGroup = gid
      if (entry !== winner) dropped.push({ item: entry.item, reason: entry.fp.bundle ? '同源聚合包' : '同源重复' })
    }
    winner.item.contentGroup = gid
    kept.push(winner.item)
    return gid
  }

  // 1) 独立源：并查集 + 每簇选一个代表
  for (const members of cluster(singles)) {
    const winner = members.reduce((best, entry) => (betterRepresentative(entry.item, best.item) ? entry : best))
    assign(members, winner)
  }

  // 2) 聚合包：只要它包含的单源在候选池里，就优先保单源、淘汰聚合包
  const standaloneBundles = []
  for (const bundle of bundles) {
    const covered = singles.find((single) => isSameSource(bundle.fp, single.fp))
    if (covered) {
      dropped.push({ item: bundle.item, reason: '被单源覆盖的聚合包', coveredBy: covered.item.id || '' })
      continue
    }
    standaloneBundles.push(bundle)
  }
  for (const members of cluster(standaloneBundles)) {
    const winner = members.reduce((best, entry) => (betterRepresentative(entry.item, best.item) ? entry : best))
    assign(members, winner)
  }

  return {
    kept,
    dropped,
    stats: {
      input: list.length,
      singles: singles.length,
      bundles: bundles.length,
      kept: kept.length,
      duplicateSingles: dropped.filter((d) => d.reason === '同源重复').length,
      bundleCovered: dropped.filter((d) => d.reason === '被单源覆盖的聚合包').length,
      duplicateBundles: dropped.filter((d) => d.reason === '同源聚合包').length
    }
  }
}