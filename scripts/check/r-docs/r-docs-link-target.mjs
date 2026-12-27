/**
 * 规则名称：R-DOCS-LINK-TARGET · Markdown 相对链接目标必须存在
 *
 * 条款：
 * Markdown 文档中指向仓内的相对链接目标必须存在（文件或目录）；带锚点的链接按锚点前路径判定，外部 URL、站内锚点与绝对路径不参与判定。
 *
 * 范围：`** /*.md`、`!.kiro/**`
 *
 * @module scripts/check/r-docs/r-docs-link-target.mjs
 */

import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseMarkdown } from '../../base/ast/markdown.mjs'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-DOCS-LINK-TARGET'

const EXTERNAL_URL = /^[a-z][a-z0-9+.-]*:/i

function collectLinks(node, out) {
  if (node.type === 'link' && typeof node.url === 'string') out.push(node)
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectLinks(child, out)
  }
}

function run() {
  for (const file of scopedFiles(RULE_NAME)) {
    const tree = parseMarkdown(readText(join(REPO_ROOT, file)))
    const links = []
    collectLinks(tree, links)
    for (const link of links) {
      const raw = link.url.trim()
      if (raw === '' || raw.startsWith('#') || raw.startsWith('/') || raw.startsWith('//') || EXTERNAL_URL.test(raw)) {
        continue
      }
      const target = raw.split('#')[0]
      if (target === '') continue
      let decoded = target
      try {
        decoded = decodeURIComponent(target)
      } catch {
        decoded = target
      }
      const resolved = resolve(REPO_ROOT, dirname(file), decoded)
      if (existsSync(resolved)) continue
      addViolation(RULE_NAME, file, `链接目标不存在：${raw}`, link.position?.start.line)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
