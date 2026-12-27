/**
 * 规则名称：R-PKG-MIRROR-REGISTER · 逐字镜像例外必须登记
 *
 * 条款：
 * 多包逐字镜像例外遵守以下登记与断言规则：
 *
 * - 每条登记必须含文件、原因、移除条件与伴随断言。
 * - 不再构成多包逐字镜像的登记项必须删除。
 * - 多包逐字镜像文件必须登记。
 * - slot-seat 登记须从共享包 client 入口取所需符号。
 * - css-module-shim 登记只允许两个 CSS 模块声明。
 *
 * 范围：`scripts/check/r-pkg/r-pkg-mirror-register.mjs`、`packages/* /src/** /*.{ts,tsx,css}`
 *
 * 逐字镜像例外登记清单（文件路径相对包内 `src/`）：
 * - **文件**：`client/contracts/slot-contract.ts`
 *   **为什么不能进共享包**：模块合并增强的**目标名按声明文件所在目录解析**——共享包只为 `@deepseek-ai/dsh-client-ui-slots` 声明 peerDependency（node_modules 无该目录），把该文件放进共享包会触发 `TS2664`（模块 `@deepseek-ai/dsh-client-ui-slots` 无法找到）；补
 *   devDependency 会改变依赖图。
 *   **移除条件**：官方槽声明包进入各包 devDependencies（SlotMap 合并在 tsc program 内）后，删本文件并在注册点 `import type {}` 官方包。
 *   **伴随断言**：`slot-seat`——组内每个包该文件从共享包 client 入口取 `SETTINGS_PLUGIN_ITEM_SLOT`（再导出）与 `SettingsPluginItemOwnerProps`（type-only import），槽名与 owner 类型的唯一来源都不在本文件。
 * - **文件**：`client/contracts/css-modules.d.ts`
 *   **为什么不能进共享包**：`.module.css` 的类型声明需在**消费包自己的编译程序**内生效（声明模块的解析以消费包为边界），共享包内声明无法覆盖各包的 `.module.css` 导入。
 *   **移除条件**：`tsdown`/`tsconfig` 提供全局 CSS 模块声明或官方类型后移除。
 *   **伴随断言**：`css-module-shim`——文件只含 `declare module '*.module.css'` 与 `declare module '*.css'` 两个模块声明，无其它顶层语句。
 * - **文件**：`host/behaviors/config.ts`
 *   **为什么不能进共享包**：`Config` schema 只允许落在各包进程侧 `host/behaviors/config.ts`，其默认值又必须取自本包 `shared/config.ts` 的 `CONFIG_DEFAULTS`；共享包无法代持各包默认值真源（`R-PKG-SHARED-CONFIG-FILE` / `R-HOST-CONFIG-FILE` 禁止 schema 与默认值落点外移）。
 *   **移除条件**：两包的 `enabled` 开关 schema 出现实质差异，或宿主提供统一的配置 schema 工厂后删除本登记并收进共享包。
 *   **伴随断言**：两包该文件由 `R-HOST-CONFIG-FILE` 覆盖（唯一字段 `enabled` 取 `CONFIG_DEFAULTS.enabled`、标 `.volatile()`、Form / Plain 摊平）。
 * - **文件**：`index.ts`
 *   **为什么不能进共享包**：根入口必须逐包指向本包 `./host/index.ts`，相对说明符按包根解析，不能由共享包代持；其唯一导出形态由 `R-PKG-ENTRY-INDEX-FILE` 约束。
 *   **移除条件**：宿主支持共享根入口模板或各包不再需要根代理后删除该登记与文件。
 *   **伴随断言**：`entry-proxy`——根入口只允许模块 JSDoc 与 `export * from './host/index.ts'`。
 * - **文件**：`shared/types/config.ts`
 *   **为什么不能进共享包**：`ConfigValues` / `Config` 的字段形状由各包配置字段决定，共享包无法代持各包配置类型；模板一致性由文件级 FORMAT/CONTENT 规则约束。
 *   **移除条件**：宿主提供统一的泛型配置类型工厂后删除本登记并收进共享包。
 *   **伴随断言**：`types-template`——由 `R-CODE-SHARED-TYPES-CONFIG-FILE` / `R-CODE-SHARED-TYPES-CONFIG-FILE` 覆盖。
 * - **文件**：`shared/types/index.ts`
 *   **为什么不能进共享包**：各包类型出口按本包配置与领域类型取名，共享包无法代持本包 public type 出口。
 *   **移除条件**：各包类型出口改由共享包统一生成后删除本登记。
 *   **伴随断言**：`types-template`——由 `R-CODE-SHARED-TYPES-FORMAT` 覆盖。
 *
 * @module scripts/check/r-pkg/r-pkg-mirror-register.mjs
 */

import { join } from 'node:path'
import { declaredModuleNames, importedNames, mirrorGroups } from '../../base/ast/share.mjs'
import { readText, REPO_ROOT, trackableFiles } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-MIRROR-REGISTER'

/** 登记清单源文件（本规则头部）。 */
const SHARE_CLAUSE_FILE = 'scripts/check/r-pkg/r-pkg-mirror-register.mjs'

/** 共享包两个出口的声明说明符（SHARE-4 的消费面判定）。 */
const SHARED_SPECIFIERS = ['@heavenzhen999/dsh-plugin-shared', '@heavenzhen999/dsh-plugin-shared/client']

