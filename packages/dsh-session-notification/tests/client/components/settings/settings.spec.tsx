/** 本包配置卡（按包配置槽 `plugins.bundle.config`，草稿 + 单个保存）：环境 jsdom + @testing-library/react，断言走 role / getByLabelText（禁按 CSS class 定位）。 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createElement, type ComponentType } from 'react'
import pkg from '../../../../package.json'
import type {
  SettingsFormScope,
  SettingsFormScopeSnapshot,
  SettingsFormPathOp,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { PLUGINS_BUNDLE_CONFIG_SLOT, SHELL_KEY, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, NS, en, zh } from '../../../../src/client/i18n/index.ts'
import { apply } from '../../../../src/client/index.ts'
import { CONFIG_FIELDS } from '../../../../src/client/components/settings/settings-card.tsx'
import { CONFIG_DEFAULTS } from '../../../../src/shared/config.ts'
import type { ConfigValues } from '../../../../src/shared/types/index.ts'
import type { EventKind } from '../../../../src/shared/sound.ts'
import { createFakeIndexedDB } from '../../../stubs/fake-indexeddb.ts'

const soundsMock = vi.hoisted(() => ({
  previewKindSound: vi.fn(),
  playKindSound: vi.fn(),
  setMasterVolume: vi.fn(),
  setActiveLocale: vi.fn(),
}))

/** engine 替身：装配用例只走槽注册路径（引擎语义在 engine.spec.ts）。 */
const engineMock = vi.hoisted(() => ({ startEngine: vi.fn(() => () => {}) }))

/** 可控制的上传替身观测面（测试按需把 `putCustomAudio` 挂起为 deferred，默认仍走真实实现）。 */
const audioMock = vi.hoisted(() => ({
  pending: null as null | { promise: Promise<void>; resolve: () => void; reject: (reason?: unknown) => void },
  calls: 0,
}))

vi.mock('../../../../src/client/behaviors/sounds.ts', () => soundsMock)
vi.mock('../../../../src/client/behaviors/engine.ts', () => engineMock)
vi.mock('../../../../src/client/behaviors/custom-audio.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../../src/client/behaviors/custom-audio.ts')>()
  return {
    ...actual,
    putCustomAudio: (
      kind: Parameters<typeof actual.putCustomAudio>[0],
      file: Parameters<typeof actual.putCustomAudio>[1],
    ): Promise<void> => {
      audioMock.calls += 1
      return audioMock.pending !== null ? audioMock.pending.promise : actual.putCustomAudio(kind, file)
    },
  }
})

/** 查表翻译替身（真实 zh 字典 + 通用层垫底）。 */
const TEXT: Readonly<Record<string, string>> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => TEXT[key] ?? key

/** 三类事件（`eventKinds` 的测试镜像，顺序与卡内一致）。 */
const EVENT_KINDS: readonly EventKind[] = ['completed', 'question', 'approval']

interface ScopeStub extends SettingsFormScope<ConfigValues> {
  readonly mutateCalls: Array<readonly SettingsFormPathOp[]>
  push(next: ConfigValues): void
}

/** 快照的两层来源（`base` = 组合层，`user` = 覆盖层；按原始嵌套形态给，投影期摊平）。 */
interface ScopeLayers {
  /** `user` 层：覆盖位与清除计划（`stored(field)`）的判据。 */
  readonly user?: Record<string, unknown>
  /** `base` 层：复位回到的就是它的格式化文本（缺省 = `CONFIG_DEFAULTS`）。 */
  readonly base?: Record<string, unknown>
}

/** 最小可驱动 scope（宿主 `SettingsFormModel` 的读面 + `mutate` 写面）。 */
function makeScope(
  initial: ConfigValues = structuredClone(CONFIG_DEFAULTS),
  writable = true,
  layers: ScopeLayers = {},
): ScopeStub {
  let state: ConfigValues = structuredClone(initial)
  let revision = 1
  const listeners = new Set<() => void>()
  const mutateCalls: Array<readonly SettingsFormPathOp[]> = []

  const base = layers.base ?? structuredClone(CONFIG_DEFAULTS)
  const build = (): SettingsFormScopeSnapshot<ConfigValues> => ({
    status: 'ready',
    value: state,
    base,
    user: layers.user,
    writable,
    revision,
  })

  const applyOps = (ops: readonly SettingsFormPathOp[]): void => {
    const next: Record<string, unknown> = { ...state }
    for (const op of ops) {
      const [head, leaf] = op.path as [string, string | undefined]
      if (head === undefined) continue
      if (leaf === undefined) {
        if (op.op === 'unset') delete next[head]
        else next[head] = op.value
        continue
      }
      const prev = next[head]
      const row: Record<string, unknown> =
        typeof prev === 'object' && prev !== null ? { ...(prev as Record<string, unknown>) } : {}
      if (op.op === 'unset') delete row[leaf]
      else row[leaf] = op.value
      next[head] = row
    }
    state = next as unknown as ConfigValues
    revision += 1
  }

  return {
    mutateCalls,
    getSnapshot: () => build(),
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async mutate(ops) {
      mutateCalls.push(ops)
      applyOps(ops)
      for (const listener of [...listeners]) listener()
      return true
    },
    push(next) {
      state = structuredClone(next)
      revision += 1
      for (const listener of [...listeners]) listener()
    },
  }
}

