/**
 * `install:local` / `uninstall:local` 的共享工具面。
 *
 * 两个脚本同源：都要探测 dsh CLI、以 `dsh.bundle` 字段发现本仓插件包、并在
 * **仓库根**锚定子进程执行 `dsh plugin` 子命令。把这些不能省的约束集中到这里，
 * 避免两份实现漂移——尤其 `discoverPlugins` 的判据必须与 dsh CLI 的
 * reconcilePlugins 判定 bundle 层的判据一致。
 *
 * 三条对 install / uninstall 均成立的硬约束：
 * 1. 子进程 cwd 一律锚定仓库根 —— dsh CLI 的 anchorPathSpec 按**调用目录**解析
 *    相对路径，脱离仓库根执行会把 `link:` 写成错误的绝对路径（见 run）。
 * 2. DSH_HOME 必须**显式确定**，不由本层静默回落 —— 见 resolveDshHome。
 * 3. profile 目录 = `$DSH_HOME/profiles/<name>`，与 dsh app-boot 的 resolveProfileDir
 *    对齐；home 由调用方解析一次后传入（见 resolveProfileDir）。
 *
 * `DSH_HOME` 与本脚本链上下游的关系：`resolveDshHome()` 把最终值**写回** `process.env`
 * ，且 `run()` 另支持按调用显式覆盖 env —— 两条路一起保证 `pnpm install` / `pnpm -r build`
 * / `dsh plugin ...` 全程落在同一个 home 上。仅靠「继承父进程 env」不够：交互选择路径下
 * 父进程 env 里 `DSH_HOME` 本就没有值，不写回就等于没下发（曾导致装进 `~/.dsh`）。
 *
 * @module scripts/base/install/shared
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

/** 仓库根（scripts/base/ 的上两级）。 */
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
/** 插件包所在目录。 */
export const PACKAGES_DIR = join(REPO_ROOT, 'packages')
/** 默认目标 dsh profile。 */
export const DEFAULT_PROFILE = 'web'
/** web profile 启动后的访问地址（收尾提示用）。 */
export const WEB_URL = 'http://127.0.0.1:3080'
/** 本仓插件要求的 dsh CLI 版本下界（缺 CLI 时的提示用）。 */
export const DSH_ENGINES = '>=0.1.5-rc.1'

/**
 * DSH_HOME 的两个候选：默认家目录，与插件开发隔离环境。
 * 后者让插件装进独立 profile，不污染日常使用的 `~/.dsh`。
 */
const DSH_HOME_CANDIDATES = [
  { home: join(homedir(), '.dsh'), note: '默认家目录', envar: '~/.dsh' },
  { home: join(homedir(), '.dsh-plugins-workspace'), note: '插件开发隔离环境', envar: '~/.dsh-plugins-workspace' },
]

/** 未带 DSH_HOME 且输入非法时的重试上限。 */
const MAX_HOME_ATTEMPTS = 3

/** 当前脚本名（`pnpm run install:local` 下为 install-local.mjs），用于拼可复制的示例命令。 */
function scriptName() {
  return basename(process.argv[1] ?? 'install-local.mjs')
}

/**
 * 拼「带 DSH_HOME 的示例命令」两行（install / uninstall 各一条）。
 * 脚本名动态取自 argv，不写死，便于 `--help`、错误信息与 README 之外的口径一致。
 * @returns 两行示例命令文本。
 */
function dshHomeExamples() {
  const script = scriptName()
  const peer = script.startsWith('uninstall') ? 'install-local.mjs' : 'uninstall-local.mjs'
  return [
    `  DSH_HOME=~/.dsh-plugins-workspace node scripts/install/${script}`,
    `  DSH_HOME=~/.dsh-plugins-workspace node scripts/install/${peer}`,
  ].join('\n')
}

/**
 * 打印错误并以给定退出码终止（默认 1）。
 * @param message - 面向用户的错误正文。
 * @param exitCode - 进程退出码。
 */
export function fail(message, exitCode = 1) {
  console.error(`\n[dsh-plugins] ${message}`)
  process.exit(exitCode)
}

