/**
 * 提醒引擎：完成候选、挂起请求重复与输出门禁。
 *
 * 按主会话根维护运行态与完成候选，停稳时按该根最近一次回合结束原因决定完成提醒或静默。
 * 按主会话挂起请求维护初始提醒与重复链，处理、替换或终态原因即停止。
 * 所有输出先过事件开关、系统提醒开关与静音时段门禁；配置变更通知现取新配置重算等待条件与重复计时。
 * 所有计时经注入的 `TimerPort`，运行态只驻宿主内存。
 *
 * @module dsh-session-notification/host/behaviors/reminder-engine
 */
import { CONFIG_DEFAULTS } from '../../shared/config.ts'
import {
  BACKGROUND_WAIT_TIMEOUT_MS,
  POST_WAIT_SETTLE_MS,
  SETTLE_MS,
  TREE_SETTLE_MS,
  createOccurrenceId,
  type HostOrigin,
  type HostSignal,
  type ReminderDecision,
  type TurnEndKind,
} from '../../shared/reminder-types.ts'
import type { EventKind } from '../../shared/sound.ts'
import { isQuietAt, parseQuietHours } from '../../shared/quiet-hours.ts'
import type { ConfigValues } from '../../shared/types/config.ts'
import type { RepeatIntervalMinutes } from '../../shared/types/domain.ts'

/** 计时端口：稳定窗口、后台等待与超时都经此注入，实现不直接使用全局定时器。 */
export interface TimerPort {
  now(): number
  setTimer(callback: () => void, delayMs: number): unknown
  clearTimer(handle: unknown): void
}

/** 引擎装配参数：计时器、决定输出与现取配置。 */
export interface ReminderEngineOptions {
  readonly timers: TimerPort
  readonly emit: (decision: ReminderDecision) => void
  readonly readConfig: () => ConfigValues
}

/** 引擎契约：接收归一化信号、响应配置变更、按需推进到期判定与释放。 */
export interface ReminderEngine {
  ingest(signal: HostSignal): void
  handleConfigChange(): void
  tick(): void
  dispose(): void
}

/** 候选阶段：空闲、稳定窗口、等待、本段空闲已提醒。 */
type CandidatePhase = 'idle' | 'settling' | 'waiting' | 'done'

/** 稳定窗口来源：初始空闲窗口或等待条件清空后的后稳定期。 */
type SettleOrigin = 'initial' | 'postWait'

/** 会话记录：运行态、归属与最近一次回合结束原因，`origin === 'main'` 的会话自身即主会话根。 */
interface SessionRecord {
  parentId?: string
  origin: HostOrigin
  running: boolean
  lastTurnKind?: TurnEndKind
}

/** 单个主会话根的候选状态与计时句柄（`undefined` 表示该计时未挂起）。 */
interface RootState {
  phase: CandidatePhase
  settleOrigin: SettleOrigin
  /** 根自身在本段空闲前运行过才放行完成提醒：子 Agent 自身状态变化不提醒。 */
  armed: boolean
  rootRunning: boolean
  settleDeadlineAt: number
  waitingSubagents: boolean
  waitingJobs: boolean
  backgroundDeadlineAt: number | undefined
  timedOutJobIds: Set<string>
  settleTimer: unknown
  backgroundTimer: unknown
}

/** 挂起请求记录：`nextRepeatAt` 为下一条重复约期，`undefined` 表示未排重复。 */
interface PendingRecord {
  readonly sessionId: string
  readonly kind: EventKind
  readonly key: string
  lastRemindedAt: number
  nextRepeatAt: number | undefined
  timer: unknown
}

/** 布尔开关缺省回落默认值（等待后台任务、等待子 Agent 与系统提醒默认均为开启）。 */
function flagOf(value: boolean | undefined, fallback: boolean | undefined): boolean {
  return value ?? fallback ?? true
}

/** 重复间隔缺省回落默认值（客户端投影在补齐前可能缺该键）。 */
function intervalOf(value: RepeatIntervalMinutes | undefined): RepeatIntervalMinutes {
  return value ?? CONFIG_DEFAULTS.repeatIntervalMinutes
}

