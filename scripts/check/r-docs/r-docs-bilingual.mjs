/**
 * 规则名称：R-DOCS-BILINGUAL · README 语言变体的文件契约
 *
 * 条款：
 * README 语言变体与同目录 `README.md` 的一致性：
 *
 * - 变体一级标题与同目录 `README.md` 不一致
 * - 变体结构不一致：实际版本多出内容块
 * - 变体结构不一致：实际版本缺少内容块
 * - 变体结构不一致：节点类型或属性差异
 *
 * 范围：`README.*.md`、`packages/* /README.*.md`
 *
 * @module scripts/check/r-docs/r-docs-bilingual.mjs
 */

import { join, posix } from 'node:path'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { fileExists, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import {
  compareReadmeStructure,
  parseReadmeDocument,
  readmeExpectedPath,
  readmeHeader,
  readmeLanguageOf,
} from '../../base/scans/readme.mjs'

function run() {
  const baseDocCache = new Map()
  for (const path of scopedFiles(RULE_NAME)) {
    const code = readmeLanguageOf(path)
    if (code === undefined || code === '') continue
    const rawDir = posix.dirname(path)
    const dir = rawDir === '.' ? '' : rawDir
    const basePath = readmeExpectedPath(dir, '')
    if (!fileExists(join(REPO_ROOT, basePath))) {
      addUnableToJudge(RULE_NAME, path, '缺少 README.md，无法判定内容一致性（判定无法执行）')
      continue
    }
    let baseDoc = baseDocCache.get(basePath)
    if (baseDoc === undefined) {
      baseDoc = parseReadmeDocument(readText(join(REPO_ROOT, basePath)))
      baseDocCache.set(basePath, baseDoc)
    }
    const doc = parseReadmeDocument(readText(join(REPO_ROOT, path)))
    const baseHeader = readmeHeader(baseDoc)
    const header = readmeHeader(doc)
    if (baseHeader.h1Text !== undefined && header.h1Text !== undefined && header.h1Text !== baseHeader.h1Text) {
      addViolation(RULE_NAME, path, '一级标题与 README.md 不一致', header.h1Line)
    }
    const structureDiff = compareReadmeStructure(baseDoc, doc)
    if (structureDiff !== undefined) {
      if (structureDiff.kind === 'extra') {
        addViolation(RULE_NAME, path, 'README 结构与 README.md 不一致：实际版本多出内容块', structureDiff.line)
      } else if (structureDiff.kind === 'missing') {
        addViolation(RULE_NAME, path, 'README 结构与 README.md 不一致：实际版本缺少内容块', structureDiff.line)
      } else if (structureDiff.kind === 'difference') {
        addViolation(RULE_NAME, path, `README 结构与 README.md 不一致：${structureDiff.detail}`, structureDiff.line)
      }
    }
  }
}

const RULE_NAME = 'R-DOCS-BILINGUAL'

export const name = RULE_NAME
export const check = { name, run }
