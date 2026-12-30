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

/** 可控制的上传替身观测面（测试按需把 `putCustomAudio` 挂起为 deferred，默认仍走真实实现）。 */
const audioMock = vi.hoisted(() => ({
  pending: null as null | { promise: Promise<void>; resolve: () => void; reject: (reason?: unknown) => void },
  calls: 0,
}))

vi.mock('../../../../src/client/behaviors/sounds.ts', () => soundsMock)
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

/** 五项提醒策略字段的可见文案：字面量写死，期望值不从被测字典取值（字典自身另有契约用例）。 */
const STRATEGY_LABELS = {
  waitForBackground: '等待后台任务',
  waitForSubagents: '等待子 Agent',
  repeatIntervalMinutes: '未处理重复提醒',
  repeatIntervalOff: '关闭',
  repeatInterval5: '每 5 分钟',
  repeatInterval10: '每 10 分钟',
  repeatInterval15: '每 15 分钟',
  repeatInterval30: '每 30 分钟',
  systemNotification: '系统提醒',
  quietHours: '静音时段',
} as const

type StrategyToggleKey = 'waitForBackground' | 'waitForSubagents' | 'systemNotification'

/** 顶层开关不在事件 group 内，按可访问名取。 */
const strategySwitchOf = (key: StrategyToggleKey): HTMLButtonElement =>
  screen.getByRole('switch', { name: STRATEGY_LABELS[key] }) as HTMLButtonElement

/** 重复间隔下拉（原生 select，标签由字段行提供）。 */
const repeatSelectOf = (): HTMLSelectElement =>
  screen.getByLabelText(STRATEGY_LABELS.repeatIntervalMinutes) as HTMLSelectElement

/** 静音时段编辑器的可见文案：字面量写死，期望值不从被测字典取值。 */
const EDITOR_LABELS = {
  add: '添加时段',
  remove: '删除',
  start: '开始时间',
  end: '结束时间',
  format: '格式需为 HH:MM',
  equal: '开始与结束时间不能相同',
  tooLong: '静音时段总长度超过 1024 个字符，本次改动未保存，请减少时段',
} as const

/** 静音时段行（编辑器每行一组；数组顺序即保存顺序）。 */
const quietRows = (): HTMLElement[] => [
  ...(document.querySelectorAll('[data-quiet-hours-row]') as NodeListOf<HTMLElement>),
]

const quietRowOf = (index: number): HTMLElement => {
  const row = quietRows()[index]
  if (row === undefined) throw new Error(`没有第 ${index} 行静音时段`)
  return row
}

/** 行控件的可访问名带行序（第 n 行 = n + 1），避免多行同名。 */
const rowLabelOf = (label: string, index: number): string => `${label} ${index + 1}`

const quietStartOf = (index: number): HTMLInputElement =>
  within(quietRowOf(index)).getByLabelText(rowLabelOf(EDITOR_LABELS.start, index)) as HTMLInputElement

const quietEndOf = (index: number): HTMLInputElement =>
  within(quietRowOf(index)).getByLabelText(rowLabelOf(EDITOR_LABELS.end, index)) as HTMLInputElement

/** 「添加时段」按钮（静音时段字段行内）。 */
const addQuietRowOf = (): HTMLButtonElement =>
  within(fieldRowOf(STRATEGY_LABELS.quietHours)).getByRole('button', { name: EDITOR_LABELS.add }) as HTMLButtonElement

const addQuietRow = (): void => {
  fireEvent.click(addQuietRowOf())
}

/** 填一组时段：先开始后结束，两次编辑各自提交一次。 */
const fillQuietRow = (index: number, start: string, end: string): void => {
  fireEvent.change(quietStartOf(index), { target: { value: start } })
  fireEvent.change(quietEndOf(index), { target: { value: end } })
}

/** 静音时段字段行内的行内/整段提示。 */
const quietErrorOf = (): string =>
  within(fieldRowOf(STRATEGY_LABELS.quietHours))
    .queryAllByRole('status')
    .map((node) => node.textContent ?? '')
    .join(' | ')

/** 按可见标签定位字段行根（行根的 `data-settings-field-label` 与行内其它文案不重名）。 */
const fieldRowOf = (label: string): HTMLElement => {
  const row = fieldRows().find((element) => element.querySelector('[data-settings-field-label]')?.textContent === label)
  if (row === undefined) throw new Error(`没有找到「${label}」字段行`)
  return row
}

