/**
 * 规则名称：R-CLIENT-DISPOSER-EFFECT · disposer 由调用方在 `ctx.effect` 内持有并返回
 *
 * 条款：
 * 注册助手的 disposer 生命周期遵守以下规则：
 *
 * - 返回值被捕获时必须回到 `ctx.effect` 回调的返回位置。
 * - 返回值不得丢弃，disposer 须由 `apply` 的 `ctx.effect` 回调持有并返回。
 * - 助手可能返回 `undefined` 时，挂进 `ctx.effect` 前须补 `?? NOOP` 或判空。
 *
 * 范围：`packages/* /src/client/** /*.{ts,tsx}`、`!packages/dsh-plugin-shared/src/client/**`
 *
 * @module scripts/check/r-client/r-client-disposer-effect.mjs
 */

import { join } from 'node:path'
import { readText, REPO_ROOT, srcFiles, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'
import { escapeRegExp, stripCommentsKeepingLines } from '../../base/core/text.mjs'

const RULE_NAME = 'R-CLIENT-DISPOSER-EFFECT'

/** 注册助手声明声明：只认 `export function register*`。 */
const REGISTER_HELPER_DECL = /export\s+function\s+(register\w*)\s*\(/g

/** 注册助手返回类型里的函数类型：`=>` 出现即说明返回的是一个可执行体（disposer 形态）。 */
const DISPOSER_TYPE = '=>'

/**
 * 注册助手声明及其返回类型。
 *
 * 只收返回类型里出现 `=>` 的 `export function register*`：这些助手交出的 disposer
 * 必须由调用方在 `ctx.effect` 内持有。返回 `void` / `unknown` 的助手不在此列。
 *
 * @param {string} text - 剥注释后的文本。
 * @returns {Array<{ name: string, nullable: boolean }>} 助手名与「可能返回 undefined」标记。
 */
function registerHelpersOf(text) {
  const helpers = []
  REGISTER_HELPER_DECL.lastIndex = 0
  let match
  while ((match = REGISTER_HELPER_DECL.exec(text)) !== null) {
    const open = match.index + match[0].length - 1
    let depth = 0
    let close = -1
    for (let index = open; index < text.length; index += 1) {
      if (text[index] === '(') depth += 1
      else if (text[index] === ')') {
        depth -= 1
        if (depth === 0) {
          close = index
          break
        }
      }
    }
    if (close === -1) continue
    const colon = text.indexOf(':', close)
    const brace = colon === -1 ? -1 : text.indexOf('{', colon)
    if (brace === -1) continue
    const type = text.slice(colon + 1, brace).replace(/\s+/g, ' ')
    if (!type.includes(DISPOSER_TYPE) || type.includes(';') || type.length > 120) continue
    helpers.push({ name: match[1], nullable: type.includes('undefined') })
  }
  return helpers
}

/**
 * 一个包里全部注册助手（同名合并：任一文件声明为「可能返回 undefined」即按 nullable 计）。
 *
 * @param {string[]} files - 包的 client 源码路径。
 * @returns {Array<{ name: string, nullable: boolean }>} 助手名与 nullable 标记。
 */
function packageRegisterHelpers(files) {
  const merged = new Map()
  for (const path of files) {
    for (const helper of registerHelpersOf(stripCommentsKeepingLines(readText(join(REPO_ROOT, path))))) {
      merged.set(helper.name, (merged.get(helper.name) ?? false) || helper.nullable)
    }
  }
  return [...merged].map(([name, nullable]) => ({ name, nullable }))
}

/**
 * 变量是否在某个 `ctx.effect(…)` 实参区间内出现。
 *
 * @param {string} text - `index.ts` 剥注释后的全文。
 * @param {string} name - 捕获注册返回值的变量名。
 * @returns {boolean} 出现在任一 effect 实参内即 true。
 */
function heldByEffect(text, name) {
  const pattern = /\.effect\s*\(/g
  const word = new RegExp(`\\b${escapeRegExp(name)}\\b`)
  let match
  while ((match = pattern.exec(text)) !== null) {
    const open = match.index + match[0].length - 1
    let depth = 0
    for (let index = open; index < text.length; index += 1) {
      if (text[index] === '(') depth += 1
      else if (text[index] === ')') {
        depth -= 1
        if (depth === 0) {
          if (word.test(text.slice(open, index + 1))) return true
          break
        }
      }
    }
  }
  return false
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const entry = `packages/${pkg.dir}/src/client/index.ts`
    const text = stripCommentsKeepingLines(readText(join(REPO_ROOT, entry)))
    const lines = text.split('\n')
    for (const helper of packageRegisterHelpers(srcFiles(pkg))) {
      const callPattern = new RegExp(`\\b${escapeRegExp(helper.name)}\\s*\\(`, 'g')
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index]
        if (/^\s*import\b/.test(line) || /^\s*export\s+function\b/.test(line)) continue
        callPattern.lastIndex = 0
        let match
        while ((match = callPattern.exec(line)) !== null) {
          const before = line.slice(0, match.index)
          const after = line.slice(match.index + match[0].length)
          const capture = /(?:const|let|var)\s+([\w$]+)\s*=\s*$/.exec(before)
          if (capture !== null) {
            if (!heldByEffect(text, capture[1])) {
              addViolation(
                RULE_NAME,
                entry,
                `${helper.name} 的返回值被捕获但未回到 ctx.effect 回调的返回位置`,
                index + 1,
              )
            }
            continue
          }
          if (/^\s*(?:void\s+)?$/.test(before)) {
            addViolation(
              RULE_NAME,
              entry,
              `${helper.name} 的返回值被丢弃，disposer 须由 apply 的 ctx.effect 回调持有并返回`,
              index + 1,
            )
            continue
          }
          if (/=>\s*$/.test(before) && helper.nullable && !/\?\?/.test(after)) {
            addViolation(
              RULE_NAME,
              entry,
              `${helper.name} 可能返回 undefined，直接挂进 ctx.effect 会把 undefined 当 disposer（补 ?? NOOP 或判空）`,
              index + 1,
            )
          }
        }
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
