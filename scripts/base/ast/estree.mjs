/**
 * oxlint 规则共用的 ESTree 遍历、位置与导入记录助手。
 *
 * 只消费 oxlint `context.sourceCode.ast` 的结构化节点，不从原文正则推断语法。
 *
 * @module scripts/base/ast/estree
 */

/** 遍历时跳过的非语义键（父指针、位置、词法表与原始文本）。 */
export const ESTREE_SKIPPED_KEYS = new Set([
  'parent',
  'loc',
  'range',
  'start',
  'end',
  'type',
  'raw',
  'tokens',
  'comments',
])

/**
 * 深度优先遍历 ESTree 节点（前序）；自动跳过父指针与非节点字段。
 *
 * @param {unknown} node - ESTree 节点、数组或 null。
 * @param {(node: object) => void} visit - 每个节点的回调。
 */
export function walkEstree(node, visit) {
  if (node === null || node === undefined) return
  if (Array.isArray(node)) {
    for (const item of node) walkEstree(item, visit)
    return
  }
  if (typeof node !== 'object' || typeof node.type !== 'string') return
  visit(node)
  for (const [key, value] of Object.entries(node)) {
    if (ESTREE_SKIPPED_KEYS.has(key)) continue
    if (value === null || typeof value !== 'object') continue
    walkEstree(value, visit)
  }
}

/** 节点的 1 基起始行。 */
export function lineOf(node) {
  return node?.loc?.start?.line ?? 1
}

/**
 * 从 ESTree Program 收集静态导入、再导出与动态 import 字面量记录。
 *
 * 静态声明按 `import` / `export … from` 语句锚点行记录；`typeOnly` 只认语句级 `type`
 * 形态（`import type` / `export type`），与旧文本解析口径一致。动态 import 只收字符串字面量。
 *
 * @param {object} program - `context.sourceCode.ast`。
 * @returns {Array<{ specifier: string, typeOnly: boolean, line: number }>} 说明符记录。
 */
export function importRecordsOf(program) {
  const records = []
  walkEstree(program, (node) => {
    if (node.type === 'ImportDeclaration') {
      records.push({
        specifier: node.source?.value ?? '',
        typeOnly: node.importKind === 'type',
        line: lineOf(node),
      })
      return
    }
    if (node.type === 'ExportNamedDeclaration' && node.source !== null && node.source !== undefined) {
      records.push({
        specifier: node.source.value ?? '',
        typeOnly: node.exportKind === 'type',
        line: lineOf(node),
      })
      return
    }
    if (node.type === 'ExportAllDeclaration') {
      records.push({
        specifier: node.source?.value ?? '',
        typeOnly: node.exportKind === 'type',
        line: lineOf(node),
      })
      return
    }
    if (node.type === 'ImportExpression' && node.source?.type === 'Literal' && typeof node.source.value === 'string') {
      records.push({ specifier: node.source.value, typeOnly: false, line: lineOf(node) })
    }
  })
  return records
}