/** 建引擎：信号同步处理，到期判定由注入计时器与 `tick` 共同推进。 */
export function createReminderEngine(options: ReminderEngineOptions): ReminderEngine {
  const { timers } = options
  const sessions = new Map<string, SessionRecord>()
  const roots = new Map<string, RootState>()
  const activeJobs = new Map<string, Set<string>>()
  const pendings = new Map<string, PendingRecord>()
  let jobsAvailable = false
  let disposed = false

  const clearSettle = (state: RootState): void => {
    if (state.settleTimer === undefined) return
    timers.clearTimer(state.settleTimer)
    state.settleTimer = undefined
  }

  const clearBackground = (state: RootState): void => {
    if (state.backgroundTimer === undefined) return
    timers.clearTimer(state.backgroundTimer)
    state.backgroundTimer = undefined
  }

  /** 撤销后台等待：计时与约期一起清掉，避免不再等待的任务在 `tick` 上被判超时。 */
  const dropBackground = (state: RootState): void => {
    clearBackground(state)
    state.backgroundDeadlineAt = undefined
  }

  /** 退回空闲：清空两个计时、等待标记与超时任务集合，本段空闲不再产生提醒。 */
  const resetCandidate = (state: RootState): void => {
    clearSettle(state)
    clearBackground(state)
    state.phase = 'idle'
    state.settleOrigin = 'initial'
    state.waitingSubagents = false
    state.waitingJobs = false
    state.backgroundDeadlineAt = undefined
    state.timedOutJobIds.clear()
  }

  /** 现取配置：读取器抛错时按默认值判定，配置面异常不阻断信号通路。 */
  const configOf = (): ConfigValues => {
    try {
      return options.readConfig()
    } catch {
      return CONFIG_DEFAULTS
    }
  }

  /** 事件开关：显式关闭时该事件不产生任何输出。 */
  const eventEnabled = (config: ConfigValues, kind: EventKind): boolean => config[kind].enabled !== false

  /** 静音判定：每次现取配置并按注入时钟换算本地时间，空文本不解析。 */
  const quietNow = (config: ConfigValues): boolean => {
    const text = config.quietHours
    if (text === undefined || text.trim() === '') return false
    return isQuietAt(parseQuietHours(text).ranges, new Date(timers.now()))
  }

  /** 统一出口：事件开关、系统提醒开关与静音门禁在此收口；被门禁拦下时本次不发出且不补发。 */
  const emitDecision = (kind: EventKind, sessionId: string, reason?: TurnEndKind): boolean => {
    const config = configOf()
    if (!eventEnabled(config, kind)) return false
    if (quietNow(config)) return false
    try {
      options.emit({
        occurrenceId: createOccurrenceId(),
        kind,
        sessionId,
        sound: true,
        system: flagOf(config.systemNotification, CONFIG_DEFAULTS.systemNotification),
        ...(reason === undefined ? {} : { reason }),
      })
      return true
    } catch {
      // 输出异常不外抛；本次决定已消费，不重试。
      return false
    }
  }

  /** 重复间隔：按给定配置换算成毫秒，`0` 表示不重复。 */
  const repeatIntervalMs = (config: ConfigValues): number =>
    Math.max(0, intervalOf(config.repeatIntervalMinutes)) * 60_000

  const clearRepeat = (record: PendingRecord): void => {
    if (record.timer === undefined) return
    timers.clearTimer(record.timer)
    record.timer = undefined
  }

  const scheduleRepeat = (record: PendingRecord): void => {
    if (record.nextRepeatAt === undefined) return
    record.timer = timers.setTimer(
      () => {
        if (disposed || pendings.get(record.sessionId) !== record) return
        expireRepeat(record)
      },
      Math.max(0, record.nextRepeatAt - timers.now()),
    )
  }

  /** 重复到期：按原节拍推进下一约期，静音或事件关闭时该次不发出也不补发。 */
  function expireRepeat(record: PendingRecord): void {
    clearRepeat(record)
    const intervalMs = repeatIntervalMs(configOf())
    if (intervalMs <= 0) {
      record.nextRepeatAt = undefined
      return
    }
    const now = timers.now()
    let next = record.nextRepeatAt ?? now
    while (next <= now) next += intervalMs
    if (emitDecision(record.kind, record.sessionId)) record.lastRemindedAt = now
    record.nextRepeatAt = next
    scheduleRepeat(record)
  }

  /**
   * 重排重复链：现取配置，事件关闭或间隔为 0 时撤计时并清空约期；
   * 否则从最近一次提醒时间起算下一约期，已过期立即到期。
   */
  function rescheduleRepeat(record: PendingRecord): void {
    clearRepeat(record)
    const config = configOf()
    if (!eventEnabled(config, record.kind)) {
      record.nextRepeatAt = undefined
      return
    }
    const intervalMs = repeatIntervalMs(config)
    if (intervalMs <= 0) {
      record.nextRepeatAt = undefined
      return
    }
    record.nextRepeatAt = record.lastRemindedAt + intervalMs
    if (record.nextRepeatAt <= timers.now()) {
      expireRepeat(record)
      return
    }
    scheduleRepeat(record)
  }

  const retirePending = (record: PendingRecord): void => {
    clearRepeat(record)
    if (pendings.get(record.sessionId) === record) pendings.delete(record.sessionId)
  }

  /** 挂起请求出现：只认主会话来源；同键重复上报不再提醒，新键替换旧键并重置计时。 */
  const ingestPendingActive = (signal: Extract<HostSignal, { type: 'pending' }>): void => {
    if (sessions.get(signal.sessionId)?.origin !== 'main') return
    const existing = pendings.get(signal.sessionId)
    if (existing !== undefined) {
      if (existing.key === signal.key) return
      retirePending(existing)
    }
    const now = timers.now()
    const record: PendingRecord = {
      sessionId: signal.sessionId,
      kind: signal.kind,
      key: signal.key,
      lastRemindedAt: now,
      nextRepeatAt: undefined,
      timer: undefined,
    }
    pendings.set(signal.sessionId, record)
    emitDecision(signal.kind, signal.sessionId)
    rescheduleRepeat(record)
  }

  /** 挂起请求被回答、拒绝或取消：立即停止该键的后续重复。 */
  const ingestPendingClosed = (signal: Extract<HostSignal, { type: 'pending' }>): void => {
    const existing = pendings.get(signal.sessionId)
    if (existing === undefined || existing.key !== signal.key) return
    retirePending(existing)
  }

  /** 终态原因：中止、出错与阻塞都收敛挂起请求，成功与其他原因不清。 */
  const retiresPending = (reason: TurnEndKind): boolean =>
    reason === 'aborted' || reason === 'error' || reason === 'blocked'

  /**
   * 回合结束：先记下该会话自身最近一次原因，再按终态原因失效其挂起请求。
   * 会话未登记时只做挂起清理，不凭空建记录。
   */
  const ingestTurnEnd = (signal: Extract<HostSignal, { type: 'turnEnd' }>): void => {
    const record = sessions.get(signal.sessionId)
    if (record !== undefined) record.lastTurnKind = signal.reason
    if (!retiresPending(signal.reason)) return
    const existing = pendings.get(signal.sessionId)
    if (existing !== undefined) retirePending(existing)
  }

  /** 沿父链判断某会话是否落在该根内（父链成环时按已访问集合收敛）。 */
  const withinRoot = (sessionId: string, rootId: string): boolean => {
    const visited = new Set<string>()
    let cursor = sessions.get(sessionId)?.parentId
    while (cursor !== undefined && !visited.has(cursor)) {
      if (cursor === rootId) return true
      visited.add(cursor)
      cursor = sessions.get(cursor)?.parentId
    }
    return false
  }

  const hasDescendant = (rootId: string): boolean => {
    for (const sessionId of sessions.keys()) {
      if (sessionId !== rootId && withinRoot(sessionId, rootId)) return true
    }
    return false
  }

  const descendantRunning = (rootId: string): boolean => {
    for (const [sessionId, record] of sessions) {
      if (record.running && sessionId !== rootId && withinRoot(sessionId, rootId)) return true
    }
    return false
  }

  /** 归属根：主会话自身即根，子会话上溯到最近的 main 祖先；归属不明读作无根。 */
  const rootOf = (sessionId: string): string | undefined => {
    const record = sessions.get(sessionId)
    if (record === undefined) return undefined
    if (record.origin === 'main') return sessionId
    const visited = new Set<string>()
    let cursor = record.parentId
    while (cursor !== undefined && !visited.has(cursor)) {
      visited.add(cursor)
      const parent = sessions.get(cursor)
      if (parent === undefined) return undefined
      if (parent.origin === 'main') return cursor
      cursor = parent.parentId
    }
    return undefined
  }

  /** 该根当前活跃的全部后台任务标识：信息不可用时读作空集。 */
  const rootActiveJobIds = (rootId: string): readonly string[] => {
    if (!jobsAvailable) return []
    const active = activeJobs.get(rootId)
    return active === undefined ? [] : [...active]
  }

  /** 该根当前是否存在尚未超时的活跃后台任务：信息不可用按无任务处理。 */
  const hasUntimedOutJobs = (rootId: string, state: RootState): boolean =>
    rootActiveJobIds(rootId).some((jobId) => !state.timedOutJobIds.has(jobId))

  /** 取走根最近一次原因：读取即清除以免下一段复用，未读到按其他原因。 */
  const takeTurnKind = (rootId: string): TurnEndKind => {
    const record = sessions.get(rootId)
    const reason = record?.lastTurnKind ?? 'unknown'
    if (record !== undefined) record.lastTurnKind = undefined
    return reason
  }

  /** 停稳判定：中止静默且不补发，其余原因在既有门禁下发出携带原因的完成提醒。 */
  const emitCompleted = (rootId: string, state: RootState): void => {
    const reason = takeTurnKind(rootId)
    resetCandidate(state)
    state.phase = 'done'
    state.armed = false
    if (reason === 'aborted') return
    emitDecision('completed', rootId, reason)
  }

  const expireSettle = (rootId: string, state: RootState): void => {
    clearSettle(state)
    if (state.phase !== 'settling' || state.settleOrigin !== 'initial') return
    if (state.rootRunning) {
      resetCandidate(state)
      return
    }
    const config = configOf()
    const waitsSubagents = flagOf(config.waitForSubagents, CONFIG_DEFAULTS.waitForSubagents)
    const waitsBackground = flagOf(config.waitForBackground, CONFIG_DEFAULTS.waitForBackground)
    const waitingSubagents = waitsSubagents && descendantRunning(rootId)
    const waitingJobs = waitsBackground && hasUntimedOutJobs(rootId, state)
    if (!waitingSubagents && !waitingJobs) {
      emitCompleted(rootId, state)
      return
    }
    state.phase = 'waiting'
    state.waitingSubagents = waitingSubagents
    state.waitingJobs = waitingJobs
    if (waitingJobs) armBackground(rootId, state)
  }

  const expireBackground = (rootId: string, state: RootState): void => {
    clearBackground(state)
    state.backgroundDeadlineAt = undefined
    if (state.phase !== 'waiting') return
    for (const jobId of rootActiveJobIds(rootId)) state.timedOutJobIds.add(jobId)
    state.waitingJobs = false
    if (!state.waitingSubagents) armPostWaitSettle(rootId, state)
  }

  /** 后台等待计时：从进入后台等待起算，到期按超时进入后稳定期，不无限等待。 */
  function armBackground(rootId: string, state: RootState): void {
    if (state.backgroundTimer !== undefined) return
    state.backgroundDeadlineAt = timers.now() + BACKGROUND_WAIT_TIMEOUT_MS
    state.backgroundTimer = timers.setTimer(() => {
      if (roots.get(rootId) !== state || state.phase !== 'waiting') return
      expireBackground(rootId, state)
    }, BACKGROUND_WAIT_TIMEOUT_MS)
  }

  /** 稳定窗口：无后代或未等待子 Agent 为 `SETTLE_MS`，有后代且等待子 Agent 为 `TREE_SETTLE_MS`。 */
  const armSettle = (rootId: string, state: RootState): void => {
    const config = configOf()
    const waitsSubagents = flagOf(config.waitForSubagents, CONFIG_DEFAULTS.waitForSubagents)
    const delayMs = waitsSubagents && hasDescendant(rootId) ? TREE_SETTLE_MS : SETTLE_MS
    resetCandidate(state)
    state.phase = 'settling'
    state.settleOrigin = 'initial'
    state.settleDeadlineAt = timers.now() + delayMs
    state.settleTimer = timers.setTimer(() => {
      if (roots.get(rootId) !== state || state.phase !== 'settling' || state.settleOrigin !== 'initial') return
      expireSettle(rootId, state)
    }, delayMs)
  }

  /** 后稳定期：清掉稳定窗口与后台计时但保留已超时任务集合，固定等待 1200ms。 */
  function armPostWaitSettle(rootId: string, state: RootState): void {
    clearSettle(state)
    clearBackground(state)
    state.backgroundDeadlineAt = undefined
    state.phase = 'settling'
    state.settleOrigin = 'postWait'
    state.waitingSubagents = false
    state.waitingJobs = false
    state.settleDeadlineAt = timers.now() + POST_WAIT_SETTLE_MS
    state.settleTimer = timers.setTimer(() => {
      if (roots.get(rootId) !== state || state.phase !== 'settling' || state.settleOrigin !== 'postWait') return
      expirePostWait(rootId, state)
    }, POST_WAIT_SETTLE_MS)
  }

  /** 后稳定期到期：按当前配置与当前活跃 jobId 集重判等待条件，均不成立才发一次。 */
  function expirePostWait(rootId: string, state: RootState): void {
    clearSettle(state)
    if (state.phase !== 'settling' || state.settleOrigin !== 'postWait') return
    if (state.rootRunning) {
      resetCandidate(state)
      return
    }
    const config = configOf()
    const waitsSubagents = flagOf(config.waitForSubagents, CONFIG_DEFAULTS.waitForSubagents)
    const waitsBackground = flagOf(config.waitForBackground, CONFIG_DEFAULTS.waitForBackground)
    const waitingSubagents = waitsSubagents && descendantRunning(rootId)
    const waitingJobs = waitsBackground && hasUntimedOutJobs(rootId, state)
    if (!waitingSubagents && !waitingJobs) {
      emitCompleted(rootId, state)
      return
    }
    state.phase = 'waiting'
    state.waitingSubagents = waitingSubagents
    state.waitingJobs = waitingJobs
    if (waitingJobs) armBackground(rootId, state)
  }

  /** 等待期重判：两个等待条件并行检查，最后一个清空即进入后稳定期；根重新运行由调用方取消。 */
  const reconcileWaiting = (rootId: string, state: RootState): void => {
    if (state.phase !== 'waiting') return
    if (state.rootRunning) {
      resetCandidate(state)
      return
    }
    const config = configOf()
    const waitsSubagents = flagOf(config.waitForSubagents, CONFIG_DEFAULTS.waitForSubagents)
    const waitsBackground = flagOf(config.waitForBackground, CONFIG_DEFAULTS.waitForBackground)
    state.waitingSubagents = waitsSubagents && descendantRunning(rootId)
    state.waitingJobs = waitsBackground && hasUntimedOutJobs(rootId, state)
    if (state.waitingJobs) armBackground(rootId, state)
    else dropBackground(state)
    if (!state.waitingSubagents && !state.waitingJobs) armPostWaitSettle(rootId, state)
  }

  const reconcileAll = (): void => {
    for (const [rootId, state] of [...roots]) reconcileWaiting(rootId, state)
  }

  const createRootState = (running: boolean): RootState => ({
    phase: 'idle',
    settleOrigin: 'initial',
    armed: running,
    rootRunning: running,
    settleDeadlineAt: 0,
    waitingSubagents: false,
    waitingJobs: false,
    backgroundDeadlineAt: undefined,
    timedOutJobIds: new Set<string>(),
    settleTimer: undefined,
    backgroundTimer: undefined,
  })

  const upsertSession = (sessionId: string, origin: HostOrigin, running: boolean, parentId?: string): void => {
    const existing = sessions.get(sessionId)
    if (existing === undefined) {
      sessions.set(sessionId, {
        ...(parentId === undefined ? {} : { parentId }),
        origin,
        running,
      })
      return
    }
    if (parentId !== undefined) existing.parentId = parentId
    if (origin !== 'unknown') existing.origin = origin
    existing.running = running
  }

  /** 根的运行态边：变忙即取消候选；由忙转闲且本段空闲跑过根自身才开稳定窗口。 */
  const applyRootActivity = (rootId: string, running: boolean): void => {
    const state = roots.get(rootId)
    if (state === undefined) return
    const wasRunning = state.rootRunning
    state.rootRunning = running
    if (running) {
      // 新一段开始：上一段的结束原因不带入本段。
      const record = sessions.get(rootId)
      if (record !== undefined) record.lastTurnKind = undefined
      state.armed = true
      resetCandidate(state)
      return
    }
    if (wasRunning && state.armed) {
      armSettle(rootId, state)
      return
    }
    reconcileWaiting(rootId, state)
  }

  const ingestSnapshot = (signal: Extract<HostSignal, { type: 'snapshot' }>): void => {
    jobsAvailable = signal.jobsAvailable
    if (!jobsAvailable) activeJobs.clear()
    for (const meta of signal.sessions) {
      upsertSession(meta.sessionId, meta.origin, meta.running, meta.parentId)
    }
    for (const [sessionId, record] of sessions) {
      if (record.origin !== 'main') continue
      const state = roots.get(sessionId)
      if (state === undefined) {
        roots.set(sessionId, createRootState(record.running))
        continue
      }
      // 首帧只登记基线：运行态同步，不因历史空闲补发提醒。
      state.rootRunning = record.running
      if (record.running) state.armed = true
    }
  }

  const ingestActivity = (signal: Extract<HostSignal, { type: 'activity' }>): void => {
    upsertSession(signal.sessionId, signal.origin, signal.running, signal.parentId)
    const rootId = rootOf(signal.sessionId)
    if (rootId === undefined) return
    const state = roots.get(rootId)
    if (state === undefined) {
      roots.set(rootId, createRootState(signal.running))
      return
    }
    if (rootId === signal.sessionId) {
      applyRootActivity(rootId, signal.running)
      return
    }
    reconcileWaiting(rootId, state)
  }

  const ingestJobs = (signal: Extract<HostSignal, { type: 'jobs' }>): void => {
    jobsAvailable = signal.available
    if (!signal.available) {
      activeJobs.clear()
    } else if (signal.jobIds.length === 0) {
      activeJobs.delete(signal.sessionId)
    } else {
      activeJobs.set(signal.sessionId, new Set(signal.jobIds))
    }
    reconcileAll()
  }

  return {
    ingest(signal) {
      if (disposed) return
      try {
        switch (signal.type) {
          case 'snapshot':
            ingestSnapshot(signal)
            return
          case 'activity':
            ingestActivity(signal)
            return
          case 'jobs':
            ingestJobs(signal)
            return
          case 'turnEnd':
            ingestTurnEnd(signal)
            return
          case 'pending':
            if (signal.active) ingestPendingActive(signal)
            else ingestPendingClosed(signal)
            return
          default:
            return
        }
      } catch {
        // 引擎异常不外抛，后续信号继续处理。
      }
    },
    handleConfigChange() {
      if (disposed) return
      try {
        // 等待中的候选按新等待策略增减条件；稳定窗口不重开，已结束的候选不动。
        reconcileAll()
        for (const record of [...pendings.values()]) rescheduleRepeat(record)
      } catch {
        // 重算异常不外抛：已完成的改动保持，后续信号继续处理。
      }
    },
    tick() {
      if (disposed) return
      const now = timers.now()
      for (const record of [...pendings.values()]) {
        if (record.nextRepeatAt === undefined || record.nextRepeatAt > now) continue
        expireRepeat(record)
      }
      for (const [rootId, state] of [...roots]) {
        if (state.phase === 'settling' && state.settleDeadlineAt <= now) {
          if (state.settleOrigin === 'postWait') expirePostWait(rootId, state)
          else expireSettle(rootId, state)
          continue
        }
        if (
          state.phase === 'waiting' &&
          state.backgroundDeadlineAt !== undefined &&
          state.backgroundDeadlineAt <= now
        ) {
          expireBackground(rootId, state)
        }
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const state of roots.values()) {
        clearSettle(state)
        clearBackground(state)
      }
      for (const record of pendings.values()) clearRepeat(record)
      pendings.clear()
      roots.clear()
      sessions.clear()
      activeJobs.clear()
    },
  }
}
