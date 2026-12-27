#!/usr/bin/env node
/**
 * 批量安装本仓插件到 dsh profile（根 package.json 的 `install:local`）。
 *
 * 流程：解析 DSH_HOME（profile 落点）→ 探测 dsh CLI → 以 package.json 的 `dsh.bundle`
 *       字段发现插件包 → `pnpm install` 同步 workspace 依赖 → `pnpm -r build` 全量构建 →
 *       逐包 `dsh plugin --profile <p> add ./packages/<dir>`。
 *
 * 通用工具面（CLI 探测 / 插件发现 / 仓库根锚定执行 / 参数解析 / DSH_HOME 与 profile 解析）
 * 见 ../base/install/shared.mjs，与 uninstall-local.mjs 共用。
 *
 * 本脚本特有的三条不能省的约束：
 * 1. DSH_HOME 必须显式确定 —— 未带环境变量时交互选择（无 TTY 直接报错），不静默回落
 *    `~/.dsh`，避免把插件误装进日常使用的 profile；见 resolveDshHome。`-h/--help`
 *    在解析 DSH_HOME 之前返回，打印帮助绝不触发提问。
 * 2. 构建前先同步依赖 —— 合并 / 切分支后 `pnpm-lock.yaml` 会新于 `node_modules/`，
 *    新并入的包（如 2026-09-12 并入的 dsh-ui-plus）其 `node_modules/` 尚不存在，
 *    此状态下 `pnpm -r build` 会以「Cannot find type definition file for 'node'」
 *    （TS2688）之类的假故障告终。脚本自己补这一步，`install:local` 才是名副其实的
 *    「一条命令装完」，而不是要靠人记得先跑 `pnpm install`。
 * 3. 必须先 build 再 add —— 各包 tsdown 配的是 `clean: false`，跳过构建会把陈旧 `lib/`
 *    装进 profile，导致「改了没生效」的误判。
 */

import { basename } from 'node:path'

import {
  DEFAULT_PROFILE,
  REPO_ROOT,
  WEB_URL,
  discoverPlugins,
  ensureDshCli,
  fail,
  parseArgs,
  resolveDshHome,
  resolveProfileDir,
  run,
} from '../base/install/shared.mjs'

/** 当前脚本名（`pnpm run install:local` 下为 install-local.mjs），用于拼示例命令。 */
const SCRIPT = basename(process.argv[1] ?? 'install-local.mjs')

const USAGE = `用法：pnpm install:local [--profile <name>]

  --profile <name>  目标 dsh profile，默认 ${DEFAULT_PROFILE}
  -h, --help        打印本帮助

DSH_HOME 决定 profile 的落点（profile 目录 = $DSH_HOME/profiles/<name>）；它同时
传给每一步子进程（pnpm install / pnpm -r build / dsh plugin add）。两个常用候选：

  ~/.dsh                     默认家目录（dsh 日常使用）
  ~/.dsh-plugins-workspace   插件开发隔离环境（装插件专用，不污染 ~/.dsh）

未设置 DSH_HOME 时：交互终端里会提示你显式选择（不会回车即默认）；非交互终端
（无 TTY 或设了 CI）直接报错退出，此时必须显式传入，例如：

  DSH_HOME=~/.dsh-plugins-workspace node scripts/install/${SCRIPT}
`

/** 安装中断时打印「已装成功 / 失败于此 / 尚未处理」三段清单与续装命令。 */
function reportInterrupted({ profile, plugins, installed, failedAt, failedCode }) {
  const pending = plugins.slice(installed.length + 1)

  const lines = [
    `安装失败于 ${failedAt.spec}（退出码 ${failedCode}）。`,
    '',
    `已装成功（${installed.length}）：`,
    ...(installed.length ? installed.map((p) => `  - ${p.spec}`) : ['  （无）']),
    `失败于此（1）：`,
    `  - ${failedAt.spec}`,
    `尚未处理（${pending.length}）：`,
    ...(pending.length ? pending.map((p) => `  - ${p.spec}`) : ['  （无）']),
  ]

  if (pending.length) {
    lines.push(
      '',
      '修复后手动续装剩余包（仓库根执行）：',
      ...pending.map((p) => `  dsh plugin --profile ${profile} add ${p.spec}`),
    )
  }

  fail(lines.join('\n'), failedCode || 1)
}

