/**
 * 规则名称：R-DOCS-README-PLUGIN-FILE · 插件包 `README.md` 的文件契约
 *
 * 条款：
 * 插件包 `README.md` 的文件契约：
 *
 * - 首个块必须是一级标题，且须符合预期标题
 * - 一级标题须为「# …」
 * - 一级标题后必须紧跟语言导航段
 * - 文档只允许一个一级标题
 * - 语言导航段后、首个二级标题前至少需要一段定位正文
 * - 骨架外二级标题「## …」
 * - 二级节「## …」重复出现
 * - 二级标题顺序不符：「## …」应位于「## …」之前
 * - 缺必备二级节「## …」
 * - 一级标题须与包目录名一致：「…」，实为「…」
 *
 * 范围：`packages/* /README.md`、`!packages/dsh-plugin-shared/README.md`
 *
 * @module scripts/check/r-docs/r-docs-readme-plugin-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { join } from 'node:path'
import { fileExists, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { analyzeReadmeLayout, parseReadmeDocument, readmeHeader } from '../../base/scans/readme.mjs'

const SKELETON = {
  h2Order: ['安装', '功能', '配置', '其他'],
  requiredH2: ['安装', '功能'],
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const path = `packages/${pkg.dir}/README.md`
    const abs = join(REPO_ROOT, path)
    if (!fileExists(abs)) {
      addUnableToJudge(RULE_NAME, path, '缺少 README.md，无法判定文件契约（判定无法执行）')
      continue
    }
    const doc = parseReadmeDocument(readText(abs))
    for (const finding of analyzeReadmeLayout(doc, SKELETON)) {
      if (finding.kind === 'first-block-not-h1') {
        addViolation(
          RULE_NAME,
          path,
          finding.expectedTitle === undefined
            ? '首个块必须是一级标题'
            : `首个块必须是一级标题「# ${finding.expectedTitle}」`,
          finding.line,
        )
      } else if (finding.kind === 'title-mismatch') {
        addViolation(RULE_NAME, path, `一级标题须为「# ${finding.expectedTitle}」`, finding.line)
      } else if (finding.kind === 'nav-missing') {
        addViolation(RULE_NAME, path, '一级标题后必须紧跟语言导航段', finding.line)
      } else if (finding.kind === 'extra-h1') {
        addViolation(RULE_NAME, path, '文档只允许一个一级标题', finding.line)
      } else if (finding.kind === 'preamble-missing') {
        addViolation(RULE_NAME, path, '语言导航段后、首个二级标题前至少需要一段定位正文', finding.line)
      } else if (finding.kind === 'unknown-section') {
        addViolation(RULE_NAME, path, `骨架外二级标题「## ${finding.title}」`, finding.line)
      } else if (finding.kind === 'duplicate-section') {
        addViolation(RULE_NAME, path, `二级节「## ${finding.title}」重复出现`, finding.line)
      } else if (finding.kind === 'section-order') {
        addViolation(
          RULE_NAME,
          path,
          `二级标题顺序不符：「## ${finding.title}」应位于「## ${finding.previous}」之前`,
          finding.line,
        )
      } else if (finding.kind === 'required-section-missing') {
        addViolation(RULE_NAME, path, `缺必备二级节「## ${finding.title}」`)
      }
    }
    const header = readmeHeader(doc)
    if (header.h1Text === undefined) {
      addUnableToJudge(RULE_NAME, path, '无法判定标题与包目录名一致（判定无法执行）', header.h1Line)
      continue
    }
    if (header.h1Text !== pkg.dir) {
      addViolation(RULE_NAME, path, `一级标题须与包目录名一致：「${pkg.dir}」，实为「${header.h1Text}」`, header.h1Line)
    }
  }
}

const RULE_NAME = 'R-DOCS-README-PLUGIN-FILE'

export const name = RULE_NAME
export const check = { name, run }
