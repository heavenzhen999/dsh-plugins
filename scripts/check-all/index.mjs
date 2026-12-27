/**
 * `pnpm check:all` —— 门禁聚合执行器。
 *
 * 清单唯一真源是 `scripts/check-all/gates.mjs` 的 `STEPS` 与 `CI_JOBS`；本脚本负责按序执行、透传输出、
 * 逐条落盘（`logs/<name>.log`，头部两行 + 末行退出码，见 `docs/门禁规范.md` §4）。
 * `--ci-matrix` 输出 CI 矩阵 JSON（不执行门禁）；`--only <名,...>` 只执行指定门禁（CI 分组 job 用）。
 * 本地（`CI` 非 `true`）执行时降低自身与子进程的调度优先级，避免抢占前台应用；CI 各 job 独占 runner，不降级。
 *
 * `STEPS` 里的命令是裸命令名（`oxlint` / `oxfmt` / `tsc` / `pnpm`），经 `shell` 解析。
 * 执行前把仓库的 `node_modules/.bin` 前置进 `PATH`：经 `pnpm` 调用时 pnpm 本来就会加，
 * 但 `.githooks` 里的钩子是直接 `node scripts/check-all/index.mjs`，此时调用方的 PATH 决定一切——
 * 系统里没装 `oxfmt` 就会报 `command not found`，与代码是否合规无关。前置后两条入口
 * 解析到同一批二进制，门禁读数不再取决于谁在调用。
 *
 * @module scripts/check-all
 */

import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { constants, getPriority, setPriority } from 'node:os'
import { delimiter, join } from 'node:path'
import { STEPS, buildCiMatrix } from './gates.mjs'
import { REPO_ROOT } from '../base/core/repo.mjs'

/** 命令行用法错误：输出原因并立即失败。 */
function fail(message) {
  console.error(`check:all 失败：${message}`)
  process.exit(1)
}

/** 解析 `--ci-matrix` 与 `--only`：返回矩阵模式或要执行的门禁名集合。 */
function parseInvocation(args) {
  let matrix = false
  let only
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--ci-matrix') {
      matrix = true
    } else if (arg === '--only' || arg.startsWith('--only=')) {
      const value = arg === '--only' ? args[++index] : arg.slice('--only='.length)
      if (value === undefined || value === '') fail('`--only` 需要逗号分隔的门禁名')
      if (only !== undefined) fail('`--only` 只能出现一次')
      only = value.split(',').map((name) => name.trim())
    } else {
      fail(`未知参数：${arg}`)
    }
  }
  if (matrix && only !== undefined) fail('`--ci-matrix` 与 `--only` 不能同时使用')
  if (only === undefined) return { matrix, only: undefined }
  const known = new Set(STEPS.map((step) => step.name))
  const selected = new Set()
  for (const name of only) {
    if (name === '') fail('`--only` 的门禁名不能为空')
    if (!known.has(name)) fail(`\`--only\` 含有未知门禁：${name}`)
    if (selected.has(name)) fail(`\`--only\` 中的门禁重复：${name}`)
    selected.add(name)
  }
  return { matrix, only: selected }
}

const invocation = parseInvocation(process.argv.slice(2))
if (invocation.matrix) {
  writeFileSync(1, `${JSON.stringify(buildCiMatrix())}\n`)
  process.exit(0)
}
const steps = invocation.only === undefined ? STEPS : STEPS.filter((step) => invocation.only.has(step.name))

const logsDir = join(REPO_ROOT, 'logs')
mkdirSync(logsDir, { recursive: true })

/** 仓库自带的二进制目录，前置到 PATH 使裸命令名解析到本地版本。 */
const LOCAL_BIN = join(REPO_ROOT, 'node_modules', '.bin')

/**
 * git 钩子运行时会导出这些变量（`GIT_DIR` 指向本次提交的仓库）。
 * 子进程会继承它们，于是测试在临时目录里跑的 `git init` / `git commit`
 * 全部被劫持到真仓库——`pre-commit` 曾因此在提交过程中改写本仓历史。
 * 跑门禁前一律清掉，让每条 git 命令按自己的 cwd 定位仓库。
 */
const GIT_ENV_KEYS = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_PREFIX',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_QUARANTINE_PATH',
]
const env = { ...process.env, PATH: `${LOCAL_BIN}${delimiter}${process.env.PATH ?? ''}` }
for (const key of GIT_ENV_KEYS) delete env[key]

if (process.env.CI !== 'true') {
  try {
    const target = constants.priority.PRIORITY_BELOW_NORMAL
    if (getPriority(0) < target) setPriority(0, target)
  } catch {
    // 平台不支持调整调度优先级时照常执行门禁。
  }
}

const results = []
for (const step of steps) {
  const started = new Date().toISOString()
  console.log(`\n=== ${step.name} ===`)
  const result = spawnSync(step.command, { cwd: REPO_ROOT, shell: true, encoding: 'utf8', env })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  process.stdout.write(output)
  const exit = result.status ?? 1
  const header = `# command: ${step.command}\n# started: ${started}\n`
  writeFileSync(join(logsDir, `${step.name.replaceAll(':', '-')}.log`), `${header}${output}\n# exit: ${exit}\n`)
  results.push({ name: step.name, exit })
}

const failed = results.filter((item) => item.exit !== 0)
console.log('')
for (const item of results) console.log(`${item.exit === 0 ? 'ok  ' : 'FAIL'} ${item.name}`)
if (failed.length > 0) {
  console.log(`\ncheck:all 失败（${failed.length}/${results.length} 项）`)
  process.exit(1)
}
console.log(`\ncheck:all 通过（${results.length} 项）`)