/** `packages/<包>/src/` 下的可入库文件面（SHARE-1 / SHARE-2 的判定面）。 */
function shareSourceFiles() {
  return trackableFiles(join(REPO_ROOT, 'packages'), (path) => /^packages\/[^/]+\/src\//.test(path))
}

/**
 * 解析 SHARE-2 的登记清单：每条含「文件 / 为什么不能进共享包 / 移除条件 / 伴随断言」四字段。
 *
 * @param {string} text - 登记清单源文件正文。
 * @returns {Array<{ file: string, assertionKind: string, missing: string[], line: number }>}
 */
function parseShareRegistrations(text) {
  const fields = [
    ['为什么不能进共享包', '**为什么不能进共享包**'],
    ['移除条件', '**移除条件**'],
  ]
  /** @type {Array<{ file: string, assertionKind: string, missing: string[], line: number, seen: Set<string> }>} */
  const entries = []
  let current
  text.split('\n').forEach((raw, index) => {
    const start = /^\s*\*?\s*-\s+\*\*文件\*\*：`([^`]+)`/.exec(raw)
    if (start !== null) {
      const file = start[1].startsWith('src/') ? start[1] : `src/${start[1]}`
      current = { file, assertionKind: '', missing: [], line: index + 1, seen: new Set(['文件']) }
      entries.push(current)
      return
    }
    if (current === undefined) return
    if (raw.trim() === '') {
      current = undefined
      return
    }
    for (const [label, marker] of fields) {
      if (raw.includes(marker)) current.seen.add(label)
    }
    if (raw.includes('**伴随断言**')) {
      current.seen.add('伴随断言')
      const kind = /\*\*伴随断言\*\*：`([a-z][a-z-]*)`/.exec(raw)
      current.assertionKind = kind === null ? '' : kind[1]
    }
  })
  for (const entry of entries) {
    for (const label of ['文件', '为什么不能进共享包', '移除条件', '伴随断言']) {
      if (!entry.seen.has(label)) entry.missing.push(label)
    }
  }
  return entries
}

/** 已知的伴随断言形态（SHARE-2）：文件名旁的产物形态在条款里点名。 */
const SHARE_ASSERTION_KINDS = new Set(['slot-seat', 'css-module-shim', 'types-template', 'entry-proxy'])

/** 按落点报 `R-PKG-MIRROR-REGISTER`：逐字镜像的登记清单与 `packages/<包>/src/` 的实况不一致。 */
function run() {
  const text = readText(join(REPO_ROOT, SHARE_CLAUSE_FILE))
  const registrations = parseShareRegistrations(text)
  const groups = mirrorGroups(shareSourceFiles())
  for (const entry of registrations) {
    for (const field of entry.missing) {
      addViolation(RULE_NAME, SHARE_CLAUSE_FILE, `登记项「${entry.file}」缺「${field}」`, entry.line)
    }
    if (entry.assertionKind !== '' && !SHARE_ASSERTION_KINDS.has(entry.assertionKind)) {
      addUnableToJudge(
        RULE_NAME,
        SHARE_CLAUSE_FILE,
        `登记项「${entry.file}」的伴随断言形态「${entry.assertionKind}」无对应判据，按判定无法执行报出`,
        entry.line,
      )
    }
    if (!groups.some((group) => group.relPath === entry.file)) {
      addViolation(
        RULE_NAME,
        SHARE_CLAUSE_FILE,
        `登记项「${entry.file}」已不构成多包逐字镜像，按移除条件删除该条`,
        entry.line,
      )
    }
  }
  for (const group of groups) {
    const registered = registrations.some((entry) => entry.file === group.relPath)
    for (const member of group.members) {
      if (!registered) {
        addViolation(
          RULE_NAME,
          member.file,
          `多包逐字镜像文件未登记（同形态见 ${group.members
            .filter((other) => other.file !== member.file)
            .map((other) => other.file)
            .join('、')}）；须在本条登记清单加一条（文件 / 为什么不能进共享包 / 移除条件 / 伴随断言）`,
        )
        continue
      }
      const assertionKind = registrations.find((entry) => entry.file === group.relPath)?.assertionKind ?? ''
      if (assertionKind === 'slot-seat') {
        const names = importedNames(join(REPO_ROOT, member.file), SHARED_SPECIFIERS)
        for (const required of ['SETTINGS_PLUGIN_ITEM_SLOT', 'SettingsPluginItemOwnerProps']) {
          if (!names.has(required)) {
            addViolation(RULE_NAME, member.file, `slot-seat 伴随断言不成立：未从共享包 client 入口取 ${required}`)
          }
        }
      }
      if (assertionKind === 'css-module-shim') {
        const { names, otherStatements } = declaredModuleNames(join(REPO_ROOT, member.file))
        const stray = names.filter((name) => name !== '*.module.css' && name !== '*.css')
        if (stray.length > 0 || otherStatements > 0) {
          addViolation(
            RULE_NAME,
            member.file,
            `css-module-shim 伴随断言不成立：只允许 '*.module.css' 与 '*.css' 两个模块声明（多出 ${[
              ...stray,
              otherStatements === 0 ? '' : `${otherStatements} 条其它语句`,
            ]
              .filter(Boolean)
              .join('、')}）`,
          )
        }
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
