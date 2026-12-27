/**
 * 规则名称：R-CLIENT-PROPS-INTERFACE · props 显式声明 `XxxProps` 接口；禁 `any`、禁 `React.FC`
 *
 * 条款：
 * 对外组件 props 遵守以下形态：
 *
 * - props 显式声明为命名接口 `XxxProps`，组件以 `function Xxx(props: XxxProps): JSX.Element` 声明。
 * - props 面禁止 `any`（含 `as any` 逃逸）。
 * - 禁止用 `React.FC` / `FC<...>` 声明组件。
 *
 * 范围：`packages/* /src/client/** /*.tsx`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-props-interface.mjs
 */

const RULE_NAME = 'R-CLIENT-PROPS-INTERFACE'

/**
 * `dsh(R-CLIENT-PROPS-INTERFACE)` —— `R-CLIENT-PROPS-INTERFACE`：禁 `React.FC` / `FC<…>` 声明组件。
 *
 * 判 `packages/*\/src/client/**` 内类型引用 `React.FC`（带限定名）与裸 `FC<…>`：两种写法都会给 props
 * 面注入隐式 `children`，破坏 `XxxProps` 的闭合面（`typescript/no-explicit-any` 承接同一族的 props 面禁 `any`）。
 * 只判类型引用，不判字符串与注释里的同名字样。判不到的形态：同名局部 `FC` 类型（仓内无此形态）、
 * `React.FunctionComponent` / `React.VFC`（条款只点名 `React.FC` / `FC`）。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `禁 React.FC / FC<…> 声明组件（${RULE_NAME}）` },
    messages: {
      reactFc: `组件用 \`{{name}}\` 声明，禁 \`React.FC\` / \`FC<…>\`：props 必须显式声明为 \`XxxProps\`（${RULE_NAME}）`,
    },
  },
  create(context) {
    return {
      TSTypeReference(node) {
        const typeName = node.typeName
        if (typeName?.type === 'Identifier') {
          if (typeName.name !== 'FC') return
          context.report({ node, messageId: 'reactFc', data: { name: 'FC' } })
          return
        }
        if (typeName?.type !== 'TSQualifiedName') return
        if (typeName.left?.name !== 'React' || typeName.right?.name !== 'FC') return
        context.report({ node, messageId: 'reactFc', data: { name: 'React.FC' } })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
