/**
 * packages/dsh-open-in-editor/tests/client/components/settings/editor-preferences-draft.spec.ts — 表格草稿通道与设置 scope 保存桥。
 *
 * @module dsh-open-in-editor/tests/client/components/settings/editor-preferences-draft
 */
import { describe, expect, it, vi } from 'vitest'
import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  createEditorPreferencesDraftControl,
  type EditorPreferencesDraftControl,
} from '../../../../src/client/components/settings/editor-preferences-draft.ts'
import { wrapSettingsScope } from '../../../../src/client/components/settings/register.ts'
import { EDITOR_PREFERENCES_DRAFT_FIELD } from '../../../../src/client/components/settings/fields.ts'
import type { EditorPreference } from '../../../../src/shared/types/editor-preference.ts'

type FormScope = SettingsFormScope<Record<string, unknown>>
type FormSnapshot = ReturnType<FormScope['getSnapshot']>
type MutateOps = Parameters<FormScope['mutate']>[0]
type FormOp = MutateOps[number]

/** 一次写入的留底：ops 与 revision 都按原样记下，用于判「只发起一次写入」与「同一 revision」。 */
interface RecordedWrite {
  readonly ops: readonly FormOp[]
  readonly revision: number | undefined
}

/** 宿主 scope 替身：`accepted` 决定本次写入的返回值，每次调用都留底，订阅可手动触发。 */
function recordingScope(accepted: boolean): {
  scope: FormScope
  writes: RecordedWrite[]
  emit(): void
} {
  const writes: RecordedWrite[] = []
  const listeners = new Set<() => void>()
  const snapshot: FormSnapshot = {
    status: 'ready',
    value: {},
    base: {},
    user: {},
    writable: true,
    revision: 1,
  }
  const scope: FormScope = {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    mutate: (ops, revision) => {
      writes.push({ ops: [...ops], revision })
      return Promise.resolve(accepted)
    },
  }
  return {
    scope,
    writes,
    emit: () => {
      for (const listener of listeners) listener()
    },
  }
}

/** 已安装软件的一条偏好。 */
const PREFERENCES: readonly EditorPreference[] = [
  { id: 'vscode', visible: false },
  { id: 'cursor', visible: true },
]

/** 卡面 stage 的标记 op：只表达「表格有草稿」，本身不落盘。 */
const markerOp: FormOp = { op: 'set', path: [EDITOR_PREFERENCES_DRAFT_FIELD], value: 1 }

/** 一个普通布尔字段 op。 */
const booleanOp: FormOp = { op: 'set', path: ['showMenuItems'], value: false }

/** 绑定待写入值读取器的草稿控制。 */
function draftControlWith(pending: readonly EditorPreference[] | undefined): EditorPreferencesDraftControl {
  const control = createEditorPreferencesDraftControl()
  control.setPending(() => pending)
  return control
}

/** 写入底层的路径首段，便于断言标记字段未进入底层。 */
function pathHeads(ops: readonly FormOp[]): string[] {
  return ops.map((op) => op.path[0] ?? '')
}

describe('EditorPreferencesDraftControl', () => {
  it('未绑定读取器时 pending() 返回 undefined', () => {
    expect(createEditorPreferencesDraftControl().pending()).toBeUndefined()
  })

  it('绑定后按读取器返回待写入数组；读取器返回 undefined 表示无变更', () => {
    const control = createEditorPreferencesDraftControl()
    control.setPending(() => PREFERENCES)
    expect(control.pending()).toEqual(PREFERENCES)

    control.setPending(() => undefined)
    expect(control.pending()).toBeUndefined()
  })

  it('解绑（传 null）后不再读取旧读取器', () => {
    const control = createEditorPreferencesDraftControl()
    const source = vi.fn(() => PREFERENCES)
    control.setPending(source)
    control.setPending(null)

    expect(control.pending()).toBeUndefined()
    expect(source).not.toHaveBeenCalled()
  })
})

