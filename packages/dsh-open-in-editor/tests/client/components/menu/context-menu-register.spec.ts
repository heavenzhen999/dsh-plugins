// @vitest-environment jsdom
/**
 * `registerContextMenuIcons`：单次 `contextMenu.icon` 注入、key 覆盖名册编辑器（含 `terminal`）、复制行与父动作、
 * 父动作槽改用官方同款箭头图标而其它槽不变、槽组件把宿主注入的 `icon.src` 传给菜单图标组件、disposer 可回收。
 */
import { createElement, type ComponentType } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { IconCopyOutlineRegular, IconRightUpOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { CONTEXT_MENU_ICON_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import {
  OPEN_WITH_MENU_ICON_KEY,
  registerContextMenuIcons,
  type ContextMenuIconSlotProps,
  type ContextMenuSlotsLike,
} from '../../../../src/client/components/menu/context-menu-register.ts'
import { iconOf } from '../../../../src/client/components/menu/icon-paths.ts'
import { EDITOR_ORDER } from '../../../../src/shared/editor-catalog.ts'

afterEach(cleanup)

function dataUriOf(id: string): string {
  return `data:image/png;base64,${Buffer.from(`context-menu-icon:${id}`).toString('base64')}`
}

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
  const keys: string[] = []
  for (const id of EDITOR_ORDER) {
    keys.push(`dsh-open-in-editor.editor.${id}`, `dsh-open-in-editor.editor.default.${id}`)
  }
  keys.push('dsh-open-in-editor.copy-path', OPEN_WITH_MENU_ICON_KEY)
  return keys
}

function componentOf(fake: FakeSlots, key: string): ComponentType<ContextMenuIconSlotProps> {
  const entry = fake.registrations.find((candidate) => candidate.key === key)
  if (entry === undefined) throw new Error(`缺少图标 key 注册：${key}`)
  return entry.component
}

describe('menu/context-menu-register · 图标槽注册助手', () => {
  it('只调用一次 inject，槽名取共享常量，所有 key 都在注入回调内注册', () => {
    const fake = makeSlots()
    const dispose = registerContextMenuIcons(fake.slots)
    expect(typeof dispose).toBe('function')
    expect(fake.injectCalls).toHaveLength(1)
    expect(fake.injectCalls[0]?.name).toBe(CONTEXT_MENU_ICON_SLOT)
    expect(fake.registeredOutsideInject()).toBe(0)
  })

  it('注册 key 集合等于名册全部编辑器普通/默认 key（含 terminal）、复制目录 key 与打开方式父动作 key', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    const keys = fake.registrations.map((entry) => entry.key)
    expect(OPEN_WITH_MENU_ICON_KEY).toBe('dsh-open-in-editor.open-with')
    expect(keys).toEqual(expectedKeys())
    expect(keys).toContain('dsh-open-in-editor.editor.terminal')
    expect(keys).toContain('dsh-open-in-editor.editor.default.terminal')
    expect(keys).toContain('dsh-open-in-editor.copy-path')
    expect(keys).toContain(OPEN_WITH_MENU_ICON_KEY)
    expect(new Set(keys).size).toBe(keys.length)
    expect(fake.registrations.every((entry) => entry.name === CONTEXT_MENU_ICON_SLOT)).toBe(true)
  })

  it('注册的组件按 key 渲染对应图标变体（普通/默认/复制），普通与默认透传传入的 src', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    const src = dataUriOf('vscode')

    const regular = render(
      createElement(componentOf(fake, 'dsh-open-in-editor.editor.vscode'), {
        icon: { key: 'dsh-open-in-editor.editor.vscode', src },
      }),
    )
    expect(regular.container.querySelector('img')?.getAttribute('src')).toBe(src)
    expect(regular.container.querySelector('svg')).toBeNull()
    regular.unmount()

    const defaultIcon = render(
      createElement(componentOf(fake, 'dsh-open-in-editor.editor.default.vscode'), {
        icon: { key: 'dsh-open-in-editor.editor.default.vscode', src },
      }),
    )
    expect(defaultIcon.container.querySelector('img')?.getAttribute('src')).toBe(src)
    expect(defaultIcon.container.querySelectorAll('svg')).toHaveLength(1)
    defaultIcon.unmount()

    const copy = render(createElement(componentOf(fake, 'dsh-open-in-editor.copy-path')))
    expect(copy.container.querySelector('img')).toBeNull()
    expect(copy.container.querySelectorAll('svg')).toHaveLength(1)
  })

  it('槽组件把宿主注入的 icon.src 传给菜单图标组件（普通/默认，含 terminal）', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    for (const id of ['vscode', 'terminal', 'qoder']) {
      const src = dataUriOf(id)
      const regular = render(
        createElement(componentOf(fake, `dsh-open-in-editor.editor.${id}`), {
          icon: { key: `dsh-open-in-editor.editor.${id}`, src },
        }),
      )
      expect(regular.container.querySelector('img')?.getAttribute('src'), `${id} 普通图标未取 src`).toBe(src)
      expect(regular.container.querySelector('svg')).toBeNull()
      regular.unmount()

      const defaultIcon = render(
        createElement(componentOf(fake, `dsh-open-in-editor.editor.default.${id}`), {
          icon: { key: `dsh-open-in-editor.editor.default.${id}`, src },
        }),
      )
      expect(defaultIcon.container.querySelector('img')?.getAttribute('src'), `${id} 默认图标未取 src`).toBe(src)
      expect(defaultIcon.container.querySelectorAll('svg')).toHaveLength(1)
      defaultIcon.unmount()
    }
  })

  it('未注入 icon 或 src 缺失/空串时回落随包线稿', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    const missingCases: ContextMenuIconSlotProps[] = [
      {},
      { icon: { key: 'dsh-open-in-editor.editor.vscode' } },
      { icon: { key: 'dsh-open-in-editor.editor.vscode', src: '' } },
    ]
    for (const props of missingCases) {
      const regular = render(createElement(componentOf(fake, 'dsh-open-in-editor.editor.vscode'), props))
      expect(regular.container.querySelector('img')).toBeNull()
      const svg = regular.container.querySelector('svg')
      expect(svg).not.toBeNull()
      expect(svg?.getAttribute('viewBox')).toBe('0 0 16 16')
      expect(svg?.querySelectorAll('path').length).toBe(iconOf('vscode').d.length)
      regular.unmount()
    }

    const defaultIcon = render(createElement(componentOf(fake, 'dsh-open-in-editor.editor.default.vscode')))
    expect(defaultIcon.container.querySelector('img')).toBeNull()
    expect(defaultIcon.container.querySelectorAll('svg')).toHaveLength(2)
    defaultIcon.unmount()
  })

  it('父动作 key 渲染官方同款箭头图标（IconRightUpOutlineRegular，14px），不走内联图像分支', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    const parent = render(
      createElement(componentOf(fake, OPEN_WITH_MENU_ICON_KEY), {
        icon: { key: OPEN_WITH_MENU_ICON_KEY, src: dataUriOf('parent') },
      }),
    )
    expect(parent.container.querySelector('img'), '父项图标仍走内联图像分支').toBeNull()
    const svg = parent.container.querySelector('svg')
    expect(svg, '父项图标未渲染 SVG').not.toBeNull()
    expect(svg?.getAttribute('viewBox')).toBe('0 0 16 16')
    expect(svg?.getAttribute('width')).toBe('14')
    expect(svg?.querySelectorAll('path').length, '父项图标仍为编辑器线稿').toBe(0)
    const reference = render(createElement(IconRightUpOutlineRegular, { size: 14 }))
    expect(parent.container.innerHTML, '父项图标与官方箭头图标不同款').toBe(reference.container.innerHTML)
    reference.unmount()
  })

  it('既有编辑器普通/默认与复制目录图标未回归：父项换图标只改父项槽', () => {
    const fake = makeSlots()
    registerContextMenuIcons(fake.slots)
    const src = dataUriOf('vscode')

    const regular = render(
      createElement(componentOf(fake, 'dsh-open-in-editor.editor.vscode'), {
        icon: { key: 'dsh-open-in-editor.editor.vscode', src },
      }),
    )
    expect(regular.container.querySelector('img')?.getAttribute('src')).toBe(src)
    expect(regular.container.querySelector('svg'), '编辑器普通态改为线稿渲染').toBeNull()
    regular.unmount()

    const defaultIcon = render(
      createElement(componentOf(fake, 'dsh-open-in-editor.editor.default.vscode'), {
        icon: { key: 'dsh-open-in-editor.editor.default.vscode', src },
      }),
    )
    expect(defaultIcon.container.querySelector('img')?.getAttribute('src')).toBe(src)
    expect(defaultIcon.container.querySelectorAll('svg'), '默认态未保留对勾标记').toHaveLength(1)
    defaultIcon.unmount()

    const copy = render(createElement(componentOf(fake, 'dsh-open-in-editor.copy-path')))
    expect(copy.container.querySelector('img')).toBeNull()
    const copySvg = copy.container.querySelector('svg')
    expect(copySvg?.getAttribute('viewBox')).toBe('0 0 16 16')
    const copyReference = render(createElement(IconCopyOutlineRegular, { size: 14 }))
    expect(copySvg?.innerHTML, '复制目录图标不再是宿主复制图标').toBe(
      copyReference.container.querySelector('svg')?.innerHTML,
    )
    expect(copySvg?.querySelectorAll('path').length, '复制目录图标被编辑器线稿顶替').toBe(0)
    copyReference.unmount()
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
