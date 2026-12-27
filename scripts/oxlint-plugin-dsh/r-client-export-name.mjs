/**
 * 规则名称：R-CLIENT-EXPORT-NAME · 组件导出名 PascalCase 且与文件名同义
 *
 * 条款：
 * `packages/* /src/client/**` 的 `.tsx` 组件源文件导出的对外组件名必须为 PascalCase，且与文件名 kebab 形态逐字对应（`PascalCase(kebab-basename) === exportName`）。
 *
 * 范围：`packages/* /src/client/** /*.tsx`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-export-name.mjs
 */

// 规则 `R-CLIENT-EXPORT-NAME`：组件导出名 PascalCase 且与文件名同义。

import { PASCAL, basenameStem, componentNameOf, toRepoPath } from '../base/rules/targets.mjs'
import { ESTREE_SKIPPED_KEYS, walkEstree } from '../base/ast/estree.mjs'

const RULE_NAME = 'R-CLIENT-EXPORT-NAME'

const JSX_TYPE_NAMES = new Set(['ReactNode', 'ReactElement', 'ReactPortal'])
const FUNCTION_NODE_TYPES = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

function isJsxTypeReference(node) {
  if (node?.type !== 'TSTypeReference') return false
  const typeName = node.typeName
  if (typeName?.type === 'Identifier') return JSX_TYPE_NAMES.has(typeName.name)
  if (typeName?.type !== 'TSQualifiedName') return false
  return typeName.left?.name === 'JSX' || JSX_TYPE_NAMES.has(typeName.right?.name)
}

function typeHasJsx(node) {
  let found = false
  walkEstree(node, (current) => {
    if (!found && isJsxTypeReference(current)) found = true
  })
  return found
}

function returnsJsxType(node) {
  const annotation = node?.returnType?.typeAnnotation
  return annotation !== undefined && typeHasJsx(annotation)
}

function subtreeHasJsx(node, root) {
  let found = false
  const visit = (current) => {
    if (found || current === null || current === undefined) return
    if (Array.isArray(current)) {
      for (const item of current) visit(item)
      return
    }
    if (typeof current !== 'object' || typeof current.type !== 'string') return
    if (current !== root && FUNCTION_NODE_TYPES.has(current.type)) return
    if (current.type === 'JSXElement' || current.type === 'JSXFragment') {
      found = true
      return
    }
    for (const [key, value] of Object.entries(current)) {
      if (ESTREE_SKIPPED_KEYS.has(key)) continue
      if (value === null || typeof value !== 'object') continue
      visit(value)
    }
  }
  visit(node)
  return found
}

function isComponentFunction(node) {
  if (node === null || node === undefined) return false
  if (!FUNCTION_NODE_TYPES.has(node.type)) return false
  const annotation = node.returnType?.typeAnnotation
  if (annotation !== undefined) {
    if (annotation.type === 'TSFunctionType') return false
    return returnsJsxType(node)
  }
  return subtreeHasJsx(node.body, node.body)
}

function exportedFunctionsOf(statement) {
  if (statement === null || statement === undefined) return []
  const out = []
  if (statement.type === 'FunctionDeclaration') {
    if (typeof statement.id?.name === 'string') out.push({ name: statement.id.name, fn: statement })
    return out
  }
  if (statement.type !== 'VariableDeclaration') return out
  for (const declarator of statement.declarations) {
    if (declarator.id?.type !== 'Identifier') continue
    const init = declarator.init
    if (init?.type !== 'ArrowFunctionExpression' && init?.type !== 'FunctionExpression') continue
    out.push({ name: declarator.id.name, fn: init })
  }
  return out
}

/**
 * `dsh(R-CLIENT-EXPORT-NAME)` —— `R-CLIENT-EXPORT-NAME`：组件导出名 PascalCase 且与文件名同义。
 *
 * 判定面为 `packages/*\/src/client/**` 的 `.tsx`：本文件导出的组件（见 `isComponentFunction()`）
 * 的**导出名**不是 PascalCase，或与文件名不同义（判据为 `PascalCase(kebab-basename) === exportName`，
 * 不做模糊匹配）。组件文件名 kebab-case 由 `R-REPO-NAME-KEBAB` 判，本条不重复判文件名。
 *
 * 只判组件导出：同文件导出的非组件符号（常量、类型、hook、纯字符串函数）不在判定面——`instance-dialog.tsx`
 * 的 `thresholdTextOf` 这类投影函数是合法导出。导出按两形态认：声明自带 `export` / `export default`，
 * 或绑定名出现在本文件 `export { … }` 的本地侧。
 *
 * 判不到的形态（登记在清点表）：`memo(...)` / `forwardRef(...)` 包裹的组件（初始化式不是箭头函数本身）、
 * 匿名 `export default`、`export … from` 转出的组件（跨文件）、返回类型指向 JSX 但函数体不直接含 JSX 的组件。
 */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: `组件导出名 PascalCase 且与文件名同义（${RULE_NAME}）` },
    messages: {
      exportName: `导出的组件名「{{name}}」不合规：须为 PascalCase 且与文件名同义（应写作「{{expected}}」）（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    // 只判组件文件（`.tsx`）：`.ts` 里 `h(...)` 产出的座位组件属 `register.ts` 一类装配模块，
    // 不是「组件源文件」——它们在 `.ts` 面由 `R-CODE-NAMING-VALUE` 的组件工厂豁免承接，本规则不判。
    const stem = basenameStem(rel)
    const expected = componentNameOf(stem)
    return {
      Program(node) {
        // 本文件的函数 / 函数值绑定：`export { X }` 的本地侧靠它解析。
        const bindings = new Map()
        for (const statement of node.body) {
          const declaration =
            statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration'
              ? statement.declaration
              : statement
          for (const { name, fn } of exportedFunctionsOf(declaration)) bindings.set(name, fn)
        }
        const check = (exportName, fn) => {
          if (!isComponentFunction(fn)) return
          if (PASCAL.test(exportName) && exportName === expected) return
          context.report({ node: fn, messageId: 'exportName', data: { name: exportName, expected } })
        }
        for (const statement of node.body) {
          if (statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration') {
            if (statement.declaration !== null && statement.declaration !== undefined) {
              for (const { name, fn } of exportedFunctionsOf(statement.declaration)) check(name, fn)
              continue
            }
            // `export { X } from '…'` 是转出口，本地侧不是一个本文件声明，不判。
            if (statement.source !== null && statement.source !== undefined) continue
            for (const specifier of statement.specifiers ?? []) {
              const exportName = specifier.exported?.name ?? specifier.local?.name
              const fn = bindings.get(specifier.local?.name)
              if (typeof exportName !== 'string' || fn === undefined) continue
              check(exportName, fn)
            }
          }
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
