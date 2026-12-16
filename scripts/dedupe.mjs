import { normalizeName, compareVersion, identityOf } from './meta.mjs'

/**
 * 两级去重：
 * 1) 同一个源 = 名字和作者一致（归一化后哈希成 id）。很多仓库只是往目录里继续堆新 js、旧文件从不删，
 *    同名只留版本号最大的；版本号一样或没法比较时留提交时间更新的。
 *    主键里不放平台列表，否则同名源稍改一下平台就会两份都留下。
 * 2) 内容 sha256 相同 = 不同名字的镜像文件 → 只留一份
 *
 * 参与去重的可能是上一轮复用进来的条目（reused + slot）：内容完全一样时优先留复用的那份，
 * 这样它的槽位和 raw 链接都不变；内容不一样则按版本/时间择优，让上游的新版本能顶掉旧的。
 */
export function dedupe (items) {
  const byKey = new Map()

  for (const item of items) {
    let id = item.id
    if (!id) {
      const nameKey = normalizeName(item.meta?.name)
      // 名字太泛（叫「源」「🎵」这种）归一化后几乎为空，合并会把不相干的条目并掉，改用文件名区分
      id = nameKey.length < 2
        ? `~${item.meta?.name || ''}|${item.fileName || ''}`
        : identityOf(item.meta)
    }

    const prev = byKey.get(id)
    if (!prev) {
      byKey.set(id, { ...item, id })
      continue
    }

    // 字节完全一致：同一个源，只是重新抓到了，留下带槽位的那一份
    if (prev.sha256 && item.sha256 && prev.sha256 === item.sha256) {
      if (!prev.reused && item.reused) byKey.set(id, { ...item, id })
      continue
    }

    const cmp = compareVersion(item.meta?.version, prev.meta?.version)
    if (cmp > 0 || (cmp === 0 && (item.commitDate || 0) > (prev.commitDate || 0))) byKey.set(id, { ...item, id })
  }

  const seenHash = new Set()
  return [...byKey.values()]
    .filter((item) => {
      if (item.sha256 && seenHash.has(item.sha256)) return false
      if (item.sha256) seenHash.add(item.sha256)
      return true
    })
    .sort((a, b) => (b.commitDate || 0) - (a.commitDate || 0))
}
