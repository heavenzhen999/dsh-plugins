/**
 * host-primitives-surface.spec.tsx — 宿主 `Tag` 的观察面纪律（评审 R1 自证）。
 *
 * 真机 `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `Tag` 签名只有
 * `tone` / `className` / `children`，实现体逐个解构、**没有 `...rest`**：除 `data-tone`
 * 之外的属性不会出现在 DOM 上。本包的替身（`packages/dsh-cost-panel/tests/stubs/ui-primitives.ts`）与真机同形。
 *
 * 为什么钉在替身上：用例里的「宿主组件」就是替身，一旦替身比真机宽松（例如给 `Tag` 加回
 * `...rest`、或给 `TagPropsStub` 加 `data-*` 索引签名），把标识属性挂在宿主 `Tag` 上取节点的
 * 写法就会重新变绿，而真机取不到节点——本轮就是栽在这里（4 files / 15 tests 只在替身上成立）。
 *
 * jsdom 环境；本文件只断言 DOM，不渲染业务组件。
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Tag } from '@deepseek-ai/dsh-client-ui-primitives'

afterEach(() => {
  cleanup()
})

describe('宿主 Tag 的属性面', () => {
  it('T1 `tone` 落成 `data-tone`，`className` 与 children 照收', () => {
    const { container } = render(
      <Tag tone="success" className="slot">
        可用
      </Tag>,
    )
    const node = container.querySelector('[data-tone]') as HTMLElement
    expect(node.getAttribute('data-tone')).toBe('success')
    expect(node.className).toBe('slot')
    expect(node.textContent).toBe('可用')
  })

  it('T2 未声明的属性不透传（真机签名没有 `...rest`），替身也不自造标识属性', () => {
    const extra: Record<string, string> = {
      'data-head-part': 'kind',
      'data-instance-kind': 'subscription',
      'data-dialog-kind-pill': '',
    }
    const { container } = render(
      <Tag tone="neutral" {...extra}>
        额度类型
      </Tag>,
    )
    const node = container.querySelector('[data-tone]') as HTMLElement
    expect(node.hasAttribute('data-head-part')).toBe(false)
    expect(node.hasAttribute('data-instance-kind')).toBe(false)
    expect(node.hasAttribute('data-dialog-kind-pill')).toBe(false)
    // 替身私有标记同样不许出现（它不是真机契约，不能当观察面）。
    expect(node.hasAttribute('data-host-tag')).toBe(false)
  })
})
