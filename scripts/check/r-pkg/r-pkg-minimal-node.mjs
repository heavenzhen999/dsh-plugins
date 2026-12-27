/**
 * 规则名称：R-PKG-MINIMAL-NODE · 纯 Node 侧包的最小形态
 *
 * 条款：
 * 不声明 `dsh.client` 且非共享库的纯 Node 侧包不得提供浏览器侧内容：不建 `src/client/`、不声明 `dsh.client`、`exports` 不含 `./client`；声明了 `dsh.client` 的包则须具备 `src/client/index.ts` 与 `./client` 导出。
 *
 * - 声明了 `dsh.client` 的包缺少 `exports["./client"]`
 * - 纯 Node 侧包（无 `dsh.client`）存在 `src/client/` 目录
 * - 纯 Node 侧包（无 `dsh.client`）的 `exports` 存在 `./client` 键
 *
 * 范围：`packages/!(dsh-plugin-shared)/package.json`、`packages/!(dsh-plugin-shared)/src/client/**`
 *
 * @module scripts/check/r-pkg/r-pkg-minimal-node.mjs
 */

import { join } from 'node:path'
import { dirExists, fileExists, hasClientHalf, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-MINIMAL-NODE'

/**
 * 准入条件与 `R-PKG-PUBLISH-FIELDS` 的入口映射分档同源（共用 `hasClientHalf`）：目录名非共享库且
 * `package.json` 无 `dsh.client`。入档包按存在性断言判浏览器侧两处是否同侧：
 * `src/client/` 目录与 `exports["./client"]` 键都不出现；同时命中时一次合并报出。
 */
function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const hasClient = hasClientHalf(pkg.pkg)
    const hasDir = dirExists(join(REPO_ROOT, 'packages', pkg.dir, 'src', 'client'))
    const hasKey = pkg.pkg.exports?.['./client'] !== undefined
    const file = `packages/${pkg.dir}`
    if (hasClient) {
      if (!fileExists(join(REPO_ROOT, 'packages', pkg.dir, 'src', 'client', 'index.ts'))) {
        addUnableToJudge(
          RULE_NAME,
          `packages/${pkg.dir}/src/client/index.ts`,
          '声明了 `dsh.client` 的包缺少 `src/client/index.ts`，无法判定最小形态（判定无法执行）',
        )
      }
      if (!hasKey) {
        addViolation(RULE_NAME, file, '声明了 `dsh.client` 的包缺少 `exports["./client"]`')
      }
    } else {
      if (!hasDir && !hasKey) continue
      if (hasDir) {
        addViolation(RULE_NAME, file, '纯 Node 侧包（无 `dsh.client`）存在 `src/client/` 目录')
      }
      if (hasKey) {
        addViolation(RULE_NAME, file, '纯 Node 侧包（无 `dsh.client`）的 `exports` 存在 `./client` 键')
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
