// @vitest-environment jsdom
/**
 * 菜单动作构造器：父项/编辑器子项/顶层复制行、开关组合、可见性与顺序、分隔线、打开与复制执行语义。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ContextMenuAction,
  ContextMenuContribution,
  ContextMenuTargetKind,
  ContextMenusLike,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, fmt, zh } from '../../../../src/client/i18n/index.ts'
import { resetEditorsApiCache } from '../../../../src/client/components/menu/editors-api.ts'
import {
  buildEditorMenuActions,
  type EditorMenuActionDeps,
  type EditorMenuActionOptions,
  type MenuTranslate,
} from '../../../../src/client/components/menu/editor-actions.ts'
import { OPEN_IN_EDITOR_API, type BuiltinEditorStatus, type EditorId } from '../../../../src/shared/protocol.ts'
import type { EditorPreference } from '../../../../src/shared/types/editor-preference.ts'

const clipboard = vi.hoisted(() => ({ mode: 'ok' as 'ok' | 'false' | 'throw', last: '' }))

vi.mock('@deepseek-ai/dsh-client-ui-primitives', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    writeClipboard: async (text: string): Promise<boolean> => {
      clipboard.last = text
      if (clipboard.mode === 'throw') throw new Error('clipboard denied')
      return clipboard.mode === 'ok'
    },
  }
})

const zhText = zh as Record<string, string>
const enText = en as Record<string, string>

/** 与真实字体对齐的翻译座：未知键回显键名，便于定位漏键。 */
function translate(lang: 'zh' | 'en' = 'zh'): MenuTranslate {
  const dict = lang === 'zh' ? zhText : enText
  return (key, params) => fmt(dict[key] ?? key, params ?? {})
}

const DIRECTORY = '/Users/dev/project'

interface InstalledFixture {
  readonly id: string
  readonly default?: boolean
  readonly icon?: string | null
}

function installedOf(entry: string | InstalledFixture): BuiltinEditorStatus {
  const fixture = typeof entry === 'string' ? { id: entry } : entry
  return {
    id: fixture.id as EditorId,
    name: fixture.id,
    resolved: `/usr/local/bin/${fixture.id}`,
    default: fixture.default ?? false,
    icon: fixture.icon ?? null,
  }
}

interface Harness {
  readonly notifications: string[]
  readonly inFlight: Set<string>
  readonly deps: EditorMenuActionDeps
  readonly setDisposed: (next: boolean) => void
}

function makeHarness(overrides: Partial<EditorMenuActionDeps> = {}): Harness {
  const notifications: string[] = []
  const inFlight = new Set<string>()
  let disposed = false
  const contextMenus: ContextMenusLike = {
    register<K extends ContextMenuTargetKind>(_contribution: ContextMenuContribution<K>): () => void {
      return () => {}
    },
    notify(text: string): void {
      notifications.push(text)
    },
  }
  return {
    notifications,
    inFlight,
    setDisposed: (next) => {
      disposed = next
    },
    deps: {
      contextMenus,
      t: translate('zh'),
      inFlight,
      isDisposed: () => disposed,
      ...overrides,
    },
  }
}

interface OptionsInput {
  readonly installed?: readonly (string | InstalledFixture)[]
  readonly preferences?: readonly EditorPreference[]
  readonly openEntry?: boolean
  readonly copyEntry?: boolean
  readonly labelOf?: (entry: BuiltinEditorStatus) => string
  readonly separator?: { readonly parent: boolean; readonly copy: boolean }
}

function optionsOf(input: OptionsInput = {}): EditorMenuActionOptions {
  return {
    installed: (input.installed ?? ['vscode']).map(installedOf),
    preferences: input.preferences ?? [],
    directory: DIRECTORY,
    openEntry: input.openEntry ?? true,
    copyEntry: input.copyEntry ?? true,
    labelOf: input.labelOf ?? ((entry) => entry.id),
    separator: input.separator ?? { parent: false, copy: true },
  }
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

interface FetchStub {
  readonly openEditorCalls: () => number
  readonly openEditorBodies: () => readonly unknown[]
  readonly release: () => void
}

function stubFetch(route: 'ok' | 'hold' | { readonly status: number; readonly code?: string } = 'ok'): FetchStub {
  const gate = deferred<void>()
  let calls = 0
  const bodies: unknown[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL, init?: RequestInit) => {
      const target = String(url)
      if (!target.includes(OPEN_IN_EDITOR_API.openEditor)) throw new Error(`unexpected fetch: ${target}`)
      calls += 1
      bodies.push(JSON.parse(String(init?.body)) as unknown)
      if (route === 'hold') await gate.promise
      if (route !== 'ok' && route !== 'hold') {
        return {
          ok: false,
          status: route.status,
          json: async () => ({ error: { code: route.code } }),
        } as unknown as Response
      }
      return { ok: true, status: 200, json: async () => ({ result: {} }) } as unknown as Response
    }),
  )
  return { openEditorCalls: () => calls, openEditorBodies: () => bodies, release: () => gate.resolve() }
}

