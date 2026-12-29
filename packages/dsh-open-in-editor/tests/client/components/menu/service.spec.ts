// @vitest-environment jsdom
/**
 * 装配类断言：真 cordis 树跨 fiber 服务可达性。
 */
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { apply, inject } from '../../../../src/client/index.ts'
import { OPEN_IN_EDITOR_MENU_SERVICE } from '../../../../src/client/components/menu/service.ts'
import { CONTEXT_MENU_ICON_SLOT, PLUGINS_BUNDLE_CONFIG_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'

function fakeSlots(): {
  impl: {
    inject: (slot: string) => () => void
    register: () => () => void
    spec: (key: string) => unknown
    subscribe: (key: string, fn: () => void) => () => void
  }
  injectCalls: string[]
} {
  const injectCalls: string[] = []
  return {
    impl: {
      inject: (slot: string) => {
        injectCalls.push(slot)
        return () => {}
      },
      register: () => () => {},
      spec: (_key: string): unknown => undefined,
      subscribe:
        (_key: string, _fn: () => void): (() => void) =>
        () => {},
    },
    injectCalls,
  }
}

function fakeConfigForms(): { get: () => unknown } {
  return {
    get: () => ({
      getSnapshot: () => ({
        status: 'ready' as const,
        value: {},
        base: undefined,
        user: undefined,
        revision: 1,
        writable: true,
        mode: 'host' as const,
      }),
      subscribe: () => () => {},
      set: async () => {},
      unset: async () => {},
    }),
  }
}

function fakeLocale(): { register: () => () => void; bind: () => (key: string) => string } {
  return {
    register: () => () => {},
    bind: () => (key: string) => key,
  }
}

function fakeSessions(): { list: { getSnapshot: () => { items: never[] } } } {
  return { list: { getSnapshot: () => ({ items: [] }) } }
}

function fakeWorkspaces(): { list: { getSnapshot: () => { items: never[] } } } {
  return { list: { getSnapshot: () => ({ items: [] }) } }
}

function fakeContextMenus(): {
  impl: { register: (contribution: { id: string }) => () => void; notify: () => void }
  registered: string[]
} {
  const registered: string[] = []
  return {
    impl: {
      register: (contribution) => {
        registered.push(contribution.id)
        return () => {}
      },
      notify: () => {},
    },
    registered,
  }
}

async function mountPlugin(
  declaredInject: readonly string[],
  provideSettings: boolean,
  provideSessions = true,
): Promise<{
  root: Context
  slots: ReturnType<typeof fakeSlots>
  fiber: ReturnType<Context['plugin']>
}> {
  const root = new Context()
  const slots = fakeSlots()
  await root.plugin({
    name: 'fake-slots',
    inject: [],
    apply: (ctx: Context) => ctx.provide('slots', slots.impl),
  })
  if (provideSessions) {
    await root.plugin({
      name: 'fake-sessions',
      inject: [],
      apply: (ctx: Context) => ctx.provide('sessions', fakeSessions()),
    })
  }
  await root.plugin({
    name: 'fake-workspaces',
    inject: [],
    apply: (ctx: Context) => ctx.provide('workspaces', fakeWorkspaces()),
  })
  await root.plugin({
    name: 'fake-locale',
    inject: [],
    apply: (ctx: Context) => ctx.provide('locale', fakeLocale()),
  })
  if (provideSettings) {
    await root.plugin({
      name: 'fake-settings',
      inject: [],
      apply: (ctx: Context) => ctx.provide('configForms', fakeConfigForms()),
    })
  }
  const fiber = root.plugin({
    name: 'ui-open-in-editor',
    inject: [...declaredInject],
    apply: (ctx: Context) => apply(ctx),
  })
  return { root, slots, fiber }
}

describe('01 · menu/service · 装配类断言（真 cordis 树跨 fiber 可达）', () => {
  it('静态契约：inject = 三必选服务（slots/locale/workspaces）；可选服务 configForms/sessions 不进 inject', () => {
    expect(inject).toEqual(['slots', 'locale', 'workspaces'])
    expect(OPEN_IN_EDITOR_MENU_SERVICE).toBe('openInEditorMenu')
  })

  it('正向：服务齐备 → apply 注册设置卡；**跨 fiber** `ctx.get("openInEditorMenu")` 取到 face 且 OpenInAppMenu 为函数', async () => {
    const { root, slots, fiber } = await mountPlugin(inject, true)
    await fiber
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const face = root.get(OPEN_IN_EDITOR_MENU_SERVICE) as { OpenInAppMenu?: unknown } | undefined
    expect(face).toBeDefined()
    expect(typeof face?.OpenInAppMenu).toBe('function')
    await root.fiber.dispose()
  })

  it('fail-open：未提供 configForms → apply 仍完成装配，照常 provide face 并在早退前注册设置卡（按默认值成页）', async () => {
    const { root, slots, fiber } = await mountPlugin(inject, false)
    await fiber
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const face = root.get(OPEN_IN_EDITOR_MENU_SERVICE) as { OpenInAppMenu?: unknown } | undefined
    expect(typeof face?.OpenInAppMenu).toBe('function')
    await root.fiber.dispose()
  })

  it('fail-open：未提供 sessions → apply 不抛错，设置卡与 face 照常（会话 cwd 回落到模块内兜底）', async () => {
    const { root, slots, fiber } = await mountPlugin(inject, true, false)
    await fiber
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    const face = root.get(OPEN_IN_EDITOR_MENU_SERVICE) as { OpenInAppMenu?: unknown } | undefined
    expect(typeof face?.OpenInAppMenu).toBe('function')
    await root.fiber.dispose()
  })

  it('contextMenus 晚于本插件就绪：服务出现后补挂图标槽、会话菜单与工作区菜单贡献', async () => {
    const { root, slots, fiber } = await mountPlugin(inject, true)
    await fiber
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])

    const menus = fakeContextMenus()
    await root.plugin({
      name: 'late-context-menus',
      inject: [],
      apply: (ctx: Context) => ctx.provide('contextMenus', menus.impl),
    })
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0)
    })

    expect(menus.registered).toEqual([
      'dsh-open-in-editor.openWith',
      'dsh-open-in-editor.openWith',
      'dsh-open-in-editor.workspace',
    ])
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONTEXT_MENU_ICON_SLOT])
    await root.fiber.dispose()
  })

  it('旧工作区注入已移除：inject 缺 workspaces 时 apply 不访问 workspaces，照常完成注册', async () => {
    const buggy = inject.filter((name) => name !== 'workspaces')
    const { root, slots, fiber } = await mountPlugin(buggy, true)
    await fiber
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    await root.fiber.dispose()
  })

  it('正向：三必选 + 两可选服务齐备 → 第 7 步装配完成；fiber dispose 可回收（无残留、不抛）', async () => {
    const { root, slots, fiber } = await mountPlugin(inject, true)
    await fiber
    expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    await expect(root.fiber.dispose()).resolves.toBeUndefined()
  })
})
