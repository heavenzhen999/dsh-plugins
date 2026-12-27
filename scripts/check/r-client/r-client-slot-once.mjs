/**
 * 规则名称：R-CLIENT-SLOT-ONCE · 同槽只注册一次，注册在 `src/client/index.ts` 汇合
 *
 * 条款：
 * 每个插件包对同一槽位只注册一次：
 *
 * - 槽注册模块须被 `src/client/index.ts` 经导入链汇合。
 * - 同一槽位在本包只注册一次。
 *
 * 范围：`packages/* /src/client/** /*.{ts,tsx}`、`!packages/dsh-plugin-shared/src/client/**`
 *
 * @module scripts/check/r-client/r-client-slot-once.mjs
 */

import { join, posix } from 'node:path'
import { parseImports, readText, REPO_ROOT, srcFiles, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'
import { stripCommentsKeepingLines } from '../../base/core/text.mjs'

const RULE_NAME = 'R-CLIENT-SLOT-ONCE'

/** 槽注册调用：`slots.inject(…)` / `slots.register(…)`，含 `ctx.slots?.inject?.(` 形态。 */
const SLOT_REGISTRATION_CALL = /\bslots\s*\??\.\s*(inject|register)\s*\??\s*\(/g

/**
 * 槽注册调用的槽名表达式。
 *
 * `inject(<槽名>, …)` 取第一个实参；`register({ name: <槽名>, … }, …)` 取 meta 的 `name`。
 * 取不到返回 `undefined`，该次注册不参与「同槽只注册一次」的计数。
 *
 * @param {string} kind - `inject` 或 `register`。
 * @param {string} rest - 调用左括号之后的文本。
 * @returns {string | undefined} 槽名表达式。
 */
function slotExpressionOf(kind, rest) {
  const body = rest.trimStart()
  if (kind === 'register') {
    if (!body.startsWith('{')) return undefined
    const found = /\bname\s*:\s*(['"`]?)([A-Za-z0-9_$.-]+)\1/.exec(body.slice(0, 600))
    return found?.[2]
  }
  const literal = /^(['"`])([^'"`]*)\1/.exec(body)
  if (literal !== null) return literal[2]
  const identifier = /^[A-Za-z_$][\w$.]*/.exec(body)
  return identifier?.[0]
}

/**
 * 一个文件里的槽注册事件。
 *
 * @param {string} text - 剥注释后的文本（行号以它为准）。
 * @returns {Array<{ kind: 'inject' | 'register', expr?: string, line: number }>} 事件列表。
 */
function slotRegistrationEvents(text) {
  const events = []
  SLOT_REGISTRATION_CALL.lastIndex = 0
  let match
  while ((match = SLOT_REGISTRATION_CALL.exec(text)) !== null) {
    const line = text.slice(0, match.index).split('\n').length
    const rest = text.slice(match.index + match[0].length)
    events.push({ kind: match[1], expr: slotExpressionOf(match[1], rest), line })
  }
  return events
}

/**
 * 包内 `src/client/**` 的模块导入图（键与值都是仓库根相对的 POSIX 路径）。
 *
 * @param {string[]} files - 包的 client 源码路径。
 * @returns {Map<string, string[]>} 路径 → 包内被导入的路径。
 */
function clientImportGraph(files) {
  const fileSet = new Set(files)
  const graph = new Map()
  for (const path of files) {
    const targets = []
    for (const record of parseImports(join(REPO_ROOT, path))) {
      if (!record.specifier.startsWith('.')) continue
      const base = posix.normalize(posix.join(posix.dirname(path), record.specifier))
      const hit = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((candidate) =>
        fileSet.has(candidate),
      )
      if (hit !== undefined) targets.push(hit)
    }
    graph.set(path, targets)
  }
  return graph
}

/**
 * 从入口出发可达的文件集合。
 *
 * @param {string} entry - 入口路径。
 * @param {Map<string, string[]>} graph - 导入图。
 * @returns {Set<string>} 入口自身与全部传递可达文件。
 */
function reachableFrom(entry, graph) {
  const seen = new Set([entry])
  const queue = [entry]
  while (queue.length > 0) {
    for (const next of graph.get(queue.pop()) ?? []) {
      if (seen.has(next)) continue
      seen.add(next)
      queue.push(next)
    }
  }
  return seen
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const files = srcFiles(pkg)
    const entry = `packages/${pkg.dir}/src/client/index.ts`
    const graph = clientImportGraph(files)
    const events = []
    for (const path of files) {
      const text = stripCommentsKeepingLines(readText(join(REPO_ROOT, path)))
      for (const event of slotRegistrationEvents(text)) events.push({ ...event, path })
    }
    const reachable = reachableFrom(entry, graph)
    const seenFiles = new Set()
    for (const event of events) {
      if (event.path === entry || reachable.has(event.path) || seenFiles.has(event.path)) continue
      seenFiles.add(event.path)
      addViolation(RULE_NAME, event.path, '槽注册模块未被 src/client/index.ts 经导入链汇合', event.line)
    }
    const byExpression = new Map()
    for (const event of events) {
      if (event.expr === undefined) continue
      byExpression.set(event.expr, [...(byExpression.get(event.expr) ?? []), event])
    }
    for (const [expr, group] of byExpression) {
      let count = 0
      for (const path of new Set(group.map((event) => event.path))) {
        const inFile = group.filter((event) => event.path === path)
        const injects = inFile.filter((event) => event.kind === 'inject').length
        const registers = inFile.filter((event) => event.kind === 'register').length
        count += injects > 0 ? Math.max(injects, registers) : registers
      }
      if (count <= 1) continue
      addViolation(RULE_NAME, group[1].path, `同槽「${expr}」在本包注册 ${count} 次，每槽只允许注册一次`, group[1].line)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
