/**
 * dsh-prompt-hub — 剪藏建档与反馈；正文按码点截断，上限 8000 码点。
 *
 * @module dsh-prompt-hub/client/components/panels/clip-action-capture
 */
import type { PromptHubApiResult } from '../../behaviors/api.ts'
import { KEY, type PromptHubKey } from '../../i18n/index.ts'
import type { CreatePromptRequest } from '../../../shared/protocol.ts'
import { PROMPT_DISPLAY_TITLE_LENGTH, type PromptEntry, type PromptSource } from '../../../shared/prompt-entry.ts'
import type { ClipAnchorDirection } from '../../../shared/types/index.ts'
import { createClipAction, type ClipActionHandle, type ClipSourceRole, type ClipTextSelection } from './clip-action.ts'

export type { ClipTextSelection } from './clip-action.ts'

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

/** 建档面的依赖：建条目路由、反馈通道、字典取词、时钟与收尾动作。 */
export interface ClipCaptureShares {
  /** 建条目（3.2 的 client 路径）；本模块只发一次、不重试。 */
  readonly create: (input: CreatePromptRequest) => Promise<PromptHubApiResult<PromptEntry>>
  /** 反馈通道：装配面把它接到提示层（本包用 `ClipActionToast` 渲染）。 */
  readonly notify: (notice: ClipNotice) => void
  readonly t: (key: PromptHubKey) => string
  /** 时钟；缺省取真实时间（用例注入定点时钟验证采集时间不是写死的）。 */
  readonly now?: () => Date
  /** 关浮标；缺省不清（不归本模块的实例也照用）。 */
  readonly dismiss?: () => void
  /** 清选区；缺省清 `document` 的当前选区。 */
  readonly clearSelection?: () => void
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

/** 装配面的依赖：建档面 + 浮标的角色判定与方向读取。 */
export interface ClipActionMountShares extends ClipCaptureShares {
  /** 角色判定（透传给浮标）；缺省表示判不出，只写采集时间。 */
  readonly resolveRole?: (anchor: Element | null) => ClipSourceRole
  /** 锚点方向读取（透传给浮标）；缺省按配置默认方向（下）。 */
  readonly getDirection?: () => ClipAnchorDirection
}

/** 装配结果：浮标、建档面与回收点。 */
export interface ClipActionMount {
  readonly action: ClipActionHandle
  readonly capture: ClipCapture
  dispose(): void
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

/** 建一个建档面；每次调用一份独立实例：在飞标记、时钟与收尾动作都按实例隔离。 */
export function createClipCapture(shares: ClipCaptureShares): ClipCapture {
  const now = shares.now ?? ((): Date => new Date())
  let inflight: Promise<ClipCaptureOutcome> | null = null
  const clearSelection = (): void => {
    if (shares.clearSelection !== undefined) {
      shares.clearSelection()
      return
    }
    if (typeof document === 'undefined') return
    document.getSelection()?.removeAllRanges()
  }

  /** 一次完整建档：打包 → 建条目 → 反馈 → 收尾。失败只反馈，不动选区与浮标。 */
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
    clearSelection()
    shares.dismiss?.()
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

/** 装配浮标与建档面：点浮标即建档，成功时清选区并关浮标。 */
export function mountClipAction(shares: ClipActionMountShares): ClipActionMount {
  let action: ClipActionHandle | null = null
  const capture = createClipCapture({
    create: shares.create,
    notify: shares.notify,
    t: shares.t,
    ...(shares.now === undefined ? {} : { now: shares.now }),
    ...(shares.clearSelection === undefined ? {} : { clearSelection: shares.clearSelection }),
    ...(shares.onSaved === undefined ? {} : { onSaved: shares.onSaved }),
    dismiss: () => {
      action?.dismiss()
    },
  })
  action = createClipAction({
    t: shares.t,
    ...(shares.resolveRole === undefined ? {} : { resolveRole: shares.resolveRole }),
    ...(shares.getDirection === undefined ? {} : { getDirection: shares.getDirection }),
    onActivate: (state) => {
      // 建档自己失败已经在 `notify` 里给了可读提示；这里只兜住「替身或装配面抛出」这种意外
      // 否则会变成未处理的 Promise 拒绝（页面控制台里一条没人认领的报错）。
      void capture.save(state).catch(() => {})
    },
  })
  return {
    action,
    capture,
    dispose: () => {
      action?.dispose()
    },
  }
}