function idsOf(actions: readonly ContextMenuAction[]): readonly string[] {
  return actions.map((action) => action.id)
}

function actionById(actions: readonly ContextMenuAction[], id: string): ContextMenuAction {
  const action = actions.find((candidate) => candidate.id === id)
  if (action === undefined) throw new Error(`缺少动作：${id}`)
  return action
}

function build(harness: Harness, options: EditorMenuActionOptions): readonly ContextMenuAction[] {
  return buildEditorMenuActions(harness.deps, options)
}

beforeEach(() => {
  resetEditorsApiCache()
  localStorage.clear()
  clipboard.mode = 'ok'
  clipboard.last = ''
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  resetEditorsApiCache()
  localStorage.clear()
})

describe('菜单动作构造器 · 开关组合', () => {
  it('两个开关都开时先父项后顶层复制行，复制行不进入子菜单', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ installed: ['vscode', 'zed'] }))

    expect(idsOf(actions)).toEqual(['openWith', 'copy-path'])
    const parent = actionById(actions, 'openWith')
    expect(parent.label).toBe('在应用中打开')
    expect(parent.icon).toEqual({ key: 'dsh-open-in-editor.open-with' })
    expect(parent.run).toBeUndefined()
    expect(parent.children?.map((child) => child.id)).toEqual(['editor:vscode', 'editor:zed'])

    const copy = actionById(actions, 'copy-path')
    expect(copy.label).toBe('复制目录')
    expect(copy.icon).toEqual({ key: 'dsh-open-in-editor.copy-path' })
    expect(copy.failureLabel).toBe('复制失败')
    expect(copy.children).toBeUndefined()
  })

  it('打开入口关闭而复制开关开启时只返回复制行', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ openEntry: false, copyEntry: true }))

    expect(idsOf(actions)).toEqual(['copy-path'])
  })

  it('复制开关关闭而打开入口开启时只返回父项且子菜单不含复制行', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ installed: ['vscode'], openEntry: true, copyEntry: false }))

    expect(idsOf(actions)).toEqual(['openWith'])
    expect(actionById(actions, 'openWith').children?.map((child) => child.id)).toEqual(['editor:vscode'])
  })

  it('两个开关都关闭时不产出任何动作', () => {
    const harness = makeHarness()
    expect(build(harness, optionsOf({ openEntry: false, copyEntry: false }))).toEqual([])
  })

  it('已注销时构造器直接返回空数组', () => {
    const harness = makeHarness()
    harness.setDisposed(true)
    expect(build(harness, optionsOf())).toEqual([])
  })
})

describe('菜单动作构造器 · 无可见编辑器与无已装编辑器', () => {
  it('没有已装编辑器时不显示父项但仍显示复制行', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ installed: [], copyEntry: true }))

    expect(idsOf(actions)).toEqual(['copy-path'])
    expect(build(makeHarness(), optionsOf({ installed: [], copyEntry: false }))).toEqual([])
  })

  it('编辑器全部被偏好隐藏时不显示空父项，复制行照常出现', () => {
    const harness = makeHarness()
    const preferences: readonly EditorPreference[] = [
      { id: 'vscode', visible: false },
      { id: 'zed', visible: false },
    ]
    const actions = build(harness, optionsOf({ installed: ['vscode', 'zed'], preferences }))

    expect(idsOf(actions)).toEqual(['copy-path'])
  })

  it('偏好里的未装与名册外 id 被忽略，不影响其余可见编辑器', () => {
    const harness = makeHarness()
    const preferences: readonly EditorPreference[] = [
      { id: 'atom', visible: true },
      { id: 'ghostty', visible: true },
      { id: 'vscode', visible: true },
    ]
    const actions = build(harness, optionsOf({ installed: ['vscode'], preferences }))

    expect(actionById(actions, 'openWith').children?.map((child) => child.id)).toEqual(['editor:vscode'])
  })

  it('可见编辑器按偏好顺序优先、未列项按名册顺序追加', () => {
    const harness = makeHarness()
    const preferences: readonly EditorPreference[] = [
      { id: 'qoder', visible: true },
      { id: 'ghostty', visible: false },
    ]
    const actions = build(harness, optionsOf({ installed: ['qoder', 'ghostty', 'vscode', 'zed'], preferences }))

    expect(actionById(actions, 'openWith').children?.map((child) => child.id)).toEqual([
      'editor:qoder',
      'editor:vscode',
      'editor:zed',
    ])
  })
})