/** 某字段行的「恢复默认」按钮。 */
const rowResetOf = (label: string): HTMLButtonElement =>
  within(fieldRowOf(label)).getByRole('button', { name: RESET_TEXT }) as HTMLButtonElement

const saveButtonOf = (): HTMLButtonElement => screen.getByRole('button', { name: '保存' }) as HTMLButtonElement

/** 一次保存落地的 op 投影（路径 → 值）：用于断言「哪些字段真的被写入」。 */
const landedOf = (ops: readonly SettingsFormPathOp[]): Record<string, unknown> =>
  Object.fromEntries(ops.map((op) => [op.path.join('.'), (op as { readonly value?: unknown }).value]))

/** Notification 替身：按给定权限与申请结果返回 `requestPermission` spy；`undefined` 表示浏览器不支持。 */
function stubNotification(
  permission: NotificationPermission | undefined,
  outcome: 'granted' | 'denied' | 'reject' = 'granted',
): ReturnType<typeof vi.fn> {
  const requestPermission = vi.fn(() =>
    outcome === 'reject'
      ? Promise.reject(new Error('permission failed'))
      : Promise.resolve<NotificationPermission>(outcome),
  )
  vi.stubGlobal('Notification', permission === undefined ? undefined : { permission, requestPermission })
  return requestPermission
}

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
    // 本用例只数事件行：每行一枚开关（页面另有三个顶层开关，不在本断言里数总数）。
    for (const kind of EVENT_KINDS) expect(within(groupOf(kind)).getAllByRole('switch')).toHaveLength(1)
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

  /** 卡根容器：音量行、三个事件分组与五个策略行同属一层，分隔边界就是这一层的相邻关系。 */
  const cardRoot = (): HTMLElement => fieldRows()[0]!.parentElement!

  it('九块顶层结构：音量行之后三组各占一个顶层节点，组序为完成 / 提问 / 授权，其后五个策略行，分组不嵌套', () => {
    renderRegistered(applyAndCapture(makeScope()))
    const root = cardRoot()
    const groups = screen.getAllByRole('group')
    expect(root.children).toHaveLength(9)
    expect(root.children[0]).toBe(fieldRows()[0])
    expect([...root.children].slice(1, 4)).toEqual(groups)
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(
      EVENT_KINDS.map((kind) => KIND_LABELS[kind]),
    )
    for (const group of groups) expect(within(group).queryAllByRole('group')).toHaveLength(0)
    for (const row of [...root.children].slice(4)) {
      expect(row.hasAttribute('data-settings-field-row')).toBe(true)
    }
  })

  it('分隔线只挂在顶层后续子块顶边：首组前一项是音量行，后两组各以前一组为前项，末个策略行之后无节点', () => {
    renderRegistered(applyAndCapture(makeScope()))
    const root = cardRoot()
    const children = [...root.children]
    const groups = screen.getAllByRole('group')
    expect(groups[0]!.previousElementSibling).toBe(fieldRows()[0])
    expect(groups[1]!.previousElementSibling).toBe(groups[0])
    expect(groups[2]!.previousElementSibling).toBe(groups[1])
    for (let index = 1; index < children.length; index += 1) {
      expect(children[index]!.previousElementSibling).toBe(children[index - 1])
    }
    expect(children[0]!.previousElementSibling).toBeNull()
    expect(children.at(-1)!.nextElementSibling).toBeNull()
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
  it('每个配置项都成为字段行：字段行数与复位按钮数相等（9 = 9），三行事件各一枚「恢复默认」', () => {
    renderRegistered(applyAndCapture(makeScope()))
    expect(fieldRows()).toHaveLength(9)
    expect(resetButtons()).toHaveLength(9)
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
    // 九项按设置卡渲染顺序登记；重复间隔按**存储形状**登记为数值（host schema 是数值封闭域），
    // 卡面呈现为五选项下拉（见「五项提醒策略字段」用例），故登记行是 number 而不是 select。
    expect(
      CONFIG_FIELDS.map((spec) => ({
        field: spec.field,
        path: (spec as { readonly path?: readonly string[] }).path,
        kind: spec.kind,
        defaultValue: (spec as { readonly defaultValue?: unknown }).defaultValue,
      })),
    ).toEqual([
      { field: 'volume', path: undefined, kind: 'slider', defaultValue: 80 },
      { field: 'completed', path: ['completed', 'enabled'], kind: 'boolean', defaultValue: true },
      { field: 'question', path: ['question', 'enabled'], kind: 'boolean', defaultValue: true },
      { field: 'approval', path: ['approval', 'enabled'], kind: 'boolean', defaultValue: true },
      { field: 'waitForBackground', path: undefined, kind: 'boolean', defaultValue: true },
      { field: 'waitForSubagents', path: undefined, kind: 'boolean', defaultValue: true },
      { field: 'repeatIntervalMinutes', path: undefined, kind: 'number', defaultValue: 10 },
      { field: 'systemNotification', path: undefined, kind: 'boolean', defaultValue: true },
      { field: 'quietHours', path: undefined, kind: 'multiline', defaultValue: '' },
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
    for (const key of ['waitForBackground', 'waitForSubagents', 'systemNotification'] as const) {
      expect(strategySwitchOf(key).disabled).toBe(true)
    }
    expect(repeatSelectOf().disabled).toBe(true)
    expect(addQuietRowOf().disabled).toBe(true)

    await flushIdb()
    fireEvent.change(fileInputOf('completed'), { target: { files: [audioFile('alarm.mp3')] } })
    await waitFor(() => expect(Object.keys(fake.snapshot() as object)).toEqual(['completed']))
    const clear = within(groupOf('completed')).getByRole('button', { name: zh[KEY.clear] }) as HTMLButtonElement
    expect(clear.disabled).toBe(true)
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

describe('· 五项提醒策略字段（需求 7.1–7.4、7.6）', () => {
  it('九个字段按「音量 → 完成 / 提问 / 授权 → 等待后台任务 → 等待子 Agent → 未处理重复提醒 → 系统提醒 → 静音时段」排列', () => {
    renderRegistered(applyAndCapture(makeScope()))
    const labels = fieldRows().map((row) => row.querySelector('[data-settings-field-label]')?.textContent ?? '')
    expect(labels).toEqual([
      zh[KEY.volume],
      zh[KEY.completed],
      zh[KEY.question],
      zh[KEY.approval],
      STRATEGY_LABELS.waitForBackground,
      STRATEGY_LABELS.waitForSubagents,
      STRATEGY_LABELS.repeatIntervalMinutes,
      STRATEGY_LABELS.systemNotification,
      STRATEGY_LABELS.quietHours,
    ])
  })

  it('默认值：两个等待开关与系统提醒为开，重复间隔五个选项且选中「每 10 分钟」，静音时段为空', () => {
    renderRegistered(applyAndCapture(makeScope()))
    for (const key of ['waitForBackground', 'waitForSubagents', 'systemNotification'] as const) {
      expect(strategySwitchOf(key).getAttribute('aria-checked')).toBe('true')
    }
    const select = repeatSelectOf()
    expect([...select.options].map((option) => option.value)).toEqual(['0', '5', '10', '15', '30'])
    expect([...select.options].map((option) => option.textContent)).toEqual([
      STRATEGY_LABELS.repeatIntervalOff,
      STRATEGY_LABELS.repeatInterval5,
      STRATEGY_LABELS.repeatInterval10,
      STRATEGY_LABELS.repeatInterval15,
      STRATEGY_LABELS.repeatInterval30,
    ])
    expect(select.value).toBe('10')
    expect(quietRows()).toHaveLength(0)
  })

  it('原有试听 / 上传未回归：三行事件各带试听与上传，新增字段不挂操作位', () => {
    renderRegistered(applyAndCapture(makeScope()))
    expect(screen.getAllByRole('button', { name: zh[KEY.preview] })).toHaveLength(3)
    expect(screen.getAllByRole('button', { name: zh[KEY.upload] })).toHaveLength(3)
    expect(screen.getAllByRole('group')).toHaveLength(3)
    for (const label of [
      STRATEGY_LABELS.waitForBackground,
      STRATEGY_LABELS.waitForSubagents,
      STRATEGY_LABELS.repeatIntervalMinutes,
      STRATEGY_LABELS.systemNotification,
      STRATEGY_LABELS.quietHours,
    ]) {
      expect(fieldRowOf(label).querySelector('[role="group"]')).toBeNull()
      expect(within(fieldRowOf(label)).queryByRole('button', { name: zh[KEY.preview] })).toBeNull()
    }
  })

  it('每个新增字段默认态复位禁用、偏离后可点，点复位只改草稿不写配置', () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    for (const label of [
      STRATEGY_LABELS.waitForBackground,
      STRATEGY_LABELS.waitForSubagents,
      STRATEGY_LABELS.repeatIntervalMinutes,
      STRATEGY_LABELS.systemNotification,
      STRATEGY_LABELS.quietHours,
    ]) {
      expect(rowResetOf(label).disabled, `${label} 默认态应禁用复位`).toBe(true)
    }

    for (const key of ['waitForBackground', 'waitForSubagents', 'systemNotification'] as const) {
      fireEvent.click(strategySwitchOf(key))
      expect(strategySwitchOf(key).getAttribute('aria-checked')).toBe('false')
      expect(rowResetOf(STRATEGY_LABELS[key]).disabled).toBe(false)
      fireEvent.click(rowResetOf(STRATEGY_LABELS[key]))
      expect(strategySwitchOf(key).getAttribute('aria-checked')).toBe('true')
      expect(rowResetOf(STRATEGY_LABELS[key]).disabled).toBe(true)
    }

    fireEvent.change(repeatSelectOf(), { target: { value: '0' } })
    expect(repeatSelectOf().value).toBe('0')
    expect(rowResetOf(STRATEGY_LABELS.repeatIntervalMinutes).disabled).toBe(false)
    fireEvent.click(rowResetOf(STRATEGY_LABELS.repeatIntervalMinutes))
    expect(repeatSelectOf().value).toBe('10')
    expect(rowResetOf(STRATEGY_LABELS.repeatIntervalMinutes).disabled).toBe(true)

    addQuietRow()
    fillQuietRow(0, '23:00', '08:00')
    expect(quietRows()).toHaveLength(1)
    expect(rowResetOf(STRATEGY_LABELS.quietHours).disabled).toBe(false)
    fireEvent.click(rowResetOf(STRATEGY_LABELS.quietHours))
    expect(quietRows()).toHaveLength(0)
    expect(rowResetOf(STRATEGY_LABELS.quietHours).disabled).toBe(true)

    expect(scope.mutateCalls).toHaveLength(0)
  })

  it('保存把五项字段各写一条顶层 op — 重复间隔落地为数值而不是字符串', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(strategySwitchOf('waitForBackground'))
    fireEvent.click(strategySwitchOf('systemNotification'))
    fireEvent.change(repeatSelectOf(), { target: { value: '5' } })
    addQuietRow()
    fillQuietRow(0, '23:00', '08:00')

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))

    const landed = Object.fromEntries(
      scope.mutateCalls[0]!.map((op) => [op.path.join('.'), (op as { readonly value?: unknown }).value]),
    )
    expect(landed).toEqual({
      waitForBackground: false,
      repeatIntervalMinutes: 5,
      systemNotification: false,
      quietHours: '23:00-08:00',
    })
    expect(typeof landed.repeatIntervalMinutes).toBe('number')
    expect((scope.getSnapshot().value as ConfigValues).repeatIntervalMinutes).toBe(5)
  })

  it('已保存非默认静音时段点「恢复默认」→ 控件清空、复位禁用、保存后配置回落空', async () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: '23:00-08:00' }, true, {
      user: { quietHours: '23:00-08:00' },
    })
    renderRegistered(applyAndCapture(scope))
    expect(quietRows()).toHaveLength(1)
    expect(quietStartOf(0).value).toBe('23:00')
    expect(quietEndOf(0).value).toBe('08:00')
    expect(rowResetOf(STRATEGY_LABELS.quietHours).disabled).toBe(false)

    fireEvent.click(rowResetOf(STRATEGY_LABELS.quietHours))
    expect(quietRows()).toHaveLength(0)
    expect(rowResetOf(STRATEGY_LABELS.quietHours).disabled).toBe(true)

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'unset', path: ['quietHours'] }])
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBeUndefined()
    expect(quietRows()).toHaveLength(0)
  })

  it('删除全部静音时段行 → 列表保持空，保存写 clear 而不是把旧值写回', async () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: '23:00-08:00' }, true, {
      user: { quietHours: '23:00-08:00' },
    })
    renderRegistered(applyAndCapture(scope))

    fireEvent.click(within(quietRowOf(0)).getByRole('button', { name: EDITOR_LABELS.remove }))
    expect(quietRows()).toHaveLength(0)
    expect(rowResetOf(STRATEGY_LABELS.quietHours).disabled).toBe(true)

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'unset', path: ['quietHours'] }])
  })
})

