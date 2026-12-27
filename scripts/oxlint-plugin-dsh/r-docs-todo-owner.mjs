/**
 * 规则名称：R-DOCS-TODO-OWNER · `TODO` 必带归属短名
 *
 * 条款：
 * `TODO` 标注必须带归属短名：
 *
 * - 写法为 `// TODO(<功能短名>): ...`。
 * - 禁止裸 `TODO`。
 * - 禁止不带归属地使用 `TODO:` 前缀；规则文件头部注释的规则名称、条款、范围、检查细则字段不参与判定。
 *
 * 范围：`packages/** /*.{ts,tsx}`、`scripts/** /*.mjs`
 *
 * @module scripts/oxlint-plugin-dsh/r-docs-todo-owner.mjs
 */

import { isRuleFilePath } from '../base/rules/rule-file.mjs'
import { toRepoPath } from '../base/rules/targets.mjs'

const RULE_NAME = 'R-DOCS-TODO-OWNER'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `TODO 须带归属短名（${RULE_NAME}）` },
    messages: {
      bareTodo: `TODO 未带归属短名（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    const skipRuleHeader = isRuleFilePath(rel)
    return {
      Program(node) {
        for (const comment of context.sourceCode.getAllComments()) {
          const body = comment.value
          if (skipRuleHeader && /规则名称\s*[：:]/.test(body)) continue
          for (const todo of body.matchAll(/(?<![A-Za-z0-9_-])TODO\b/g)) {
            if (/^\([^)]+\)/.test(body.slice((todo.index ?? 0) + 4))) continue
            const before = body.slice(0, todo.index ?? 0)
            const line = comment.loc.start.line + (before.match(/\n/g)?.length ?? 0)
            context.report({
              node,
              loc: { start: { line, column: 0 }, end: { line, column: 1 } },
              messageId: 'bareTodo',
            })
          }
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
