import { describe, expect, it } from 'vitest'

import {
  createFakeSessionPort,
  createSessionPort,
  type FigmaSessionPort,
} from '../../../src/host/behaviors/session-port.ts'

function session(
  id = 's1',
  parentId?: string,
): { readonly id: string; readonly header?: { readonly parentSession: string } } {
  return parentId === undefined ? { id } : { id, header: { parentSession: parentId } }
}

describe('生产 adapter · 会话级放行记忆', () => {
  it('未记录过的会话 → 未放行', () => {
    const port = createSessionPort()
    expect(port.isAllowed(session(), 'figma_edit')).toBe(false)
  })

  it('rememberAllow 之后该会话放行；另一个会话不受影响', () => {
    const port = createSessionPort()
    const first = session('a')
    const second = session('b')
    port.rememberAllow(first, 'figma_edit')
    expect(port.isAllowed(first, 'figma_edit')).toBe(true)
    expect(port.isAllowed(second, 'figma_edit')).toBe(false)
  })

  it('两个入口分别记忆：放行 edit 不影响 delete', () => {
    const port = createSessionPort()
    const target = session()
    port.rememberAllow(target, 'figma_edit')
    expect(port.isAllowed(target, 'figma_edit')).toBe(true)
    expect(port.isAllowed(target, 'figma_delete')).toBe(false)
  })

  it('同一入口重复 rememberAllow 幂等', () => {
    const port = createSessionPort()
    const target = session()
    port.rememberAllow(target, 'figma_delete')
    port.rememberAllow(target, 'figma_delete')
    expect(port.isAllowed(target, 'figma_delete')).toBe(true)
  })

  it('forget 清空该会话全部放行记录，其它会话不受影响', () => {
    const port = createSessionPort()
    const first = session('a')
    const second = session('b')
    port.rememberAllow(first, 'figma_edit')
    port.rememberAllow(first, 'figma_delete')
    port.rememberAllow(second, 'figma_edit')
    port.forget(first)
    expect(port.isAllowed(first, 'figma_edit')).toBe(false)
    expect(port.isAllowed(first, 'figma_delete')).toBe(false)
    expect(port.isAllowed(second, 'figma_edit')).toBe(true)
  })

  it('forget 之后再次放行仍可记录（撤销不是终态）', () => {
    const port = createSessionPort()
    const target = session()
    port.rememberAllow(target, 'figma_edit')
    port.forget(target)
    port.rememberAllow(target, 'figma_edit')
    expect(port.isAllowed(target, 'figma_edit')).toBe(true)
  })

  it('非对象会话（undefined / null / 字符串 / 数字）→ 一律未放行，且记录与撤销都不抛错', () => {
    const port = createSessionPort()
    for (const bad of [undefined, null, 'session-id', 42]) {
      expect(port.isAllowed(bad, 'figma_edit')).toBe(false)
      expect(() => port.rememberAllow(bad, 'figma_edit')).not.toThrow()
      expect(() => port.forget(bad)).not.toThrow()
    }
  })

  it('forget 未记录过的会话不抛错', () => {
    const port = createSessionPort()
    expect(() => port.forget(session())).not.toThrow()
  })
})

describe('测试 adapter · 同语义替身', () => {
  it('与生产 adapter 一样按会话记忆放行', () => {
    const port = createFakeSessionPort()
    const target = session()
    expect(port.isAllowed(target, 'figma_edit')).toBe(false)
    port.rememberAllow(target, 'figma_edit')
    expect(port.isAllowed(target, 'figma_edit')).toBe(true)
    port.forget(target)
    expect(port.isAllowed(target, 'figma_edit')).toBe(false)
  })

  it('remembered 按调用顺序记录条目', () => {
    const port = createFakeSessionPort()
    const target = session()
    port.rememberAllow(target, 'figma_edit')
    port.rememberAllow(target, 'figma_delete')
    expect(port.remembered.map((record) => record.toolName)).toEqual(['figma_edit', 'figma_delete'])
  })

  it('forgotten 统计撤销次数', () => {
    const port = createFakeSessionPort()
    port.forget(session())
    port.forget(session())
    expect(port.forgotten).toBe(2)
  })

  it('setAllowed 预置放行态（等价于历史里已授权过）', () => {
    const port = createFakeSessionPort()
    const target = session()
    port.setAllowed(target, 'figma_delete')
    expect(port.isAllowed(target, 'figma_delete')).toBe(true)
    expect(port.remembered).toHaveLength(0)
  })

  it('非对象会话同样安全降级', () => {
    const port = createFakeSessionPort()
    expect(port.isAllowed(undefined, 'figma_edit')).toBe(false)
    expect(() => port.rememberAllow(null, 'figma_edit')).not.toThrow()
  })

  it('两个 adapter 都满足同一 FigmaSessionPort 接口', () => {
    const adapters: FigmaSessionPort[] = [createSessionPort(), createFakeSessionPort()]
    for (const port of adapters) {
      expect(typeof port.isAllowed).toBe('function')
      expect(typeof port.rememberAllow).toBe('function')
      expect(typeof port.isAllowedInChain).toBe('function')
      expect(typeof port.parentSessionId).toBe('function')
      expect(typeof port.forget).toBe('function')
    }
  })
})