describe('· 静音时段行编辑器（需求 6.5 / 6.6 / 7.5）', () => {
  it('默认空列表：没有时段行，只有「添加时段」；加出一组空行后输入提示为 HH:MM 且行内不报错', () => {
    renderRegistered(applyAndCapture(makeScope()))
    expect(quietRows()).toHaveLength(0)

    addQuietRow()
    expect(quietRows()).toHaveLength(1)
    expect(quietStartOf(0).value).toBe('')
    expect(quietEndOf(0).value).toBe('')
    expect(quietStartOf(0).placeholder).toBe('HH:MM')
    expect(quietEndOf(0).placeholder).toBe('HH:MM')
    expect(quietErrorOf()).toBe('')
  })

  it('空列表加一行空行即保存 → 保存值没有该键（空行不会被写成 `-`）', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    addQuietRow()

    fireEvent.click(strategySwitchOf('waitForBackground'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(landedOf(scope.mutateCalls[0]!)).toEqual({ waitForBackground: false })
    // 空行没被写成 `-`：配置里该字段仍是默认空值，保存没有写它。
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBe(CONFIG_DEFAULTS.quietHours)
  })

  it('已有合法时段再加一行空行 → 保存值仍是原文本', async () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: '23:00-08:00' }, true, {
      user: { quietHours: '23:00-08:00' },
    })
    renderRegistered(applyAndCapture(scope))
    addQuietRow()
    expect(quietRows()).toHaveLength(2)

    fireEvent.click(strategySwitchOf('waitForBackground'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(landedOf(scope.mutateCalls[0]!)).toEqual({ waitForBackground: false })
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBe('23:00-08:00')
  })

  it('连加两行空行也不写脏草稿 → 保存值没有 `-` 之类的残缺行', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    addQuietRow()
    addQuietRow()
    expect(quietRows()).toHaveLength(2)

    fireEvent.click(strategySwitchOf('systemNotification'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(landedOf(scope.mutateCalls[0]!)).toEqual({ systemNotification: false })
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBe(CONFIG_DEFAULTS.quietHours)
    expect(JSON.stringify(scope.getSnapshot().value)).not.toContain('"-"')
  })

  it('已持久化的非法行（相等 / 格式）读侧照实成行、可改可删，不静默丢弃', async () => {
    const saved = '09:00-09:00\n25:00-08:00'
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: saved }, true, {
      user: { quietHours: saved },
    })
    renderRegistered(applyAndCapture(scope))

    expect(quietRows()).toHaveLength(2)
    expect(quietStartOf(0).value).toBe('09:00')
    expect(quietEndOf(0).value).toBe('09:00')
    expect(quietStartOf(1).value).toBe('25:00')
    expect(quietEndOf(1).value).toBe('08:00')
    expect(within(quietRowOf(0)).getByRole('status').textContent).toContain(EDITOR_LABELS.equal)
    expect(within(quietRowOf(1)).getByRole('status').textContent).toContain(EDITOR_LABELS.format)

    // 改好第一行：它进保存值，第二行仍留在编辑器里报错（没被静默丢弃）。
    fireEvent.change(quietEndOf(0), { target: { value: '10:00' } })
    expect(quietRows()).toHaveLength(2)
    expect(within(quietRowOf(1)).getByRole('status').textContent).toContain(EDITOR_LABELS.format)

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(landedOf(scope.mutateCalls[0]!)).toEqual({ quietHours: '09:00-10:00' })
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBe('09:00-10:00')

    // 第二行可删。
    fireEvent.click(within(quietRowOf(1)).getByRole('button', { name: EDITOR_LABELS.remove }))
    expect(quietRows()).toHaveLength(1)
    expect(quietErrorOf()).toBe('')
  })

  it('行控件按行序命名，字段标签关联第一行的开始输入', () => {
    const saved = '23:00-08:00\n12:00-13:00'
    renderRegistered(
      applyAndCapture(
        makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: saved }, true, { user: { quietHours: saved } }),
      ),
    )

    expect(quietStartOf(0).value).toBe('23:00')
    expect(quietEndOf(0).value).toBe('08:00')
    expect(quietStartOf(1).value).toBe('12:00')
    expect(quietEndOf(1).value).toBe('13:00')
    expect(screen.getByLabelText(STRATEGY_LABELS.quietHours)).toBe(quietStartOf(0))
  })

  it('跨午夜合法时段按行序序列化保存：23:00-08:00 与 12:00-13:00', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))

    addQuietRow()
    fillQuietRow(0, '23:00', '08:00')
    addQuietRow()
    fillQuietRow(1, '12:00', '13:00')

    expect(quietRows()).toHaveLength(2)
    expect(quietErrorOf()).toBe('')

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'set', path: ['quietHours'], value: '23:00-08:00\n12:00-13:00' }])
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBe('23:00-08:00\n12:00-13:00')
  })

  it('删除中间一行 → 其余时段保持原顺序写入保存值', async () => {
    const saved = '23:00-08:00\n09:00-10:00\n12:00-13:00'
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: saved }, true, {
      user: { quietHours: saved },
    })
    renderRegistered(applyAndCapture(scope))
    expect(quietRows()).toHaveLength(3)
    expect(quietStartOf(1).value).toBe('09:00')

    fireEvent.click(within(quietRowOf(1)).getByRole('button', { name: EDITOR_LABELS.remove }))
    expect(quietRows()).toHaveLength(2)
    expect(quietStartOf(1).value).toBe('12:00')

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'set', path: ['quietHours'], value: '23:00-08:00\n12:00-13:00' }])
  })

  it('开始与结束相等的行显示行内错误，且该行不进保存值（保存值仍是原来的合法时段）', async () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: '23:00-08:00' }, true, {
      user: { quietHours: '23:00-08:00' },
    })
    renderRegistered(applyAndCapture(scope))

    addQuietRow()
    fillQuietRow(1, '09:00', '09:00')
    expect(within(quietRowOf(1)).getByRole('status').textContent).toContain(EDITOR_LABELS.equal)
    expect(within(quietRowOf(0)).queryByRole('status')).toBeNull()

    // 另改一个字段让保存真的落地，以证明非法时段没有跟着写入。
    fireEvent.click(strategySwitchOf('waitForBackground'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))

    const landed = Object.fromEntries(
      scope.mutateCalls[0]!.map((op) => [op.path.join('.'), (op as { readonly value?: unknown }).value]),
    )
    expect(landed).toEqual({ waitForBackground: false })
    expect(JSON.stringify(scope.getSnapshot().value)).not.toContain('09:00-09:00')
  })

  it('格式非法的行显示行内错误，且该行不进保存值', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))

    addQuietRow()
    fillQuietRow(0, '2500', '08:00')
    expect(within(quietRowOf(0)).getByRole('status').textContent).toContain(EDITOR_LABELS.format)

    fireEvent.click(strategySwitchOf('systemNotification'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))

    const landed = Object.fromEntries(
      scope.mutateCalls[0]!.map((op) => [op.path.join('.'), (op as { readonly value?: unknown }).value]),
    )
    expect(landed).toEqual({ systemNotification: false })
  })

  it('合法行与非法行混排 → 只序列化合法行，非法行仍留在编辑器里报错', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))

    addQuietRow()
    fillQuietRow(0, '23:00', '08:00')
    addQuietRow()
    fillQuietRow(1, '09:00', '09:00')
    expect(within(quietRowOf(1)).getByRole('status').textContent).toContain(EDITOR_LABELS.equal)

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'set', path: ['quietHours'], value: '23:00-08:00' }])
    expect((scope.getSnapshot().value as ConfigValues).quietHours).toBe('23:00-08:00')
    expect(quietRows()).toHaveLength(2)
  })

  it('超长文本按 overLength 整段提示、不作行匹配，且不进入保存值', async () => {
    const tooLong = Array.from({ length: 120 }, () => '23:00-08:00').join('\n')
    expect(tooLong.length).toBeGreaterThan(1024)
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: tooLong }, true, {
      user: { quietHours: tooLong },
    })
    renderRegistered(applyAndCapture(scope))

    // 超长整段拒绝：不逐行匹配，只给一条整段提示。
    expect(quietRows()).toHaveLength(0)
    expect(quietErrorOf()).toContain(EDITOR_LABELS.tooLong)

    // 任意一次编辑把整段换成合法行：超长内容不进入保存值。
    addQuietRow()
    fillQuietRow(0, '23:00', '08:00')
    expect(quietErrorOf()).toBe('')

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    expect(scope.mutateCalls[0]).toEqual([{ op: 'set', path: ['quietHours'], value: '23:00-08:00' }])
    expect(JSON.stringify(scope.getSnapshot().value)).not.toContain('23:00-08:00\n23:00-08:00')
  })

  it('行数增长到整段超长 → 保留全部行并整段提示；截断结果不进草稿/配置', async () => {
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))

    // 每行 `HH:MM-HH:MM` 连行符 12 字符，86 行即越过 1024 上限。
    const ACCEPTED_ROWS = 85
    const TOTAL_ROWS = 86
    for (let index = 0; index < TOTAL_ROWS; index += 1) {
      addQuietRow()
      fillQuietRow(index, '00:00', '00:01')
    }
    // 越限那一行用不同时间，才能断言它没被截断写进配置。
    fireEvent.change(quietStartOf(TOTAL_ROWS - 1), { target: { value: '23:58' } })
    fireEvent.change(quietEndOf(TOTAL_ROWS - 1), { target: { value: '23:59' } })

    expect(quietRows()).toHaveLength(TOTAL_ROWS)
    expect(quietErrorOf()).toContain(EDITOR_LABELS.tooLong)

    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    const savedText = (scope.getSnapshot().value as ConfigValues).quietHours ?? ''
    expect(savedText.length).toBeLessThanOrEqual(1024)
    expect(savedText.split('\n')).toHaveLength(ACCEPTED_ROWS)
    expect(savedText).not.toContain('23:58-23:59')
    // 越限的行仍在编辑器里、整段提示仍在：这次改动没有保存。
    expect(quietRows()).toHaveLength(TOTAL_ROWS)
    expect(quietErrorOf()).toContain(EDITOR_LABELS.tooLong)

    // 删掉最后一组，整段回到上限内，整段提示消失。
    fireEvent.click(within(quietRowOf(TOTAL_ROWS - 1)).getByRole('button', { name: EDITOR_LABELS.remove }))
    expect(quietRows()).toHaveLength(ACCEPTED_ROWS)
    expect(quietErrorOf()).toBe('')
  })

  it('只读部署下时段行、删除与添加都禁用', () => {
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), quietHours: '23:00-08:00' }, false, {
      user: { quietHours: '23:00-08:00' },
    })
    renderRegistered(applyAndCapture(scope))

    expect(quietStartOf(0).disabled).toBe(true)
    expect(quietEndOf(0).disabled).toBe(true)
    expect(
      (within(quietRowOf(0)).getByRole('button', { name: EDITOR_LABELS.remove }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(addQuietRowOf().disabled).toBe(true)
  })
})

