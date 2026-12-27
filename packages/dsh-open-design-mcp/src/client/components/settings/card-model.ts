/**
 * 配置卡的状态容器（无 React / 无 DOM）：`status` 来自服务端快照、`probe` / `probeError` 是最近一次测试结果、`readFailure` 是测试前读取最新安装信息的失败；草稿不在这里（唯一来源是宿主字段面 `state.field(field).text`，再存一份就会漂移），容器不写配置；状态读数只产出描述句与四档档位。
 *
 * @module dsh-open-design-mcp/client/components/settings/card-model
 */
import type { DetectOutcome, ProbeOutcome, StatusView } from '../../../shared/server.ts'
import type { ConfigPageTranslate, StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'
import { fmt, messageOf } from '@heavenzhen999/dsh-plugin-shared'
import { formatPastedConfig } from '../../../shared/paste.ts'
import type { OpenDesignMcpKey } from '../../i18n/index.ts'
import { KEY } from '../../i18n/index.ts'
import { CardApiError, type CardApi } from './card-api.ts'
import { readFailureOf, type SaveFailure } from './save-gate.ts'

/** 解析能力的 client 侧出口（纯函数，供解析与用例共用）。 */
export { formatPastedConfig, parsePastedConfig } from '../../../shared/paste.ts'
export type { ParseFailure, ParseResult } from '../../../shared/paste.ts'
export type { CardApi } from './card-api.ts'

/** 字典翻译函数（平台按 `locale: NS` 合成，或单测直接给字典）。 */
export type Translate = ConfigPageTranslate

/** 容器忙闲（`idle` 之外即「有一次测试在途」）。 */
export type CardBusy = 'idle' | 'testing'

/** 卡的数据面：`probeError` 是测试请求可显示错误的字典键（`400 draft-invalid` 或网络层无 fetch），与 `probe` 互斥；`readFailure` 是测试前读取最新安装信息的失败。 */
export type CardModel = {
  status: StatusView
  busy: CardBusy
  probe: ProbeOutcome | null
  probeError: OpenDesignMcpKey | null
  readFailure: SaveFailure | null
}

/** 尚未回拉到服务端快照时的空态（未配置、未启用）。 */
export const IDLE_STATUS: StatusView = { enabled: false, hasConfig: false, state: { kind: 'idle' } }

/** 容器初始快照。 */
export const EMPTY_MODEL: CardModel = {
  status: IDLE_STATUS,
  busy: 'idle',
  probe: null,
  probeError: null,
  readFailure: null,
}

/** 状态容器的读写面（`useSyncExternalStore` 的 `subscribe` / `getSnapshot` 直接接上）。 */
export interface CardStore {
  /** 当前快照（未变更时同一引用）。 */
  getSnapshot(): CardModel
  subscribe(listener: () => void): () => void
  /** 回拉 `GET /status` 并落位；失败保留上一份快照。 */
  refreshStatus(): Promise<void>
  /** 先读一次最新安装信息，成功则以最新配置格式化体发 `POST /test`；读取失败不发测试，结果只落 `probe` / `probeError` / `readFailure`。 */
  runTest(): Promise<void>
}

/** 状态四档与「四档 → 状态点」表收在共享包；此处再导出以保持导入面不变。 */
export { DOT_STATE_OF_TIER } from '@heavenzhen999/dsh-plugin-shared/client'
export type { StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'

/** 状态色调的内部命名（五名，只管档位归并，不直接决定渲染色）。 */
export type StatusTone = 'idle' | 'off' | 'warn' | 'ok' | 'fail'

/** 内部五名 → 四档的归并表（穷尽 `Record`：新增命名不归类即编译失败）；`idle` / `off` 同取灰，`warn` 黄、`ok` 绿、`fail` 红。 */
export const TIER_OF_TONE: Record<StatusTone, StatusTier> = {
  idle: 'gray',
  off: 'gray',
  warn: 'yellow',
  ok: 'green',
  fail: 'red',
}

/** 内部命名 → 四档（`TIER_OF_TONE` 的唯一读法：状态点取这一档）。 */
export function tierOf(tone: StatusTone): StatusTier {
  return TIER_OF_TONE[tone]
}

/** 状态读数 → 内部色调命名；描述行只渲染 `summaryOf` 给出的状态句。 */
export function statusToneOf(status: StatusView): StatusTone {
  const { state } = status
  switch (state.kind) {
    case 'idle':
      return status.hasConfig ? 'off' : 'idle'
    case 'unparsed':
      return 'warn'
    case 'connecting':
      return 'idle'
    case 'connected':
      return 'ok'
    case 'failed':
      return 'fail'
  }
}

/** 状态读数 → 四档档位（状态点取这一档）。 */
export function statusTierOf(status: StatusView): StatusTier {
  return tierOf(statusToneOf(status))
}

/** `{name}` 模板插值：唯一实现是共享包的 `fmt`（缺键原样保留占位符）。 */
export const fill = fmt

/** 连接测试描述行的状态读数兜底句：给出当前配置节可执行的下一步；命令分支取 `StatusView.command`，缺省时回退到该分支带动作的说明键，不落到「未配置」。 */
export function summaryOf(status: StatusView, t: Translate): string {
  const { state } = status
  switch (state.kind) {
    case 'idle':
      return t(status.hasConfig ? KEY.statusDisabledHint : KEY.statusIdleHint)
    case 'unparsed':
      return t(KEY.statusUnparsedHint)
    case 'connecting':
      return status.command ?? t(KEY.statusConnectingHint)
    case 'connected':
      return status.command ?? t(KEY.statusConnectedHint)
    case 'failed':
      return fill(t(KEY.statusFailedHint), { reason: state.reason })
  }
}

/** 把 `POST /test` 的网络层失败落成可渲染的失败支（服务端成功路径恒回 200 + `ProbeOutcome`）。 */
function transportFailure(error: unknown): ProbeOutcome {
  return { ok: false, stage: 'connect', timedOut: false, message: messageOf(error) }
}

/** 建卡片状态容器。 */
export function createCardStore(api: CardApi): CardStore {
  let state: CardModel = EMPTY_MODEL
  const listeners = new Set<() => void>()

  const publish = (patch: Partial<CardModel>): void => {
    state = { ...state, ...patch }
    for (const listener of [...listeners]) listener()
  }

  const refreshStatus = async (): Promise<void> => {
    let status: StatusView
    try {
      status = await api.getStatus()
    } catch {
      // 回拉失败保留上一份快照：卡不因数据面抖动退回空态。
      return
    }
    publish({ status })
  }

  const runTest = async (): Promise<void> => {
    // `busy` 即连点门：在途时不重复读或测。
    if (state.busy !== 'idle') return
    publish({ busy: 'testing', probe: null, probeError: null, readFailure: null })
    let outcome: DetectOutcome
    try {
      outcome = await api.postDetect()
    } catch (error) {
      publish({ busy: 'idle', readFailure: readFailureOf(error) })
      return
    }
    if (!outcome.ok) {
      publish({ busy: 'idle', readFailure: { kind: 'detect', failure: outcome.failure } })
      return
    }
    const body = formatPastedConfig(outcome.server)
    let probe: ProbeOutcome
    try {
      probe = await api.postTest(body)
    } catch (error) {
      // 可显示错误只留字典键，让描述行按当前语言取词；其余失败落成 connect 阶段的失败支。
      if (error instanceof CardApiError) {
        publish({ probe: null, probeError: error.key, busy: 'idle' })
        return
      }
      probe = transportFailure(error)
    }
    publish({ probe, probeError: null, busy: 'idle' })
  }

  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    refreshStatus,
    runTest,
  }
}