/** 注册项（apply() 捕获的 `slots.register` 入参；keyed 槽形态 key = 包名）。 */
interface Registered {
  options: { name: string; key?: string; locale?: string; order?: unknown }
  component: ComponentType<{ view?: 'summary' | 'page'; t?: (key: string) => string }>
}

/** 走真实装配路径：`apply(ctx)` → `registerBundleConfigPage`，返回按包配置槽那一条注册。 */
function applyAndCapture(scope: SettingsFormScope<ConfigValues>): Registered {
  const registrations: Registered[] = []
  const ctx = {
    effect: (fn: () => unknown): (() => void) => {
      const disposer = fn()
      return typeof disposer === 'function' ? (disposer as () => void) : () => {}
    },
    locale: { register: () => () => {}, getLocale: () => ({ active: 'zh' }), subscribe: () => () => {} },
    slots: {
      inject: (_slot: string, callback?: () => unknown): (() => void) => {
        const disposer = callback?.()
        return typeof disposer === 'function' ? (disposer as () => void) : () => {}
      },
      register: (options: Registered['options'], component: Registered['component']): (() => void) => {
        registrations.push({ options, component })
        return () => {}
      },
    },
    configForms: { get: () => scope },
    sessions: { list: { getSnapshot: () => ({ ids: [], byId: {} }), subscribe: () => () => {} } },
    uiSession: { sessionStatus: { getSnapshot: () => new Map(), subscribe: () => () => {} } },
  }
  apply(ctx as unknown as Parameters<typeof apply>[0])
  const pages = registrations.filter((entry) => entry.options.name === PLUGINS_BUNDLE_CONFIG_SLOT)
  expect(pages).toHaveLength(1)
  return pages[0]!
}

function renderRegistered(registered: Registered, view: 'page' | 'summary' = 'page'): void {
  const Component = registered.component
  render(createElement(Component, { view, t }))
}

const volumeInput = (): HTMLInputElement => screen.getByLabelText(zh[KEY.volume]) as HTMLInputElement

/** 音量滑块旁的当前读数（值 + 单位）。 */
const volumeReading = (): string => document.querySelector('[data-settings-slider-value]')?.textContent ?? ''

const MODULE_CSS = readFileSync(
  resolve(process.cwd(), 'src/client/components/settings/settings-card.module.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

function declarationsOf(className: string): string {
  const match = new RegExp(`\\.${className}\\s*\\{([^}]*)\\}`).exec(MODULE_CSS)
  if (match === null) throw new Error(`module 里没有 .${className} 规则`)
  return match[1]!
}

const KIND_LABELS: Record<EventKind, string> = {
  completed: zh[KEY.completed],
  question: zh[KEY.question],
  approval: zh[KEY.approval],
}

const groupOf = (kind: EventKind): HTMLElement => screen.getByRole('group', { name: KIND_LABELS[kind] })
const switchOf = (kind: EventKind): HTMLElement => within(groupOf(kind)).getByRole('switch')
const uploadButtonOf = (kind: EventKind): HTMLButtonElement =>
  within(groupOf(kind)).getByRole('button', { name: zh[KEY.upload] }) as HTMLButtonElement
const fileInputOf = (kind: EventKind): HTMLElement => within(groupOf(kind)).getByLabelText(zh[KEY.upload])

/** 字段行（共享字段行的行根标记，生产 DOM 与替身都带）。 */
const fieldRows = (): HTMLElement[] => [
  ...(document.querySelectorAll('[data-settings-field-row]') as NodeListOf<HTMLElement>),
]

const resetButtons = (): HTMLButtonElement[] => [
  ...(document.querySelectorAll('[data-settings-reset]') as NodeListOf<HTMLButtonElement>),
]

const resetOf = (kind: EventKind): HTMLButtonElement =>
  within(groupOf(kind)).getByRole('button', { name: '恢复默认' }) as HTMLButtonElement

/** 复位按钮的宿主文案（逐字为「恢复默认」）。 */
const RESET_TEXT = '恢复默认'

function audioFile(name = 'alarm.mp3', type = 'audio/mpeg', bytes = 64): File {
  return new File([new Uint8Array(bytes)], name, { type })
}

/** 把下一次 `putCustomAudio` 挂起成可控 Promise，供上传中态断言；返回 resolve / reject。 */
function deferredPut(): { promise: Promise<void>; resolve: () => void; reject: (reason?: unknown) => void } {
  let resolve!: () => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  const pending = { promise, resolve, reject }
  audioMock.pending = pending
  return pending
}

/** 排空 IDB 替身的微任务队列（挂载期的标记读取先全部落定再触发上传）。 */
async function flushIdb(): Promise<void> {
  await act(async () => {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0)
    })
  })
}

