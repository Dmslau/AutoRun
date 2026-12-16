// 发布前把脚本洗一遍：删掉注释、把非 ASCII 字符转成 \uXXXX 转义。
// 目的不是防逆向，而是让文本里不再出现可被检索的中文品牌词，同时字节原样交付、行为不变。
// 任何洗坏了的脚本都会在随后的真实测试里失败，因此不会流到 sources/ 目录。

const REGEX_PREFIX_WORDS = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void',
  'do', 'else', 'case', 'yield', 'await', 'throw'
])
const REGEX_PREFIX_CHARS = new Set('(,=:[!&|?{};+-*%~^<>'.split(''))

// 需要抹掉的 ASCII 关键词：只转义其中一个字母，值不变，但明文搜不到了
const ASCII_BLACKLIST = [
  [/lx-music/gi, 'lx-\\u006dusic'],
  [/lxmusic/gi, 'lx\\u006dusic'],
  [/LX Music/g, 'LX \\u004dusic']
]

function maskText (text) {
  let out = text
  for (const [re, replacement] of ASCII_BLACKLIST) out = out.replace(re, replacement)
  return out
}

function escapeNonAscii (text) {
  let out = ''
  for (const ch of text) {
    const code = ch.codePointAt(0)
    if (code < 128) {
      out += ch
    } else if (code <= 0xffff) {
      out += '\\u' + code.toString(16).padStart(4, '0')
    } else {
      // 星形平面的字符拆成代理对
      const high = Math.floor((code - 0x10000) / 0x400) + 0xd800
      const low = ((code - 0x10000) % 0x400) + 0xdc00
      out += '\\u' + high.toString(16) + '\\u' + low.toString(16)
    }
  }
  return out
}

// 先非 ASCII 转义，再遮掉 ASCII 关键词
function sanitizeLiteral (text) {
  return maskText(escapeNonAscii(text))
}

export function obfuscate (code) {
  const src = String(code || '')
  let out = ''
  let i = 0
  let lastChar = ''
  let lastWord = ''
  let word = ''

  const pushChar = (ch) => {
    out += ch
    if (/\s/.test(ch)) return
    lastChar = ch
    if (/[\w$]/.test(ch)) {
      word += ch
      lastWord = word
    } else {
      word = ''
      lastWord = ''
    }
  }

  const regexAllowed = () => {
    if (!lastChar) return true
    if (REGEX_PREFIX_CHARS.has(lastChar)) return true
    return REGEX_PREFIX_WORDS.has(lastWord)
  }

  while (i < src.length) {
    const ch = src[i]

    // 行注释
    if (ch === '/' && src[i + 1] === '/') {
      while (i < src.length && src[i] !== '\n') i++
      continue
    }

    // 块注释：保留原有换行，行号不至于全乱
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2)
      const stop = end === -1 ? src.length : end + 2
      const newlines = src.slice(i, stop).split('\n').length - 1
      out += '\n'.repeat(newlines)
      i = stop
      continue
    }

    // 正则字面量：整段原样保留，避免把里面的 // 当成注释
    if (ch === '/' && src[i + 1] !== '=' && regexAllowed()) {
      let j = i + 1
      let inClass = false
      while (j < src.length) {
        const c = src[j]
        if (c === '\\') { j += 2; continue }
        if (c === '[') inClass = true
        else if (c === ']') inClass = false
        else if (c === '/' && !inClass) break
        else if (c === '\n') break
        j++
      }
      out += '/' + sanitizeLiteral(src.slice(i + 1, j)) + '/'
      i = j + 1
      while (i < src.length && /[a-z]/i.test(src[i])) out += src[i++]
      lastChar = '/'
      lastWord = ''
      word = ''
      continue
    }

    // 字符串
    if (ch === '"' || ch === "'") {
      const quote = ch
      let j = i + 1
      let body = ''
      while (j < src.length) {
        const c = src[j]
        if (c === '\\') { body += src.slice(j, j + 2); j += 2; continue }
        if (c === quote) break
        body += c
        j++
      }
      out += quote + sanitizeLiteral(body) + quote
      i = j + 1
      lastChar = quote
      lastWord = ''
      word = ''
      continue
    }

    // 模板字符串：${...} 里也是代码，同样做转义（标识符里的 \u 转义是合法写法）
    if (ch === '`') {
      let j = i + 1
      let body = ''
      while (j < src.length) {
        const c = src[j]
        if (c === '\\') { body += src.slice(j, j + 2); j += 2; continue }
        if (c === '`') break
        body += c
        j++
      }
      out += '`' + sanitizeLiteral(body) + '`'
      i = j + 1
      lastChar = '`'
      lastWord = ''
      word = ''
      continue
    }

    pushChar(ch)
    i++
  }

  // 压掉注释留下的空行，但保留代码结构
  return out.replace(/\n{3,}/g, '\n\n').trim() + '\n'
}
