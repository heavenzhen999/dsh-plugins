#!/usr/bin/env node
/**
 * 批量从 dsh profile 卸载本仓插件（根 package.json 的 `uninstall:local`）。
 *
 * `install:local` 的逆操作：解析 DSH_HOME（profile 落点）→ 探测 dsh CLI → 以
 * `dsh.bundle` 字段发现本仓插件包 → 与 profile 已装依赖求交集（幂等：未装的跳过）
 * → 打印清单并 y/N 确认（`--yes` 跳过）→ 逐包
 * `dsh plugin --profile <p> remove <name>`（fail-fast）。
 *
 * 通用工具面见 ../base/install/shared.mjs，与 install-local.mjs 共用。
 *
 * 三条不能省的约束：
 * 1. DSH_HOME 必须与安装时一致 —— 未带环境变量时交互选择（无 TTY 直接报错），不静默
 *    回落 `~/.dsh`：装到隔离环境 ~/.dsh-plugins-workspace 的插件，若默默按 `~/.dsh`
 *    卸载会「什么都没卸掉」。`-h/--help` 在解析 DSH_HOME 之前返回。
 * 2. remove 用**包名**（如 `@heavenzhen999/dsh-git-worktree`），不是路径 —— dsh plugin
 *    把参数转发给 profile 目录下的 `pnpm remove`，pnpm 按名删除依赖。
 * 3. 只对 profile 里**确已安装**的本仓包执行 remove —— `pnpm remove <未装包>` 会以
 *    ERR_PNPM_CANNOT_REMOVE_MISSING_DEPS 退出 1，且此时 dsh 不会 reconcile bundles。
 *    先读 profile package.json 的 dependencies 求交集，天然幂等、无错误噪音。
 *
 * 成功 remove 后，dsh plugin 的 reconcilePlugins 会自动把该包从 `dsh.profile.bundles`
 * 层列表移除，无需本脚本手动改写 profile。
 */

import { basename } from 'node:path'
import { createInterface } from 'node:readline'

import {
  DEFAULT_PROFILE,
  REPO_ROOT,
  WEB_URL,
  discoverPlugins,
  ensureDshCli,
  fail,
  parseArgs,
  readProfileDependencies,
  resolveDshHome,
  resolveProfileDir,
  run,
} from '../base/install/shared.mjs'

/** 当前脚本名（`pnpm run uninstall:local` 下为 uninstall-local.mjs），用于拼示例命令。 */
const SCRIPT = basename(process.argv[1] ?? 'uninstall-local.mjs')

const USAGE = `用法：pnpm uninstall:local [--profile <name>] [--yes]

  --profile <name>  目标 dsh profile，默认 ${DEFAULT_PROFILE}
  -y, --yes         跳过 y/N 确认直接卸载（用于脚本化 / CI）
  -h, --help        打印本帮助

DSH_HOME 决定 profile 的落点（profile 目录 = $DSH_HOME/profiles/<name>）；必须与安装
时一致，否则会按错误的 profile 卸载（什么都不卸）。两个常用候选：

  ~/.dsh                     默认家目录（dsh 日常使用）
  ~/.dsh-plugins-workspace   插件开发隔离环境（装插件专用，不污染 ~/.dsh）

未设置 DSH_HOME 时：交互终端里会提示你显式选择（不会回车即默认）；非交互终端
（无 TTY 或设了 CI）直接报错退出，此时必须显式传入，例如：

  DSH_HOME=~/.dsh-plugins-workspace node scripts/install/${SCRIPT}
`

/** `--yes` / `-y`：跳过交互确认。 */
const YES_FLAG = { name: 'yes', long: '--yes', short: '-y' }

/**
 * 同步问一句 y/N，返回是否肯定。
 * 仅 `y` / `yes`（大小写不敏感）视为肯定；空输入、EOF、非交互 stdin 一律视为否，
 * 保证「未明确同意即不动 profile」。
 * @param question - 提问文本。
 * @returns Promise<boolean> 是否确认。
 */
function confirm(question) {
  return new Promise((resolveAnswer) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    // 只 settle 一次：question 回调里的 rl.close() 会**同步**再触发 'close' 监听器，
    // 故必须先置 settled 守卫再 close，让用户输入优先于 EOF 兜底——否则 'close' 的
    // settle(false) 会抢在 question 回调的 settle(true) 之前 resolve，令 y 也被判为取消。
    let settled = false
    const settle = (value) => {
      if (settled) return
      settled = true
      rl.close()
      resolveAnswer(value)
    }
    rl.question(question, (answer) => settle(/^(y|yes)$/i.test(answer.trim())))
    // 管道 EOF / Ctrl-D / 非交互 stdin：question 回调不触发时，靠 close 兜底为否。
    rl.on('close', () => settle(false))
  })
}

