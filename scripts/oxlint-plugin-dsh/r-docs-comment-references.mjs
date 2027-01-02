/**
 * 规则名称：R-DOCS-COMMENT-REFERENCES · 代码注释引用仓内路径的契约
 *
 * 条款：
 * 代码注释引用仓内路径的契约：
 *
 * - 格式：仓内路径以仓根相对全路径写全，跨包路径须写 `packages/<包>/...`，短名 `dsh-<包>/...` 属非全路径；宿主仓文件写 `UP <仓根相对全路径>`；不写机器绝对路径与非全路径。
 * - 内容：按仓根相对路径引用的仓内路径必须真实存在，普通文本不参与判定；规则文件头部注释的规则名称、条款、范围字段不参与判定。
 *
 * 范围：`packages/** /*.{ts,tsx}`、`scripts/** /*.mjs`
 *
 * @module scripts/oxlint-plugin-dsh/r-docs-comment-references.mjs
 */

import { toRepoPath } from '../base/rules/targets.mjs'
import { isRuleFilePath } from '../base/rules/rule-file.mjs'
import { scanCommentReferenceContent, scanCommentReferenceFormat } from '../base/core/comment-references.mjs'

const RULE_NAME = 'R-DOCS-COMMENT-REFERENCES'

/** 规则文件头部元数据按标准原文抄录，不按普通注释路径判定。 */
function maskRuleHeaderFields(body) {
  let inClause = false
  return body
    .split('\n')
    .map((line) => {
      const text = line.replace(/^\s*\*\s?/, '').trim()
      const isRuleName = /^规则名称\s*[：:]/.test(text)
      const isClause = /^条款\s*[：:]/.test(text)
      const isScope = /^范围\s*[：:]/.test(text)
      if (isClause) inClause = true
      else if (isScope || /^(?:检查细则|@module)/.test(text)) inClause = false
      return isRuleName || isClause || isScope || inClause ? line.replace(/[^\n]/g, ' ') : line
    })
    .join('\n')
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `代码注释里的仓内路径引用写法与存在性（${RULE_NAME}）` },
    messages: { hit: `{{message}}（${RULE_NAME}）` },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    const sourceCode = context.sourceCode
    const comments = sourceCode.getAllComments().map((comment) => ({
      body: isRuleFilePath(rel) ? maskRuleHeaderFields(comment.value) : comment.value,
      line: comment.loc.start.line,
    }))
    const facts = [...scanCommentReferenceFormat(rel, comments), ...scanCommentReferenceContent(rel, comments)]
    if (facts.length === 0) return {}
    return {
      Program(node) {
        for (const item of facts) {
          let message
          if (item.kind === 'machine-path') message = `注释引用了机器绝对路径：${item.token}`
          else if (item.kind === 'up-ref') message = `UP 引用须写宿主仓根全路径，出现裸名 ${item.token}`
          else if (item.kind === 'relative-path') message = `注释里的仓内路径须基于仓根写全路径：${item.token}`
          else if (item.kind === 'package-path') {
            message = `注释里的仓内路径须基于仓根写全路径：${item.token} → packages/${item.local}`
          } else if (item.kind === 'bare-file') {
            message = `注释里的仓内路径须基于仓根写全路径：${item.token} → ${item.target}`
          } else if (item.kind === 'missing-path') message = `注释引用了不存在的路径：${item.token}`
          context.report({
            node,
            loc: { start: { line: item.line, column: 0 }, end: { line: item.line, column: 1 } },
            messageId: 'hit',
            data: { message },
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
