/**
 * 规则名称：R-CODE-PLATFORM-IMPORTS · 平台包导入面：primitives 允许值导入，其余四包只 `import type`
 *
 * 条款：
 * 平台包按导入面区分：
 *
 * - `@deepseek-ai/dsh-client-ui-primitives` 允许值导入。
 * - `@deepseek-ai/dsh-client-ui-settings`、`dsh-client-ui-slots`、`dsh-client-locale`、`dsh-client-runtime` 只允许 `import type`。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-platform-imports.mjs
 */

import { importRecordsOf } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CODE-PLATFORM-IMPORTS'

const TYPE_ONLY_PACKAGES = [
  '@deepseek-ai/dsh-client-ui-settings',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-locale',
  '@deepseek-ai/dsh-client-runtime',
]

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `平台包只允许 import type（${RULE_NAME}）` },
    messages: {
      typeOnly: `平台包只允许 import type：{{specifier}}（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      Program(node) {
        for (const { specifier, typeOnly, line } of importRecordsOf(node)) {
          if (typeOnly) continue
          if (!TYPE_ONLY_PACKAGES.some((name) => specifier === name || specifier.startsWith(`${name}/`))) continue
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'typeOnly',
            data: { specifier },
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
