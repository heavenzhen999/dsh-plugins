/**
 * dsh-open-in-editor — 包内槽位适配层（会话头工具槽的座位件）。
 *
 * @module dsh-open-in-editor/client/components/menu/open-in-app-menu-seat
 */
// type-only：拉取 SlotMap 的 'conversation.session.header.utilities' 声明合并（无运行时作用）。
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { CONVERSATION_SESSION_HEADER_UTILITIES_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { setSessionCwd } from '../../behaviors/session-path.ts'
import { OpenInAppMenu, identityKey, isTranslate, type Translate } from './open-in-app-menu.tsx'

/** 设置 scope 的最小读取面（槽 `inject` 的座位；fail-open）。 */
export interface MenuSettingsView {
  showMenuItems?: boolean
}
/** 设置快照的只读投影：状态与取值。 */
export interface MenuSettingsSnapshot {
  status: string
  value?: MenuSettingsView | undefined
  /** 快照版本（真 `SettingsScopeSnapshot` 携带；uSES 的稳定 getSnapshot 用它）。 */
  revision?: number
}
/** 设置作用域的最小面：读取快照与订阅变更。 */
export interface MenuSettingsScope {
  getSnapshot(): MenuSettingsSnapshot
  /** 变更订阅（真 `SettingsScope` 携带；缺席 → 只能「下次渲染生效」，不 throw）。 */
  subscribe?(listener: () => void): () => void
}

/** 包内槽位适配层 props：槽标准 props + 注入的设置 scope（locale 坐席 `t` 由槽 renderer 提供）。 */
export type OpenInAppMenuSeatProps = PropsRuntime<typeof CONVERSATION_SESSION_HEADER_UTILITIES_SLOT> & {
  /** 设置 scope 经注册注入（`index.ts` 顶层 bind 一次）；本组件只声明形状、不读取。 */
  openInEditorSettings?: MenuSettingsScope | undefined
  /** locale 坐席：注册声明 `locale:` 时由槽 renderer 注入。 */
  t?: unknown
}

/** 包内槽位适配层：吃槽标准 props，取 `sessionId`（并把会话 cwd 同步进 `session-path` 的注册表），渲染自建打开菜单。 */
export function OpenInAppMenuSeat(props: OpenInAppMenuSeatProps): JSX.Element | null {
  const { sessionId, useSessions } = props
  const t: Translate = isTranslate(props.t) ? props.t : identityKey
  const cwd = useSessions((state) => state.byId[sessionId]?.cwd)
  // 渲染期同步写注册表（幂等）：第三方只给 sessionId 时，会话 cwd 兜底来自这里。
  if (typeof cwd === 'string' && cwd !== '') setSessionCwd(String(sessionId), cwd)
  if (typeof cwd !== 'string' || cwd === '') return null
  return <OpenInAppMenu sessionId={String(sessionId)} t={t} />
}
