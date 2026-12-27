/**
 * 规则名称：R-PKG-SCRIPTS-COMMANDS · 包 `package.json` 的 `scripts` 不放仓库级命令
 *
 * 条款：
 * 包 `package.json` 的 `scripts` 只承载本包构建、校验或生成命令，不得声明以 `check:` 开头的脚本名，也不得调用
 * `check:all`、`check:repo`、`check:standards`、`check:git` 等仓库级门禁命令；仓库级脚本只落仓库根 `scripts/`，由根入口调用。
 *
 * 范围：`packages/* /package.json`
 *
 * @module scripts/check/r-pkg/r-pkg-scripts-commands.mjs
 */

import { packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SCRIPTS-COMMANDS'

const REPO_GATE = /\bcheck:(?:all|repo|standards|git)\b/

function run() {
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/package.json`
    for (const [name, command] of Object.entries(pkg.pkg.scripts ?? {})) {
      if (name.startsWith('check:') || REPO_GATE.test(String(command))) {
        addViolation(RULE_NAME, file, `包 scripts 出现仓库级命令 ${name}（仓库级脚本只落 scripts/，由根入口调用）`)
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
