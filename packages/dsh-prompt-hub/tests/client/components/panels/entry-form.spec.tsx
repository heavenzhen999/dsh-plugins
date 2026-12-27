// @vitest-environment jsdom
/** entry-form.spec.tsx — 条目维护表单：保存禁用条件、标签录入、删除二次确认与来源只读。 */
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import {
  EntryForm,
  entryFormIssues,
  type EntryDeleteResult,
  type EntrySaveResult,
  type PromptFormDraft,
} from '../../../../src/client/components/panels/entry-form.tsx'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { PROMPT_TAGS_MAX_COUNT, PROMPT_TAG_MAX_LENGTH, type PromptEntry } from '../../../../src/shared/prompt-entry.ts'

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key

const CAPTURED_AT = '2026-11-14T04:00:00.000Z'

const SAVED_AT = '2026-11-14T05:00:00.000Z'

let container: HTMLDivElement
let root: Root | undefined

beforeEach(() => {
  document.body.innerHTML = ''
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  unmountForm()
  container.remove()
  vi.restoreAllMocks()
})

function mount(element: ReactElement): void {
  const mounted = createRoot(container)
  root = mounted
  act(() => {
    mounted.render(element)
  })
}

/** 卸载并清掉句柄，避免下一个用例拿到已卸载的根。 */
function unmountForm(): void {
  const mounted = root
  root = undefined
  if (mounted === undefined) return
  act(() => {
    mounted.unmount()
  })
}

function byTestId(testId: string): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
}

function mustByTestId(testId: string): HTMLElement {
  const element = byTestId(testId)
  expect(element).not.toBeNull()
  return element as HTMLElement
}

function issueOf(field: 'title' | 'body' | 'tags', reason: string): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(
    `[data-testid="entry-form-issue"][data-field="${field}"][data-reason="${reason}"]`,
  )
}

function saveButton(): HTMLButtonElement {
  return mustByTestId('entry-form-save') as HTMLButtonElement
}

function fieldOf(testId: string): HTMLInputElement | HTMLTextAreaElement {
  return mustByTestId(testId) as HTMLInputElement | HTMLTextAreaElement
}

