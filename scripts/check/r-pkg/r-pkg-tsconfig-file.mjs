/**
 * 规则名称：R-PKG-TSCONFIG-FILE · `tsconfig.json` 继承根 base，禁自包含复制
 *
 * 条款：
 * 各包 `tsconfig.json` 遵守以下继承与顶层形态：
 *
 * - 未继承 …（不得自写整份 compilerOptions）
 * - `extends` 的 … 不是指向仓库根 … 的相对路径（判定无法执行：写成 ../../…）
 * - `extends` 的 … 不是仓库根 …
 * - 包级 tsconfig 不得声明 compilerOptions（编译开关只在根 base 声明）
 * - 包级 tsconfig 只允许包级键 extends/include/exclude/files，不得出现 …
 *
 * 范围：`packages/* /tsconfig.json`
 *
 * @module scripts/check/r-pkg/r-pkg-tsconfig-file.mjs
 */

import { join, resolve } from 'node:path'
import { fileExists, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { escapeRegExp } from '../../base/core/text.mjs'
import { lineOfPattern, parseJsonc } from '../../base/scans/config-source.mjs'

const RULE_NAME = 'R-PKG-TSCONFIG-FILE'

const SHARED_TS_CONFIG = 'tsconfig.base.json'
const PACKAGE_LEVEL_KEYS = new Set(['extends', 'include', 'exclude', 'files'])

function run() {
  if (!fileExists(join(REPO_ROOT, SHARED_TS_CONFIG))) {
    addUnableToJudge(RULE_NAME, SHARED_TS_CONFIG, '缺少根级共享 tsconfig，无法判定文件契约（判定无法执行）')
  }
  for (const pkg of packages) {
    const tsconfigRel = `packages/${pkg.dir}/tsconfig.json`
    const tsconfig = join(REPO_ROOT, tsconfigRel)
    if (!fileExists(tsconfig)) {
      addUnableToJudge(RULE_NAME, tsconfigRel, 'tsconfig.json 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const text = readText(tsconfig)
    const parsed = parseJsonc(text)
    const line = lineOfPattern(text, /"extends"\s*:/)
    if (parsed.error !== undefined) {
      addUnableToJudge(RULE_NAME, tsconfigRel, `无法解析（判定无法执行：${parsed.error}）`, line)
      continue
    }
    const target = parsed.value?.extends
    if (typeof target !== 'string' || target === '') {
      addViolation(RULE_NAME, tsconfigRel, `未继承 ${SHARED_TS_CONFIG}（不得自写整份 compilerOptions）`, line)
    } else if (!target.startsWith('.')) {
      addViolation(
        RULE_NAME,
        tsconfigRel,
        `\`extends\` 的 ${target} 不是指向仓库根 ${SHARED_TS_CONFIG} 的相对路径（判定无法执行：写成 ../../${SHARED_TS_CONFIG}）`,
        line,
      )
    } else if (resolve(join(REPO_ROOT, 'packages', pkg.dir), target) !== join(REPO_ROOT, SHARED_TS_CONFIG)) {
      addViolation(RULE_NAME, tsconfigRel, `\`extends\` 的 ${target} 不是仓库根 ${SHARED_TS_CONFIG}`, line)
    }
    for (const key of Object.keys(parsed.value ?? {})) {
      if (PACKAGE_LEVEL_KEYS.has(key)) continue
      const keyLine = lineOfPattern(text, new RegExp(`"${escapeRegExp(key)}"\\s*:`))
      if (key === 'compilerOptions') {
        addViolation(
          RULE_NAME,
          tsconfigRel,
          '包级 tsconfig 不得声明 compilerOptions（编译开关只在根 base 声明）',
          keyLine,
        )
      } else {
        addViolation(
          RULE_NAME,
          tsconfigRel,
          `包级 tsconfig 只允许包级键 extends/include/exclude/files，不得出现 ${key}`,
          keyLine,
        )
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
