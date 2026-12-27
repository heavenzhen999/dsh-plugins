/**
 * 规则名称：R-CODE-WORKSPACE-IMPORT · 插件包之间只依赖共享包，源码禁止互相 import
 *
 * 条款：
 * 插件包之间只依赖 `@heavenzhen999/dsh-plugin-shared`：源码与测试中除 `@heavenzhen999/dsh-plugin-shared` 及其子路径外，禁止 import 任何 `@heavenzhen999/*` 包（含其它插件包及其 `src` 路径）；包清单层面的依赖声明由 `R-PKG-DEPS` 判。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-workspace-import.mjs
 */

import { importRecordsOf } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CODE-WORKSPACE-IMPORT'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `插件包之间只依赖共享包（${RULE_NAME}）` },
    messages: {
      banned: `插件包之间只依赖共享包，源码禁止 import 其它插件包：{{specifier}}（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      Program(node) {
        for (const { specifier, line } of importRecordsOf(node)) {
          if (!specifier.startsWith('@heavenzhen999/')) continue
          if (specifier === '@heavenzhen999/dsh-plugin-shared') continue
          if (specifier.startsWith('@heavenzhen999/dsh-plugin-shared/')) continue
          context.report({
            node,
            loc: { start: { line, column: 0 }, end: { line, column: 1 } },
            messageId: 'banned',
            data: { specifier },
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
