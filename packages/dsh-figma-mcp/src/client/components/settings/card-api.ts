/**
 * 一级页配置卡的取数行为层：请求 URL / 方法 / body、应答收窄与网络层失败兜底都在本模块，卡文件只经 {@link FigmaMcpCardApi} 取值，并把错误信封判成 null（不按 `state` 闭集收窄）。
 *
 * @module dsh-figma-mcp/client/components/settings/card-api
 */
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import {
  FIGMA_MCP_ROUTES,
  type BridgeStatusSnapshot,
  type FigmaMcpErrorEnvelope,
  type ProbeOutcome,
} from '../../../shared/protocol.ts'

/** 「测试」动作的结果视图数据面：探测失败与网络层失败同形（`ok: false` + `error`），组件按同一形态渲染。 */
export interface FigmaMcpProbeResult {
  ok: boolean
  fileCount: number
  elapsedMs: number
  error: { code: string; message: string } | null
}

/** 路由错误信封 → 结果视图的错误面：wire 的 `detail` 是可读说明，缺省为空串。 */
function resultErrorOf(error: FigmaMcpErrorEnvelope['error']): { code: string; message: string } {
  return { code: error.code, message: error.detail ?? '' }
}

/** 一级页配置卡的取数面：两个方法都不抛错（fail-open）——拉状态失败回 `null`，探测失败落 `{ ok: false, … }`，卡不需要 try/catch。 */
export interface FigmaMcpCardApi {
  /** 拉一次桥档状态（只读，不触发桥挂载）；无状态面 / 拉取失败时 `null`。 */
  readBridgeStatus(): Promise<BridgeStatusSnapshot | null>
  /** 跑一次连通性探测（空请求体：不消费任何当前值）。 */
  runProbe(): Promise<FigmaMcpProbeResult>
}

/** 建取数面的生产实现（唯一的 `fetch` 调用点）：状态拉取的异常与错误信封都收成 `null`，探测异常收成 `{ code: 'unknown', … }`。 */
export function createFigmaMcpCardApi(): FigmaMcpCardApi {
  return {
    async readBridgeStatus() {
      try {
        const response = await fetch(FIGMA_MCP_ROUTES.status)
        const data = (await response.json()) as BridgeStatusSnapshot | FigmaMcpErrorEnvelope
        return 'error' in data ? null : data
      } catch {
        return null
      }
    },
    async runProbe() {
      try {
        const response = await fetch(FIGMA_MCP_ROUTES.test, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          // 空请求体：桥档探测不消费任何当前值（保留 content-type 与路由侧的 413 围栏语义）。
          body: JSON.stringify({}),
        })
        const data = (await response.json()) as ProbeOutcome | FigmaMcpErrorEnvelope
        return 'ok' in data
          ? { ok: data.ok, fileCount: data.fileCount, elapsedMs: data.elapsedMs, error: data.error }
          : { ok: false, fileCount: 0, elapsedMs: 0, error: resultErrorOf(data.error) }
      } catch (error) {
        // 网络层失败（路由未注册 / 连接中断）与「探测返回失败」同形呈现。
        return { ok: false, fileCount: 0, elapsedMs: 0, error: { code: 'unknown', message: messageOf(error) } }
      }
    },
  }
}
