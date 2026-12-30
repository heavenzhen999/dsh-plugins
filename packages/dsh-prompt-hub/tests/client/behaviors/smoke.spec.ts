import { Context } from '@deepseek-ai/cordis'
import { describe, expect, it } from 'vitest'
import * as host from '../../../src/host/index.ts'
import * as client from '../../../src/client/index.ts'

interface FakeClientContext {
  effect(setup: () => unknown): () => void
  locale: {
    register(ns: string, dicts: Record<string, Record<string, string>>): unknown
  }
}

function createFakeClientContext() {
  const registered: Array<{ ns: string; dicts: Record<string, Record<string, string>> }> = []
  const ctx: FakeClientContext = {
    effect: (setup) => {
      const disposer = setup()
      return typeof disposer === 'function' ? (disposer as () => void) : () => {}
    },
    locale: {
      register: (ns, dicts) => {
        registered.push({ ns, dicts })
        return () => {}
      },
    },
  }
  return { ctx, registered }
}

describe('包骨架 smoke', () => {
  it('host 入口安静退化；client 入口注册本包字典骨架', () => {
    const config = {
      provider: { get: () => '' },
      model: { get: () => '' },
      promptButtonEnabled: { get: () => true },
      clipButtonEnabled: { get: () => true },
      clipAnchorDirection: { get: () => 'down' as const },
      polishButtonEnabled: { get: () => true },
    }
    expect(host.apply(new Context(), config)).toBeUndefined()

    expect(client.inject).toContain('locale')
    const { ctx, registered } = createFakeClientContext()
    expect(() => {
      client.apply(ctx as unknown as Parameters<typeof client.apply>[0])
    }).not.toThrow()

    expect(registered).toHaveLength(1)
    const [entry] = registered
    expect(entry.ns).toBe('heavenzhen999-dsh-prompt-hub')
    const zhKeys = Object.keys(entry.dicts.zh).sort()
    const enKeys = Object.keys(entry.dicts.en).sort()
    expect(zhKeys.length).toBeGreaterThan(0)
    expect(enKeys).toEqual(zhKeys)
  })
})
