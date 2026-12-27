/**
 * 规则名称：R-CODE-NAMING-CASE · 类型与模块级字面量常量命名形态
 *
 * 条款：
 * 命名大小写遵守以下规则：
 *
 * - 类型、接口、类与枚举的声明名用 PascalCase。
 * - 模块级 `const` 绑定原始字面量时用 SCREAMING_SNAKE。
 * - 契约名 `inject`、`apply`、`Config` 按契约位放行。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/oxlint-plugin-dsh/r-code-naming-case.mjs
 */

// 规则 `R-CODE-NAMING-CASE`：类型与模块级字面量常量命名形态。

import { isPrimitiveLiteral } from '../base/ast/node-shape.mjs'
import { PASCAL, SCREAMING_SNAKE } from '../base/rules/targets.mjs'

const RULE_NAME = 'R-CODE-NAMING-CASE'
const FACADE_CONTRACT_NAMES = new Set(['inject', 'apply', 'Config'])

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `类型与模块级字面量常量命名形态（${RULE_NAME}）` },
    messages: {
      typeNotPascal: `类型声明名「{{name}}」不是 PascalCase，改用 PascalCase（${RULE_NAME}）`,
      constNotScreaming: `模块级常量「{{name}}」绑定字面量，改用 SCREAMING_SNAKE（${RULE_NAME}）`,
    },
  },
  create(context) {
    const exportedNames = new Set()
    const checkTypeName = (node) => {
      const name = node?.name
      if (typeof name !== 'string' || PASCAL.test(name)) return
      context.report({ node, messageId: 'typeNotPascal', data: { name } })
    }
    return {
      Program(node) {
        for (const statement of node.body) {
          if (statement.type !== 'ExportNamedDeclaration') continue
          const declaration = statement.declaration
          if (declaration?.type === 'VariableDeclaration') {
            for (const declarator of declaration.declarations) {
              if (declarator.id?.type === 'Identifier') exportedNames.add(declarator.id.name)
            }
          }
          for (const specifier of statement.specifiers ?? []) {
            const name = specifier.exported?.name
            if (typeof name === 'string') exportedNames.add(name)
          }
        }
        for (const statement of node.body) {
          const exported = statement.type === 'ExportNamedDeclaration'
          const declaration = exported ? statement.declaration : statement
          if (declaration?.type !== 'VariableDeclaration' || declaration.kind !== 'const') continue
          for (const declarator of declaration.declarations) {
            if (declarator.id?.type !== 'Identifier' || !isPrimitiveLiteral(declarator.init)) continue
            const name = declarator.id.name
            if ((exported || exportedNames.has(name)) && FACADE_CONTRACT_NAMES.has(name)) continue
            if (SCREAMING_SNAKE.test(name)) continue
            context.report({ node: declarator.id, messageId: 'constNotScreaming', data: { name } })
          }
        }
      },
      ClassDeclaration(node) {
        checkTypeName(node.id)
      },
      TSInterfaceDeclaration(node) {
        checkTypeName(node.id)
      },
      TSTypeAliasDeclaration(node) {
        checkTypeName(node.id)
      },
      TSEnumDeclaration(node) {
        checkTypeName(node.id)
      },
    }
  },
}

export default rule

export const name = RULE_NAME