describe('设置 scope 保存桥 · 其余字段', () => {
  it('无标记 op 时原样转发一次，不改写、不读草稿', async () => {
    const { scope, writes } = recordingScope(true)
    const control = createEditorPreferencesDraftControl()
    const source = vi.fn(() => PREFERENCES)
    control.setPending(source)

    const bridged = wrapSettingsScope(scope, control)
    const accepted = await bridged.mutate([booleanOp], 4)

    expect(accepted).toBe(true)
    expect(writes).toHaveLength(1)
    expect(writes[0]?.ops).toEqual([booleanOp])
    expect(writes[0]?.revision).toBe(4)
    expect(source).not.toHaveBeenCalled()
  })

  it('底层拒绝时返回 false，其余字段的写入结果不被改写', async () => {
    const { scope } = recordingScope(false)
    const bridged = wrapSettingsScope(scope, draftControlWith(undefined))

    await expect(bridged.mutate([booleanOp], 2)).resolves.toBe(false)
  })
})

describe('设置 scope 保存桥 · 表格草稿', () => {
  it('标记 op 被过滤，草稿数组与其余字段合并为一次写入（同一 revision）', async () => {
    const { scope, writes } = recordingScope(true)
    const bridged = wrapSettingsScope(scope, draftControlWith(PREFERENCES))

    const accepted = await bridged.mutate([booleanOp, markerOp], 7)

    expect(accepted).toBe(true)
    expect(writes).toHaveLength(1)
    expect(writes[0]?.revision).toBe(7)
    expect(pathHeads(writes[0]?.ops ?? [])).not.toContain(EDITOR_PREFERENCES_DRAFT_FIELD)
    expect(writes[0]?.ops).toEqual([booleanOp, { op: 'set', path: ['editorPreferences'], value: PREFERENCES }])
  })

  it('只有标记 op 且无草稿变更时直接返回 true，不发起写入', async () => {
    const { scope, writes } = recordingScope(true)
    const bridged = wrapSettingsScope(scope, draftControlWith(undefined))

    await expect(bridged.mutate([markerOp], 3)).resolves.toBe(true)
    expect(writes).toHaveLength(0)
  })

  it('有标记 op 但无草稿变更时只写其余字段，不写数组', async () => {
    const { scope, writes } = recordingScope(true)
    const bridged = wrapSettingsScope(scope, draftControlWith(undefined))

    await expect(bridged.mutate([markerOp, booleanOp], 5)).resolves.toBe(true)
    expect(writes).toHaveLength(1)
    expect(writes[0]?.ops).toEqual([booleanOp])
  })

  it('只有标记 op 且有草稿时写入一次数组', async () => {
    const { scope, writes } = recordingScope(true)
    const bridged = wrapSettingsScope(scope, draftControlWith(PREFERENCES))

    await expect(bridged.mutate([markerOp], 6)).resolves.toBe(true)
    expect(writes).toHaveLength(1)
    expect(writes[0]?.ops).toEqual([{ op: 'set', path: ['editorPreferences'], value: PREFERENCES }])
    expect(writes[0]?.revision).toBe(6)
  })

  it('底层拒绝时返回 false，且数组与其余字段都没有第二次写入', async () => {
    const { scope, writes } = recordingScope(false)
    const bridged = wrapSettingsScope(scope, draftControlWith(PREFERENCES))

    await expect(bridged.mutate([booleanOp, markerOp], 9)).resolves.toBe(false)
    expect(writes).toHaveLength(1)
    expect(writes[0]?.ops).toEqual([booleanOp, { op: 'set', path: ['editorPreferences'], value: PREFERENCES }])
  })

  it('订阅与快照面原样透传（包装层不改变读取语义）', () => {
    const { scope, emit } = recordingScope(true)
    const bridged = wrapSettingsScope(scope, draftControlWith(undefined))
    const seen: string[] = []

    expect(bridged.getSnapshot()).toBe(scope.getSnapshot())
    const dispose = bridged.subscribe(() => seen.push('changed'))
    emit()
    expect(seen).toEqual(['changed'])

    dispose()
    emit()
    expect(seen).toEqual(['changed'])
  })
})
