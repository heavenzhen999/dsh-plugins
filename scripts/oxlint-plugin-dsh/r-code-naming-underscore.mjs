/**
 * 规则名称：R-CODE-NAMING-UNDERSCORE · 禁止下划线前缀模拟私有
 *
 * 条款：
 * 变量、函数、类、类字段与类方法的名字不得以下划线前缀模拟私有（如 `_foo`）；私有成员用 `#` 私有字段表达。只检查变量/函数/类声明、类字段与类方法名；不检查函数参数、解构绑定、对象属性与类型成员。
 *
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 *
 * @module scripts/oxlint-plugin-dsh/r-code-naming-underscore.mjs
 */

// 规则 `R-CODE-NAMING-UNDERSCORE`：禁下划线前缀标识符。

const RULE_NAME = 'R-CODE-NAMING-UNDERSCORE'

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `禁下划线前缀标识符（${RULE_NAME}）` },
    messages: { underscorePrefix: `标识符「{{name}}」用下划线前缀模拟私有，改用 # 私有字段（${RULE_NAME}）` },
  },
  create(context) {
    const check = (node) => {
      const name = node?.name
      if (typeof name === 'string' && /^_[a-zA-Z]/.test(name)) {
        context.report({ node, messageId: 'underscorePrefix', data: { name } })
      }
    }
    return {
      VariableDeclarator(node) {
        check(node.id)
      },
      FunctionDeclaration(node) {
        check(node.id)
      },
      ClassDeclaration(node) {
        check(node.id)
      },
      PropertyDefinition(node) {
        check(node.key)
      },
      MethodDefinition(node) {
        check(node.key)
      },
    }
  },
}

export default rule

export const name = RULE_NAME
