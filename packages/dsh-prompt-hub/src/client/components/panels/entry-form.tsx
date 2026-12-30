/**
 * dsh-prompt-hub — 条目维护表单：新增/编辑三字段、删除二次确认与来源只读展示；## 校验只有一个真源。
 *
 * @module dsh-prompt-hub/client/components/panels/entry-form
 */
import { useState, type FormEvent } from 'react'
import type { JSX } from 'react'
import { KEY, type PromptHubKey } from '../../i18n/index.ts'
import {
  normalizeEntry,
  validateDraft,
  type PromptDraft,
  type PromptEntry,
  type PromptFieldError,
  type PromptSource,
} from '../../../shared/prompt-entry.ts'
import css from './entry-form.module.css'

/** 编辑态把既有标签串回输入框时用的分隔符：与字典里「按逗号或空格分隔」的说明一致。 */
const TAG_INPUT_SEPARATOR = ', '

const identityTranslate = (key: string): string => key

/** 归一后的草稿：表单交给保存回调的形状（时间戳与 `id` 不在这里）。 */
export interface PromptFormDraft {
  /** 修剪后的标题；表单要求非空。 */
  readonly title: string
  /** 修剪后的正文；非空。 */
  readonly body: string
  readonly tags: readonly string[]
  /** 原样透传的来源标记（新建时可能缺省）。 */
  readonly source?: PromptSource
}

/** 表单级问题：存储层的 `PromptFieldError` 加上表单补的「标题必填」。 */
export type PromptFormIssue = PromptFieldError | { readonly field: 'title'; readonly reason: 'empty' }

/** 保存结果：成功带落库条目（含上层写出的 `updatedAt`），失败带**字段级错误**或**可读错误键**；因此失败分支多一个可选的 `error.key`（字典键），表单据此渲染一句可读原因；两者可以同时出现（先列字段错误）。 */
export type EntrySaveResult =
  | { readonly ok: true; readonly entry: PromptEntry }
  | {
      readonly ok: false
      /** 字段级错误（可空：写失败 / 网络这类失败没有字段可言）。 */
      readonly errors: readonly PromptFieldError[]
      /** 一句可读错误（写失败、网络不可达等）；缺省表示只有字段级错误。 */
      readonly error?: { readonly key: PromptHubKey }
    }

/** 删除结果：成功即无载荷，失败只带一句可读错误键。 */
export type EntryDeleteResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: { readonly key: PromptHubKey } }

/** 表单 props。 */
export interface EntryFormProps {
  /** 编辑中的条目；`null` / 缺省表示新建。 */
  readonly entry?: PromptEntry | null
  /** 保存：拿归一后的草稿，回落库结果（异步——取数层回 Promise）。时间戳与排序归上层。 */
  readonly onSave: (draft: PromptFormDraft) => Promise<EntrySaveResult>
  /** 保存成功后的通知：把落库条目（含 `updatedAt`）交回上层，由上层决定排序与收起。 */
  readonly onSaved?: (entry: PromptEntry) => void
  /** 删除：只在编辑态出现，调用时已过二次确认；返回结果决定「收起表单」还是「就地报错」。 */
  readonly onDelete?: (entry: PromptEntry) => Promise<EntryDeleteResult> | EntryDeleteResult
  /** 删除成功后的通知：由上层收起表单（本组件不持有表单开合）。 */
  readonly onDeleted?: () => void
  readonly onCancel?: () => void
  /** 平台合成的 `t`；缺省时用键名兜底（直接渲染的用例与无 locale 的宿主都能跑）。 */
  readonly t?: (key: string) => string
}

function issueKey(issue: PromptFormIssue): PromptHubKey {
  switch (issue.field) {
    case 'title':
      return KEY.formErrorTitleRequired
    case 'body':
      return KEY.formErrorBodyRequired
    case 'tags':
      return issue.reason === 'too-many' ? KEY.formErrorTagLimit : KEY.formErrorTagLength
  }
}

