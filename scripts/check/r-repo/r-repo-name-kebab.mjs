/**
 * 规则名称：R-REPO-NAME-KEBAB · 文件与目录名形态：全仓 kebab-case，目录不得用序号
 *
 * 条款：
 * 仓库内可入库的文件名与目录名遵守 kebab-case 规则：
 *
 * - 文件名以点分段的每一段（含扩展名）都须 kebab-case；固定大写文件名 `THIRD-PARTY-NOTICES.md` 与 `CHANGELOG.md` 在范围中豁免。
 * - 目录名必须为 kebab-case。
 * - 目录名不得以数字结尾（序号命名，如 `part1`、`misc2`），改用语义名。
 *
 * 范围：`** /*`、`!** /LICENSE`、`!** /README*.md`、`!** /AGENTS.md`、`!** /SKILL.md`、`!** /THIRD-PARTY-NOTICES.md`、`!** /CHANGELOG.md`、`!** /.*`、`!** /.* /**`、`!docs/**`
 *
 * @module scripts/check/r-repo/r-repo-name-kebab.mjs
 */

import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-REPO-NAME-KEBAB'

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const NUMBERED = /[0-9]$/

/** 文件名按点分段，每段都须是 kebab-case（如 tsconfig.base.json、vitest.config.ts）。 */
function isKebabName(name) {
  return name.split('.').every((segment) => KEBAB.test(segment))
}

function run() {
  const seenDirs = new Set()
  for (const file of scopedFiles(RULE_NAME)) {
    const parts = file.split('/')
    for (let i = 1; i < parts.length; i += 1) {
      const dir = parts.slice(0, i).join('/')
      if (seenDirs.has(dir)) continue
      seenDirs.add(dir)
      const name = parts[i - 1]
      if (!KEBAB.test(name)) {
        addViolation(RULE_NAME, dir, `目录名「${name}」不是 kebab-case 形态`)
      } else if (NUMBERED.test(name)) {
        addViolation(RULE_NAME, dir, `目录名「${name}」以数字结尾（序号命名），改用语义名`)
      }
    }
    const base = parts.at(-1) ?? ''
    if (!isKebabName(base)) addViolation(RULE_NAME, file, `文件名「${base}」不是 kebab-case 形态`)
  }
}

export const name = RULE_NAME
export const check = {
  name,
  run,
}
