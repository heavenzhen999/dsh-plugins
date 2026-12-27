/**
 * TypeScript 源码 AST 解析入口。
 *
 * 统一 ScriptKind、解析目标与诊断形态，返回 sourceFile 或带行号的失败结果。
 *
 * @module scripts/base/ast/typescript
 */

import ts from 'typescript'

/** 解析目标与 `tsconfig.base.json` 的 `target` 一致（ES2022）。 */
export const SCRIPT_TARGET = ts.ScriptTarget.ES2022

/**
 * 解析一个源码文件。
 *
 * `ScriptKind` 按扩展名取（`.tsx` → TSX，否则 TS）；解析失败时不返回 `sourceFile`，
 * 由调用方按失败条目报出。
 *
 * @param {string} file - 仓库根相对路径（只用于条目与诊断，不读盘）。
 * @param {string} text - 文件原文。
 * @returns {{ ok: true, file: string, sourceFile: import('typescript').SourceFile }
 *   | { ok: false, file: string, line: number, message: string }} 解析结果。
 */
export function parseFile(file, text) {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sourceFile = ts.createSourceFile(file, text, SCRIPT_TARGET, true, kind)
  const diagnostics = sourceFile.parseDiagnostics ?? []
  if (diagnostics.length === 0) return { ok: true, file, sourceFile }
  const first = diagnostics[0]
  const line = first.start === undefined ? 1 : sourceFile.getLineAndCharacterOfPosition(first.start).line + 1
  return {
    ok: false,
    file,
    line,
    message: ts.flattenDiagnosticMessageText(first.messageText, ' '),
  }
}
