#!/usr/bin/env node
/**
 * dsh-figma-mcp — 随包技能的构建守卫。
 *
 * 技能的可见性只有一个前提：`SKILL.md` 与产物一起被装进 profile，且从 `lib/index.js`
 * 出发的 `../SKILL.md` 仍指向包根那份。官方随包技能（`dsh-skill-badge`）把正文放进
 * `files` 白名单的 `assets` 目录，靠的也是同一个约定，而没有任何构建期校验 ——
 * 漏一个 `files` 条目或把产物从 `lib/` 挪进 `lib/esm/`，技能就静默消失。
 *
 * 本脚本把这两类故障前移到构建期：`pnpm -C packages/dsh-figma-mcp build` 末尾执行，
 * 任一项不成立即以非零码退出。frontmatter 的语法正确性不在这里查（那是运行时
 * `parseFrontmatter` 的职责，失败会带路径抛错），测试里另有正例覆盖。
 *
 * 纯函数 `collectBundleProblems` 供测试直接调用；CLI 部分只负责读真实磁盘。
 *
 * @module scripts/verify-skill-bundle
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** `files` 白名单里能把包根 SKILL.md 一并发布的写法。 */
const SKILL_FILE_ENTRIES = ['SKILL.md', './SKILL.md', '*.md', '*']

/**
 * 收集随包技能的构建问题。
 *
 * @param options - 包根、`package.json` 清单、产物入口（默认 `lib/index.js`）与文件存在性探测（测试注入用）。
 * @returns 问题描述列表；空数组表示通过。
 */
export function collectBundleProblems({
  packageRoot,
  manifest,
  exists = existsSync,
  entryPath = join(packageRoot, 'lib', 'index.js'),
}) {
  const problems = []
  const skillPath = join(packageRoot, 'SKILL.md')

  if (!exists(skillPath)) {
    problems.push(`包根缺少 SKILL.md（${skillPath}）：技能正文不会随包发布`)
  }

  const files = Array.isArray(manifest?.files) ? manifest.files : []
  if (!files.some((entry) => SKILL_FILE_ENTRIES.includes(entry))) {
    problems.push('package.json 的 files 未列出 SKILL.md：npm/pnpm 打包会漏掉技能正文')
  }

  // 产物侧解析：运行时 SKILL_BODY_URL = new URL('../SKILL.md', import.meta.url)，
  // 它与包根那份必须是同一个文件，否则装好插件后技能读不到。
  const fromEntry = fileURLToPath(new URL('../SKILL.md', pathToFileURL(resolve(entryPath))))
  if (resolve(fromEntry) !== resolve(skillPath)) {
    problems.push(`产物侧路径漂移：${entryPath} 的 ../SKILL.md 解析到 ${fromEntry}，而非 ${skillPath}`)
  }

  return problems
}

async function main() {
  const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const manifestPath = join(packageRoot, 'package.json')
  let manifest
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch (error) {
    fail([`读不到 ${manifestPath}：${error.message}`])
  }

  const entryPath = join(packageRoot, 'lib', 'index.js')
  if (!existsSync(entryPath)) {
    fail([`缺少构建产物 ${entryPath}：先跑构建再校验（本脚本要确认产物侧的 ../SKILL.md 指回包根）`])
  }

  const problems = collectBundleProblems({ packageRoot, manifest })
  if (problems.length > 0) fail(problems)
  console.log('[verify-skill-bundle] 通过：SKILL.md 已随包、files 覆盖、产物侧路径指回包根')
}

function fail(problems) {
  console.error('[verify-skill-bundle] 失败：')
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}

// 仅在被直接执行时跑 CLI；被测试 import 时不触发进程退出。
if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
