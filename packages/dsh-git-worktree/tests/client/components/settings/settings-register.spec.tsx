// @vitest-environment jsdom
/**
 * settings-register.spec.tsx —— 注册点（宿主按包配置槽）+ 五字段设置卡（草稿面）。
 * 注册：恰一条进 `plugins.bundle.config`，槽 key 逐字等于包名；fail-open：缺 `ctx.configForms` 时仍注册。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createElement, type ComponentType } from 'react'
import type {
  SettingsFormPathOp,
  SettingsFormScope,
  SettingsFormScopeSnapshot,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  CONFIG_PAGE_KEY,
  CONFIG_PAGE_TEXT_ZH,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  SHELL_KEY,
  SHELL_TEXT_ZH,
  type ConfigCardActions,
  type ConfigCardState,
  type ConfigSlotContext,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { registerSettingsCard } from '../../../../src/client/components/settings/register.ts'
import { SettingsCard } from '../../../../src/client/components/settings/settings-card.tsx'
import { FIELDS } from '../../../../src/client/components/settings/fields.ts'
import {
  WORKTREE_SWITCH_DEFAULTS,
  WORKTREE_SWITCH_KEYS,
  type WorktreeSwitches,
} from '../../../../src/shared/worktree-switches.ts'
import { KEY, NS, en, zh } from '../../../../src/client/i18n/index.ts'
import pkg from '../../../../package.json'

/** 槽 key 的期望值来自本包 `package.json` 的 name（读盘取值，不抄字面量）。
 * 为什么用 JSON 导入而非 `readFileSync(new URL(...))`：本文件跑在 jsdom 里，`import.meta.url` 不是 `file:` 方案。 */
const PACKAGE_NAME = pkg.name