describe('血缘链查询 · 子 agent 继承父会话放行', () => {
  const adapters = [
    ['生产', () => createSessionPort()],
    ['测试', () => createFakeSessionPort()],
  ] as const

  it.each(adapters)('%s adapter：自身放行即命中', (_label, make) => {
    const port = make()
    const self = session('self', 'parent')
    port.rememberAllow(self, 'figma_edit')
    expect(port.isAllowedInChain(self, 'figma_edit')).toBe(true)
  })

  it.each(adapters)('%s adapter：一跳继承 —— 父会话放行、子会话无记录也命中（无需 resolveSession）', (_label, make) => {
    const port = make()
    const parent = session('parent')
    const child = session('child', 'parent')
    port.rememberAllow(parent, 'figma_edit')
    expect(port.isAllowed(child, 'figma_edit')).toBe(false)
    expect(port.isAllowedInChain(child, 'figma_edit')).toBe(true)
  })

  it.each(adapters)('%s adapter：入口各自独立 —— 父放行 edit 不放过子的 delete', (_label, make) => {
    const port = make()
    port.rememberAllow(session('parent'), 'figma_edit')
    expect(port.isAllowedInChain(session('child', 'parent'), 'figma_delete')).toBe(false)
  })

  it.each(adapters)('%s adapter：父会话撤销后子会话立即失效（每次实时向上查）', (_label, make) => {
    const port = make()
    const parent = session('parent')
    const child = session('child', 'parent')
    port.rememberAllow(parent, 'figma_edit')
    expect(port.isAllowedInChain(child, 'figma_edit')).toBe(true)
    port.forget(parent)
    expect(port.isAllowedInChain(child, 'figma_edit')).toBe(false)
  })

  // degrade: figma-mcp-sessions
  it('两跳继承需要 resolveSession：缺省时停在直接父会话，不猜测祖父', () => {
    const port = createSessionPort()
    port.rememberAllow(session('grandparent'), 'figma_edit')
    const grandchild = session('grandchild', 'parent')
    expect(port.isAllowedInChain(grandchild, 'figma_edit')).toBe(false)
  })

  it('两跳继承：装配 resolveSession 后可沿血缘命中祖父会话的放行', () => {
    const grandparent = session('grandparent')
    const parent = session('parent', 'grandparent')
    const port = createSessionPort({
      resolveSession: (id) => (id === 'parent' ? parent : id === 'grandparent' ? grandparent : undefined),
    })
    port.rememberAllow(grandparent, 'figma_delete')
    expect(port.isAllowedInChain(session('grandchild', 'parent'), 'figma_delete')).toBe(true)
  })

  it('多跳解析链遇到成环不死循环：自引用会话直接判未放行', () => {
    const loop = session('loop', 'loop')
    const port = createSessionPort({ resolveSession: () => loop })
    expect(port.isAllowedInChain(loop, 'figma_edit')).toBe(false)
  })

  it('parentSessionId 只读 header.parentSession：根会话与畸形取值一律 undefined', () => {
    const port = createSessionPort()
    expect(port.parentSessionId(session('root'))).toBeUndefined()
    expect(port.parentSessionId({ id: 'x', header: { parentSession: 42 } })).toBeUndefined()
    expect(port.parentSessionId('not-a-session')).toBeUndefined()
    expect(port.parentSessionId(session('child', 'root'))).toBe('root')
  })
})