let fake: ReturnType<typeof createFakeIndexedDB>

beforeEach(() => {
  vi.clearAllMocks()
  audioMock.pending = null
  audioMock.calls = 0
  fake = createFakeIndexedDB()
  vi.stubGlobal('indexedDB', fake.indexedDB)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('· 按包配置槽注册', () => {
  it('槽 key 逐字等于 package.json 的 name，注册项不带排序字段', () => {
    const registered = applyAndCapture(makeScope())
    expect(registered.options.name).toBe(PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(registered.options.key).toBe(pkg.name)
    expect(registered.options.order).toBeUndefined()
    expect(registered.options.locale).toBe(NS)
  })

  it('页面框架文案走包字典：en 下底部保存键显示 Save（不落共享包的中文兜底）', () => {
    const registered = applyAndCapture(makeScope())
    const enT = (key: string): string => (en as Record<string, string>)[key] ?? key

    render(createElement(registered.component, { view: 'page', t: enT }))

    // 期望值写死字面量 `Save`（不从包字典取值，避免输入与期望同源）：页面用共享包默认值或 en 被改成中文都会红。
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy()
  })
})

describe('· 音量字段（共享滑块 + 草稿）', () => {
  it('默认渲染 — 音量是范围滑块（min=0 / max=100），读数带百分号，恢复默认存在，无说明句与独立试听行', () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    const slider = volumeInput()
    expect(slider.getAttribute('type')).toBe('range')
    expect(slider.min).toBe('0')
    expect(slider.max).toBe('100')
    expect(slider.value).toBe('80')
    expect(volumeReading()).toBe('80%')
    expect(within(fieldRows()[0]!).getByRole('button', { name: RESET_TEXT })).toBeTruthy()
    expect(screen.queryByText('0 – 100。')).toBeNull()
    expect(screen.queryByText('0 – 100.')).toBeNull()
    for (const hint of document.querySelectorAll('[data-settings-field-hint]')) {
      expect(hint.textContent?.trim()).toBe('')
    }
    const previews = screen.getAllByRole('button', { name: zh[KEY.preview] })
    expect(previews).toHaveLength(3)
    for (const button of previews) expect(button.closest('[role="group"]')).not.toBeNull()
    expect(scope.mutateCalls).toHaveLength(0)
  })

  it('拖动只改草稿读数 — 不调 mutate，保存后才写一条 `volume`', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    fireEvent.change(volumeInput(), { target: { value: '40' } })
    expect(volumeInput().value).toBe('40')
    expect(volumeReading()).toBe('40%')
    expect(scope.mutateCalls).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'set', path: ['volume'], value: 40 }])
    expect(scope.getSnapshot().value?.volume).toBe(40)
    expect(volumeReading()).toBe('40%')
  })

  it('边界值 0 / 100 可落草稿并保存，读数随动', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    const cases = [
      ['0', 0],
      ['100', 100],
    ] as const
    for (const [index, [text, value]] of cases.entries()) {
      fireEvent.change(volumeInput(), { target: { value: text } })
      expect(volumeReading()).toBe(`${value}%`)
      expect(scope.mutateCalls).toHaveLength(index)
      fireEvent.click(screen.getByRole('button', { name: '保存' }))
      await waitFor(() => expect(scope.mutateCalls).toHaveLength(index + 1))
      expect(scope.mutateCalls[index]).toEqual([{ op: 'set', path: ['volume'], value }])
      expect(scope.getSnapshot().value?.volume).toBe(value)
    }
  })

  it('摘要视图只渲染一行摘要，不渲染卡与保存行', () => {
    renderRegistered(applyAndCapture(makeScope()), 'summary')
    expect(screen.queryByRole('button', { name: '保存' })).toBeNull()
    expect(screen.queryByLabelText(zh[KEY.volume])).toBeNull()
  })
})

