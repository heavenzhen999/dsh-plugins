/**
 * 规则名称：R-DOCS-MODULE-JSDOC · 模块首部 JSDoc 的文件契约
 *
 * 条款：
 * 模块首部 JSDoc 的文件契约：
 *
 * - 格式：每个 `src/** /*.ts`、`*.tsx` 模块首部有 JSDoc 块，含至少一行非标签正文与 `@module` 标签行。
 * - 内容：`@module` 取值等于由源文件路径推导的模块路径。
 *
 * 范围：`packages/* /src/** /*.{ts,tsx}`
 *
 * 检查细则：
 * `@module` 取包名（去 `@heavenzhen999/`）加相对 `src/` 的无扩展名路径，保留 `host` 段：
 * - 主机面写 `@module <包名>/host/<面>/<模块>`（共享库写 `@module <包名>/host/<模块>`）。
 * - 客户端 / 共享 / Node 面分别保留 `client` / `shared` / `node` 段。
 * - 根入口 `index.ts` 写 `@module <包名>`；`host/index.ts` 写 `@module <包名>/host`；直接位于 `src/` 下的根文件写 `@module <包名>/<模块>`；其余 `<目录>/index.ts` 省略尾段 `index`（如 `client/i18n/index.ts` 写 `@module <包名>/client/i18n`）。
 * - 声明文件把 `.d.ts` 整体视为扩展名；`css-modules.d.ts` 写 `@module <包名>/client/contracts/css-modules`。
 *
 * @module scripts/oxlint-plugin-dsh/r-docs-module-jsdoc.mjs
 */

import { toRepoPath } from '../base/rules/targets.mjs'
import { headerJsdoc, jsdocBody } from '../base/ast/node-shape.mjs'

const RULE_NAME = 'R-DOCS-MODULE-JSDOC'

const DOC_TAG_LINE = /^@[A-Za-z]/

/** 期望的 `@module` 取值：包名（去 @heavenzhen999/）加相对 src/ 的无扩展名路径。 */
function expectedModule(rel) {
  const parts = rel.split('/')
  const name = parts[1]
  const local = parts.slice(3).join('/')
  if (local === 'index.ts') return name
  const stem = local
    .replace(/\.d\.ts$/, '')
    .replace(/\.tsx?$/, '')
    .replace(/\/index$/, '')
  return `${name}/${stem}`
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `模块首部 JSDoc 形态与 @module 路径一致（${RULE_NAME}）` },
    messages: {
      missingHeader: `模块首部缺 JSDoc 块，无法判定 @module 取值（判定无法执行）（${RULE_NAME}）`,
      missingProse: `模块首部 JSDoc 缺一句定位（${RULE_NAME}）`,
      missingTag: `模块首部 JSDoc 缺 @module 标签，无法判定取值（判定无法执行）（${RULE_NAME}）`,
      wrongTag: `@module 取值 {{actual}} 与目录布局不符，应为 {{expected}}（${RULE_NAME}）`,
    },
  },
  create(context) {
    const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
    return {
      Program(node) {
        const header = headerJsdoc(context.sourceCode)
        if (header === undefined) {
          context.report({
            node,
            loc: { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } },
            messageId: 'missingHeader',
          })
          return
        }
        const body = jsdocBody(header)
        const headerLine = header.loc.start.line
        const prose = body.filter((line) => !DOC_TAG_LINE.test(line))
        if (prose.length === 0) {
          context.report({
            node,
            loc: { start: { line: headerLine, column: 0 }, end: { line: headerLine, column: 1 } },
            messageId: 'missingProse',
          })
        }
        const tagLine = body.findIndex((line) => /@module\s/.test(line))
        if (tagLine < 0) {
          context.report({
            node,
            loc: { start: { line: headerLine, column: 0 }, end: { line: headerLine, column: 1 } },
            messageId: 'missingTag',
          })
          return
        }
        const actual = /@module\s+(\S+)/.exec(body[tagLine])?.[1] ?? ''
        const expected = expectedModule(rel)
        if (actual === expected) return
        const line = headerLine + tagLine + 1
        context.report({
          node,
          loc: { start: { line, column: 0 }, end: { line, column: 1 } },
          messageId: 'wrongTag',
          data: { actual, expected },
        })
      },
    }
  },
}

export default rule

export const name = RULE_NAME
