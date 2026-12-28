/**
 * 门禁共享执行器：按序执行步骤、透传输出并逐条落盘 `logs/<name>.log`。
 *
 * 负责清 git 环境变量、前置仓库二进制 PATH、本地降低调度优先级与输出汇总；用法错误与失败退出也由此处统一给出。
 *
 * @module scripts/check-all/run
 */

import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { constants, getPriority, setPriority } from 'node:os'
import { delimiter, join } from 'node:path'
import { REPO_ROOT } from '../base/core/repo.mjs'

/** 命令行用法错误：输出原因并立即失败。 */
export function fail(message) {
  console.error(`check:all 失败：${message}`)
  process.exit(1)
}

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

/** 仓库自带的二进制目录，前置到 PATH 使裸命令名解析到本地版本。 */
const LOCAL_BIN = join(REPO_ROOT, 'node_modules', '.bin')

/** 按序执行步骤并输出汇总；任一失败以退出码 1 结束。 */
export function runSteps(steps) {
  const logsDir = join(REPO_ROOT, 'logs')
  mkdirSync(logsDir, { recursive: true })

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
}