describe('· 事件行与字段区操作位（任务 2.9）', () => {
  it('三行事件各成一个 group，开关按已保存取值显示（默认夹具全开）；试听 / 上传仍在字段区', () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    expect(screen.getAllByRole('group')).toHaveLength(3)
    expect(screen.getAllByRole('switch')).toHaveLength(3)
    for (const kind of EVENT_KINDS) {
      expect(switchOf(kind).getAttribute('aria-checked')).toBe('true')
      const previewButton = within(groupOf(kind)).getByRole('button', { name: zh[KEY.preview] })
      expect(previewButton).toBeTruthy()
      expect(fileInputOf(kind)).toBeTruthy()
      expect(uploadButtonOf(kind)).toBeTruthy()
      expect(groupOf(kind).querySelector('[aria-haspopup]')).toBeNull()
    }
    expect(scope.mutateCalls).toHaveLength(0)
  })

  it('已保存叶值偏离默认时照实显示 — completed=false 的开关为关，其余两行仍为开，复位可点', () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), completed: { enabled: false } })
    renderRegistered(applyAndCapture(scope))
    // 夹具 B：已保存叶值本身是 false（不是默认值）——恒显示默认值的实现会把它渲染成「开」。
    expect(switchOf('completed').getAttribute('aria-checked')).toBe('false')
    expect(switchOf('question').getAttribute('aria-checked')).toBe('true')
    expect(switchOf('approval').getAttribute('aria-checked')).toBe('true')
    expect(resetOf('completed').disabled).toBe(false)
    expect(resetOf('question').disabled).toBe(true)
    expect(resetOf('approval').disabled).toBe(true)
    expect(scope.mutateCalls).toHaveLength(0)
  })

  it('开关可拨动且只进草稿 — 点击不写配置，开关就地显示草稿态', () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(switchOf('completed'))
    expect(switchOf('completed').getAttribute('aria-checked')).toBe('false')
    expect(scope.mutateCalls).toHaveLength(0)
    fireEvent.click(switchOf('completed'))
    expect(switchOf('completed').getAttribute('aria-checked')).toBe('true')
    expect(scope.mutateCalls).toHaveLength(0)
  })

  it('试听唯一入口 previewKindSound(kind, { volume }) —— 只传音量', () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), volume: 30 })
    renderRegistered(applyAndCapture(scope))
    for (const kind of EVENT_KINDS) {
      fireEvent.click(within(groupOf(kind)).getByRole('button', { name: zh[KEY.preview] }))
    }
    expect(soundsMock.previewKindSound).toHaveBeenCalledWith('completed', { volume: 30 })
    expect(soundsMock.previewKindSound).toHaveBeenCalledWith('question', { volume: 30 })
    expect(soundsMock.previewKindSound).toHaveBeenCalledWith('approval', { volume: 30 })
  })

  it('改音量未保存时三条事件行试听都按草稿音量发声（不读已保存值）', () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), volume: 30 })
    renderRegistered(applyAndCapture(scope))
    fireEvent.change(volumeInput(), { target: { value: '45' } })
    for (const kind of EVENT_KINDS) {
      fireEvent.click(within(groupOf(kind)).getByRole('button', { name: zh[KEY.preview] }))
    }
    expect(soundsMock.previewKindSound).toHaveBeenCalledWith('completed', { volume: 45 })
    expect(soundsMock.previewKindSound).toHaveBeenCalledWith('question', { volume: 45 })
    expect(soundsMock.previewKindSound).toHaveBeenCalledWith('approval', { volume: 45 })
  })

  it('事件行动作同一行行首：试听与上传共用父节点，试听在前、上传紧随其后', () => {
    renderRegistered(applyAndCapture(makeScope()))
    for (const kind of EVENT_KINDS) {
      const group = groupOf(kind)
      const previewButton = within(group).getByRole('button', { name: zh[KEY.preview] })
      const uploadButton = uploadButtonOf(kind)
      expect(previewButton.parentElement).toBe(uploadButton.parentElement)
      expect(previewButton.parentElement?.firstElementChild).toBe(previewButton)
      expect(previewButton.nextElementSibling).toBe(uploadButton)
    }
  })

  it('三事件行保持开关加「试听」「上传」同排、不补说明句；全页不渲染音量说明', () => {
    renderRegistered(applyAndCapture(makeScope()))
    for (const kind of EVENT_KINDS) {
      const group = groupOf(kind)
      expect(within(group).getByRole('switch')).toBeTruthy()
      const previewButton = within(group).getByRole('button', { name: zh[KEY.preview] })
      const uploadButton = uploadButtonOf(kind)
      expect(previewButton.parentElement).toBe(uploadButton.parentElement)
      for (const hint of group.querySelectorAll('[data-settings-field-hint]')) {
        expect(hint.textContent?.trim()).toBe('')
      }
      expect(within(group).queryByText(/0\s*[–-]\s*100/)).toBeNull()
    }
    expect(screen.queryByText('0 – 100。')).toBeNull()
  })

  it('事件行动作组左对齐且为无边框文字按钮（不靠右、不描边）', () => {
    const groupRule = declarationsOf('subactions')
    expect(groupRule).toMatch(/display:\s*flex/)
    expect(groupRule).not.toMatch(/justify-content:\s*(flex-end|end|right)/)
    const buttonRule = declarationsOf('subaction')
    expect(buttonRule).toMatch(/border:\s*0/)
    expect(buttonRule).toMatch(/background:\s*none/)
    expect(buttonRule).toMatch(/padding:\s*0/)
  })

  it('一步式上传 — 一次 change 即写库；同行出现 已上传 + 清除 + 上传', async () => {
    renderRegistered(applyAndCapture(makeScope()))
    await flushIdb()
    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('alarm.mp3')] } })
    await waitFor(() => expect(Object.keys(fake.snapshot() as object)).toEqual(['completed']))
    expect(await within(groupOf('completed')).findByText(zh[KEY.uploaded])).toBeTruthy()
    fireEvent.click(within(groupOf('completed')).getByRole('button', { name: zh[KEY.clear] }))
    await waitFor(() => expect(fake.snapshot()).toEqual({}))
    expect(within(groupOf('completed')).queryByText(zh[KEY.uploaded])).toBeNull()
  })

  it('上传超大 / 非音频 → 行内 role=status 报错、不落库、不抛未捕获', async () => {
    renderRegistered(applyAndCapture(makeScope()))
    await flushIdb()
    fireEvent.change(fileInputOf('question'), {
      target: { files: [audioFile('big.mp3', 'audio/mpeg', 2 * 1024 * 1024 + 1)] },
    })
    expect(await within(groupOf('question')).findByText(zh[KEY.uploadTooLarge])).toBeTruthy()
    fireEvent.change(fileInputOf('approval'), { target: { files: [audioFile('x.wav', 'audio/wav')] } })
    await waitFor(() =>
      expect(within(groupOf('approval')).getByText(new RegExp(zh[KEY.invalidAudio], 'u'))).toBeTruthy(),
    )
    expect(fake.snapshot()).toEqual({})
  })
})