/** 往受控字段里打一段文本：先走原型 setter 再派发 `input` 事件。 */
function typeInto(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setValue = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  act(() => {
    setValue?.call(element, value)
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function clickElement(target: HTMLElement): void {
  act(() => {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

function submitForm(): void {
  const form = mustByTestId('entry-form') as HTMLFormElement
  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
}

/** 等一次微任务：异步保存的后续状态在 Promise 兑现之后才落地。 */
async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
  })
}

function makeEntry(overrides: Partial<PromptEntry> = {}): PromptEntry {
  return {
    id: 'e1',
    title: '既有标题',
    body: '既有正文',
    tags: ['旧标签'],
    createdAt: CAPTURED_AT,
    updatedAt: CAPTURED_AT,
    ...overrides,
  }
}

function makeSave(
  returned: (draft: PromptFormDraft) => EntrySaveResult = (draft) => ({
    ok: true,
    entry: makeEntry({ ...draft, updatedAt: SAVED_AT }),
  }),
): Mock<(draft: PromptFormDraft) => Promise<EntrySaveResult>> {
  // 取数层回 Promise，保存回调因此异步：替身也回 Promise，表单必须等它兑现。
  return vi.fn((draft: PromptFormDraft) => Promise.resolve(returned(draft)))
}

function mountForm(
  options: {
    readonly entry?: PromptEntry | null
    readonly onSave?: (draft: PromptFormDraft) => Promise<EntrySaveResult>
    readonly onSaved?: (entry: PromptEntry) => void
    readonly onDelete?: (entry: PromptEntry) => Promise<EntryDeleteResult> | EntryDeleteResult
    readonly onDeleted?: () => void
    readonly onCancel?: () => void
  } = {},
): void {
  mount(
    <EntryForm
      entry={options.entry ?? null}
      onSave={options.onSave ?? makeSave()}
      onSaved={options.onSaved}
      onDelete={options.onDelete}
      onDeleted={options.onDeleted}
      onCancel={options.onCancel}
      t={translate}
    />,
  )
}

function manyTags(count: number): string {
  return Array.from({ length: count }, (_, index) => `tag${index}`).join(' ')
}

function fillValidText(): void {
  typeInto(fieldOf('entry-form-title'), '标题')
  typeInto(fieldOf('entry-form-body'), '正文')
}

describe('条目表单 · 保存禁用与就地提示', () => {
  it('新建空表单：标题与正文的空值提示同时出现，保存按钮禁用且提交无动作', () => {
    const onSave = makeSave()
    mountForm({ onSave })

    expect(saveButton().disabled).toBe(true)
    expect(issueOf('title', 'empty')?.textContent).toBe(translate(KEY.formErrorTitleRequired))
    expect(issueOf('body', 'empty')?.textContent).toBe(translate(KEY.formErrorBodyRequired))
    expect(issueOf('tags', 'too-many')).toBeNull()

    submitForm()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('只填标题：正文提示仍在且保存禁用；补齐正文后提示消失、保存可用', () => {
    mountForm()

    typeInto(fieldOf('entry-form-title'), '一个标题')
    expect(issueOf('title', 'empty')).toBeNull()
    expect(issueOf('body', 'empty')?.textContent).toBe(translate(KEY.formErrorBodyRequired))
    expect(saveButton().disabled).toBe(true)

    typeInto(fieldOf('entry-form-body'), '一段正文')
    expect(issueOf('body', 'empty')).toBeNull()
    expect(document.querySelectorAll('[data-testid="entry-form-issue"]')).toHaveLength(0)
    expect(saveButton().disabled).toBe(false)
  })

  it('只填正文：标题提示仍在且保存禁用', () => {
    mountForm()

    typeInto(fieldOf('entry-form-body'), '一段正文')
    expect(issueOf('title', 'empty')?.textContent).toBe(translate(KEY.formErrorTitleRequired))
    expect(saveButton().disabled).toBe(true)
  })
})

describe('条目表单 · 标签录入', () => {
  it('按逗号或空格拆分、去首尾空白并去重后交给保存', () => {
    const onSave = makeSave()
    mountForm({ onSave })
    fillValidText()
    typeInto(fieldOf('entry-form-tags'), '  alpha, beta  gamma，alpha  ')

    expect(saveButton().disabled).toBe(false)
    clickElement(saveButton())

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0]?.[0].tags).toEqual(['alpha', 'beta', 'gamma'])
  })

  it('标签超量被拒：给出上限提示、保存禁用，边界内仍可保存', () => {
    const onSave = makeSave()
    mountForm({ onSave })
    fillValidText()
    const tags = fieldOf('entry-form-tags')

    typeInto(tags, manyTags(PROMPT_TAGS_MAX_COUNT + 1))
    expect(issueOf('tags', 'too-many')?.textContent).toBe(translate(KEY.formErrorTagLimit))
    expect(saveButton().disabled).toBe(true)
    submitForm()
    expect(onSave).not.toHaveBeenCalled()

    typeInto(tags, manyTags(PROMPT_TAGS_MAX_COUNT))
    expect(issueOf('tags', 'too-many')).toBeNull()
    expect(saveButton().disabled).toBe(false)
  })

  it('单个标签超长被拒：给出长度提示、保存禁用，边界长度仍可保存', () => {
    const onSave = makeSave()
    mountForm({ onSave })
    fillValidText()
    const tags = fieldOf('entry-form-tags')

    typeInto(tags, 'x'.repeat(PROMPT_TAG_MAX_LENGTH + 1))
    expect(issueOf('tags', 'tag-too-long')?.textContent).toBe(translate(KEY.formErrorTagLength))
    expect(saveButton().disabled).toBe(true)
    submitForm()
    expect(onSave).not.toHaveBeenCalled()

    typeInto(tags, 'x'.repeat(PROMPT_TAG_MAX_LENGTH))
    expect(issueOf('tags', 'tag-too-long')).toBeNull()
    expect(saveButton().disabled).toBe(false)
  })

  it('空段只被丢弃：不留空标签、不报错，重复项去重', () => {
    const onSave = makeSave()
    mountForm({ onSave })
    fillValidText()
    typeInto(fieldOf('entry-form-tags'), ' a,,   ,a , b ')

    expect(document.querySelectorAll('[data-testid="entry-form-issue"]')).toHaveLength(0)
    expect(saveButton().disabled).toBe(false)
    clickElement(saveButton())

    expect(onSave.mock.calls[0]?.[0].tags).toEqual(['a', 'b'])
  })
})

describe('条目表单 · 表单校验入口复用共享真源', () => {
  it('空标题与空正文各报一条，标签限值字段直接取自共享常量', () => {
    expect(entryFormIssues({ title: '   ', body: '正文' })).toEqual([{ field: 'title', reason: 'empty' }])
    expect(entryFormIssues({ title: '标题', body: '   ' })).toEqual([{ field: 'body', reason: 'empty' }])
    expect(entryFormIssues({ title: '标题', body: '正文', tags: manyTags(PROMPT_TAGS_MAX_COUNT + 1) })).toContainEqual({
      field: 'tags',
      reason: 'too-many',
      limit: PROMPT_TAGS_MAX_COUNT,
    })
    expect(
      entryFormIssues({ title: '标题', body: '正文', tags: 'x'.repeat(PROMPT_TAG_MAX_LENGTH + 1) }),
    ).toContainEqual({ field: 'tags', reason: 'tag-too-long', limit: PROMPT_TAG_MAX_LENGTH })
  })
})

describe('条目表单 · 删除二次确认', () => {
  it('删除先展开二次确认，文案写明不可恢复且不进回收站', () => {
    const onDelete = vi.fn((_entry: PromptEntry) => ({ ok: true as const }))
    mountForm({ entry: makeEntry(), onDelete })

    clickElement(mustByTestId('entry-form-delete'))

    const confirm = mustByTestId('entry-form-delete-confirm')
    expect(confirm.textContent).toBe(translate(KEY.formDeleteConfirm))
    // 两条都必须出现在文案里：不可恢复 + 不进回收站。
    expect(translate(KEY.formDeleteConfirm)).toContain('不可恢复')
    expect(translate(KEY.formDeleteConfirm)).toContain('回收站')
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('确认后调用删除回调一次，回调拿到当前条目', async () => {
    const onDelete = vi.fn((_entry: PromptEntry) => ({ ok: true as const }))
    const entry = makeEntry({ id: 'e9', title: '要删的标题' })
    mountForm({ entry, onDelete })

    clickElement(mustByTestId('entry-form-delete'))
    clickElement(mustByTestId('entry-form-delete-accept'))
    await settle()

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete.mock.calls[0]?.[0].id).toBe('e9')
  })

  it('取消不删除：确认条收起，删除入口回来', () => {
    const onDelete = vi.fn((_entry: PromptEntry) => ({ ok: true as const }))
    mountForm({ entry: makeEntry(), onDelete })

    clickElement(mustByTestId('entry-form-delete'))
    clickElement(mustByTestId('entry-form-delete-cancel'))

    expect(onDelete).not.toHaveBeenCalled()
    expect(byTestId('entry-form-delete-confirm')).toBeNull()
    expect(byTestId('entry-form-delete')).not.toBeNull()
  })

  it('新建态没有删除入口', () => {
    mountForm()
    expect(byTestId('entry-form-delete')).toBeNull()
  })

  it('删除被拒：可读错误键渲染进与保存失败同一提示位，表单留在原地、编辑内容不丢', async () => {
    const onDeleted = vi.fn()
    const entry = makeEntry({ id: 'gone', title: '删不掉的标题' })
    mountForm({
      entry,
      onDelete: () => Promise.resolve({ ok: false, error: { key: KEY.errorStoreWriteFailed } }),
      onDeleted,
    })

    clickElement(mustByTestId('entry-form-delete'))
    clickElement(mustByTestId('entry-form-delete-accept'))
    await settle()

    const error = mustByTestId('entry-form-save-error')
    expect(error.textContent).toBe(translate(KEY.errorStoreWriteFailed))
    expect(onDeleted).not.toHaveBeenCalled()
    expect((mustByTestId('entry-form-title') as HTMLInputElement).value).toBe('删不掉的标题')
  })

  it('删除成功：通知上层收起表单（数据面之外不自己改开合）', async () => {
    const onDeleted = vi.fn()
    mountForm({ entry: makeEntry(), onDelete: () => Promise.resolve({ ok: true }), onDeleted })

    clickElement(mustByTestId('entry-form-delete'))
    clickElement(mustByTestId('entry-form-delete-accept'))
    await settle()

    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(byTestId('entry-form-save-error')).toBeNull()
  })
})

describe('条目表单 · 来源只读', () => {
  it('有角色时展示「采集时间 + 角色」，且来源行里没有任何可编辑控件', () => {
    mountForm({ entry: makeEntry({ source: { role: 'assistant', capturedAt: CAPTURED_AT } }) })

    const source = mustByTestId('entry-form-source')
    const time = translate(KEY.formSourceCapturedAt).replace('{time}', CAPTURED_AT)
    expect(source.textContent).toBe(`${time} · ${translate(KEY.formSourceRoleAssistant)}`)
    expect(source.querySelectorAll('input, textarea, select, [contenteditable]')).toHaveLength(0)

    const editors = [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')]
    expect(editors).toHaveLength(3)
    expect(editors.some((element) => element.value.includes(CAPTURED_AT))).toBe(false)
  })

  it('缺角色时只展示采集时间', () => {
    mountForm({ entry: makeEntry({ source: { capturedAt: CAPTURED_AT } }) })

    const text = mustByTestId('entry-form-source').textContent
    expect(text).toBe(translate(KEY.formSourceCapturedAt).replace('{time}', CAPTURED_AT))
    expect(text).not.toContain(translate(KEY.formSourceRoleUser))
    expect(text).not.toContain(translate(KEY.formSourceRoleAssistant))
  })

  it('新建态不渲染来源行', () => {
    mountForm()
    expect(byTestId('entry-form-source')).toBeNull()
  })
})

describe('条目表单 · 编辑与保存', () => {
  it('编辑态预填标题、正文与标签三个字段', () => {
    mountForm({ entry: makeEntry({ title: '标题甲', body: '正文甲', tags: ['a', 'b'] }) })

    expect(fieldOf('entry-form-title').value).toBe('标题甲')
    expect(fieldOf('entry-form-body').value).toBe('正文甲')
    expect(fieldOf('entry-form-tags').value).toBe('a, b')
  })

  it('保存成功：草稿归一后交给保存回调，落库条目（含 updatedAt）经回调带回上层', async () => {
    const onSave = makeSave()
    const onSaved = vi.fn()
    mountForm({ onSave, onSaved })

    typeInto(fieldOf('entry-form-title'), '  标题乙  ')
    typeInto(fieldOf('entry-form-body'), '  正文乙  ')
    clickElement(saveButton())
    await settle()

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0]?.[0]).toEqual({ title: '标题乙', body: '正文乙', tags: [] })
    // 排序不在表单里：落库条目连同 `updatedAt` 回给上层，由服务层的列表口径排到首位。
    expect(onSaved).toHaveBeenCalledTimes(1)
    expect(onSaved.mock.calls[0]?.[0].updatedAt).toBe(SAVED_AT)
  })

  it('保存失败：就地显示上层返回的字段错误，编辑内容不丢', async () => {
    const onSave = makeSave(() => ({
      ok: false,
      errors: [{ field: 'tags', reason: 'too-many', limit: PROMPT_TAGS_MAX_COUNT }],
    }))
    const onSaved = vi.fn()
    mountForm({ onSave, onSaved })
    fillValidText()

    clickElement(saveButton())
    await settle()

    expect(issueOf('tags', 'too-many')?.textContent).toBe(translate(KEY.formErrorTagLimit))
    expect(onSaved).not.toHaveBeenCalled()
    expect(fieldOf('entry-form-title').value).toBe('标题')
  })
})

describe('条目表单 · 保存进行中', () => {
  it('进行中禁用保存按钮、挡住二次提交，兑现后回传落库条目', async () => {
    let release: (result: EntrySaveResult) => void = () => {}
    const pending = new Promise<EntrySaveResult>((resolve) => {
      release = resolve
    })
    const onSave = vi.fn(() => pending)
    const onSaved = vi.fn()
    mountForm({ onSave, onSaved })
    fillValidText()

    clickElement(saveButton())

    expect(onSave).toHaveBeenCalledTimes(1)
    expect(saveButton().disabled).toBe(true)

    submitForm()
    expect(onSave).toHaveBeenCalledTimes(1)

    await act(async () => {
      release({ ok: true, entry: makeEntry({ updatedAt: SAVED_AT }) })
    })

    expect(onSaved).toHaveBeenCalledTimes(1)
    expect(saveButton().disabled).toBe(false)
  })
})

describe('条目表单 · 保存失败的非字段错误（需求 8.6）', () => {
  it('上层只回可读错误键（写失败 / 网络）时渲染提示，不静默', async () => {
    mountForm({
      onSave: makeSave(() => ({ ok: false, errors: [], error: { key: KEY.errorStoreWriteFailed } })),
    })
    fillValidText()

    clickElement(mustByTestId('entry-form-save'))
    await settle()

    expect(mustByTestId('entry-form-save-error').textContent).toBe(translate(KEY.errorStoreWriteFailed))
    expect((mustByTestId('entry-form-title') as HTMLInputElement).value).toBe('标题')
  })

  it('保存回调抛错时转成可读错误，不出现未处理拒绝', async () => {
    const onSave = vi.fn((_draft: PromptFormDraft) => Promise.reject(new Error('boom')))
    mountForm({ onSave })
    fillValidText()

    clickElement(mustByTestId('entry-form-save'))
    await settle()

    expect(mustByTestId('entry-form-save-error').textContent).toBe(translate(KEY.errorUnknown))
  })
})
