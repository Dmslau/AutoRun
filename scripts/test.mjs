import { CONFIG } from './config.mjs'
import { SourceRunner } from './sandbox.mjs'
import { probeAudio } from './probe.mjs'
import { uniq } from './log.mjs'

const QUALITY_ORDER = ['128k', '320k', 'flac']

function errorText (err) {
  if (!err) return '未知错误'
  const message = err.message || ''
  if (message) return message
  return `${err.name || 'Error'}（脚本内部抛了空错误）`
}

const isTimeout = (message) => /超时|timeout|aborted|ETIMEDOUT|ESOCKETTIMEDOUT|EAI_AGAIN/i.test(message)

/**
 * 用一个平台的所有样本 + 所有音质去试，拿到一条能播的链接就返回。
 * 超时会重试一次：很多条目挂在自己的免费服务上（Render/Vercel），第一次访问是冷启动。
 */
async function tryPlatform (runner, platform, sampleList, qualities, deadlineAt) {
  let reason = ''
  let timedOut = false
  let attempts = 0

  for (const sample of sampleList) {
    for (const quality of qualities) {
      for (let round = 0; round < 2; round++) {
        if (Date.now() > deadlineAt) return { passed: null, reason: reason || '整体测试超时', timedOut: true }
        if (attempts >= CONFIG.maxAttemptsPerPlatform) return { passed: null, reason: reason || '尝试次数用尽', timedOut }

        attempts++
        const timeoutMs = round === 0 ? CONFIG.testTimeoutMs : CONFIG.retryTimeoutMs
        try {
          const url = await runner.getUrl({ source: platform, musicInfo: sample.musicInfo, quality, timeoutMs })
          if (!url) {
            reason = '没有返回链接（可能是版权限制/接口变更/样本过期）'
            break
          }
          const probe = await probeAudio(url, { timeoutMs: CONFIG.probeTimeoutMs })
          if (probe.ok) {
            return {
              passed: {
                platform,
                quality,
                sample: sample.label,
                contentType: probe.contentType,
                bytes: probe.bytes,
                duration: probe.duration ?? null,
                retried: round > 0,
                urlHead: url.slice(0, 80)
              },
              reason: '',
              timedOut: false
            }
          }
          reason = `链接不可用：${probe.reason}`
          break
        } catch (err) {
          const message = errorText(err)
          reason = `处理出错：${message}`
          if (isTimeout(message) && round === 0) {
            timedOut = true
            continue // 冷启动，给它第二次机会
          }
          if (isTimeout(message)) {
            timedOut = true
            return { passed: null, reason, timedOut }
          }
          break
        }
      }
    }
  }

  return { passed: null, reason: reason || '全部样本失败', timedOut }
}

/**
 * 真跑一遍条目：初始化 → 用样本歌曲要链接 → 请求链接确认是可播放的音频。
 * 只要有一个平台拿到可用链接就算通过。
 */
export async function testCandidate (candidate, samples, { verbose = false } = {}) {
  const started = Date.now()
  const deadlineAt = started + CONFIG.candidateTimeoutMs
  const report = { ok: false, platforms: [], pass: [], fail: [], errors: [], ms: 0 }
  let runner = null

  try {
    runner = new SourceRunner({
      code: candidate.code,
      filename: candidate.fileName || `${candidate.meta?.name || 'source'}.js`,
      timeoutMs: CONFIG.testTimeoutMs,
      verbose
    })

    const inited = await runner.init()
    // 先测有样本的平台，能在最多 3 个平台的预算里尽量测到真东西
    const platforms = Object.keys(inited.sources || {})
      .sort((a, b) => (samples[b]?.length || 0) - (samples[a]?.length || 0))
    report.platforms = platforms
    if (!platforms.length) {
      report.errors.push('初始化成功但没有注册任何平台')
      return report
    }

    // 平台之间并发：多条线路同时要链接，一条卡住不拖垮整条条目
    let tested = 0
    let cursor = 0
    let timingOut = 0
    const worker = async () => {
      while (cursor < platforms.length) {
        if (report.pass.length >= CONFIG.passPlatformsEnough) return
        if (tested >= CONFIG.maxPlatformsPerSource) return
        if (timingOut >= 3 || Date.now() > deadlineAt) return

        const platform = platforms[cursor++]
        const sampleList = samples[platform] || []
        if (!sampleList.length) {
          report.fail.push({ platform, reason: '没有可用的测试样本（详见 README 的 samples 说明）' })
          continue
        }
        tested++

        const declared = inited.sources[platform]?.qualitys || []
        const qualities = uniq([...declared.filter((q) => QUALITY_ORDER.includes(q)), ...QUALITY_ORDER]).slice(0, 3)

        const result = await tryPlatform(runner, platform, sampleList, qualities, deadlineAt)
        if (result.passed) report.pass.push(result.passed)
        else {
          report.fail.push({ platform, reason: result.reason })
          if (result.timedOut) timingOut++
        }
      }
    }
    await Promise.all(
      Array.from({ length: Math.min(CONFIG.platformConcurrency, platforms.length) }, worker)
    )

    const order = (p) => platforms.indexOf(p.platform)
    report.pass.sort((a, b) => order(a) - order(b))
    report.fail.sort((a, b) => order(a) - order(b))

    report.ok = report.pass.length > 0
    return report
  } catch (err) {
    report.errors.push(errorText(err))
    return report
  } finally {
    runner?.dispose()
    report.ms = Date.now() - started
  }
}