describe('· 顶层分组分隔线（SC-3）', () => {
  /** 顶层分组分隔线规则：选择器本身参与断言——必须由卡内已作用域的 `.rows` 类收窄到顶层子块；属性选择器在 CSS Modules 下原样输出、会成为全局规则，外溢到其它卡的同名节点。 */
  const dividerDeclarations = (): string => {
    const match = /\.rows\s*>\s*\*\s*\+\s*\*\s*\{([^}]*)\}/s.exec(MODULE_CSS)
    if (match === null) throw new Error('缺少作用域化的顶层分组分隔线规则')
    return match[1]!
  }

  /** 卡根容器：音量行与三个事件分组同属一层，分组边界就是这一层的相邻关系。 */
  const cardRoot = (): HTMLElement => fieldRows()[0]!.parentElement!

  it('四组边界共三条线：音量行之后的三组各占一个顶层节点，组序为完成 / 提问 / 授权，分组不嵌套', () => {
    renderRegistered(applyAndCapture(makeScope()))
    const root = cardRoot()
    const groups = screen.getAllByRole('group')
    expect(root.children).toHaveLength(4)
    expect(root.children[0]).toBe(fieldRows()[0])
    expect([...root.children].slice(1)).toEqual(groups)
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(
      EVENT_KINDS.map((kind) => KIND_LABELS[kind]),
    )
    for (const group of groups) expect(within(group).queryAllByRole('group')).toHaveLength(0)
  })

  it('分隔线只挂在顶层后续子块的顶边：首组的前一项是音量行，后两组各以前一组为前项，末组之后无节点', () => {
    renderRegistered(applyAndCapture(makeScope()))
    const groups = screen.getAllByRole('group')
    expect(groups[0]!.previousElementSibling).toBe(fieldRows()[0])
    expect(groups[1]!.previousElementSibling).toBe(groups[0])
    expect(groups[2]!.previousElementSibling).toBe(groups[1])
    expect(groups[2]!.nextElementSibling).toBeNull()
  })

  it('组内无线：试听 / 上传与字段同组，组内只有一条字段行、一个动作组与一个状态行', () => {
    renderRegistered(applyAndCapture(makeScope()))
    for (const kind of EVENT_KINDS) {
      const group = groupOf(kind)
      expect(group.querySelectorAll('[data-settings-field-row]')).toHaveLength(1)
      expect(group.querySelectorAll('[role="status"]')).toHaveLength(1)
      // 上传按钮与试听同在一个动作组里，动作组落在该事件分组内（组内不加线）。
      expect(uploadButtonOf(kind).closest('[role="group"]')).toBe(group)
    }
    // 样式面同样不留组内边线：整份模块只有顶层那一条 border-top。
    expect(MODULE_CSS.match(/border-top/g) ?? []).toHaveLength(1)
    expect(MODULE_CSS).not.toMatch(/border-(bottom|left|right):/)
  })

  it('分隔线取共享层既有线宽与边界色（0.5px + --dsw-alias-border-l2），规则自身不带单向间距', () => {
    const declarations = dividerDeclarations()
    expect(declarations).toMatch(/border-top:\s*0\.5px\s+solid\s+var\(--dsw-alias-border-l2\)/)
    expect(declarations).not.toMatch(/margin|padding/)
    expect(MODULE_CSS).not.toMatch(/\[\s*data-/)
  })

  it('线两侧等距：组自身不留纵向内衬，组尾尾缝补齐空状态行让两侧同为行首内衬值', () => {
    expect(declarationsOf('eventGroup')).not.toMatch(/margin/)
    expect(declarationsOf('eventGroup')).not.toMatch(/padding:\s*[1-9]/)
    const actions = declarationsOf('fieldActions')
    expect(actions).toMatch(/gap:\s*6px/)
    expect(actions).toMatch(/padding-bottom:\s*6px/)
    expect(MODULE_CSS).not.toMatch(/margin-bottom/)
  })
})

