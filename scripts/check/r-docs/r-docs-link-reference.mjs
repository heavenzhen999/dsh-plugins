/**
 * 规则名称：R-DOCS-LINK-REFERENCE · 正文引用仓内文件路径必须使用 Markdown 链接
 *
 * 条款：
 * Markdown 正文引用仓内文件路径时必须使用 Markdown 链接，不得裸写路径；链接内文字不参与判定。
 *
 * 范围：`** /*.md`、`!.kiro/**`
 *
 * @module scripts/check/r-docs/r-docs-link-reference.mjs
 */

import { statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseMarkdown } from '../../base/ast/markdown.mjs'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-DOCS-LINK-REFERENCE'

const REPO_REFERENCE =
  /(?:^|[\s(（：，、；。])((?:docs|packages|scripts|src|tests|\.github|\.githooks)\/[A-Za-z0-9_./-]+)/g

function collectReferences(node, insideLink, out) {
  const inLink = insideLink || node.type === 'link' || node.type === 'linkReference'
  if (node.type === 'text' && !inLink) {
    for (const match of node.value.matchAll(REPO_REFERENCE)) {
      out.push({ token: match[1], line: node.position?.start.line })
    }
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectReferences(child, inLink, out)
  }
}

function run() {
  for (const file of scopedFiles(RULE_NAME)) {
    const tree = parseMarkdown(readText(join(REPO_ROOT, file)))
    const references = []
    collectReferences(tree, false, references)
    for (const { token, line } of references) {
      let isFile = false
      try {
        isFile = statSync(resolve(REPO_ROOT, token)).isFile()
      } catch {
        isFile = false
      }
      if (!isFile) continue
      addViolation(RULE_NAME, file, `跨文件引用未使用链接：${token}`, line)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