describe('· 系统提醒权限申请时机（需求 5.4 / 5.5 的页面侧入口）', () => {
  /** 把系统提醒从未开启保存为开启；保存前不申请权限的断言依赖调用点为零。 */
  async function enableSystemNotificationAndSave(scope: ScopeStub): Promise<void> {
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(strategySwitchOf('systemNotification'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
  }

  it('默认态打开设置页不申请权限（启动不强制弹窗）', () => {
    const requestPermission = stubNotification('default')
    renderRegistered(applyAndCapture(makeScope()))
    expect(requestPermission).not.toHaveBeenCalled()
  })

  it('保存把系统提醒从未开启改为开启且权限为 default → 申请一次', async () => {
    const requestPermission = stubNotification('default')
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), systemNotification: false })
    await enableSystemNotificationAndSave(scope)

    await waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1))
    expect((scope.getSnapshot().value as ConfigValues).systemNotification).toBe(true)
  })

  it('权限已授予或已拒绝时保存不再申请（只在 default 态申请）', async () => {
    for (const permission of ['granted', 'denied'] as const) {
      const requestPermission = stubNotification(permission)
      const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), systemNotification: false })
      await enableSystemNotificationAndSave(scope)
      await flushIdb()

      expect(requestPermission, `permission=${permission}`).not.toHaveBeenCalled()
      cleanup()
    }
  })

  it('浏览器不支持 Notification → 保存照常落地、不报错', async () => {
    const requestPermission = stubNotification(undefined)
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), systemNotification: false })
    await enableSystemNotificationAndSave(scope)
    await flushIdb()

    expect(requestPermission).not.toHaveBeenCalled()
    expect((scope.getSnapshot().value as ConfigValues).systemNotification).toBe(true)
  })

  it('权限申请被拒绝 → 不阻断保存、不抛未捕获错误', async () => {
    const requestPermission = stubNotification('default', 'reject')
    const scope = makeScope({ ...structuredClone(CONFIG_DEFAULTS), systemNotification: false })
    await enableSystemNotificationAndSave(scope)

    await waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1))
    expect(scope.mutateCalls).toHaveLength(1)
    expect((scope.getSnapshot().value as ConfigValues).systemNotification).toBe(true)
  })

  it('把系统提醒关闭并保存不再申请权限', async () => {
    const requestPermission = stubNotification('default')
    const scope = makeScope()
    renderRegistered(applyAndCapture(scope))
    fireEvent.click(strategySwitchOf('systemNotification'))
    fireEvent.click(saveButtonOf())
    await waitFor(() => expect(scope.mutateCalls).toHaveLength(1))
    await flushIdb()

    expect(requestPermission).not.toHaveBeenCalled()
    expect((scope.getSnapshot().value as ConfigValues).systemNotification).toBe(false)
  })
})