describe('· 上传中态（SC-3 加载中）', () => {
  const previewButtonOf = (kind: EventKind): HTMLButtonElement =>
    within(groupOf(kind)).getByRole('button', { name: zh[KEY.preview] }) as HTMLButtonElement

  it('上传进行中 — 该行试听与上传禁用、上传按钮显示「上传中…」；其它行、开关与恢复默认不受影响；重复触发不并发写库', async () => {
    renderRegistered(applyAndCapture(makeScope()))
    await flushIdb()
    fireEvent.click(switchOf('completed'))
    expect(resetOf('completed').disabled).toBe(false)
    deferredPut()
    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('alarm.mp3')] } })

    const uploading = (await within(groupOf('completed')).findByRole('button', {
      name: '上传中…',
    })) as HTMLButtonElement
    expect(uploading.disabled).toBe(true)
    expect(previewButtonOf('completed').disabled).toBe(true)
    expect(audioMock.calls).toBe(1)
    expect((switchOf('completed') as HTMLButtonElement).disabled).toBe(false)
    expect(resetOf('completed').disabled).toBe(false)

    for (const kind of ['question', 'approval'] as const) {
      expect(previewButtonOf(kind).disabled).toBe(false)
      expect(uploadButtonOf(kind).disabled).toBe(false)
      expect(uploadButtonOf(kind).textContent).toBe(zh[KEY.upload])
    }

    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('second.mp3')] } })
    expect(audioMock.calls).toBe(1)
  })

  it('上传成功 — 恢复「上传」文案、试听可点、出现已上传标记', async () => {
    renderRegistered(applyAndCapture(makeScope()))
    await flushIdb()
    const pending = deferredPut()
    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('alarm.mp3')] } })
    await within(groupOf('completed')).findByRole('button', { name: '上传中…' })

    await act(async () => {
      pending.resolve()
    })

    await waitFor(() => expect(within(groupOf('completed')).getByText(zh[KEY.uploaded])).toBeTruthy())
    const uploadButton = uploadButtonOf('completed')
    expect(uploadButton.textContent).toBe(zh[KEY.upload])
    expect(uploadButton.disabled).toBe(false)
    expect(previewButtonOf('completed').disabled).toBe(false)
    expect(within(groupOf('completed')).queryByRole('button', { name: '上传中…' })).toBeNull()
    expect(audioMock.calls).toBe(1)
  })

  it('上传失败 — 恢复「上传」文案与可点、行内显示错误、上传中态清除', async () => {
    renderRegistered(applyAndCapture(makeScope()))
    await flushIdb()
    const pending = deferredPut()
    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('alarm.mp3')] } })
    await within(groupOf('completed')).findByRole('button', { name: '上传中…' })

    await act(async () => {
      pending.reject(new Error('disk broken'))
    })
    const group = groupOf('completed')
    await waitFor(() => expect(within(group).getByRole('status').textContent).toContain('disk broken'))
    expect(within(group).getByRole('status').textContent).toContain('上传失败')
    const uploadButton = uploadButtonOf('completed')
    expect(uploadButton.textContent).toBe(zh[KEY.upload])
    expect(uploadButton.disabled).toBe(false)
    expect(previewButtonOf('completed').disabled).toBe(false)
    expect(within(group).queryByRole('button', { name: '上传中…' })).toBeNull()
  })

  it('校验失败（超大 / 非 mp3）不进入上传中态，按钮仍可用', async () => {
    renderRegistered(applyAndCapture(makeScope()))
    await flushIdb()
    fireEvent.change(fileInputOf('question'), {
      target: { files: [audioFile('big.mp3', 'audio/mpeg', 2 * 1024 * 1024 + 1)] },
    })
    await waitFor(() =>
      expect(within(groupOf('question')).getByRole('status').textContent).toContain(zh[KEY.uploadTooLarge]),
    )
    expect(within(groupOf('question')).queryByRole('button', { name: '上传中…' })).toBeNull()
    expect(uploadButtonOf('question').disabled).toBe(false)
    expect(previewButtonOf('question').disabled).toBe(false)
    fireEvent.change(fileInputOf('approval'), { target: { files: [audioFile('x.wav', 'audio/wav')] } })
    await waitFor(() =>
      expect(within(groupOf('approval')).getByRole('status').textContent).toContain(zh[KEY.invalidAudio]),
    )
    expect(within(groupOf('approval')).queryByRole('button', { name: '上传中…' })).toBeNull()
    expect(uploadButtonOf('approval').disabled).toBe(false)
    expect(previewButtonOf('approval').disabled).toBe(false)
    expect(audioMock.calls).toBe(0)
  })

  it('上传中态文案键 zh「上传中…」/ en「Uploading…」，字典键集锁步', () => {
    expect(KEY.uploading).toBe('uploading')
    expect(zh[KEY.uploading]).toBe('上传中…')
    expect(en[KEY.uploading]).toBe('Uploading…')
  })
})