/**
 * 解析命令行参数：`--profile <name>` / `--profile=<name>` / `-h` / `--help`，
 * 外加调用方声明的布尔开关（如 uninstall 的 `--yes`）。未知参数即失败退出。
 *
 * `-h/--help` 在此**同步**打印并退出，故它在脚本里必须排在 `resolveDshHome()`
 * 之前 —— 打印帮助不得触发 DSH_HOME 的交互提问。
 * @param argv - 参数数组（一般 `process.argv.slice(2)`）。
 * @param options.usage - `-h/--help` 与参数错误时打印的用法文本。
 * @param options.booleanFlags - 布尔开关定义 `{ name, long, short? }`；`--long` /
 *   `-short` 置真，`--long=<true|1|yes>` 显式赋值。
 * @returns `{ profile, flags }`，`flags` 为各布尔开关名到真假值的映射。
 */
export function parseArgs(argv, { usage, booleanFlags = [] }) {
  let profile = DEFAULT_PROFILE
  const flags = {}
  for (const flag of booleanFlags) flags[flag.name] = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]

    if (arg === '-h' || arg === '--help') {
      console.log(usage)
      process.exit(0)
    }

    if (arg === '--profile') {
      const value = argv[i + 1]
      if (!value || value.startsWith('-')) {
        fail(`--profile 缺少取值。\n\n${usage}`)
      }
      profile = value
      i += 1
      continue
    }

    if (arg.startsWith('--profile=')) {
      const value = arg.slice('--profile='.length)
      if (!value) {
        fail(`--profile 缺少取值。\n\n${usage}`)
      }
      profile = value
      continue
    }

    const toggle = booleanFlags.find((flag) => arg === flag.long || (flag.short !== undefined && arg === flag.short))
    if (toggle !== undefined) {
      flags[toggle.name] = true
      continue
    }

    const assign = booleanFlags.find((flag) => arg.startsWith(`${flag.long}=`))
    if (assign !== undefined) {
      const value = arg.slice(assign.long.length + 1)
      flags[assign.name] = value === 'true' || value === '1' || value === 'yes'
      continue
    }

    fail(`未知参数：${arg}\n\n${usage}`)
  }

  return { profile, flags }
}

/**
 * 确认 stdin / stdout 都是 TTY 且未声明 `CI`。
 * @returns 是否可进入交互选择。
 */
function isInteractive() {
  return process.stdin.isTTY === true && process.stdout.isTTY === true && !process.env.CI
}

/**
 * 交互式读一行（挂着 'line' 监听，stdin 关闭时以 null 收尾）。
 * @param prompt - 提问文本。
 * @param terminal - 是否按终端渲染（TTY 下置红字提示）。
 * @returns 用户输入（已 trim），或 null（EOF / stdin 关闭）。
 */
function askLine(prompt, terminal) {
  return new Promise((resolveAnswer) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal })
    let settled = false
    const settle = (value) => {
      if (settled) return
      settled = true
      rl.close()
      resolveAnswer(value)
    }
    rl.on('line', (line) => settle(line.trim()))
    // Ctrl-D / 管道 EOF：没有行可读，按「未选择」收尾（由调用方重问或 fail）。
    rl.on('close', () => settle(null))
    console.log(prompt)
  })
}

/**
 * 交互式选定 DSH_HOME 并回显结果；非法或空输入重问，超过重试上限即 fail。
 * @returns 生效的 DSH_HOME 绝对路径。
 */
