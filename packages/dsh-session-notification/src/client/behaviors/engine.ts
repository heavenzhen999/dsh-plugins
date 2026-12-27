/**
 * client 触发引擎（按根聚合的整树空闲边，browser 半区）：把全量状态帧维护成「每会话运行态 + 父子映射」，沿父子映射聚到根，按根子树的忙闲派生声音。
 *
 * @module dsh-session-notification/client/behaviors/engine
 */
import type { ConfigValues } from '../../shared/types/index.ts'
import type { EventKind } from '../../shared/sound.ts'
import type { OriginEvidence, StatusRow } from './status-frame.ts'

export type { OriginEvidence, StatusRow } from './status-frame.ts'
export { kindOfPending } from './status-frame.ts'

/** 状态表容量上限（超出按插入序淘汰最老）；512 会把仍在跑的长任务挤出表、连带丢父子映射，故上调到 2048。 */
export const MAX_SESSIONS = 2048

/** 已播请求记忆容量（超出按插入序淘汰最老）。 */
export const MAX_PLAY_MEMORY = 10

/** 稳定窗口（无后代的根）：整树转闲后等这么久仍空闲才派发完成音。 */
export const SETTLE_MS = 250

/** 稳定窗口（有后代的根）：子树内可能还有收尾抖动，窗口相应拉长。 */
export const TREE_SETTLE_MS = 1200

/** 主音量缺省（settings 正常装配下总带值；数值归一流在播放链）。 */
const DEFAULT_VOLUME = 80

/** 引擎装配参数：配置读值、状态帧来源、播放分派三处注入。 */
export interface EngineDeps {
  /** 读取当前配置（每次发声现读，改设置即生效）。 */
  getConfig(): Readonly<Partial<ConfigValues>>
  /** 状态帧订阅：立即回调一次首帧；返回解绑函数。 */
  statusSubscribe(fn: (rows: readonly StatusRow[]) => void): () => void
  /** 发声分派（packages/dsh-session-notification/src/client/behaviors/sounds.ts 的 playKindSound 注入面；引擎不直接 import 播放器）。 */
  play(kind: EventKind, cfg: { volume: number }): void
  /** 延时调度：返回取消函数（可重复调用）；引擎不直接使用宿主计时器。 */
  schedule(ms: number, fn: () => void): () => void
}

/** 单会话的上一帧镜像：`pendingKind` / `pendingKey` 用 `null` 表示「无挂起」，与帧上可选字段一一对应。 */
interface SessionState {
  running: boolean
  pendingKind: EventKind | null
  pendingKey: string | null
}

/** 单根的忙闲镜像与挂起计时句柄：`cancel` 为 `null` 表示该根当前无挂起稳定窗口。 */
interface RootState {
  busy: boolean
  origin: OriginEvidence
  cancel: (() => void) | null
}

/** 发声策略唯一单点：来源三态里只有 `main` 放行（子代理 / 未知来源 fail-closed 静默）；该类别被显式关闭（`enabled === false`）时静默，缺行按默认开启。 */
export function shouldPlay(config: Readonly<Partial<ConfigValues>>, kind: EventKind, origin: OriginEvidence): boolean {
  if (origin !== 'main') return false
  return config[kind]?.enabled !== false
}

/** 取当前音量（缺失回落 `DEFAULT_VOLUME`；不做 clamp，归一流在播放链）。 */
function volumeOf(config: Readonly<Partial<ConfigValues>>): number {
  const volume = config.volume
  return typeof volume === 'number' ? volume : DEFAULT_VOLUME
}

