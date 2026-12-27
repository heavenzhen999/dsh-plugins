/**
 * 规则名称：R-CLIENT-INJECTED-API · 取数与副作用一律经注入的 `api` / `scope` / deps
 *
 * 条款：
 * 组件的取数与副作用遵守以下注入规则：
 *
 * - 不自行构造 REST client、不直接发请求。
 * - 不直接读取宿主全局（`ctx.*`、`window` 等运行时面）。
 * - 所需能力一律经 props 注入的 `api` / `scope` 或注入的 deps 闭包触发。
 * - 组件文件不 import 运行时服务包。
 *
 * 范围：`packages/* /src/client/** /*.tsx`
 *
 * @module scripts/oxlint-plugin-dsh/r-client-injected-api.mjs
 */

import { viewShapeHits } from '../base/ast/view.mjs'

const RULE_NAME = 'R-CLIENT-INJECTED-API'

const VIEW_MESSAGE_BY_KIND = {
  'fetch-call': '组件内直接调用 `fetch(` 发请求；取数须经 props 注入的 `api` / `scope` 或注入的 deps 闭包',
  xhr: '组件内使用 `XMLHttpRequest` 自行发请求；取数须经 props 注入的 `api` / `scope` 或注入的 deps 闭包',
  'client-construction': '组件内 `new <…>Client(...)` 自建 REST client；客户端实例由注册点 / 汇合点注入',
  'ctx-access': '组件内直接读取宿主上下文 `ctx.*`；宿主服务须由注册点折算成 props 注入',
  'host-namespace':
    '组件内直接读取宿主全局（`window` / `globalThis` 上的注入面或动态取键）；宿主面须由注册点折算成 props 注入',
}

const MESSAGE_IDS = {
  'fetch-call': 'fetchCall',
  xhr: 'xhr',
  'client-construction': 'clientConstruction',
  'ctx-access': 'ctxAccess',
  'host-namespace': 'hostNamespace',
}

const messages = {}
for (const [kind, text] of Object.entries(VIEW_MESSAGE_BY_KIND)) {
  messages[MESSAGE_IDS[kind]] = `${text}（${RULE_NAME}）`
}

const rule = {
  meta: {
    type: 'problem',
    docs: { description: `组件文件不得自行请求或读取宿主上下文（${RULE_NAME}）` },
    messages,
  },
  create(context) {
    const { hits } = viewShapeHits(context.sourceCode)
    return {
      Program(node) {
        for (const hit of hits) {
          context.report({
            node,
            loc: { start: { line: hit.line, column: 0 }, end: { line: hit.line, column: 1 } },
            messageId: MESSAGE_IDS[hit.kind],
          })
        }
      },
    }
  },
}

export default rule

export const name = RULE_NAME