async function promptDshHome() {
  const [defaultHome, isolatedHome] = DSH_HOME_CANDIDATES
  const menu = [
    '',
    '[dsh-plugins] 请选择本次安装 / 卸载使用的 DSH_HOME（profile 落点）：',
    `  1) ${defaultHome.envar}  （${defaultHome.note}，即 ${defaultHome.home}）`,
    `  2) ${isolatedHome.envar}  （${isolatedHome.note}，即 ${isolatedHome.home}）`,
    '  3) 其他路径（手动输入绝对路径）',
    '  未显式选择不会使用任何默认值。',
    '',
  ].join('\n')

  for (let attempt = 1; attempt <= MAX_HOME_ATTEMPTS; attempt += 1) {
    const answer = await askLine(menu, process.stdin.isTTY === true)
    if (answer === null) break
    if (answer === '1') return finishDshHome(defaultHome.home)
    if (answer === '2') return finishDshHome(isolatedHome.home)
    if (answer === '3') {
      const typed = await askLine('请输入 DSH_HOME 绝对路径（如 /tmp/dsh-home）：', false)
      if (typed === null) break
      if (typed.length > 0) return finishDshHome(typed)
      console.error('[dsh-plugins] 路径为空，请重新选择。')
      continue
    }
    console.error(`[dsh-plugins] 无效输入「${answer}」，请输入 1 / 2 / 3。`)
  }

  fail(
    `未能确定 DSH_HOME（交互选择 ${MAX_HOME_ATTEMPTS} 次均未取得有效输入）。\n\n` +
      `本脚本必须明确 DSH_HOME：默认家目录 ~/.dsh 是日常使用的 profile，` +
      `把插件装到那里会污染它；插件开发请用隔离环境 ~/.dsh-plugins-workspace。\n` +
      `可在命令行前置环境变量重跑（示例中的脚本名即当前脚本）：\n\n${dshHomeExamples()}`,
  )
}

/**
 * 回显最终选定的 DSH_HOME 并归一为绝对路径。
 * @param home - 用户选定的 home。
 * @returns home 的绝对路径。
 */
function finishDshHome(home) {
  return applyDshHome(home)
}

/**
 * 归一为绝对路径、**写回 `process.env.DSH_HOME`** 并回显；返回生效值。
 * 写回是硬要求：`home` 的消费者不止本进程（日志 / 前置检查），还有 `run()` 起的子进程
 * （`dsh plugin ...`）—— dsh CLI 由 `process.env.DSH_HOME` 决定 profile 落点，只返回
 * 不写回就等于没下发，CLI 会回落到 `~/.dsh`。
 * @param home - 待生效的 home（可为相对路径或含 `~`）。
 * @returns home 的绝对路径。
 */
function applyDshHome(home) {
  const resolvedHome = resolve(home)
  process.env.DSH_HOME = resolvedHome
  console.log(`[dsh-plugins] DSH_HOME 已选定：${resolvedHome}`)
  return resolvedHome
}

/**
 * 确定生效的 DSH_HOME（profile 根目录），返回绝对路径；**无环境变量时必显式选择，
 * 不静默回落 `~/.dsh`**：
 * - `process.env.DSH_HOME` 非空白 ⇒ 直接采信，不提问。
 * - 未设或空白 + 可交互（stdin/stdout 均 TTY 且未设 `CI`）⇒ 打印候选菜单，要求显式输入
 *   编号（无「回车即默认」），非法 / 空输入重问，超过重试上限即 fail。
 * - 未设或空白 + 不可交互 ⇒ 直接 fail，并在报错里给出两条可复制的示例命令。
 * 两条分支都会把最终值**写回 `process.env.DSH_HOME`**（见 applyDshHome），使后续所有
 * 子进程（`dsh plugin ...`）与 CLI 自身看到的 home 完全一致 —— dsh CLI 正是按该环境变量
 * 解析 profile 落点。
 * @returns 生效的 DSH_HOME 绝对路径（调用方把它传给 resolveProfileDir）。
 */
export async function resolveDshHome() {
  const fromEnv = process.env.DSH_HOME
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return applyDshHome(fromEnv.trim())
  }

  if (isInteractive()) return promptDshHome()

  fail(
    '未设置 DSH_HOME，且当前不是交互终端，无法询问该装到哪个 profile。\n\n' +
      '为什么必须显式：DSH_HOME 决定 profile 落点，其默认值 ~/.dsh 是你日常使用的 profile，' +
      '未显式指定就把插件装进去会污染它。两个候选：\n' +
      DSH_HOME_CANDIDATES.map((c) => `  - ${c.envar}（${c.note}）`).join('\n') +
      '\n\n请带上 DSH_HOME 重跑（示例中的脚本名即当前脚本）：\n\n' +
      dshHomeExamples(),
  )
}

/**
 * 探测 dsh CLI 是否在 PATH 上，返回版本串；缺失或损坏即失败退出。
 * @returns `dsh --version` 的输出（可能为空串）。
 */