describe('· 字段行与常驻复位（需求 4.1–4.4，任务 2.9）', () => {
  it('每个配置项都成为字段行：字段行数与复位按钮数相等（4 = 4），三行事件各一枚「恢复默认」', () => {
    renderRegistered(applyAndCapture(makeScope()))
    expect(fieldRows()).toHaveLength(4)
    expect(resetButtons()).toHaveLength(4)
    for (const button of resetButtons()) expect(button.textContent).toBe(RESET_TEXT)
    for (const kind of EVENT_KINDS) expect(resetOf(kind)).toBeTruthy()
  })

  it('默认态复位禁用；偏离态可点', () => {
    renderRegistered(applyAndCapture(makeScope()))
    for (const button of resetButtons()) expect(button.disabled).toBe(true)

    fireEvent.change(volumeInput(), { target: { value: '40' } })
    fireEvent.click(switchOf('completed'))

    expect(resetButtons()[0]!.disabled).toBe(false)
    expect(resetOf('completed').disabled).toBe(false)
    expect(resetOf('question').disabled).toBe(true)
    expect(resetOf('approval').disabled).toBe(true)
  })

  it('点复位只改草稿：不写配置，控件回到默认态', () => {
    // `user` 层有该字段（真机夹具的常态）：复位若被改成「立即保存」，这里会真的写出 unset。
    const scope = makeScope(structuredClone(CONFIG_DEFAULTS), true, { user: { question: { enabled: true } } })
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(switchOf('question'))
    expect(switchOf('question').getAttribute('aria-checked')).toBe('false')

    fireEvent.click(resetOf('question'))
    expect(scope.mutateCalls).toHaveLength(0)
    expect(switchOf('question').getAttribute('aria-checked')).toBe('true')
    expect(resetOf('question').disabled).toBe(true)
  })

  it('音量行复位只改草稿：不写配置，滑块与读数回默认值、复位按钮复灰', () => {
    const scope = makeScope(structuredClone(CONFIG_DEFAULTS), true, { user: { volume: CONFIG_DEFAULTS.volume } })
    renderRegistered(applyAndCapture(scope))
    fireEvent.change(volumeInput(), { target: { value: '40' } })
    expect(volumeInput().value).toBe('40')
    expect(volumeReading()).toBe('40%')
    expect(resetButtons()[0]!.disabled).toBe(false)

    fireEvent.click(resetButtons()[0]!)
    expect(scope.mutateCalls).toHaveLength(0)
    expect(volumeInput().value).toBe('80')
    expect(volumeReading()).toBe('80%')
    expect(resetButtons()[0]!.disabled).toBe(true)
  })

  it('复位后保存只写该行的深路径 unset', async () => {
    const scope = makeScope(structuredClone(CONFIG_DEFAULTS), true, { user: { approval: { enabled: true } } })
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(switchOf('approval'))
    fireEvent.click(resetOf('approval'))
    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'unset', path: ['approval', 'enabled'] }])
  })

  it('开关的保存一次落地深路径 `completed.enabled`，兄弟键不被改写', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(switchOf('completed'))
    expect(scope.mutateCalls).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'set', path: ['completed', 'enabled'], value: false }])

    const saved = scope.getSnapshot().value as unknown as ConfigValues
    expect(saved.completed.enabled).toBe(false)
    expect(saved.question.enabled).toBe(true)
    expect(saved.approval.enabled).toBe(true)
    expect(switchOf('completed').getAttribute('aria-checked')).toBe('false')
  })

  it('字段规格按嵌套 path 登记，文字面只带字典键（zh / en 两侧齐备）', () => {
    const volumeSpec = CONFIG_FIELDS[0]!
    expect(volumeSpec).toMatchObject({
      kind: 'slider',
      field: 'volume',
      labelKey: 'volume',
      defaultValue: 80,
      min: 0,
      max: 100,
      unit: '%',
    })
    expect(volumeSpec).not.toHaveProperty('hintKey')
    const eventSpecs = CONFIG_FIELDS.filter((spec) => spec.field !== 'volume')
    expect(
      eventSpecs.map((spec) => ({
        field: spec.field,
        path: (spec as { readonly path?: readonly string[] }).path,
        kind: spec.kind,
      })),
    ).toEqual([
      { field: 'completed', path: ['completed', 'enabled'], kind: 'boolean' },
      { field: 'question', path: ['question', 'enabled'], kind: 'boolean' },
      { field: 'approval', path: ['approval', 'enabled'], kind: 'boolean' },
    ])
    for (const spec of CONFIG_FIELDS) {
      expect(zh).toHaveProperty(spec.labelKey)
      expect(en).toHaveProperty(spec.labelKey)
      if (spec.hintKey !== undefined) {
        expect(zh).toHaveProperty(spec.hintKey)
        expect(en).toHaveProperty(spec.hintKey)
      }
    }
    // 成品文案不得进字段规格：标签与说明全是字典键（不会出现中文）。
    for (const spec of CONFIG_FIELDS) {
      expect(spec.labelKey).not.toMatch(/[\u4e00-\u9fff]/u)
      if (spec.hintKey !== undefined) expect(spec.hintKey).not.toMatch(/[\u4e00-\u9fff]/u)
    }
  })
})

