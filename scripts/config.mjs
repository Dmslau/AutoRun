const num = (value, fallback) => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

export const CONFIG = {
  // ── 搜索 ────────────────────────────────────────────────
  // 每个关键词都会调一次 search/repositories，结果按 full_name 合并。
  // 关键词里的中文一律写成 \u 转义：仓库是公开的，不想被关键词反查到。
  searchQueries: [
    // 原则：一定要落到「源」上，否则搜到的大半是客户端（desktop/mobile）的 fork，
    // 以及「支持本站源」的第三方播放器。带 in:name 的几条召回率最高。
    'lx \u97f3\u6e90',
    'lx-source in:name',
    'lx-music-source in:name',
    'lxmusic-source in:name',
    'lx-source in:description',
    '\u97f3\u6e90 in:description \u6d1b\u96ea',
    '\u6d1b\u96ea \u97f3\u6e90 in:name,description,readme',
    '\u6d1b\u96ea\u97f3\u4e50 \u81ea\u5b9a\u4e49\u6e90 in:name,description,readme',
    'music-source in:name',
    'lxmusic \u97f3\u6e90 in:description',
    '\u81ea\u5b9a\u4e49\u97f3\u6e90 in:description',
    'topic:lx-music'
  ],
  searchPerPage: 100,
  searchPages: 2, // 每个关键词最多翻几页（search 配额 30 次/分钟，10 关键词 × 2 页 = 20 次安全）

  // 精选种子仓库：活跃的 source 合集仓，命中密度远高于关键词搜索的随机结果。
  // 搜索本身仍会跑，这份清单只是保证「高密度仓库」一定进入候选，并排在最前面。
  seedRepos: [
    'guoyue2010/lxmusic-',
    'ZxwyWebSite/lx-script',
    'ZxwyWebSite/lx-source',
    'laosunmaker/New_lxmusic_source',
    'cc2415/lx-custom-music-source',
    'ycquah00/lx-music-source-v5',
    'javon4016/xgzy-mysources',
    'pronii/lx-music-qdy-mini',
    'yanghook730-sketch/lx-music-source-yuanli',
    'fengyvle/yyt-music-sources',
    'peakshuoera/lx-music-source-manager',
    'wwnbalone/lx-manager',
    'NeoDtime/lxmusic-source3',
    'sphenoid-111/LXmusicyy',
    'lczj1215/lx-music',
    'a97083435/lxmusic-source',
    'LXJ-George666/LXMusic-Yinyuan',
    'pdone/lx-music-source'
  ],

  // ── 时间与数量闸门 ──────────────────────────────────────
  maxRepoAgeDays: num(process.env.MAX_REPO_AGE_DAYS, 180), // 仓库半年没动静就不看
  maxFileAgeDays: num(process.env.MAX_FILE_AGE_DAYS, 180), // 单个 js 文件半年没更新也不看
  maxRepos: num(process.env.MAX_REPOS, 160),
  maxFilesPerRepo: num(process.env.MAX_FILES_PER_REPO, 30),
  maxCommitLookups: num(process.env.MAX_COMMIT_LOOKUPS, 2500),
  maxCandidates: num(process.env.MAX_CANDIDATES, 300),
  repoConcurrency: num(process.env.REPO_CONCURRENCY, 4), // 收集阶段同时处理几个仓库
  collectConcurrency: num(process.env.COLLECT_CONCURRENCY, 16), // 单个仓库内并发查 commits?path 的路数（4×16=64）
  targetCount: num(process.env.TARGET_COUNT, 10),

  // ── 文件体积过滤 ────────────────────────────────────────
  minFileBytes: 5_000,
  maxFileBytes: 600_000,

  // ── 测试 ────────────────────────────────────────────────
  // 候选级 12 路、单源内部平台级 4 路。
  // 实测调到 24 路会把 runner 到各家音源接口的连接打满，超时/fetch failed 暴增、全员失败，别再加了。
  testConcurrency: num(process.env.TEST_CONCURRENCY, 12),
  downloadConcurrency: num(process.env.DOWNLOAD_CONCURRENCY, 16), // 下载候选文件的并发
  platformConcurrency: num(process.env.PLATFORM_CONCURRENCY, 4),
  passPlatformsEnough: 2, // 已经有 2 个平台通过就不用再测剩下的平台
  testTimeoutMs: num(process.env.TEST_TIMEOUT_MS, 9_000), // 单次 handler 调用上限
  retryTimeoutMs: num(process.env.RETRY_TIMEOUT_MS, 16_000), // 超时后重试一次，给冷启动的服务留时间
  probeTimeoutMs: 12_000, // 单条链接探测上限
  minDurationSec: num(process.env.MIN_DURATION_SEC, 30), // 音频短于这个时长视为过期提示音/试听片段，判不通过
  minAudioBytesFallback: 250_000, // 解析不出时长时，文件小于这个字节数也视为提示音
  candidateTimeoutMs: 35_000, // 单个候选整体测试上限
  testBudgetMs: num(process.env.TEST_BUDGET_MS, 20 * 60_000), // 整轮测试总预算，到点只跑完手上的
  maxPlatformsPerSource: 5, // 一个脚本最多测几个平台
  maxAttemptsPerPlatform: 4, // 单个平台最多试几次，防止死源把时间耗光
  maxSamplesPerPlatform: 3,

  // ── 选源 ────────────────────────────────────────────────
  // 已选中的条目里，如果已经有 2 个覆盖同一组平台，就不再选第三个雷同的
  softPlatformOverlap: 2,

  // 上一轮仍然能通过的条目优先复用，占住原来的槽位（1.js、2.js…），新发现的只补空位。
  // 想让榜单每天有点轮换，就把它调小，比如 8 表示至少留 2 个槽位给新源。
  carryOverMax: num(process.env.CARRY_OVER_MAX, 10),

  // 明显不是 source 集合的仓库
  excludeRepos: [
    /lyswhut\//i,
    /lx-?music[-_.]?(desktop|mobile|android|ios|web|app)\b/i,
    /lx-?music[-_.]?desktop$/i
  ],

  // 自己这个仓库：镜像文件会命中搜索关键词，必须排除，否则会把上一轮的产出当成上游再抓一遍
  selfRepos: [process.env.GITHUB_REPOSITORY].filter(Boolean),

  // 明显不是 source 脚本的路径
  excludePathPatterns: [
    /(^|\/)node_modules\//i,
    /(^|\/)\.github\//i,
    /(^|\/)(test|tests|__tests__|docs?|demo|example|examples)\//i,
    /(^|\/)dist\//i
  ]
}