/** 表单校验入口：阻塞保存的全部条件都在这里。 */
export function entryFormIssues(draft: PromptDraft): readonly PromptFormIssue[] {
  const titleMissing: readonly PromptFormIssue[] =
    normalizeEntry(draft).title === '' ? [{ field: 'title', reason: 'empty' }] : []
  return [...titleMissing, ...validateDraft(draft)]
}

/** 来源行的只读文案：采集时间必显，角色可得时追加（缺角色只显示时间）。 */
function sourceTextOf(source: PromptSource, t: (key: string) => string): string {
  const time = t(KEY.formSourceCapturedAt).replace('{time}', source.capturedAt)
  const role =
    source.role === 'user'
      ? t(KEY.formSourceRoleUser)
      : source.role === 'assistant'
        ? t(KEY.formSourceRoleAssistant)
        : null
  return role === null ? time : `${time} · ${role}`
}

/** 渲染条目维护表单。 */
export function EntryForm(props: EntryFormProps): JSX.Element {
  const { entry = null, t = identityTranslate, onSave, onSaved, onDelete, onDeleted, onCancel } = props
  const [title, setTitle] = useState(entry?.title ?? '')
  const [body, setBody] = useState(entry?.body ?? '')
  const [tagsText, setTagsText] = useState((entry?.tags ?? []).join(TAG_INPUT_SEPARATOR))
  // 上一次保存失败时上层回的字段错误；编辑任何字段即清掉——它描述的是上一份草稿。
  const [saveIssues, setSaveIssues] = useState<readonly PromptFieldError[]>([])
  // 上一次保存失败的可读原因（写失败 / 网络 / 意外异常）；与字段错误同一生命周期。
  const [saveErrorKey, setSaveErrorKey] = useState<PromptHubKey | null>(null)
  const [pendingDelete, setPendingDelete] = useState(false)
  // 删除是否在途：在途时禁用确认按钮，避免同一条目被连点两次。
  const [deleting, setDeleting] = useState(false)
  // 保存是否在途：在途时禁用保存按钮，并拦住直接派发的二次提交。
  const [saving, setSaving] = useState(false)

  const draft: PromptDraft = {
    title,
    body,
    tags: tagsText,
    ...(entry?.source === undefined ? {} : { source: entry.source }),
  }
  const issues: readonly PromptFormIssue[] = [...entryFormIssues(draft), ...saveIssues]
  const canSave = issues.length === 0

  /** 编辑任何字段即清掉上一次的保存失败（字段错误与可读原因一起，它们描述的是上一份草稿）。 */
  const clearSaveFeedback = (): void => {
    setSaveIssues([])
    setSaveErrorKey(null)
  }
  const updateTitle = (value: string): void => {
    clearSaveFeedback()
    setTitle(value)
  }
  const updateBody = (value: string): void => {
    clearSaveFeedback()
    setBody(value)
  }
  const updateTags = (value: string): void => {
    clearSaveFeedback()
    setTagsText(value)
  }

  /** 提交：校验未过就地停住（提示已随渲染给出）；过了就把归一值交给上层；落库失败时把上层回的字段错误并进提示，编辑内容原样保留；落库结果兑现之后才 `onSaved`。 */
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!canSave || saving) return
    const normalized = normalizeEntry(draft)
    setSaving(true)
    void (async () => {
      try {
        const result = await onSave({
          title: normalized.title,
          body: normalized.body,
          tags: normalized.tags,
          ...(normalized.source === undefined ? {} : { source: normalized.source }),
        })
        if (!result.ok) {
          setSaveIssues(result.errors)
          setSaveErrorKey(result.error?.key ?? null)
          return
        }
        onSaved?.(result.entry)
      } catch {
        // 保存回调自己抛错（取数面意外的拒绝）：转成一句可读错误，不留下未处理的 Promise。
        // 异常原文一律不渲染——台面纪律只留类别。
        setSaveErrorKey(KEY.errorUnknown)
      } finally {
        setSaving(false)
      }
    })()
  }

  /** 确认删除：收起确认条并把当前条目交给上层（本组件不删数据）。 */
  const confirmDelete = (): void => {
    if (entry === null || onDelete === undefined || deleting) return
    setPendingDelete(false)
    setDeleting(true)
    void (async () => {
      try {
        const result = await onDelete(entry)
        if (result.ok) {
          onDeleted?.()
          return
        }
        setSaveErrorKey(result.error.key)
      } catch {
        // 删除回调自己抛错（取数面意外拒绝）：转成可读错误，不留未处理的 Promise。
        setSaveErrorKey(KEY.errorUnknown)
      } finally {
        setDeleting(false)
      }
    })()
  }

  return (
    <form className={css.form} data-testid="entry-form" noValidate onSubmit={submit}>
      <label className={css.field}>
        <span className={css.label}>{t(KEY.formTitleLabel)}</span>
        <input
          className={css.input}
          type="text"
          data-testid="entry-form-title"
          value={title}
          onChange={(event) => {
            updateTitle(event.target.value)
          }}
        />
      </label>
      <label className={css.field}>
        <span className={css.label}>{t(KEY.formBodyLabel)}</span>
        <textarea
          className={css.textarea}
          rows={4}
          data-testid="entry-form-body"
          value={body}
          onChange={(event) => {
            updateBody(event.target.value)
          }}
        />
      </label>
      <label className={css.field}>
        <span className={css.label}>{t(KEY.formTagsLabel)}</span>
        <input
          className={css.input}
          type="text"
          data-testid="entry-form-tags"
          value={tagsText}
          onChange={(event) => {
            updateTags(event.target.value)
          }}
        />
      </label>
      {/* 来源标记只读：只有一段文本，没有任何输入控件。 */}
      {entry?.source === undefined ? null : (
        <p className={css.source} data-testid="entry-form-source">
          {sourceTextOf(entry.source, t)}
        </p>
      )}
      {saveErrorKey === null ? null : (
        <p className={css.error} role="alert" data-testid="entry-form-save-error">
          {t(saveErrorKey)}
        </p>
      )}
      {issues.length === 0 ? null : (
        <ul className={css.issues}>
          {issues.map((issue) => (
            <li
              key={`${issue.field}:${issue.reason}`}
              className={css.issue}
              role="alert"
              data-testid="entry-form-issue"
              data-field={issue.field}
              data-reason={issue.reason}
            >
              {t(issueKey(issue))}
            </li>
          ))}
        </ul>
      )}
      <div className={css.actions}>
        <button type="submit" className={css.action} data-testid="entry-form-save" disabled={!canSave || saving}>
          {t(KEY.formSave)}
        </button>
        {onCancel === undefined ? null : (
          <button type="button" className={css.action} data-testid="entry-form-cancel" onClick={onCancel}>
            {t(KEY.formCancel)}
          </button>
        )}
        {entry === null || pendingDelete ? null : (
          <button
            type="button"
            className={css.action}
            data-testid="entry-form-delete"
            onClick={() => {
              setPendingDelete(true)
            }}
          >
            {t(KEY.panelDelete)}
          </button>
        )}
      </div>
      {pendingDelete ? (
        <div className={css.confirm} role="group">
          <p className={css.confirmText} data-testid="entry-form-delete-confirm">
            {t(KEY.formDeleteConfirm)}
          </p>
          <button
            type="button"
            className={css.action}
            data-testid="entry-form-delete-accept"
            disabled={deleting}
            onClick={confirmDelete}
          >
            {t(KEY.panelDelete)}
          </button>
          <button
            type="button"
            className={css.action}
            data-testid="entry-form-delete-cancel"
            onClick={() => {
              setPendingDelete(false)
            }}
          >
            {t(KEY.formCancel)}
          </button>
        </div>
      ) : null}
    </form>
  )
}
