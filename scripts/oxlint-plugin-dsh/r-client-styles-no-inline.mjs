/**
 * 规则名称：R-CLIENT-STYLES-NO-INLINE · 禁 JSX 行内 `style`（动态数值除外）
 *
 * 条款：
 * JSX 样式遵守以下规则：
 *
 * - 禁止行内 `style` 对象字面量，样式一律进 `.module.css`。
 * - 唯一例外是运行时计算得到的动态数值；静态样式不得借动态数值名义写进行内。
 *
 * 范围：`packages/* /src/client/** /*.tsx`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-styles-no-inline.mjs
 */

const RULE_NAME = 'R-CLIENT-STYLES-NO-INLINE'

/**
 * `dsh(R-CLIENT-STYLES-NO-INLINE)` —— `R-CLIENT-STYLES-NO-INLINE`：JSX 静态行内样式对象。
 *
 * 只判「属性值**全部**是字面量」的对象字面量。只要有一个值是标识符、成员访问、条件表达式、
 * 调用、模板字面量或二元运算，它就是运行期计算得到的数值，属条款允许的唯一例外，放行——
 * 模板字面量即使不含插值也按运行期形态处理，避免把「常量拼单位」的写法判成静态样式。
 *
 * 判据只到字面量这一层：`style={SOME_CONST}` 这类变量引用不是对象字面量，不在本条判定面内。
 * 空对象没有样式属性可判，展开属性在语法层无法判定，两者一并放行。
 */
function isStaticInlineStyle(node) {
  if (node.name?.name !== 'style') return false
  const expression = node.value?.expression
  if (expression?.type !== 'ObjectExpression') return false
  const properties = expression.properties
  if (properties.length === 0) return false
  return properties.every((property) => property.value?.type === 'Literal' && !property.computed)
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `禁 JSX 静态行内样式对象（${RULE_NAME}）` },
    messages: {
      banned: `行内 style 的属性值全为字面量，属静态样式，移入同名 .module.css（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (isStaticInlineStyle(node)) context.report({ node, messageId: 'banned' })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
