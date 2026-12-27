/**
 * 规则名称：R-PKG-TSDOWN-FILE · `tsdown.config.ts` 由共享工厂产出
 *
 * 条款：
 * 各插件包 `tsdown.config.ts` 遵守以下形态：
 *
 * - 使用共享 tsdown 工厂。
 * - 包内只传包名与入口（纯 Node 侧包只传宿主侧入口）。
 * - 纯 Node 侧包传 `client: false`。
 *
 * 范围：`packages/* /tsdown.config.ts`、`!packages/dsh-plugin-shared/tsdown.config.ts`
 *
 * @module scripts/check/r-pkg/r-pkg-tsdown-file.mjs
 */

import { join } from 'node:path'
import { fileExists, hasClientHalf, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-TSDOWN-FILE'

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const tsdownPath = `packages/${pkg.dir}/tsdown.config.ts`
    const tsdown = join(REPO_ROOT, tsdownPath)
    if (!fileExists(tsdown)) {
      addUnableToJudge(RULE_NAME, tsdownPath, 'tsdown.config.ts 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const text = readText(tsdown)
    if (!/dsh-plugin-shared\/tsdown-base\.ts/.test(text)) {
      addViolation(RULE_NAME, tsdownPath, '未使用共享 tsdown 工厂')
    } else if (!hasClientHalf(pkg.pkg)) {
      // 纯 Node 侧包只传宿主侧入口：`client: false` 不可省，也不得传浏览器侧入口。
      const clientArg = /client\s*:\s*([^,})\n]+)/.exec(text)
      if (clientArg === null) {
        addViolation(RULE_NAME, tsdownPath, '纯 Node 侧包未传 `client: false`（缺省按双端产出浏览器半区）')
      } else if (clientArg[1].trim() !== 'false') {
        addViolation(RULE_NAME, tsdownPath, `纯 Node 侧包传了浏览器侧入口 ${clientArg[1].trim()}（只传宿主侧入口）`)
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