describe('菜单动作构造器 · 三个目标共用同一输出', () => {
  it('标签完全由调用方传入的 labelOf 决定，断言结构与图标不随目标变化', () => {
    const installed = ['vscode', 'terminal']
    const t = translate('zh')
    const sessionActions = build(makeHarness(), optionsOf({ installed, labelOf: (entry) => t(`app.${entry.id}`) }))
    const workspaceActions = build(
      makeHarness(),
      optionsOf({
        installed,
        labelOf: (entry) => fmt(t('open.workspaceIn'), { name: t(`app.${entry.id}`) }),
      }),
    )

    const sessionChildren = actionById(sessionActions, 'openWith').children ?? []
    const workspaceChildren = actionById(workspaceActions, 'openWith').children ?? []
    expect(sessionChildren.map((child) => child.label)).toEqual(['VS Code', '终端'])
    expect(workspaceChildren.map((child) => child.label)).toEqual(['在 VS Code 中打开', '在 终端 中打开'])
    expect(idsOf(sessionActions)).toEqual(idsOf(workspaceActions))
    expect(sessionChildren.map((child) => child.icon)).toEqual(workspaceChildren.map((child) => child.icon))
  })
})

describe('菜单动作构造器 · 分隔线', () => {
  it('工作区口径：父项与复制行各带一次分隔标记，编辑器子项不带', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ separator: { parent: true, copy: true } }))

    expect(actionById(actions, 'openWith').separatorBefore).toBe(true)
    const copy = actionById(actions, 'copy-path')
    expect(copy.separatorBefore).toBe(true)
    for (const child of actionById(actions, 'openWith').children ?? []) {
      expect(child.separatorBefore).toBeUndefined()
    }
  })

  it('会话口径：父项无分隔标记，复制行带分隔标记', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ separator: { parent: false, copy: true } }))

    expect(actionById(actions, 'openWith').separatorBefore).toBeUndefined()
    expect(actionById(actions, 'copy-path').separatorBefore).toBe(true)
  })

  it('父项缺席时首项复制行承接首行分隔标记', () => {
    const harness = makeHarness()
    const actions = build(
      harness,
      optionsOf({ installed: [], openEntry: false, copyEntry: true, separator: { parent: true, copy: false } }),
    )

    expect(idsOf(actions)).toEqual(['copy-path'])
    expect(actions[0]?.separatorBefore).toBe(true)
  })

  it('父项存在时不叠加同一分隔标记，复制行只在自身开启时带标记', () => {
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ separator: { parent: true, copy: false } }))

    expect(actionById(actions, 'openWith').separatorBefore).toBe(true)
    expect(actionById(actions, 'copy-path').separatorBefore).toBeUndefined()
  })

  it('开关关闭导致相邻行缺席时只留一条分隔标记，不产生多余分隔线', () => {
    const harness = makeHarness()
    const onlyCopy = build(harness, optionsOf({ openEntry: false, separator: { parent: true, copy: true } }))
    expect(idsOf(onlyCopy)).toEqual(['copy-path'])
    expect(onlyCopy.filter((action) => action.separatorBefore === true)).toHaveLength(1)

    const onlyParent = build(makeHarness(), optionsOf({ copyEntry: false, separator: { parent: true, copy: true } }))
    expect(idsOf(onlyParent)).toEqual(['openWith'])
    expect(onlyParent.filter((action) => action.separatorBefore === true)).toHaveLength(1)
  })
})