/** 启动触发引擎；返回停止函数（幂等）：解绑订阅、取消全部挂起稳定窗口，其后的帧一律忽略。 */
export function startEngine(deps: EngineDeps): () => void {
  const states = new Map<string, SessionState>()
  /** 父子映射：只在首次见到时登记，其后不再改写（树结构不随快照漂移）。 */
  const parentOf = new Map<string, string | null>()
  const roots = new Map<string, RootState>()
  let rootOfLast = new Map<string, string>()
  /** 首帧只登记基线，不发声。 */
  let baselined = false
  let stopped = false

  /** 取消某根挂起的稳定窗口并清空句柄；`schedule` 的取消函数允许重复调用。 */
  const cancelRoot = (rootId: string): void => {
    const entry = roots.get(rootId)
    if (entry === undefined || entry.cancel === null) return
    const cancel = entry.cancel
    entry.cancel = null
    cancel()
  }

  /** 按插入序淘汰最老条目；被淘汰的会话连同父子映射、所属根、根忙闲与挂起计时一起清。 */
  const evictOldest = (): void => {
    while (states.size > MAX_SESSIONS) {
      const oldest = states.keys().next()
      if (oldest.done === true) return
      states.delete(oldest.value)
      parentOf.delete(oldest.value)
      rootOfLast.delete(oldest.value)
      cancelRoot(oldest.value)
      roots.delete(oldest.value)
    }
  }
  const dispatch = (kind: EventKind, origin: OriginEvidence, config: Readonly<Partial<ConfigValues>>): boolean => {
    if (!shouldPlay(config, kind, origin)) return false
    deps.play(kind, { volume: volumeOf(config) })
    return true
  }

  /** 稳定窗口到期：仍空闲且未停止才派发完成音（根来源非主会话由 `dispatch` 静默）；到期回调已按条目身份校验过，故这里只复查忙闲与停止标志。 */
  const expire = (rootId: string): void => {
    const entry = roots.get(rootId)
    if (entry === undefined) return
    entry.cancel = null
    if (stopped || entry.busy) return
    dispatch('completed', entry.origin, deps.getConfig())
  }

  /** 已播请求记忆：键为 `sessionId|kind|key`，`Set` 插入序即淘汰序，命中不续命。 */
  const played = new Set<string>()

  /** 挂起派发唯一单点：查重 → 播放 → 写入记忆并按插入序淘汰。 */
  const dispatchPending = (
    row: StatusRow,
    kind: EventKind,
    key: string | null,
    config: Readonly<Partial<ConfigValues>>,
  ): void => {
    const record = `${row.sessionId}|${kind}|${key ?? ''}`
    if (played.has(record)) return
    if (!dispatch(kind, row.origin, config)) return
    played.add(record)
    while (played.size > MAX_PLAY_MEMORY) {
      const oldest = played.values().next()
      if (oldest.done === true) return
      played.delete(oldest.value)
    }
  }

  /** 沿父链上溯取根：父从未出现则当前行自身为根；父链成环时整环收敛到环内标识最小的代表根。 */
  const rootOf = (sessionId: string): string => {
    const path: string[] = [sessionId]
    const index = new Map<string, number>([[sessionId, 0]])
    for (;;) {
      const cursor = path[path.length - 1]
      if (cursor === undefined) return sessionId
      const parent = parentOf.get(cursor)
      if (parent === null || parent === undefined) return cursor
      if (!parentOf.has(parent)) return cursor
      const entry = index.get(parent)
      if (entry !== undefined) {
        let representative = path[entry] ?? parent
        for (let i = entry; i < path.length; i += 1) {
          const member = path[i]
          if (member !== undefined && member < representative) representative = member
        }
        return representative
      }
      index.set(parent, path.length)
      path.push(parent)
    }
  }
  const handleFrame = (rows: readonly StatusRow[]): void => {
    if (stopped) return
    const config = deps.getConfig()
    const firstFrame = !baselined
    const seen = new Set<string>()
    /** 完成音的来源只取根本帧这一份。 */
    const originOf = new Map<string, OriginEvidence>()

    for (const row of rows) {
      seen.add(row.sessionId)
      originOf.set(row.sessionId, row.origin)
      if (!parentOf.has(row.sessionId)) {
        const parentId = row.parentId
        parentOf.set(row.sessionId, parentId !== undefined && parentId !== '' ? parentId : null)
      }
      const prev = states.get(row.sessionId)
      const pendingKind = row.pendingKind ?? null
      const pendingKey = row.pendingKey ?? null
      if (prev === undefined) {
        states.set(row.sessionId, { running: row.running, pendingKind, pendingKey })
        // 首帧不发声；后续帧里新出现的挂起交互按现值派发，并经已播记忆查重。
        if (!firstFrame && pendingKind !== null) dispatchPending(row, pendingKind, pendingKey, config)
        continue
      }
      // 挂起边：类别或请求标识更替即视为新请求；同组合不重发。
      if (pendingKind !== null && (pendingKind !== prev.pendingKind || pendingKey !== prev.pendingKey)) {
        dispatchPending(row, pendingKind, pendingKey, config)
      }
      prev.running = row.running
      prev.pendingKind = pendingKind
      prev.pendingKey = pendingKey
    }

    // 本帧缺席的会话按已停止处理；父链保留，故树结构不随快照漂移。
    for (const [sessionId, state] of states) {
      if (seen.has(sessionId)) continue
      state.running = false
      state.pendingKind = null
      state.pendingKey = null
    }

    const busyByRoot = new Map<string, boolean>()
    /** 根有后代 = 子树成员多于自身。 */
    const hasDescendant = new Set<string>()
    const rootOfNow = new Map<string, string>()
    for (const [sessionId, state] of states) {
      const rootId = rootOf(sessionId)
      rootOfNow.set(sessionId, rootId)
      if (sessionId !== rootId) hasDescendant.add(rootId)
      if (state.running || busyByRoot.get(rootId) === true) busyByRoot.set(rootId, true)
      else if (!busyByRoot.has(rootId)) busyByRoot.set(rootId, false)
    }

    /** 根 id 漂移时的新根前值：成员在上一帧所属根的忙态并集。 */
    const carriedBusy = new Map<string, boolean>()
    for (const [sessionId, rootId] of rootOfNow) {
      const lastRoot = rootOfLast.get(sessionId)
      if (lastRoot === undefined) continue
      if (roots.get(lastRoot)?.busy === true) carriedBusy.set(rootId, true)
    }

    // 完成边：整树由忙转闲时启动稳定窗口，到期仍空闲才派发；其余跃变只记账。
    for (const [rootId, busy] of busyByRoot) {
      const prev = roots.get(rootId)
      const origin = originOf.get(rootId) ?? 'unknown'
      const present = seen.has(rootId)
      if (busy) {
        // 重新变忙：取消该根挂起的稳定窗口，本段空闲不再发声。
        cancelRoot(rootId)
        roots.set(rootId, { busy: true, origin, cancel: null })
        continue
      }
      if (!present) {
        // 根行本帧缺席：判定面有缺口，取消窗口并静默（fail-closed）。
        cancelRoot(rootId)
        roots.set(rootId, { busy: false, origin, cancel: null })
        continue
      }
      const wasBusy = prev?.busy ?? carriedBusy.get(rootId) ?? false
      if (!wasBusy) {
        // 同一空闲段：沿用原计时，不重启窗口也不发声。
        if (prev === undefined) roots.set(rootId, { busy: false, origin, cancel: null })
        else prev.origin = origin
        continue
      }
      // 由忙转闲：启动稳定窗口。条目先建、入表在调度之后，故 `schedule` 必须异步回调；到期回调按条目身份校验，条目被替换后旧回调静默。
      const ms = hasDescendant.has(rootId) ? TREE_SETTLE_MS : SETTLE_MS
      const entry: RootState = { busy: false, origin, cancel: null }
      entry.cancel = deps.schedule(ms, () => {
        if (roots.get(rootId) !== entry) return
        expire(rootId)
      })
      roots.set(rootId, entry)
    }
    // 成员全部消失的根不再保留忙闲与挂起计时，避免残留忙根伪造完成边或迟到发声。
    for (const rootId of [...roots.keys()]) {
      if (busyByRoot.has(rootId)) continue
      cancelRoot(rootId)
      roots.delete(rootId)
    }

    rootOfLast = rootOfNow
    evictOldest()
    baselined = true
  }

  const unsubscribe = deps.statusSubscribe(handleFrame)

  return (): void => {
    if (stopped) return
    stopped = true
    unsubscribe()
    for (const rootId of [...roots.keys()]) cancelRoot(rootId)
  }
}