describe('· 只读部署（writable=false）', () => {
  it('字段、复位与字段区操作位全部禁用', async () => {
    renderRegistered(
      applyAndCapture(
        makeScope({ ...structuredClone(CONFIG_DEFAULTS), volume: 30, completed: { enabled: false } }, false),
      ),
    )
    expect(volumeInput().disabled).toBe(true)
    for (const kind of EVENT_KINDS) {
      expect((switchOf(kind) as HTMLButtonElement).disabled).toBe(true)
      expect((within(groupOf(kind)).getByRole('button', { name: zh[KEY.preview] }) as HTMLButtonElement).disabled).toBe(
        true,
      )
      expect(uploadButtonOf(kind).disabled).toBe(true)
      expect(resetOf(kind).disabled).toBe(true)
    }
    expect(resetButtons()[0]!.disabled).toBe(true)

    await flushIdb()
    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('alarm.mp3')] } })
    await waitFor(() => expect(Object.keys(fake.snapshot() as object)).toEqual(['completed']))
    const clear = within(groupOf('completed')).getByRole('button', { name: zh[KEY.clear] }) as HTMLButtonElement
    expect(clear.disabled).toBe(true)
  })
})

describe('契约 · 默认值单一真源（需求 4.5）', () => {
  it('行为入口的回落值与 CONFIG_DEFAULTS 逐键相同（卡 / 行为入口 / schema 同一常量）', () => {
    const emptyScope: SettingsFormScope<ConfigValues> = {
      getSnapshot: () => ({
        status: 'ready',
        revision: 1,
        writable: false,
        value: undefined,
        base: undefined,
        user: undefined,
      }),
      subscribe: () => () => {},
      mutate: async () => false,
    }
    applyAndCapture(emptyScope)
    const calls = engineMock.startEngine.mock.calls as unknown as Array<[{ getConfig?: () => unknown }]>
    const deps = calls.at(-1)?.[0]
    expect(deps?.getConfig).toBeTypeOf('function')
    expect(deps!.getConfig!()).toEqual(CONFIG_DEFAULTS)
  })
})

describe('契约 · 值域镜像与字典（契约类）', () => {
  it('字典键集覆盖 Object.values(KEY)，且不含通用层 chrome 键与保存/放弃类历史键（按包配置页框架键除外）', () => {
    const chromeOnly = [SHELL_KEY.updated, SHELL_KEY.updateFailed, SHELL_KEY.loading]
    // 按包配置页的五个框架键必须在包字典里，取词才不会落到共享包的中文兜底（底部保存行由宿主 `SettingsForm` 渲染）。
    const framework = [
      'settings.namespaceUnavailable',
      'settings.readOnly',
      'settings.saveFailed',
      'settings.save',
      'settings.saving',
    ]
    const retired = [
      'settings.discard',
      'settings.unsaved',
      'settings.saveSucceeded',
      'settings.saveFailedMark',
      'settings.saveRejected',
      'writeError',
    ]
    for (const key of Object.values(KEY)) {
      expect(zh).toHaveProperty(key)
      expect(en).toHaveProperty(key)
      expect(chromeOnly).not.toContain(key)
    }
    for (const key of framework) {
      expect(zh).toHaveProperty(key)
      expect(en).toHaveProperty(key)
    }
    for (const key of [...chromeOnly, ...retired]) {
      expect(zh).not.toHaveProperty(key)
      expect(en).not.toHaveProperty(key)
    }
    expect(zh[KEY.title]).not.toBe(SHELL_TEXT_ZH[SHELL_KEY.title])
    expect(zh[KEY.description]).not.toBe(SHELL_TEXT_ZH[SHELL_KEY.description])
  })

  it('zh/en 键集一致', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
  })

  it('音量说明键已从 KEY / zh / en 删除，zh / en 键集锁步且不含旧说明句', () => {
    expect(KEY).not.toHaveProperty('hintVolume')
    expect(zh).not.toHaveProperty('hintVolume')
    expect(en).not.toHaveProperty('hintVolume')
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
    expect(Object.values(zh)).not.toContain('0 – 100。')
    expect(Object.values(en)).not.toContain('0 – 100.')
  })
})