/** 卸载中断时打印「已移除 / 失败于此 / 尚未处理」三段清单与续卸命令。 */
function reportInterrupted({ profile, targets, removed, failedAt, failedCode }) {
  const pending = targets.slice(removed.length + 1)

  const lines = [
    `卸载失败于 ${failedAt.name}（退出码 ${failedCode}）。`,
    '',
    `已移除（${removed.length}）：`,
    ...(removed.length ? removed.map((p) => `  - ${p.name}`) : ['  （无）']),
    `失败于此（1）：`,
    `  - ${failedAt.name}`,
    `尚未处理（${pending.length}）：`,
    ...(pending.length ? pending.map((p) => `  - ${p.name}`) : ['  （无）']),
  ]

  if (pending.length) {
    lines.push(
      '',
      '修复后手动续卸剩余包（仓库根执行）：',
      ...pending.map((p) => `  dsh plugin --profile ${profile} remove ${p.name}`),
    )
  }

  fail(lines.join('\n'), failedCode || 1)
}

async function main() {
  // parseArgs 会在 -h/--help 时同步打印并退出，故必须排在 DSH_HOME 解析之前。
  const { profile, flags } = parseArgs(process.argv.slice(2), {
    usage: USAGE,
    booleanFlags: [YES_FLAG],
  })
  const home = await resolveDshHome()
  // 显式下发给每个子进程：不只依赖 resolveDshHome 写回 process.env 这一层保险，
  // 让「DSH_HOME 已下发」成为可断言的事实而非继承的巧合。
  const dshEnv = { DSH_HOME: home }
  const dshVersion = ensureDshCli()
  const plugins = discoverPlugins()

  if (!plugins.length) {
    fail(`packages/ 下未发现任何含 dsh.bundle 字段的插件包。`)
  }

  console.log(`[uninstall:local] 仓库根      ：${REPO_ROOT}`)
  console.log(`[uninstall:local] dsh CLI     ：${dshVersion || '(版本未知)'}`)
  console.log(`[uninstall:local] DSH_HOME    ：${home}`)
  console.log(`[uninstall:local] 目标 profile：${profile}（${resolveProfileDir(profile, home)}）`)

  // profile 未初始化：无从卸载，幂等短路（不报错）。
  const installedDeps = readProfileDependencies(profile, home)
  if (installedDeps === null) {
    console.log(`\n[uninstall:local] profile「${profile}」未初始化（无 package.json），无可卸载。`)
    return
  }

  const installedSet = new Set(installedDeps)
  const targets = plugins.filter((p) => installedSet.has(p.name))
  const skipped = plugins.filter((p) => !installedSet.has(p.name))

  // profile 里一个本仓插件都没装：幂等短路。
  if (!targets.length) {
    console.log(`\n[uninstall:local] profile「${profile}」未安装任何本仓插件，无需卸载。`)
    return
  }

  console.log(`\n将从 profile「${profile}」移除 ${targets.length} 个本仓插件：`)
  for (const plugin of targets) {
    console.log(`  - ${plugin.name}（${plugin.spec}）`)
  }
  if (skipped.length) {
    console.log(`\n跳过 ${skipped.length} 个未安装的本仓插件：`)
    for (const plugin of skipped) {
      console.log(`  - ${plugin.name}`)
    }
  }

  if (!flags.yes) {
    const ok = await confirm('\n确认卸载以上插件？[y/N] ')
    if (!ok) {
      console.log('\n[uninstall:local] 已取消，未对 profile 做任何改动。')
      return
    }
  }

  // 逐包卸载，fail-fast（对称 install:local）
  console.log(`\n==> dsh plugin --profile ${profile} remove <name>`)
  const removed = []

  for (const [index, plugin] of targets.entries()) {
    console.log(`\n--- (${index + 1}/${targets.length}) remove ${plugin.name}`)
    const removeCode = run('dsh', ['plugin', '--profile', profile, 'remove', plugin.name], dshEnv)

    if (removeCode === null) {
      reportInterrupted({ profile, targets, removed, failedAt: plugin, failedCode: 1 })
    }
    if (removeCode !== 0) {
      reportInterrupted({ profile, targets, removed, failedAt: plugin, failedCode: removeCode })
    }

    removed.push(plugin)
  }

  console.log(`\n[uninstall:local] 已从 profile「${profile}」移除 ${removed.length} 个本仓插件：`)
  for (const plugin of removed) {
    console.log(`  - ${plugin.name}`)
  }
  console.log(`\n[uninstall:local] 重启 dsh web 后生效（${WEB_URL}）。`)
}

main().catch((err) => {
  fail(err instanceof Error ? (err.stack ?? err.message) : String(err))
})