afterEach(() => {
  cleanup()
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

interface Entry {
  meta: Record<string, unknown>
  component: unknown
}

type FakeCtx = Omit<ConfigSlotContext, 'slots'> & {
  slots: ConfigSlotContext['slots'] & { spec(slot: string): unknown }
}

type PageComponent = ComponentType<{ view?: 'page'; t?: (key: string) => string }>

function isPageComponent(value: unknown): value is PageComponent {
  return typeof value === 'function'
}

interface FakeScope {
  scope: SettingsFormScope<never>
  writes: SettingsFormPathOp[][]
}

/** 最小可变快照 scope：`get` 恒交回同一实例；类型面收在 `SettingsFormScope<never>`（`never` 可赋给任何 `T | undefined`），写 `Record<string, unknown>` 会撞 TS2322。 */
function makeScope(initial: Record<string, unknown>, base: Record<string, unknown> = initial): FakeScope {
  const writes: SettingsFormPathOp[][] = []
  const listeners: Array<() => void> = []
  let value = initial
  const scope: SettingsFormScope<never> = {
    getSnapshot: () => {
      const snapshot: SettingsFormScopeSnapshot<never> = {
        status: 'ready',
        base,
        user: {},
        writable: true,
        revision: 1,
        value: undefined,
      }
      return Object.assign(snapshot, { value })
    },
    subscribe: (listener: () => void) => {
      listeners.push(listener)
      return () => {
        const index = listeners.indexOf(listener)
        if (index >= 0) listeners.splice(index, 1)
      }
    },
    mutate: async (ops: readonly SettingsFormPathOp[]) => {
      writes.push([...ops])
      const next = { ...value }
      for (const op of ops) {
        const field = op.path[0]
        if (field === undefined) continue
        if (op.op === 'set') next[field] = op.value
        else delete next[field]
      }
      value = next
      for (const listener of [...listeners]) listener()
      return true
    },
  }
  return { scope, writes }
}

function makeCtx(fake?: FakeScope): {
  ctx: FakeCtx
  injected: Array<{ slot: string; register: () => unknown }>
  entries: Entry[]
  specCalls: string[]
} {
  const injected: Array<{ slot: string; register: () => unknown }> = []
  const entries: Entry[] = []
  const specCalls: string[] = []
  const ctx: FakeCtx = {
    slots: {
      spec: (slot: string) => {
        specCalls.push(slot)
        return undefined
      },
      inject: (slot: string, register: () => unknown) => {
        injected.push({ slot, register })
        return () => {}
      },
      register: (meta: Readonly<Record<string, unknown>>, component: unknown) => {
        entries.push({ meta: { ...meta }, component })
        return meta
      },
    },
    ...(fake === undefined ? {} : { configForms: { get: () => fake.scope } }),
  }
  return { ctx, injected, entries, specCalls }
}

function fireLastRegister(injected: ReadonlyArray<{ register: () => unknown }>, entries: readonly Entry[]): Entry {
  injected[injected.length - 1]!.register()
  const entry = entries[entries.length - 1]
  if (entry === undefined) throw new Error('注册回调没有落地注册项')
  return entry
}

function renderPage(entry: Entry): void {
  if (!isPageComponent(entry.component)) throw new Error('注册项组件位不是组件函数')
  render(createElement(entry.component, { view: 'page', t }))
}

function draftTextOf(value: WorktreeSwitches | Record<string, unknown>, field: string): string {
  const key = WORKTREE_SWITCH_KEYS.find((candidate) => candidate === field)
  return key === undefined ? '' : String(value[key])
}

function stateOf(
  overrides: Partial<ConfigCardState<Record<string, unknown>>> & {
    draftOf?: (field: string) => string
    overriddenOf?: (field: string) => boolean
  } = {},
): ConfigCardState<Record<string, unknown>> {
  const { draftOf, overriddenOf, ...rest } = overrides
  const value: Record<string, unknown> = { ...(rest.value ?? WORKTREE_SWITCH_DEFAULTS) }
  return {
    status: 'ready',
    value,
    writable: true,
    dirty: false,
    saving: false,
    failed: false,
    invalid: false,
    ...rest,
    field: (field) => ({
      text: draftOf === undefined ? draftTextOf(value, field) : draftOf(field),
      overridden: overriddenOf === undefined ? false : overriddenOf(field),
      invalid: false,
    }),
  }
}

function actionsOf(): {
  actions: ConfigCardActions
  edit: ReturnType<typeof vi.fn>
  reset: ReturnType<typeof vi.fn>
  save: ReturnType<typeof vi.fn>
} {
  const edit = vi.fn()
  const reset = vi.fn()
  const save = vi.fn()
  return { actions: { edit, reset, save }, edit, reset, save }
}

describe('registerSettingsCard（宿主按包配置槽）', () => {
  it('恰一条进 plugins.bundle.config：槽 key = 包名、locale = 命名空间、无 id / order / tab', () => {
    const { ctx, injected, entries } = makeCtx(makeScope({ ...WORKTREE_SWITCH_DEFAULTS }))
    const dispose = registerSettingsCard(ctx)
    expect(typeof dispose).toBe('function')

    expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const entry = fireLastRegister(injected, entries)
    expect(entries).toHaveLength(1)

    expect(entry.meta.name).toBe(PLUGINS_BUNDLE_CONFIG_SLOT)
    expect(entry.meta.key).toBe(PACKAGE_NAME)
    expect(entry.meta.locale).toBe('heavenzhen999-dsh-git-worktree')
    expect(NS).toBe('heavenzhen999-dsh-git-worktree')
    for (const absent of ['id', 'order', 'priority', 'tab']) {
      expect(Object.hasOwn(entry.meta, absent), absent).toBe(false)
    }
    expect(typeof entry.component).toBe('function')
  })

  it('缺 configForms 时仍注册（fail-open）：页面按字段默认值成页，不早退', () => {
    const { ctx, injected, entries } = makeCtx()
    registerSettingsCard(ctx)

    expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const entry = fireLastRegister(injected, entries)
    expect(entry.meta.key).toBe(PACKAGE_NAME)

    renderPage(entry)
    const switches = screen.getAllByRole('switch')
    expect(switches).toHaveLength(5)
    for (const sw of switches) {
      expect(sw.getAttribute('aria-checked')).toBe('true')
    }
    expect(screen.getByRole('switch', { name: zh[KEY.forkInheritLabel] }).getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByRole('button', { name: CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.save] })).toBeNull()
    const resets = screen.getAllByRole('button', { name: zh[KEY.settingsResetDefault] })
    expect(resets).toHaveLength(5)
    for (const reset of resets) {
      expect(reset.hasAttribute('disabled')).toBe(true)
    }
    expect(screen.getByRole('status').textContent).toBe(CONFIG_PAGE_TEXT_ZH[CONFIG_PAGE_KEY.unavailableScope])
  })

  it('并存校验：旧聚合子槽零注册、零声明探测（同一配置项只在一处渲染）', () => {
    const { ctx, injected, entries, specCalls } = makeCtx(makeScope({ ...WORKTREE_SWITCH_DEFAULTS }))
    registerSettingsCard(ctx)
    fireLastRegister(injected, entries)

    expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(entries.map((entry) => entry.meta.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    expect(specCalls).toEqual([])
  })

  it('注册后的整页渲染五行字段：编辑只入草稿、不写盘', () => {
    const fake = makeScope({ ...WORKTREE_SWITCH_DEFAULTS })
    const { ctx, injected, entries } = makeCtx(fake)
    registerSettingsCard(ctx)
    renderPage(fireLastRegister(injected, entries))

    const switches = screen.getAllByRole('switch')
    expect(switches).toHaveLength(5)
    expect(document.querySelectorAll('[data-settings-reset]')).toHaveLength(5)

    fireEvent.click(switches[0]!)
    expect(switches[0]!.getAttribute('aria-checked')).toBe('false')
    expect(fake.writes).toEqual([])
  })

  it('forkInherit 关闭时「恢复默认」可点；点后开关值回到 true（草稿态，不写盘）', () => {
    const fake = makeScope({ ...WORKTREE_SWITCH_DEFAULTS, forkInherit: false }, { ...WORKTREE_SWITCH_DEFAULTS })
    const { ctx, injected, entries } = makeCtx(fake)
    registerSettingsCard(ctx)
    renderPage(fireLastRegister(injected, entries))

    const forkSwitch = screen.getByRole('switch', { name: zh[KEY.forkInheritLabel] })
    expect(forkSwitch.getAttribute('aria-checked')).toBe('false')
    const reset = forkSwitch
      .closest('[data-settings-field-row]')!
      .querySelector<HTMLButtonElement>('[data-settings-reset]')
    expect(reset).not.toBeNull()
    expect(reset!.hasAttribute('disabled')).toBe(false)

    fireEvent.click(reset!)
    expect(forkSwitch.getAttribute('aria-checked')).toBe('true')
    expect(fake.writes).toEqual([])
  })
})

describe('SettingsCard（五字段草稿面）', () => {
  it('五项字段：标签数 = 复位按钮数 = switch 数 = 5', () => {
    const { container } = render(<SettingsCard state={stateOf()} actions={actionsOf().actions} t={t} />)

    expect(container.querySelectorAll('[data-settings-field-label]')).toHaveLength(5)
    expect(container.querySelectorAll('[data-settings-reset]')).toHaveLength(5)
    expect(screen.getAllByRole('switch')).toHaveLength(WORKTREE_SWITCH_KEYS.length)
  })

  it('键序与字段表逐位一致（标签按表内 labelKey 取词）', () => {
    render(<SettingsCard state={stateOf()} actions={actionsOf().actions} t={t} />)

    const labels = screen.getAllByRole('switch').map((sw) => sw.getAttribute('aria-label'))
    // 期望值直接由同一字段表的取词键经 `t` 取：顺序一旦与表不符即红。
    expect(labels).toEqual(FIELDS.map((spec) => t(spec.labelKey)))
    expect(FIELDS.map((spec) => spec.field)).toEqual([...WORKTREE_SWITCH_KEYS])
  })

  it('编辑只动草稿：点开关只调 actions.edit，不调 reset / save', () => {
    const { actions, edit, reset, save } = actionsOf()
    render(<SettingsCard state={stateOf()} actions={actions} t={t} />)

    fireEvent.click(screen.getAllByRole('switch')[0]!)

    expect(edit).toHaveBeenCalledWith('showSessionBadge', false)
    expect(reset).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it('复位只改草稿：偏离态下点「恢复默认」只调 actions.reset，不调 edit / save', () => {
    const { actions, edit, reset, save } = actionsOf()
    const state = stateOf({
      draftOf: (field) => (field === 'showSessionBadge' ? 'false' : draftTextOf(WORKTREE_SWITCH_DEFAULTS, field)),
    })
    render(<SettingsCard state={state} actions={actions} t={t} />)

    fireEvent.click(screen.getAllByRole('button', { name: zh[KEY.settingsResetDefault] })[0]!)

    expect(reset).toHaveBeenCalledWith('showSessionBadge')
    expect(edit).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it('无覆盖徽章与空徽章容器：偏离态且模型报 overridden → 仍零徽章', () => {
    const { actions } = actionsOf()
    const state = stateOf({
      draftOf: (field) => (field === 'showSessionBadge' ? 'false' : draftTextOf(WORKTREE_SWITCH_DEFAULTS, field)),
      overriddenOf: () => true,
    })
    const { container } = render(<SettingsCard state={state} actions={actions} t={t} />)

    expect(container.querySelectorAll('[data-tone]')).toHaveLength(0)
    expect(container.textContent).not.toContain('已覆盖')
    expect(container.textContent).not.toContain('已更新')
    expect(container.querySelectorAll('[data-settings-field-row]')).toHaveLength(5)
  })

  it('只读部署（writable=false）→ 五个开关与五枚复位按钮全部禁用', () => {
    render(<SettingsCard state={stateOf({ writable: false })} actions={actionsOf().actions} t={t} />)

    for (const sw of screen.getAllByRole('switch')) {
      expect(sw.hasAttribute('disabled'), sw.getAttribute('aria-label') ?? '').toBe(true)
    }
    for (const button of screen.getAllByRole('button', { name: zh[KEY.settingsResetDefault] })) {
      expect(button.hasAttribute('disabled')).toBe(true)
    }
  })
})

describe('文案两层化（壳 chrome 由 shared 通用层自持）', () => {
  it('本包字典不持有壳 chrome 键（标题 / 描述用通用键名覆盖兜底值）', () => {
    for (const key of [SHELL_KEY.updated, SHELL_KEY.updateFailed, SHELL_KEY.loading]) {
      expect(Object.values(KEY)).not.toContain(key)
      expect(key in zh).toBe(false)
      expect(key in en).toBe(false)
    }
    expect(KEY.title).toBe(SHELL_KEY.title)
    expect(KEY.description).toBe(SHELL_KEY.description)
    expect(zh[KEY.title]).toBe('Git工作树')
    expect(en[KEY.title]).toBe('Git Worktree')
  })
})