describe('菜单动作构造器 · 打开编辑器动作', () => {
  it('默认态变体与内联图标沿用已装状态', () => {
    const harness = makeHarness()
    const actions = build(
      harness,
      optionsOf({
        installed: [
          { id: 'vscode', default: true, icon: 'data:image/svg+xml;base64,PHN2Zy8+' },
          { id: 'zed', default: false, icon: null },
        ],
      }),
    )

    const children = actionById(actions, 'openWith').children ?? []
    expect(actionById(children, 'editor:vscode').icon).toEqual({
      key: 'dsh-open-in-editor.editor.default.vscode',
      src: 'data:image/svg+xml;base64,PHN2Zy8+',
    })
    expect(actionById(children, 'editor:zed').icon).toEqual({ key: 'dsh-open-in-editor.editor.zed' })
    expect('src' in (actionById(children, 'editor:zed').icon ?? {})).toBe(false)
  })

  it('打开成功时把调用方目录转发给打开路由且无通知', async () => {
    const stub = stubFetch('ok')
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ installed: ['vscode'] }))

    await actionById(actionById(actions, 'openWith').children ?? [], 'editor:vscode').run?.()

    expect(stub.openEditorCalls()).toBe(1)
    expect(stub.openEditorBodies()).toEqual([{ editorId: 'vscode', cwd: DIRECTORY }])
    expect(harness.notifications).toEqual([])
  })

  it('打开失败经 notify 呈现本地化文案且不抛错', async () => {
    stubFetch({ status: 500, code: 'dir-missing' })
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ installed: ['vscode'] }))
    const child = actionById(actionById(actions, 'openWith').children ?? [], 'editor:vscode')

    await expect(child.run?.()).resolves.toBeUndefined()
    expect(harness.notifications).toEqual(['工作区目录不存在'])

    stubFetch({ status: 500, code: 'unknown-code' })
    const enHarness = makeHarness({ t: translate('en') })
    const enChild = actionById(
      actionById(build(enHarness, optionsOf({ installed: ['vscode'] })), 'openWith').children ?? [],
      'editor:vscode',
    )
    await expect(enChild.run?.()).resolves.toBeUndefined()
    expect(enHarness.notifications).toEqual(['Failed to open'])
  })

  it('同一编辑器在飞期间忽略重复点击，完成后释放', async () => {
    const stub = stubFetch('hold')
    const harness = makeHarness()
    const actions = build(harness, optionsOf({ installed: ['vscode'] }))
    const child = actionById(actionById(actions, 'openWith').children ?? [], 'editor:vscode')

    const first = child.run?.()
    const second = child.run?.()
    await expect(second).resolves.toBeUndefined()
    expect(harness.inFlight.has('vscode')).toBe(true)
    expect(stub.openEditorCalls()).toBe(1)

    stub.release()
    await first
    expect(harness.inFlight.has('vscode')).toBe(false)
    await child.run?.()
    expect(stub.openEditorCalls()).toBe(2)
  })

  it('注销后已构造的动作不再打开编辑器', async () => {
    const stub = stubFetch('ok')
    const harness = makeHarness()
    const child = actionById(
      actionById(build(harness, optionsOf({ installed: ['vscode'] })), 'openWith').children ?? [],
      'editor:vscode',
    )
    harness.setDisposed(true)

    await expect(child.run?.()).resolves.toBeUndefined()
    expect(stub.openEditorCalls()).toBe(0)
    expect(harness.notifications).toEqual([])
  })
})

describe('菜单动作构造器 · 复制目录动作', () => {
  it('复制成功把调用方目录写入剪贴板', async () => {
    const harness = makeHarness()
    const copy = actionById(build(harness, optionsOf()), 'copy-path')

    await expect(copy.run?.()).resolves.toBeUndefined()
    expect(clipboard.last).toBe(DIRECTORY)
    expect(harness.notifications).toEqual([])
  })

  it('复制失败按当前语言抛出失败文案，failureLabel 与之一致', async () => {
    clipboard.mode = 'false'
    const zhCopy = actionById(build(makeHarness(), optionsOf()), 'copy-path')
    expect(zhCopy.failureLabel).toBe('复制失败')
    await expect(zhCopy.run?.()).rejects.toThrow('复制失败')

    const enCopy = actionById(build(makeHarness({ t: translate('en') }), optionsOf()), 'copy-path')
    expect(enCopy.failureLabel).toBe('Copy failed')
    await expect(enCopy.run?.()).rejects.toThrow('Copy failed')
  })

  it('注销后不再写剪贴板', async () => {
    const harness = makeHarness()
    const disposedCopy = actionById(build(harness, optionsOf()), 'copy-path')
    harness.setDisposed(true)
    await expect(disposedCopy.run?.()).resolves.toBeUndefined()
    expect(clipboard.last).toBe('')
  })
})