async function main() {
  // parseArgs 会在 -h/--help 时同步打印并退出，故必须排在 DSH_HOME 解析之前。
  const { profile } = parseArgs(process.argv.slice(2), { usage: USAGE })
  const home = await resolveDshHome()
  // 显式下发给每个子进程：不只依赖 resolveDshHome 写回 process.env 这一层保险，
  // 让「DSH_HOME 已下发」成为可断言的事实而非继承的巧合。
  const dshEnv = { DSH_HOME: home }
  const dshVersion = ensureDshCli()
  const plugins = discoverPlugins()

  if (!plugins.length) {
    fail(`packages/ 下未发现任何含 dsh.bundle 字段的插件包。`)
  }

  console.log(`[install:local] 仓库根      ：${REPO_ROOT}`)
  console.log(`[install:local] dsh CLI     ：${dshVersion || '(版本未知)'}`)
  console.log(`[install:local] DSH_HOME    ：${home}`)
  console.log(`[install:local] 目标 profile：${profile}（${resolveProfileDir(profile, home)}）`)
  console.log(`[install:local] 待装插件（${plugins.length}）：${plugins.map((p) => p.dir).join(', ')}`)

  // 阶段一：依赖同步（构建的硬前置）
  // `--config.confirmModulesPurge=false`：本脚本常被 CI / 代理等无 TTY 环境调用，而
  // node_modules 需重建时 pnpm 默认要求交互确认，无 TTY 会直接以
  // ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY 中止（pnpm 官方提示的做法即是关掉确认）。
  console.log('\n==> [1/3] pnpm install')
  const installCode = run('pnpm', ['install', '--config.confirmModulesPurge=false'], dshEnv)
  if (installCode === null) {
    fail('无法执行 pnpm，请确认 pnpm 11.x 已安装并在 PATH 上。')
  }
  if (installCode !== 0) {
    fail(`依赖同步失败（退出码 ${installCode}），已中止，未执行构建与安装。`, installCode)
  }

  // 阶段二：全量构建（拓扑序；dsh-plugin-shared 无 build 脚本，pnpm -r 自动跳过）
  console.log('\n==> [2/3] pnpm -r build')
  const buildCode = run('pnpm', ['-r', 'build'], dshEnv)
  if (buildCode === null) {
    fail('无法执行 pnpm，请确认 pnpm 11.x 已安装并在 PATH 上。')
  }
  if (buildCode !== 0) {
    fail(`构建失败（退出码 ${buildCode}），已中止，未执行任何安装。`, buildCode)
  }

  // 阶段三：逐包安装，fail-fast
  console.log(`\n==> [3/3] dsh plugin --profile ${profile} add ./packages/<dir>`)
  const installed = []

  for (const [index, plugin] of plugins.entries()) {
    console.log(`\n--- (${index + 1}/${plugins.length}) ${plugin.spec}`)
    const addCode = run('dsh', ['plugin', '--profile', profile, 'add', plugin.spec], dshEnv)

    if (addCode === null) {
      reportInterrupted({ profile, plugins, installed, failedAt: plugin, failedCode: 1 })
    }
    if (addCode !== 0) {
      reportInterrupted({ profile, plugins, installed, failedAt: plugin, failedCode: addCode })
    }

    installed.push(plugin)
  }

  console.log(`\n[install:local] 已安装 ${installed.length} 个插件到 profile「${profile}」：`)
  for (const plugin of installed) {
    console.log(`  - ${plugin.dir}（${plugin.name}）`)
  }
  console.log(`\n[install:local] 重启 dsh web 后打开 ${WEB_URL}`)
}

main().catch((err) => {
  fail(err instanceof Error ? (err.stack ?? err.message) : String(err))
})
