import crypto from 'node:crypto'

// 解析脚本头部的注释元信息 + 支持的平台，全部靠静态解析，不执行代码

/**
 * 解析脚本头部注释：
 * /*!
 *  * @name 某条目
 *  * @version 1.2.3
 *  * @author xxx
 *  * @repository https://github.com/xxx/yyy
 *  *\/
 */
export function parseMeta (code, fallbackName = '\u672a\u547d\u540d\u6e90') {
  const head = code.slice(0, 8000)
  const pick = (key) => {
    const m = head.match(new RegExp(`@${key}\\s+([^\\r\\n]+)`))
    if (!m) return ''
    return m[1]
      .replace(/\*\/\s*$/, '')
      .replace(/^\s*\*\s*/, '')
      .trim()
  }

  return {
    name: pick('name') || fallbackName,
    version: pick('version') || pick('ver') || '',
    author: pick('author') || '',
    description: pick('description') || pick('desc') || '',
    homepage: pick('homepage') || pick('repository') || '',
    platforms: detectPlatforms(code)
  }
}

export function detectPlatforms (code) {
  // 优先看 send(inited) 附近注册的 sources；压缩过的单行代码也能匹配
  const idx = code.search(/EVENT_NAMES\.inited|['"]inited['"]/)
  const scopes = idx >= 0 ? [code.slice(idx, idx + 8000), code] : [code]

  for (const scope of scopes) {
    const found = new Set()
    const re = /(?:^|[^\w$])['"]?(kw|kg|tx|wy|mg)['"]?\s*:\s*[\{'"]/gm
    let match
    while ((match = re.exec(scope))) found.add(match[1])
    if (found.size) return [...found]
  }
  return []
}

/**
 * 仓库里的 .js 大部分不是脚本：构建脚本、测试文件、前端 demo、ESM 工具模块。
 * 这里用内容特征先把它们筛掉，省得把测试时间浪费在「Cannot use import statement」上。
 */
export function looksLikeLxSource (code) {
  const head = code.slice(0, 30_000)
  // 正规脚本必须通过 global.lx 的 EVENT_NAMES 收事件；老格式则是 module.exports.getMusicUrl
  const usesLxApi = /EVENT_NAMES/.test(head) ||
    (/module\.exports/.test(head) && /getMusicUrl/.test(head))
  const isEsmModule = /^\s*(import\s|export\s+(default|const|function|class|\{))/m.test(head)
  return usesLxApi && !isEsmModule
}

// 归一化时要去掉的中文噪声词，写成 \u 转义以免源码里出现明文
const SRC_WORD = '\u97f3\u6e90'
const NAME_NOISE_RE = new RegExp(
  `(\u81ea\u5b9a\u4e49${SRC_WORD}|${SRC_WORD}\u6587\u4ef6|${SRC_WORD}|source|music|api)`, 'g'
)

// 「某某 v1.2.0 (修复版)」→「某某」，用于判断是不是同一个脚本的不同版本
export function normalizeName (name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[（(\[【][^）)\]】]*[）)\]】]/g, '')
    // 文件名里常见的短哈希/时间戳后缀：xxx-4015e9、xxx_7612c99ffcb1、xxx-20261214
    .replace(/[-_ ]?[0-9a-f]{6,12}$/g, '')
    .replace(/[-_ ]?\d{6,8}$/g, '')
    .replace(NAME_NOISE_RE, '')
    .replace(/v?\d+(?:\.\d+)*/g, '')
    .replace(/[\s_\-—·.,:：/\\|+&]+/g, '')
    .trim()
}

// 匿名身份：名字+作者的哈希。仓库里不存名字，但跨轮去重还要认得出是同一个源
export function identityOf (meta) {
  const raw = `${normalizeName(meta?.name || '')}|${normalizeName(meta?.author || '')}`
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12)
}

export function parseVersion (version) {
  const m = String(version || '').match(/\d+(?:\.\d+)*/)
  if (!m) return null
  return m[0].split('.').map((n) => Number(n))
}

export function compareVersion (a, b) {
  const va = parseVersion(a)
  const vb = parseVersion(b)
  if (!va && !vb) return 0
  if (!va) return -1
  if (!vb) return 1
  const len = Math.max(va.length, vb.length)
  for (let i = 0; i < len; i++) {
    const x = va[i] ?? 0
    const y = vb[i] ?? 0
    if (x !== y) return x > y ? 1 : -1
  }
  return 0
}
