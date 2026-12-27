/**
 * 规则名称：R-CLIENT-SLOT-CONTRACT-FILE · `slot-contract.ts`：模块合并增强的类型座位镜像
 *
 * 条款：
 * `slot-contract.ts` 镜像形态：
 *
 * - 包含 `settings.plugin.item` 类型座位块。
 * - 座位块与基线一致。
 * - `SETTINGS_PLUGIN_ITEM_SLOT` 从共享包 client 入口 re-export。
 * - `SettingsPluginItemOwnerProps` 从共享包 client 入口 import type。
 * - 镜像内不自声明 owner 类型。
 *
 * 范围：`packages/* /src/client/contracts/slot-contract.ts`、`!packages/dsh-plugin-shared/src/client/contracts/slot-contract.ts`
 *
 * @module scripts/check/r-client/r-client-slot-contract-file.mjs
 */

import { join, posix } from 'node:path'
import { readText, REPO_ROOT, srcFiles, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'
import { stripCommentsKeepingLines } from '../../base/core/text.mjs'

const RULE_NAME = 'R-CLIENT-SLOT-CONTRACT-FILE'

/** 槽契约镜像的合并增强入口：用它认「类型座位镜像文件」。 */
const SLOT_MIRROR_AUGMENTATION = /declare\s+module\s+['"]@deepseek-ai\/dsh-client-ui-slots['"]/

/** 共享包的 client 出口说明符（镜像只允许从这里取槽名常量与 owner 类型）。 */
const SHARED_CLIENT_EXPORT = '@heavenzhen999/dsh-plugin-shared/client'

/**
 * 镜像文件 = 含 `declare module '@deepseek-ai/dsh-client-ui-slots'` 的 `slot-contract.ts`；
 * 比对面 = `settings.plugin.item` 座位块 + 共享包常量 re-export + owner 类型 import。
 */
function run() {
  const mirrors = []
  for (const pkg of packages) {
    if (pkg.isShared) continue
    for (const path of srcFiles(pkg)) {
      const text = stripCommentsKeepingLines(readText(join(REPO_ROOT, path)))
      if (posix.basename(path) === 'slot-contract.ts' && SLOT_MIRROR_AUGMENTATION.test(text)) {
        mirrors.push({ path, text })
      }
    }
  }
  const baseline = mirrors[0]
  if (baseline === undefined) return
  const signature = (text) => {
    const seat = /'settings\.plugin\.item'\s*:\s*\{[\s\S]*?\n\s*\}\s*,?/.exec(text)?.[0].replace(/\s+/g, ' ') ?? ''
    const reexport = /export\s*\{\s*SETTINGS_PLUGIN_ITEM_SLOT\s*\}\s*from\s*'([^']+)'/.exec(text)?.[1] ?? ''
    const owner = /import\s+type\s*\{\s*SettingsPluginItemOwnerProps\s*\}\s*from\s*'([^']+)'/.exec(text)?.[1] ?? ''
    return { seat, reexport, owner }
  }
  const expected = signature(baseline.text)
  for (const mirror of mirrors) {
    const actual = signature(mirror.text)
    const seatIndex = mirror.text.indexOf("'settings.plugin.item'")
    const seatLine = seatIndex === -1 ? undefined : mirror.text.slice(0, seatIndex).split('\n').length
    if (actual.seat === '') {
      addViolation(RULE_NAME, mirror.path, '镜像缺少 settings.plugin.item 类型座位块', seatLine)
      continue
    }
    if (mirror !== baseline && actual.seat.replace(/\s+/g, ' ') !== expected.seat) {
      addViolation(RULE_NAME, mirror.path, `settings.plugin.item 座位块与基线 ${baseline.path} 不一致`, seatLine)
    }
    if (actual.reexport !== SHARED_CLIENT_EXPORT) {
      addViolation(RULE_NAME, mirror.path, 'SETTINGS_PLUGIN_ITEM_SLOT 必须从共享包 client 入口 re-export', seatLine)
    }
    if (actual.owner !== SHARED_CLIENT_EXPORT) {
      addViolation(
        RULE_NAME,
        mirror.path,
        'SettingsPluginItemOwnerProps 必须从共享包 client 入口 import type',
        seatLine,
      )
    }
    if (/\b(?:interface|type)\s+SettingsPluginItemOwnerProps\b/.test(mirror.text)) {
      addViolation(RULE_NAME, mirror.path, '镜像内自声明 owner 类型，须从共享包 re-export 类型', seatLine)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
