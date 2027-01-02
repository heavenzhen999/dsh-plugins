/**
 * dsh-prompt-hub — 剪藏建档与反馈；正文按码点截断，上限 8000 码点。
 *
 * @module dsh-prompt-hub/client/components/panels/clip-action-capture
 */
import type { PromptHubApiResult } from '../../behaviors/api.ts'
import { KEY, type PromptHubKey } from '../../i18n/index.ts'
import type { CreatePromptRequest } from '../../../shared/protocol.ts'
import { PROMPT_DISPLAY_TITLE_LENGTH, type PromptEntry, type PromptSource } from '../../../shared/prompt-entry.ts'

/** 消息角色；判不出时为 `null`（只写采集时间，不伪造）。 */
export type ClipSourceRole = 'user' | 'assistant' | null

/** 建档入参的公共形态：文本 + 消息角色（桌面右键与网页引用胶囊动作共用）。 */
export interface ClipTextSelection {
  readonly text: string
  readonly role: ClipSourceRole
}

/** 入库正文的上限（码点口径）；三条都不是 UTF-16 码元数，否则 emoji 会被切一半。 */
export const CLIP_BODY_MAX_LENGTH = 8000

/** 提示语气：成功、警告（例如没有可存的内容）、失败。 */
export type ClipNoticeTone = 'success' | 'warning' | 'error'

/** 一条轻量提示。 */
export interface ClipNotice {
  readonly tone: ClipNoticeTone
  /** 主文案（已过字典，组件不再取词）。 */
  readonly message: string
  readonly hint?: string
}

/** 打包结果：标题、正文与截断事实。 */
export interface ClipDraft {
  /** 正文里第一个有内容的行，≤40 码点；正文非空时必然非空。 */
  readonly title: string
  readonly body: string
  /** 正文是否被截过（恰好 8000 不算截）。 */
  readonly truncated: boolean
}

/** 建条目载荷 + 截断事实（截断事实不上报给路由，只用于提示与返回值）。 */
export interface ClipCapturePayload {
  readonly payload: CreatePromptRequest
  readonly truncated: boolean
}

/** 建档面的依赖：建条目路由、反馈通道、字典取词、时钟与刷新回调。 */
export interface ClipCaptureShares {
  /** 建条目（3.2 的 client 路径）；本模块只发一次、不重试。 */
  readonly create: (input: CreatePromptRequest) => Promise<PromptHubApiResult<PromptEntry>>
  /** 反馈通道：装配面把它接到提示层（本包用 `ClipActionToast` 渲染）。 */
  readonly notify: (notice: ClipNotice) => void
  readonly t: (key: PromptHubKey) => string
  /** 时钟；缺省取真实时间（用例注入定点时钟验证采集时间不是写死的）。 */
  readonly now?: () => Date
  /** 建档成功后的通知：装配面据此刷新词库（缺省不做任何事）。 */
  readonly onSaved?: (entry: PromptEntry) => void
}

/** 一次建档的结果。 */
export type ClipCaptureOutcome =
  | { readonly ok: true; readonly entry: PromptEntry; readonly truncated: boolean }
  | { readonly ok: false; readonly error: { readonly key: PromptHubKey } }

/** 建档面：只有一个动词。 */
export interface ClipCapture {
  /** 以文本与角色入参建档；在飞期间重复调用共用同一次请求。 */
  save(state: ClipTextSelection): Promise<ClipCaptureOutcome>
}

/** 按码点取长度（`length` 是 UTF-16 码元数，代理对会算成 2）。 */
function codePointsOf(text: string): string[] {
  return Array.from(text)
}
function clipBody(text: string): { readonly body: string; readonly truncated: boolean } {
  const points = codePointsOf(text)
  if (points.length <= CLIP_BODY_MAX_LENGTH) return { body: text, truncated: false }
  return { body: points.slice(0, CLIP_BODY_MAX_LENGTH).join(''), truncated: true }
}
function titleOf(body: string): string {
  for (const line of body.split(/\r?\n/u)) {
    const trimmed = line.trim()
    if (trimmed !== '') return codePointsOf(trimmed).slice(0, PROMPT_DISPLAY_TITLE_LENGTH).join('')
  }
  return ''
}

/** 把选中文本打成一条待建草稿。 */
export function buildClipDraft(text: string): ClipDraft | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const { body, truncated } = clipBody(trimmed)
  return { title: titleOf(body), body, truncated }
}

/** 打成建条目载荷。 */
export function buildClipCapture(
  state: ClipTextSelection,
  now: () => Date = () => new Date(),
): ClipCapturePayload | null {
  const draft = buildClipDraft(state.text)
  if (draft === null) return null
  const role = state.role
  const source: PromptSource = {
    ...(role === null ? {} : { role }),
    capturedAt: now().toISOString(),
  }
  return { payload: { title: draft.title, body: draft.body, source }, truncated: draft.truncated }
}

/** 建一个建档面；每次调用一份独立实例：在飞标记、时钟与刷新回调都按实例隔离。 */
export function createClipCapture(shares: ClipCaptureShares): ClipCapture {
  const now = shares.now ?? ((): Date => new Date())
  let inflight: Promise<ClipCaptureOutcome> | null = null

  /** 一次完整建档：打包 → 建条目 → 反馈 → 刷新。选区的清理与入口的关闭归调用方。 */
  const run = async (state: ClipTextSelection): Promise<ClipCaptureOutcome> => {
    const composed = buildClipCapture(state, now)
    if (composed === null) {
      shares.notify({ tone: 'warning', message: shares.t(KEY.clipNoSelection) })
      return { ok: false, error: { key: KEY.errorInvalidEntry } }
    }
    const sent = await shares.create(composed.payload)
    if (!sent.ok) {
      shares.notify({ tone: 'error', message: shares.t(sent.error.key) })
      return { ok: false, error: { key: sent.error.key } }
    }
    shares.notify({
      tone: 'success',
      message: shares.t(KEY.clipSaved),
      ...(composed.truncated ? { hint: shares.t(KEY.clipTruncated) } : {}),
    })
    shares.onSaved?.(sent.value)
    return { ok: true, entry: sent.value, truncated: composed.truncated }
  }

  return {
    save(state) {
      if (inflight !== null) return inflight
      const pending = run(state)
      inflight = pending
      const settle = (): void => {
        if (inflight === pending) inflight = null
      }
      void pending.then(settle, settle)
      return pending
    },
  }
}
