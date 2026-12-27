/**
 * 状态帧构建（纯函数，零依赖）：把宿主状态行与列表行翻成一帧 `StatusRow[]`；只 import `shared/sound.ts` 的类型，不持有状态、不订阅、不计时。
 *
 * @module dsh-session-notification/client/behaviors/status-frame
 */
import type { EventKind } from '../../shared/sound.ts'

/** 来源证据三态：`main` 放行、`subagent` 静默、`unknown`（列表行缺失或无法解析）静默（fail-closed）。 */
export type OriginEvidence = 'main' | 'subagent' | 'unknown'

/** 帧内某会话的镜像（字段不可变语义，逐帧重建）。 */
export interface StatusRow {
  sessionId: string
  running: boolean
  /** 父会话标识；行内缺失表示该行没有父（根候选）。 */
  parentId?: string | undefined
  pendingKind?: EventKind | undefined
  pendingKey?: string | undefined
  origin: OriginEvidence
}

/** 宿主状态行：`running` 可缺失（按空闲），`pendingInteraction` 为当前挂起交互。 */
export interface StatusSourceRow {
  running?: boolean
  pendingInteraction?: { kind?: string; key?: string } | undefined
}

/** 会话列表行：只取来源判定与父标识两个字段。 */
export interface SessionListRow {
  origin?: string
  parentId?: string
}

/** 挂起类别归一：`question` / `plan-review` 并入提问，`approval` 单列，其余（含 null / undefined / 未知）一律 `null` → 不产生挂起字段。 */
export function kindOfPending(value: string | null | undefined): EventKind | null {
  if (value === 'question' || value === 'plan-review') return 'question'
  if (value === 'approval') return 'approval'
  return null
}
function originOf(rowsById: Readonly<Record<string, SessionListRow | undefined>>, sessionId: string): OriginEvidence {
  if (!Object.prototype.hasOwnProperty.call(rowsById, sessionId)) return 'unknown'
  const row = rowsById[sessionId]
  if (row === null || row === undefined) return 'unknown'
  return row.origin === 'subagent' ? 'subagent' : 'main'
}
function parentIdOf(
  rowsById: Readonly<Record<string, SessionListRow | undefined>>,
  sessionId: string,
): string | undefined {
  const parentId = rowsById[sessionId]?.parentId
  if (parentId === undefined || parentId === '') return undefined
  return parentId
}

/** 状态表 × 列表行 → 状态帧（空入参返回 `[]`；输出顺序不作承诺）。 */
export function statusFrameOf(
  statuses: ReadonlyMap<string, StatusSourceRow>,
  rowsById: Readonly<Record<string, SessionListRow | undefined>>,
): StatusRow[] {
  const frame: StatusRow[] = []
  for (const [sessionId, source] of statuses) {
    const row: StatusRow = {
      sessionId,
      running: source.running === true,
      origin: originOf(rowsById, sessionId),
    }
    const parentId = parentIdOf(rowsById, sessionId)
    if (parentId !== undefined) row.parentId = parentId
    const kind = kindOfPending(source.pendingInteraction?.kind)
    if (kind !== null) {
      row.pendingKind = kind
      const key = source.pendingInteraction?.key
      if (key !== undefined) row.pendingKey = key
    }
    frame.push(row)
  }
  return frame
}
