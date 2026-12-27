/**
 * 单动作路由文件：`POST /figma-mcp/test`，响应体 = `ProbeOutcome`；请求体只用于 413 短路，字段不参与探测。
 *
 * @module dsh-figma-mcp/host/routes/test
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { JSON_BODY_MAX_BYTES, guardRoute, readJsonBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { ROUTES, writeError, type FigmaMcpRouteDeps } from './route-face.ts'

async function readTestBody(req: IncomingMessage, res: ServerResponse): Promise<Record<string, unknown> | null> {
  if (Number(req.headers['content-length'] ?? 0) > JSON_BODY_MAX_BYTES) {
    writeError(res, 'body-too-large', '请求体过大')
    return null
  }
  const parsed = await readJsonBody(req)
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : {}
}

/** 单条路由装配：`POST /figma-mcp/test` → 200 `ProbeOutcome`（本动作唯一路由定义）。 */
export function makeTestRoute(deps: FigmaMcpRouteDeps): WebRoute {
  const handler: WebRoute['handler'] = async (req, res) => {
    const allowed = guardRoute(req, res, writeError, {
      loopbackDenied: 'loopback-denied',
      methodNotAllowed: 'method-not-allowed',
      methods: ['POST'],
      isLoopback: deps.isLoopback,
    })
    if (!allowed) return
    // 413 围栏与「非法 JSON 回落 {}」都生效；`probe()` 不接收请求体，读出的字段不参与探测。
    const body = await readTestBody(req, res)
    if (body === null) return
    writeJson(res, 200, await deps.probe())
  }
  return { kind: 'exact', path: ROUTES.test, handler }
}