describe('契约 · 新增文案键（zh / en 双侧）', () => {
  const ENTRIES = [
    [KEY.waitForBackground, '等待后台任务', 'Wait for background tasks'],
    [KEY.waitForSubagents, '等待子 Agent', 'Wait for sub-agents'],
    [KEY.repeatIntervalMinutes, '未处理重复提醒', 'Repeat unhandled reminders'],
    [KEY.repeatIntervalOff, '关闭', 'Off'],
    [KEY.repeatInterval5, '每 5 分钟', 'Every 5 minutes'],
    [KEY.repeatInterval10, '每 10 分钟', 'Every 10 minutes'],
    [KEY.repeatInterval15, '每 15 分钟', 'Every 15 minutes'],
    [KEY.repeatInterval30, '每 30 分钟', 'Every 30 minutes'],
    [KEY.systemNotification, '系统提醒', 'System notifications'],
    [KEY.quietHours, '静音时段', 'Quiet hours'],
    [KEY.quietHoursStart, '开始时间', 'Start time'],
    [KEY.quietHoursEnd, '结束时间', 'End time'],
    [KEY.quietHoursTimeFormat, 'HH:MM', 'HH:MM'],
    [KEY.quietHoursAdd, '添加时段', 'Add time range'],
    [KEY.quietHoursRemove, '删除', 'Remove'],
    [KEY.quietHoursFormat, '格式需为 HH:MM', 'Use the HH:MM format'],
    [KEY.quietHoursEqual, '开始与结束时间不能相同', 'Start and end must differ'],
    [
      KEY.quietHoursTooLong,
      '静音时段总长度超过 1024 个字符，本次改动未保存，请减少时段',
      'Quiet hours text exceeds 1024 characters; this change was not saved, remove some ranges',
    ],
  ] as const

  it('新增键在 zh / en 都有取值，且中文侧就是配置页可见文案', () => {
    for (const [key, zhText, enText] of ENTRIES) {
      expect(zh[key], `zh[${key}]`).toBe(zhText)
      expect(en[key], `en[${key}]`).toBe(enText)
    }
  })

  it('字段表与下拉选项的 labelKey 全部落在字典里（zh / en 双侧）', () => {
    const labelKeys = new Set<string>()
    for (const spec of CONFIG_FIELDS) {
      labelKeys.add(spec.labelKey)
      if (spec.kind === 'select') for (const option of spec.options) labelKeys.add(option.labelKey)
    }
    for (const key of labelKeys) {
      expect(zh, `zh 缺 ${key}`).toHaveProperty(key)
      expect(en, `en 缺 ${key}`).toHaveProperty(key)
    }
  })
})
