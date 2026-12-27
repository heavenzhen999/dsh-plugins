/**
 * 规则名称：R-TEST-STUBS-TABLE · 宿主替身以替身表为唯一真源
 *
 * 条款：
 * 宿主包替身以 `vitest-base.ts` 替身表为唯一真源：
 *
 * - 包 `vitest.config.ts` 声明的替身名须命中表内登记。
 * - `tests/stubs/` 存在该替身文件，文件名取替身表 `file` 字段，不按被替身包名派生。
 *
 *
 * 范围：`packages/dsh-plugin-shared/vitest-base.ts`、`packages/* /vitest.config.ts`、`packages/* /tests/stubs/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-test/r-test-stubs-table.mjs
 */

import { join } from 'node:path'
import { STUB_TABLE_PATH, packageStubKeys, stubTable } from '../../base/scans/stub-table.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { fileExists, packages, REPO_ROOT } from '../../base/core/repo.mjs'

const RULE_NAME = 'R-TEST-STUBS-TABLE'

function run() {
  const table = stubTable()
  if (table.length === 0) {
    addUnableToJudge(
      RULE_NAME,
      STUB_TABLE_PATH,
      '未解析到替身映射表条目（判定无法执行：按「替身名: { specifier, file }」逐行登记）',
    )
  }
  const byKey = new Map(table.map((entry) => [entry.key, entry]))
  for (const pkg of packages) {
    const configPath = `packages/${pkg.dir}/vitest.config.ts`
    for (const key of packageStubKeys(pkg)) {
      if (!byKey.has(key)) {
        addViolation(
          RULE_NAME,
          configPath,
          `声明的替身「${key}」不在替身映射表里（判定无法执行：先在 ${STUB_TABLE_PATH} 登记）`,
        )
        continue
      }
      const entry = byKey.get(key)
      const stubPath = `packages/${pkg.dir}/tests/stubs/${entry.file}.ts`
      if (!fileExists(join(REPO_ROOT, stubPath))) {
        addViolation(RULE_NAME, stubPath, 'tests/stubs/ 下缺该替身文件（替身统一放 tests/stubs/，命名跟随替身表）')
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
