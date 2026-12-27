/**
 * 配置面 schema 与值面用例：把 schema 形状、volatile 标记与默认值真源三处口径钉成契约（要加第二个字段须先改需求与用例）。
 *
 * @module dsh-figma-mcp/tests/host/behaviors/config
 */
import { describe, expect, it } from 'vitest'
import { Config } from '../../../src/host/behaviors/config.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'

interface ResolvedFace {
  enabled: { get(): boolean }
}

const parse = (raw: unknown): ResolvedFace => (Config as unknown as (value: unknown) => ResolvedFace)(raw)

const dict = (): Record<string, { meta?: { volatile?: boolean; default?: unknown } }> =>
  (Config as unknown as { dict: Record<string, { meta?: { volatile?: boolean; default?: unknown } }> }).dict

describe('Config schema（唯一字段 enabled）', () => {
  it('根 dict 恰一个键 enabled（多键即越界到别的插件命名空间）', () => {
    expect(Object.keys(dict())).toEqual(['enabled'])
  })

  it('enabled 带 volatile 标记（漏标 → 不进设置表单）', () => {
    expect(dict().enabled?.meta?.volatile).toBe(true)
  })

  it('enabled 的 schema 默认值为 true', () => {
    expect(dict().enabled?.meta?.default).toBe(true)
  })

  it('值面默认值真源 CONFIG_DEFAULTS 恰为 { enabled: true }', () => {
    expect(CONFIG_DEFAULTS).toEqual({ enabled: true })
  })
})

describe('Config 取值面（volatile 字段输出引用，读值经 .get()）', () => {
  it('缺省输入 → enabled 读值为 true', () => {
    const resolved = parse({})
    expect(Object.keys(resolved)).toEqual(['enabled'])
    expect(typeof resolved.enabled.get).toBe('function')
    expect(resolved.enabled.get()).toBe(true)
  })

  it('round-trip：显式 false 被保留（不被默认值覆盖）', () => {
    expect(parse({ enabled: false }).enabled.get()).toBe(false)
  })
})
