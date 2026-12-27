/**
 * 规则名称：R-CODE-NO-AS-NEVER · 禁 `as never`，跨包边界用具名别名或适配函数收窄
 *
 * 条款：
 * 禁止 `as never` 断言。跨包值边界需要收窄类型时，必须用具名类型别名或显式适配函数完成收窄，不得以 `never` 压掉类型信息。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-no-as-never.mjs
 */

const RULE_NAME = 'R-CODE-NO-AS-NEVER'

/** `dsh(R-CODE-NO-AS-NEVER)` —— `R-CODE-NO-AS-NEVER`：禁 `as never`。 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `禁用 as never（${RULE_NAME}）` },
    messages: { banned: `禁止 as never 断言，改用具名类型收窄（${RULE_NAME}）` },
  },
  create(context) {
    return {
      TSAsExpression(node) {
        if (node.typeAnnotation?.type === 'TSNeverKeyword') {
          context.report({ node, messageId: 'banned' })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
