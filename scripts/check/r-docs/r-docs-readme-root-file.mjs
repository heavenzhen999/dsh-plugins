/**
 * 规则名称：R-DOCS-README-ROOT-FILE · 根 `README.md` 的文件契约
 *
 * 条款：
 * 根 `README.md` 的文件契约：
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
 * - 「## 包清单」节内缺少 Markdown 表格
 * - 包清单表头须为 `…`
 * - 包清单表行须恰有三列
 * - 包清单首列须写成 `[packages/<目录>](packages/<目录>/README.md)`
 * - 包清单重复登记 packages/…
 * - 包清单 packages/… 的「角色」不能为空
 * - 包清单 packages/… 的「一句话」不能为空
 * - 包清单缺 packages/…
 * - 包清单登记的 packages/… 不存在
 *
 * 范围：`README.md`
 *
 * @module scripts/check/r-docs/r-docs-readme-root-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { join } from 'node:path'
import { fileExists, readText, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import {
  analyzeReadmeLayout,
  parseReadmeDocument,
  readmeNodeText,
  readmePackageLinkDir,
  readmeSectionNodes,
} from '../../base/scans/readme.mjs'

const SKELETON = {
  title: 'dsh-plugins',
  h2Order: ['包清单', '安装', '环境'],
  requiredH2: ['包清单', '安装', '环境'],
}

const PACKAGE_TABLE_HEADER = ['目录', '角色', '一句话']

function run() {
  const path = 'README.md'
  const abs = join(REPO_ROOT, path)
  if (!fileExists(abs)) {
    addUnableToJudge(RULE_NAME, path, '缺少 README.md，无法判定文件契约（判定无法执行）')
    return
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
  const section = readmeSectionNodes(doc, '包清单')
  const table = section.find((node) => node.type === 'table')
  if (table === undefined) {
    addViolation(RULE_NAME, path, '「## 包清单」节内缺少 Markdown 表格')
    addUnableToJudge(RULE_NAME, path, '缺少「## 包清单」表格，无法判定包清单一致性（判定无法执行）')
    return
  }
  const rows = table.children
  const header = rows[0]?.children?.map((cell) => readmeNodeText(cell).trim()) ?? []
  if (
    header.length !== PACKAGE_TABLE_HEADER.length ||
    header.some((cell, index) => cell !== PACKAGE_TABLE_HEADER[index])
  ) {
    addViolation(RULE_NAME, path, `包清单表头须为 \`${PACKAGE_TABLE_HEADER.join(' | ')}\``, table.position?.start.line)
  }
  const listed = new Set()
  for (const row of rows.slice(1)) {
    const cells = row.children ?? []
    const line = row.position?.start.line
    if (cells.length !== PACKAGE_TABLE_HEADER.length) {
      addViolation(RULE_NAME, path, '包清单表行须恰有三列', line)
      continue
    }
    const dir = readmePackageLinkDir(cells[0])
    if (dir === undefined) {
      addViolation(RULE_NAME, path, '包清单首列须写成 `[packages/<目录>](packages/<目录>/README.md)`', line)
      continue
    }
    if (listed.has(dir)) addViolation(RULE_NAME, path, `包清单重复登记 packages/${dir}`, line)
    listed.add(dir)
    if (readmeNodeText(cells[1]).trim() === '') {
      addViolation(RULE_NAME, path, `包清单 packages/${dir} 的「角色」不能为空`, line)
    }
    if (readmeNodeText(cells[2]).trim() === '') {
      addViolation(RULE_NAME, path, `包清单 packages/${dir} 的「一句话」不能为空`, line)
    }
  }
  const actual = new Set(packages.map((pkg) => pkg.dir))
  for (const dir of actual) {
    if (!listed.has(dir)) addViolation(RULE_NAME, path, `包清单缺 packages/${dir}`)
  }
  for (const dir of listed) {
    if (!actual.has(dir)) addViolation(RULE_NAME, path, `包清单登记的 packages/${dir} 不存在`)
  }
}

const RULE_NAME = 'R-DOCS-README-ROOT-FILE'

export const name = RULE_NAME
export const check = { name, run }