export function ensureDshCli() {
  const probe = spawnSync('dsh', ['--version'], { cwd: REPO_ROOT, encoding: 'utf8' })

  if (probe.error) {
    fail(
      `未找到 dsh CLI（${probe.error.code ?? probe.error.message}）。\n` +
        `本仓插件要求 dsh ${DSH_ENGINES}，请先装好 dsh CLI 再重跑。`,
    )
  }

  if (probe.status !== 0) {
    fail(`dsh --version 退出码 ${probe.status}，CLI 可能已损坏。`)
  }

  return (probe.stdout ?? '').trim()
}

/**
 * 遍历 packages/，以 package.json 的 `dsh.bundle` 字段判定插件包。
 * 这与 dsh CLI reconcilePlugins 判定 bundle 层的判据一致，可自动排除纯源码共享库。
 * @returns `{ dir, spec, name }[]`——目录名、`./packages/<dir>` 规格、包名。
 */
export function discoverPlugins() {
  if (!existsSync(PACKAGES_DIR)) {
    fail(`未找到 packages/ 目录：${PACKAGES_DIR}`)
  }

  const dirs = readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort()

  const plugins = []

  for (const dir of dirs) {
    const spec = `./packages/${dir}`
    const manifestPath = join(PACKAGES_DIR, dir, 'package.json')

    if (!existsSync(manifestPath)) continue

    let manifest
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    } catch (err) {
      fail(`解析 ${spec}/package.json 失败：${err.message}`)
    }

    if (manifest?.dsh?.bundle) {
      plugins.push({ dir, spec, name: manifest.name ?? dir })
    }
  }

  return plugins
}

/**
 * 在**仓库根**执行命令，stdio 直通；返回退出码（spawn 本身失败返回 null）。
 * cwd 锚定仓库根是硬约束：dsh CLI 的 anchorPathSpec 按调用目录解析相对路径规格。
 *
 * `env` 为**显式覆盖**：调用方传入 `{ DSH_HOME: home }` 时，该值对本子进程成为事实，
 * 不再依赖父进程 env 里恰好有它（`run()` 不在 `env` 里塞别的变量，PATH 等仍由继承提供）。
 * 对 `dsh` 调用一律显式带上它 —— 否则「是否下发 DSH_HOME」就只是继承的巧合。
 * @param command - 可执行名（如 `pnpm` / `dsh`）。
 * @param args - 参数数组。
 * @param env - 子进程的环境变量覆盖项（与父进程 env 合并）；省略即纯继承。
 * @returns 子进程退出码，或 null（无法 spawn）。
 */
export function run(command, args, env = undefined) {
  const spawnEnv = env ? { ...process.env, ...env } : undefined
  const result = spawnSync(command, args, { cwd: REPO_ROOT, stdio: 'inherit', env: spawnEnv })

  if (result.error) {
    console.error(`\n[dsh-plugins] 无法执行 ${command}：${result.error.message}`)
    return null
  }

  return result.status
}

/**
 * 解析 profile 目录：`<home>/profiles/<name>`，与 dsh app-boot 的 resolveProfileDir
 * 对齐。home 必须由调用方用 `await resolveDshHome()` 解析一次后传入 —— 本函数保持
 * 纯函数，避免在同一次运行里二次询问 DSH_HOME。
 * @param profile - profile 名（`--profile <name>`）。
 * @param home - 生效的 DSH_HOME 绝对路径（`await resolveDshHome()`）。
 * @returns profile 目录绝对路径（可能尚不存在）。
 */
export function resolveProfileDir(profile, home) {
  return join(resolve(home), 'profiles', profile)
}

/**
 * 读取 profile 已安装依赖名（其 package.json 的 `dependencies` 键集）。
 * profile 未初始化（目录或 manifest 缺失）时返回 null，供调用方幂等短路。
 * @param profile - profile 名。
 * @param home - 生效的 DSH_HOME 绝对路径（`await resolveDshHome()`）。
 * @returns 依赖包名数组；profile 未初始化则为 null。
 */
export function readProfileDependencies(profile, home) {
  const manifestPath = join(resolveProfileDir(profile, home), 'package.json')
  if (!existsSync(manifestPath)) return null

  let manifest
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch (err) {
    fail(`解析 profile「${profile}」的 package.json 失败（${manifestPath}）：${err.message}`)
  }

  return Object.keys(manifest?.dependencies ?? {})
}
