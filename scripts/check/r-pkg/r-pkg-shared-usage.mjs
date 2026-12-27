/**
 * 规则名称：R-PKG-SHARED-USAGE · 新增共享导出必须同批提供使用方清单与对应 spec
 *
 * 条款：
 * 共享包新增导出必须同批满足以下要求（仅计值导出，`export type` 不纳入）：
 *
 * - 共享包测试存在引用该导出的 spec。
 * - 导出登记在 `README.md` 的「导出使用方清单」表。
 * - 清单消费包与实际导入一致。
 * - 清单登记项属于共享包导出面。
 *
 *
 * 范围：`packages/dsh-plugin-shared/src/index.ts`、`packages/dsh-plugin-shared/src/client/index.ts`、`packages/dsh-plugin-shared/README.md`、`packages/dsh-plugin-shared/tests/** /*.{ts,tsx}`、`packages/!(dsh-plugin-shared)/src/** /*.{ts,tsx}`、`packages/!(dsh-plugin-shared)/tests/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-pkg/r-pkg-shared-usage.mjs
 */

import { join } from 'node:path'
import { sharedImportMap, valueExportNames as sharedValueExportNames } from '../../base/ast/share.mjs'
import { readText, REPO_ROOT, trackableFiles, TS_FILE, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SHARED-USAGE'

/** 共享包两个出口的声明说明符（SHARE-4 的消费面判定）。 */
const SHARED_SPECIFIERS = ['@heavenzhen999/dsh-plugin-shared', '@heavenzhen999/dsh-plugin-shared/client']

/**
 * 解析 README 的导出使用方清单表（SHARE-4）：`| 导出 | 消费包 | 消费文件 |`。
 *
 * @param {string} text - `packages/dsh-plugin-shared/README.md` 正文。
 * @returns {Map<string, string[]>} 导出名 → 声明的消费包目录集合（`无` 记为空数组）。
 */
function parseShareRegistry(text) {
  const registry = new Map()
  let inTable = false
  for (const raw of text.split('\n')) {
    if (/^\|\s*导出\s*\|/.test(raw)) {
      inTable = true
      continue
    }
    if (!inTable) continue
    if (!raw.startsWith('|')) {
      inTable = false
      continue
    }
    const cells = raw
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim())
    if (cells.length < 2 || /^-+$/.test(cells[0].replace(/:/g, ''))) continue
    const name = /`([A-Za-z0-9_]+)`/.exec(cells[0])
    if (name === null) continue
    const declared = [...cells[1].matchAll(/`([^`]+)`/g)].map((match) => match[1]).sort()
    registry.set(name[1], declared)
  }
  return registry
}

/** 按落点报 `R-PKG-SHARED-USAGE`：共享包导出缺 spec / 缺使用方清单 / 清单与实况不一致。 */
function run() {
  const shared = packages.find((pkg) => pkg.isShared)
  if (shared === undefined) return
  const entryFiles = [`packages/${shared.dir}/src/index.ts`, `packages/${shared.dir}/src/client/index.ts`]
  const exported = sharedValueExportNames(entryFiles)
  const consumerFiles = shareConsumerFiles(shared)
  const imported = sharedImportMap(consumerFiles, SHARED_SPECIFIERS)
  const specs = trackableFiles(join(REPO_ROOT, 'packages', shared.dir, 'tests'), (path) => TS_FILE.test(path))
  const specTexts = specs.map((path) => readText(join(REPO_ROOT, path)))
  const registry = parseShareRegistry(readText(join(REPO_ROOT, 'packages', shared.dir, 'README.md')))
  for (const [name, file] of exported) {
    const mentioned = specTexts.some((text) => new RegExp(`\\b${name}\\b`).test(text))
    if (!mentioned) {
      addViolation(
        RULE_NAME,
        file,
        `导出「${name}」在 packages/${shared.dir}/tests/ 下无任何 spec 引用（新增导出须同批提供断言行为的用例）`,
      )
    }
    const actual = [
      ...new Set([...(imported.get(name) ?? new Set())].map((consumerFile) => consumerFile.split('/')[1])),
    ].sort()
    if (!registry.has(name)) {
      addViolation(
        RULE_NAME,
        `packages/${shared.dir}/README.md`,
        `导出「${name}」未登记在导出使用方清单${actual.length === 0 ? '（实际无消费包，登记为「无」）' : `（实际消费包：${actual.join('、')}）`}`,
      )
      continue
    }
    const declared = registry.get(name)
    if (declared.join('\u0000') !== actual.join('\u0000')) {
      addViolation(
        RULE_NAME,
        `packages/${shared.dir}/README.md`,
        `导出「${name}」的使用方清单登记为「${declared.length === 0 ? '无' : declared.join('、')}」，实际导入为「${actual.length === 0 ? '无' : actual.join('、')}」`,
      )
    }
  }
  for (const name of registry.keys()) {
    if (!exported.has(name)) {
      addViolation(RULE_NAME, `packages/${shared.dir}/README.md`, `使用方清单登记的「${name}」不在共享包导出面内`)
    }
  }
}

/**
 * SHARE-4 的消费面：各包的 `src/` 与 `tests/` 下除共享包自身外的可入库文件。
 *
 * @param {{ dir: string }} shared - 共享包。
 * @returns {string[]} 仓库根相对路径。
 */
function shareConsumerFiles(shared) {
  return trackableFiles(
    join(REPO_ROOT, 'packages'),
    (path) => /^packages\/[^/]+\/(src|tests)\//.test(path) && !path.startsWith(`packages/${shared.dir}/`),
  )
}

export const name = RULE_NAME
export const check = { name, run }
