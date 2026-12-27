/**
 * 规则名称：R-PKG-TSCONFIG-BUILD-FILE · `tsconfig.build.json` 内容固定
 *
 * 条款：
 * 构建 tsconfig 形态：
 *
 * - `extends` 为 `./tsconfig.json`。
 * - 有 `compilerOptions` 对象。
 * - 含五个固定开关。
 * - 固定开关取值合规。
 * - 不含固定五项外键。
 * - `include` 固定为 `["src/** /*.ts", "src/** /*.tsx"]`。
 * - 顶层仅 `extends`、`compilerOptions`、`include`。
 *
 * 范围：`packages/* /tsconfig.build.json`、`!packages/dsh-plugin-shared/**`
 *
 * 检查细则：
 * `compilerOptions` 仅含 `noEmit: false`、`declaration: true`、`emitDeclarationOnly: true`、`rootDir: "src"`、`outDir: "lib/types"` 五项固定值。
 * `include` 固定为 `["src/** /*.ts", "src/** /*.tsx"]`；顶层只允许 `extends`、`compilerOptions`、`include`。
 *
 * @module scripts/check/r-pkg/r-pkg-tsconfig-build-file.mjs
 */

import { join } from 'node:path'
import { fileExists, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { escapeRegExp } from '../../base/core/text.mjs'
import { lineOfPattern, parseJsonc } from '../../base/scans/config-source.mjs'

const RULE_NAME = 'R-PKG-TSCONFIG-BUILD-FILE'

const BUILD_TS_CONFIG = 'tsconfig.build.json'
const ALLOWED_TOP_LEVEL_KEYS = new Set(['extends', 'compilerOptions', 'include'])
const FIXED_OPTIONS = new Map([
  ['noEmit', false],
  ['declaration', true],
  ['emitDeclarationOnly', true],
  ['rootDir', 'src'],
  ['outDir', 'lib/types'],
])
const FIXED_INCLUDE = ['src/**/*.ts', 'src/**/*.tsx']

function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right)
}

function lineOfKey(text, key) {
  return lineOfPattern(text, new RegExp(`"${escapeRegExp(key)}"\\s*:`))
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const relPath = `packages/${pkg.dir}/${BUILD_TS_CONFIG}`
    const abs = join(REPO_ROOT, relPath)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, relPath, 'tsconfig.build.json 不存在，无法判定文件契约（判定无法执行）')
      continue
    }
    const text = readText(abs)
    const parsed = parseJsonc(text)
    if (parsed.error !== undefined) {
      addUnableToJudge(
        RULE_NAME,
        relPath,
        `无法解析（判定无法执行：${parsed.error}）`,
        lineOfPattern(text, /"extends"\s*:/),
      )
      continue
    }
    const config = parsed.value ?? {}
    if (config.extends !== './tsconfig.json') {
      const found = JSON.stringify(config.extends)
      addViolation(RULE_NAME, relPath, `extends 必须为 "./tsconfig.json"，实为 ${found}`, lineOfKey(text, 'extends'))
    }
    const options = config.compilerOptions
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
      addViolation(RULE_NAME, relPath, '缺少 compilerOptions 对象', lineOfKey(text, 'compilerOptions'))
    } else {
      for (const [key, expected] of FIXED_OPTIONS) {
        if (!(key in options)) {
          addViolation(
            RULE_NAME,
            relPath,
            `compilerOptions 缺少固定键 ${key}（要求 ${JSON.stringify(expected)}）`,
            lineOfKey(text, 'compilerOptions'),
          )
        } else if (!sameJson(options[key], expected)) {
          addViolation(
            RULE_NAME,
            relPath,
            `compilerOptions.${key} 的取值为 ${JSON.stringify(options[key])}，要求 ${JSON.stringify(expected)}`,
            lineOfKey(text, key),
          )
        }
      }
      for (const key of Object.keys(options)) {
        if (FIXED_OPTIONS.has(key)) continue
        addViolation(RULE_NAME, relPath, `compilerOptions 不得声明固定五项之外的键 ${key}`, lineOfKey(text, key))
      }
    }
    if (!sameJson(config.include, FIXED_INCLUDE)) {
      addViolation(
        RULE_NAME,
        relPath,
        `include 必须为 ${JSON.stringify(FIXED_INCLUDE)}，实为 ${JSON.stringify(config.include)}`,
        lineOfKey(text, 'include'),
      )
    }
    for (const key of Object.keys(config)) {
      if (ALLOWED_TOP_LEVEL_KEYS.has(key)) continue
      addViolation(
        RULE_NAME,
        relPath,
        `顶层只允许 extends/compilerOptions/include，不得出现 ${key}`,
        lineOfKey(text, key),
      )
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
