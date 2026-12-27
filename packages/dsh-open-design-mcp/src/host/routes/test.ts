/**
 * 单动作路由文件：`POST /api/dsh-open-design-mcp/test`，响应体 = `ProbeOutcome`；失败也回 200 + `ok:false`，只有围栏类（403 / 405 / 413）与「请求体不是可解析的配置」（400）回 4xx。有请求体就按该配置（客户端传入最新读取结果的格式化体）探测，无体回退已保存配置；请求体不可解析时不起探测、不写配置。请求体「有没有」按声明判定（共享 `readObjectBody` 把空体与非法 JSON 都归成 `null`）。
 *
 * @module dsh-open-design-mcp/host/routes/test
 */
import type { IncomingMessage } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { guardRoute, messageOf, readObjectBody, writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { parsePastedConfig } from '../../shared/paste.ts'
import type { ParseFailure } from '../../shared/paste.ts'
import { OPEN_DESIGN_MCP_ROUTES } from '../../shared/routes.ts'
import type { OpenDesignRouteDeps } from '../../shared/routes.ts'
import type { ProbeOutcome } from '../../shared/server.ts'
import { POST_GUARD, rejectOversizeBody, writeRouteError } from './route-face.ts'

/** 取一次探测结果：只有「已保存且解析成功」的条目才真的去建连；没有可探测的配置时给一个 200 的失败支（`ProbeOutcome` 是唯一响应形态，缺配置不该变成 4xx 或抛出）。 */
async function probeSaved(deps: OpenDesignRouteDeps): Promise<ProbeOutcome> {
  const parsed = deps.readers.getResolved().parsed
  if (parsed === null) {
    return { ok: false, stage: 'connect', timedOut: false, message: '尚未保存可探测的配置' }
  }
  if (!parsed.ok) {
    return { ok: false, stage: 'connect', timedOut: false, message: '配置无法解析，请先修正后再测试' }
  }
  return deps.probe(parsed.server)
}

/** 草稿不可解析时的一行原因（只说缺什么，不带草稿里的任何取值）。 */
function draftFailureText(failure: ParseFailure): string {
  switch (failure.kind) {
    case 'invalid-json':
      return '请求体不是合法 JSON'
    case 'missing-servers':
      return '请求体缺少 servers 段'
    case 'missing-entry':
      return '请求体缺少本插件的条目'
    case 'invalid-field':
      return `请求体字段不合法：${failure.field}`
  }
}

/** 请求体声明的字节数（缺失或非数字按 0）。 */
function declaredLength(req: IncomingMessage): number {
  return Number(req.headers['content-length'] ?? 0)
}

/** 请求体是否被声明存在：`content-length > 0`，或 chunked 的 `transfer-encoding`；用于把「没有草稿」（回退已保存配置）与「草稿读不出来」（400）分开。 */
function declaresBody(req: IncomingMessage): boolean {
  return declaredLength(req) > 0 || req.headers['transfer-encoding'] !== undefined
}

/** 单条路由装配：`POST /api/dsh-open-design-mcp/test` → 200 `ProbeOutcome`（本动作唯一路由定义）。 */
export function makeTestRoute(deps: OpenDesignRouteDeps): WebRoute {
  const handler: WebRoute['handler'] = async (req, res) => {
    // 围栏必须是 handler 的第一段，且先于任何请求体解析。
    if (!guardRoute(req, res, writeRouteError, POST_GUARD)) return
    if (rejectOversizeBody(req, res)) return
    try {
      // 有界读取（共享库，不自写流循环）；`objectOnly` 把非对象体一并归成 null
      const declared = declaresBody(req)
      const draft = await readObjectBody(req)
      if (draft === null) {
        // 有声明却读不出对象 = 草稿不可解析；没有声明 = 没有草稿，回退已保存配置
        if (declared) {
          writeRouteError(res, 'draft-invalid', '请求体不是可解析的配置对象')
          return
        }
        writeJson(res, 200, await probeSaved(deps))
        return
      }
      const parsed = parsePastedConfig(JSON.stringify(draft))
      if (!parsed.ok) {
        writeRouteError(res, 'draft-invalid', draftFailureText(parsed.failure))
        return
      }
      writeJson(res, 200, await deps.probe(parsed.server))
    } catch (error) {
      // 探测或读数面的异常不得穿出到宿主。
      writeRouteError(res, 'internal', messageOf(error))
    }
  }
  return { kind: 'exact', path: OPEN_DESIGN_MCP_ROUTES.test, handler }
}
