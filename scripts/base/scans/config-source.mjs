/**
 * 配置面检查共用助手：JSONC 解析、schema 字段扫描与 TS 语法树的一次性解析缓存。
 *
 * @module scripts/base/scans/config-source
 */

import { join } from 'node:path'
import { parseFile } from '../ast/typescript.mjs'
import { readText, REPO_ROOT } from '../core/repo.mjs'
import { withoutStrings } from '../core/text.mjs'

/**
 * 首个匹配 `pattern` 的行号（1 起）；找不到返回 undefined。
 *
 * @param {string} text - 文件原文。
 * @param {RegExp} pattern - 行内匹配（不得带 `g` 标志）。
 * @returns {number | undefined}
 */
export function lineOfPattern(text, pattern) {
  const index = text.split('\n').findIndex((line) => pattern.test(line))
  return index < 0 ? undefined : index + 1
}

/**
 * 解析 JSONC（tsconfig 带行注释 / 块注释）：成功给 `value`，失败给 `error`。
 *
 * @param {string} text - 文件原文。
 * @returns {{ value?: object, error?: string }}
 */
export function parseJsonc(text) {
  let stripped = ''
  let inString = false
  let escaped = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (inString) {
      stripped += char
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') inString = false
      continue
    }
    if (char === '"') {
      inString = true
      stripped += char
      continue
    }
    if (char === '/' && text[index + 1] === '/') {
      while (index < text.length && text[index] !== '\n') index += 1
      stripped += '\n'
      continue
    }
    if (char === '/' && text[index + 1] === '*') {
      index += 2
      while (index < text.length && !(text[index] === '*' && text[index + 1] === '/')) index += 1
      index += 1
      continue
    }
    stripped += char
  }
  try {
    return { value: JSON.parse(stripped) }
  } catch (error) {
    return { error: String(error.message ?? error) }
  }
}

/** schema 字段声明行：`<字段>: <schema 表达式>`（缩进 ≥ 1，即位于对象字面量内）。 */
const SCHEMA_FIELD = /^(\s+)([A-Za-z_$][\w$]*)\s*:\s*(.*)$/

/** 模块级常量声明：`const <名> = …`。 */
const SCHEMA_CONST = /^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(.*)$/

/** 折叠一条语句时最多向后看的行数。 */
const MAX_FOLD = 12

function bracketDelta(line) {
  let delta = 0
  for (const ch of withoutStrings(line)) {
    if (ch === '(' || ch === '[' || ch === '{') delta += 1
    else if (ch === ')' || ch === ']' || ch === '}') delta -= 1
  }
  return delta
}

function nextCodeLine(lines, from) {
  for (let index = from; index < lines.length; index += 1) {
    if (lines[index].trim() !== '') return index
  }
  return undefined
}

export function statementEnd(lines, index) {
  let depth = 0
  let end = index
  for (let cursor = index; cursor < lines.length && cursor - index < MAX_FOLD; cursor += 1) {
    depth += bracketDelta(lines[cursor])
    end = cursor
    if (depth > 0) continue
    const next = nextCodeLine(lines, cursor + 1)
    if (next !== undefined && next - index < MAX_FOLD && /^\s*\./.test(lines[next])) continue
    break
  }
  return end
}

function schemaConsts(lines) {
  const consts = new Map()
  for (let index = 0; index < lines.length; index += 1) {
    const match = SCHEMA_CONST.exec(lines[index])
    if (match === null) continue
    const body = lines.slice(index, statementEnd(lines, index) + 1).join('\n')
    if (!/\bz\./.test(body)) continue
    consts.set(match[1], body)
  }
  return consts
}

function fieldBlock(lines, index, indent) {
  const collected = [lines[index]]
  for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
    const line = lines[cursor]
    if (line.trim() === '') {
      collected.push(line)
      continue
    }
    const current = line.length - line.trimStart().length
    if (current > indent || (current === indent && line.trimStart().startsWith('.'))) {
      collected.push(line)
      continue
    }
    break
  }
  return collected.join('\n')
}

/**
 * schema 文件里的字段声明（含嵌套对象的键）。
 *
 * 只收「值以 `z.` 起头」或「值是同文件 schema 常量」的行。
 *
 * @param {readonly string[]} lines - schema 文件的代码行。
 * @returns {Array<{ name: string, indent: number, line: number, value: string, block: string }>} 字段表。
 */
export function schemaFields(lines) {
  const consts = schemaConsts(lines)
  const fields = []
  for (let index = 0; index < lines.length; index += 1) {
    const match = SCHEMA_FIELD.exec(lines[index])
    if (match === null) continue
    const value = match[3].trim()
    const identifier = /^([A-Za-z_$][\w$]*)/.exec(value)
    const isSchema = /^z(?:\.|$)/.test(value) || (identifier !== null && consts.has(identifier[1]))
    if (!isSchema) continue
    fields.push({
      name: match[2],
      indent: match[1].length,
      line: index + 1,
      value,
      block: fieldBlock(lines, index, match[1].length),
    })
  }
  return fields
}

/** 单次运行内每个文件只解析一次：多条规则共用同一棵语法树。 */
const parsedFiles = new Map()

/**
 * 单次运行内按路径缓存语法树。
 *
 * @param {string} path - 仓库根相对路径。
 * @returns {ReturnType<typeof parseFile>} `parseFile()` 的结果（成功带 `sourceFile`）。
 */
export function parseOnce(path) {
  const cached = parsedFiles.get(path)
  if (cached !== undefined) return cached
  const result = parseFile(path, readText(join(REPO_ROOT, path)))
  parsedFiles.set(path, result)
  return result
}

/** 语法树节点的起始行（1 基）。 */
export function astLine(node, sourceFile) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
}
