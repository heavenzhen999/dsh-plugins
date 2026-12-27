/**
 * prompt-hub client 共享装配面：会话绑定、词库刷新与保存/删除动词。
 *
 * @module dsh-prompt-hub/client/behaviors/shares
 */
import type { PromptEntry } from '../../shared/prompt-entry.ts'
import { KEY, type PromptHubKey } from '../i18n/index.ts'
import { createPromptHubApi, type PromptHubApi } from './api.ts'
import { createPanelLibrary, createSessionPanelState, type PanelStateApi } from './panel-state.ts'
import type { EntryDeleteResult, EntrySaveResult, PromptFormDraft } from '../components/panels/entry-form.tsx'

const identityTranslate = (key: string): string => key

/** 会话触发按钮的节点引用：挂载时写入、卸载时按归属清空，浮层与回焦都以它为准。 */
export interface PanelTriggerRef {
  /** 当前会话的触发按钮节点；未挂载时为 `null`。 */
  current: HTMLElement | null
}

/** 该会话独立的 UI 状态、触发引用，以及绑定该会话的保存/删除动词。 */
export interface PanelSession {
  readonly sessionId: string
  /** 该会话独立的开合与筛选状态，按钮与浮层共用同一实例。 */
  readonly state: PanelStateApi
  /** 该会话的触发按钮引用：面板据此排除「再次点击按钮」，也是回焦兜底。 */
  readonly trigger: PanelTriggerRef
  /** 保存表单：`entry === null` 是新增，否则更新该条；失败回可读错误键，不伪造成功。 */
  saveEntry(draft: PromptFormDraft, entry: PromptEntry | null): Promise<EntrySaveResult>
  /** 删除一条（已过二次确认）：成功或 `not-found` 只收起本会话表单，失败回可读错误键。 */
  deleteEntry(entry: PromptEntry): Promise<EntryDeleteResult>
}

/** 一次装配的共享面：按会话惰性给绑定、词库只一份，刷新与收口走同一入口（导出供用例直接驱动真实通道）。 */
export interface ClientShares {
  readonly api: PromptHubApi
  readonly t: (key: PromptHubKey) => string
  /** 按 sessionId 惰性创建并缓存该会话的绑定；同一 id 恒返回同一实例。 */
  sessionOf(sessionId: string): PanelSession
  /** 收起所有已创建会话的打开态（按钮开关关闭的卸载路径），开关重开后浮层保持收起。 */
  closeAllSessions(): void
  /** 重新拉一次词库并写入共享库（取数失败即「读取失败」降级，不伪装成空词库）。 */
  refresh(): Promise<void>
}

/** 造装配面的共享对象。 */
export function createClientShares(
  options: {
    readonly api?: PromptHubApi
    readonly t?: (key: PromptHubKey) => string
  } = {},
): ClientShares {
  const api = options.api ?? createPromptHubApi()
  const t = options.t ?? identityTranslate
  const library = createPanelLibrary()
  const sessions = new Map<string, PanelSession>()

  /** 一次词库读取：成功即写入共享库（所有会话读同一份），失败给「读取失败」降级而不是空词库。 */
  const refresh = async (): Promise<void> => {
    const listed = await api.list()
    if (!listed.ok) {
      library.write([], { kind: 'degraded', reason: 'unavailable', path: '', key: KEY.emptyLoadFailed })
      return
    }
    library.write(listed.value, listed.degraded ?? null)
  }

  /** 表单保存：新增 / 更新各一条路径，失败一律翻成可读错误键；成功收起本会话表单再刷新共享库。 */
  const saveEntryOf = async (
    state: PanelStateApi,
    draft: PromptFormDraft,
    entry: PromptEntry | null,
  ): Promise<EntrySaveResult> => {
    try {
      const payload = { title: draft.title, body: draft.body, tags: draft.tags }
      const sent = entry === null ? await api.create(payload) : await api.update(entry.id, payload)
      if (!sent.ok) return { ok: false, errors: [], error: { key: sent.error.key } }
      state.setForm(null)
      await refresh()
      return { ok: true, entry: sent.value }
    } catch {
      return { ok: false, errors: [], error: { key: KEY.errorUnknown } }
    }
  }

  /** 表单删除：不可恢复；成功或 `not-found` 收起本会话表单，失败回可读错误键（不伪造成功、不自动重删）。 */
  const deleteEntryOf = async (state: PanelStateApi, entry: PromptEntry): Promise<EntryDeleteResult> => {
    try {
      const removed = await api.remove(entry.id)
      if (!removed.ok) {
        if (removed.error.code === 'not-found') state.setForm(null)
        return { ok: false, error: { key: removed.error.key } }
      }
      state.setForm(null)
      await refresh()
      return { ok: true }
    } catch {
      return { ok: false, error: { key: KEY.errorUnknown } }
    }
  }

  /** 按 sessionId 惰性建绑定：开合/筛选/表单每会话一份，词库投影共享同一份快照。 */
  const sessionOf = (sessionId: string): PanelSession => {
    const cached = sessions.get(sessionId)
    if (cached !== undefined) return cached
    const state = createSessionPanelState(library)
    const session: PanelSession = {
      sessionId,
      state,
      trigger: { current: null },
      saveEntry: (draft, entry) => saveEntryOf(state, draft, entry),
      deleteEntry: (entry) => deleteEntryOf(state, entry),
    }
    sessions.set(sessionId, session)
    return session
  }

  /** 开关关闭的卸载路径：收起所有已创建会话，重开时不会自动弹出。 */
  const closeAllSessions = (): void => {
    for (const session of sessions.values()) session.state.setOpen(false)
  }

  return { api, t, sessionOf, closeAllSessions, refresh }
}
