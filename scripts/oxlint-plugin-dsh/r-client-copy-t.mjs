/**
 * 规则名称：R-CLIENT-COPY-T · 组件内文案一律经注入的 `t()`
 *
 * 条款：
 * 组件与 client 模块的文案使用遵守以下规则：
 *
 * - 不在组件与 client 模块内写面向用户的中英文文案字面量（含拼接残片与占位值）。
 * - 文案一律经组件 props 注入的 `t(key)`（或其包装）取值。
 * - 测试断言用的 fixture 字符串不属于文案。
 *
 * 范围：`packages/* /src/client/** /*.{ts,tsx}`、`!packages/* /src/client/i18n/**`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-copy-t.mjs
 */

import { ANY_LETTER, HAN_TEXT, VISIBLE_TEXT_ATTRS } from '../base/rules/targets.mjs'

const RULE_NAME = 'R-CLIENT-COPY-T'

/**
 * `dsh(R-CLIENT-COPY-T)` —— `R-CLIENT-COPY-T`：client 侧面向用户的文案字面量。
 *
 * 判定面 `packages/*\/src/client/**`，字典落点 `src/client/i18n/**` 不在面内（那是文案真源）。
 * 三类判定对象：① JSX 文本节点含字母（直接渲染的裸文本，中英文同判）；② 可见属性闭集的字符串
 * 字面量；③ 含汉字的字符串与模板字面量。英文代码位字面量与标识符、类名、枚举值同形，语法层
 * 分不出是不是文案，故英文侧只判渲染位——这条边界写在条款的判定方式里。
 *
 * 放行（合法写法）：`t(...)` 的实参是 key 不是文案；`aria-label={LABEL}` 这类标识符取值与
 * 文案来自 props（`{props.label}`）都不是字面量；对象字面量里的键不是文案；「键 → 字符串」的
 * 纯文案表（`i18n/` 之外的字典与显示名表）与 `i18n/` 同属文案真源，同样不在面内；诊断出口
 * `onDiagnostic(...)` 的实参是开发者自查信息，不上屏，不是面向用户文案。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `禁 client 侧面向用户的文案字面量（${RULE_NAME}）` },
    messages: {
      hardcodedText: `面向用户的文案字面量未经注入的 t() 取值（${RULE_NAME}）`,
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'hardcodedText' })
    /** 纯文案表：对象字面量全部属性值都是字符串字面量（字典 / 显示名表的形态）。 */
    const isTextTableValue = (node) => {
      const property = node.parent
      if (property?.type !== 'Property' || property.value !== node) return false
      const table = property.parent
      if (table?.type !== 'ObjectExpression' || table.properties.length === 0) return false
      return table.properties.every(
        (item) => item.type === 'Property' && item.value?.type === 'Literal' && typeof item.value.value === 'string',
      )
    }
    /** 诊断出口的实参：开发者自查信息，不渲染（模板字面量取其外层 `TemplateLiteral`）。 */
    const isDiagnosticArgument = (node) => {
      const argument = node.parent?.type === 'TemplateLiteral' ? node.parent : node
      const call = argument.parent
      if (call?.type !== 'CallExpression' || !call.arguments.includes(argument)) return false
      const callee = call.callee
      return callee?.type === 'MemberExpression' && callee.property?.name === 'onDiagnostic'
    }
    /** 字面量是否处在「键 / 模块说明符」位——这些位置不是文案。 */
    const isNonTextPosition = (node) => {
      const parent = node.parent
      if (parent === null || parent === undefined) return false
      if (parent.type === 'Property' && parent.key === node) return true
      if (parent.type === 'MemberExpression' && parent.property === node) return true
      return (
        parent.type === 'ImportDeclaration' ||
        parent.type === 'ExportNamedDeclaration' ||
        parent.type === 'ExportAllDeclaration'
      )
    }
    return {
      JSXText(node) {
        if (ANY_LETTER.test(node.value)) report(node)
      },
      Literal(node) {
        if (typeof node.value !== 'string' || !HAN_TEXT.test(node.value)) return
        if (isNonTextPosition(node) || isTextTableValue(node) || isDiagnosticArgument(node)) return
        report(node)
      },
      TemplateElement(node) {
        if (!HAN_TEXT.test(node.value.cooked ?? node.value.raw)) return
        if (isDiagnosticArgument(node)) return
        report(node)
      },
      JSXAttribute(node) {
        if (!VISIBLE_TEXT_ATTRS.has(node.name?.name)) return
        const value = node.value?.type === 'JSXExpressionContainer' ? node.value.expression : node.value
        if (value?.type !== 'Literal' || typeof value.value !== 'string') return
        if (ANY_LETTER.test(value.value)) report(node)
      },
    }
  },
}

export default rule

export const name = RULE_NAME
