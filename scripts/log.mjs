const start = Date.now()

function stamp () {
  const total = Math.floor((Date.now() - start) / 1000)
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `+${mm}:${ss}`
}

export const log = {
  info: (...args) => console.log(`[${stamp()}]`, ...args),
  warn: (...args) => console.warn(`[${stamp()}] 警告:`, ...args),
  error: (...args) => console.error(`[${stamp()}] 错误:`, ...args),
  step: (title) => console.log(`\n──────── ${title} ────────`)
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const uniq = (list) => [...new Set(list)]
