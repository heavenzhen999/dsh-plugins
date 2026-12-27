// @vitest-environment jsdom
/**
 * `registerContextMenuIcons`：单次 `contextMenu.icon` 注入、key 覆盖工作区管理与分叉两行、disposer 可回收。
 */
import { createElement, type ComponentType } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { CONTEXT_MENU_ICON_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import {
  FORK_ENTRY_MENU_ICON_KEY,
  WORKSPACE_MANAGE_MENU_ICON_KEY,
  registerContextMenuIcons,
  type ContextMenuIconSlotProps,
  type ContextMenuSlotsLike,
} from '../../../../src/client/components/menu/context-menu-register.ts'

afterEach(cleanup)

interface RegisterRecord {
  readonly name: string
  readonly key: string
  readonly component: ComponentType<ContextMenuIconSlotProps>
}

interface FakeSlots {
  readonly slots: ContextMenuSlotsLike
  readonly injectCalls: Array<{ name: string; callback: () => Iterable<() => void> }>
  readonly registrations: RegisterRecord[]
  readonly disposed: string[]
  readonly injectDisposedCount: () => number
  readonly registeredOutsideInject: () => number
}

function makeSlots(): FakeSlots {
  const injectCalls: Array<{ name: string; callback: () => Iterable<() => void> }> = []
  const registrations: RegisterRecord[] = []
  const disposed: string[] = []
  let injectDisposedCount = 0
  let registeredOutsideInject = 0
  let insideInject = false
  const slots: ContextMenuSlotsLike = {
    inject(name, callback) {
      injectCalls.push({ name, callback })
      insideInject = true
      let disposers: Array<() => void>
      try {
        disposers = [...callback()]
      } finally {
        insideInject = false
      }
      return () => {
        injectDisposedCount += 1
        for (const dispose of disposers.reverse()) dispose()
      }
    },
    register(spec, component) {
      if (!insideInject) registeredOutsideInject += 1
      registrations.push({ name: spec.name, key: spec.key, component })
      return () => {
        disposed.push(spec.key)
      }
    },
  }
  return {
    slots,
    injectCalls,
    registrations,
    disposed,
    injectDisposedCount: () => injectDisposedCount,
    registeredOutsideInject: () => registeredOutsideInject,
  }
}

function expectedKeys(): string[] {
  return [WORKSPACE_MANAGE_MENU_ICON_KEY, FORK_ENTRY_MENU_ICON_KEY]
}

function componentOf(fake: FakeSlots, key: string): ComponentType<ContextMenuIconSlotProps> {
  const entry = fake.registrations.find((candidate) => candidate.key === key)
  if (entry === undefined) throw new Error(`缺少图标 key 注册：${key}`)
  return entry.component
}

describe('menu/context-menu-register · 图标 key 常量', () => {
  it('工作区管理与分叉的 key 取值符合约定', () => {
    expect(WORKSPACE_MANAGE_MENU_ICON_KEY).toBe('dsh-git-worktree.workspace-manage')
    expect(FORK_ENTRY_MENU_ICON_KEY).toBe('dsh-git-worktree.fork')
  })
})

describe('menu/context-menu-register · 图标槽注册助手', () => {
  it('只调用一次 inject，槽名取共享常量，所有 key 都在注入回调内注册', () => {
    const fake = makeSlots()
    const dispose = registerContextMenuIcons(fake.slots)
    expect(typeof dispose).toBe('function')
    expect(fake.injectCalls).toHaveLength(1)
    expect(fake.injectCalls[0]?.name).toBe(CONTEXT_MENU_ICON_SLOT)
    expect(fake.registeredOutsideInject()).toBe(0)
  })

  it('注册 key 集合覆盖工作区管理与分叉两个图标', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    const keys = fake.registrations.map((entry) => entry.key)
    expect(keys).toEqual(expectedKeys())
    expect(new Set(keys).size).toBe(keys.length)
    expect(fake.registrations.every((entry) => entry.name === CONTEXT_MENU_ICON_SLOT)).toBe(true)
  })

  it('注册的组件按 key 渲染对应宿主图标', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)

    const manage = render(createElement(componentOf(fake, WORKSPACE_MANAGE_MENU_ICON_KEY)))
    expect(manage.container.querySelector('[data-testid="icon-folder-open-16"]')).not.toBeNull()
    manage.unmount()

    const fork = render(createElement(componentOf(fake, FORK_ENTRY_MENU_ICON_KEY)))
    expect(fork.container.querySelector('[data-testid="icon-branch-outline-16"]')).not.toBeNull()
    fork.unmount()
  })

  it('返回的 disposer 回收注入与全部 key 注册', () => {
    const fake = makeSlots()
    const dispose = registerContextMenuIcons(fake.slots)
    expect(fake.disposed).toEqual([])
    dispose()
    expect(fake.injectDisposedCount()).toBe(1)
    expect(fake.disposed).toEqual([...expectedKeys()].reverse())
  })
})
