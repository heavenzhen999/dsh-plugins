/**
 * 创建面的**默认命名**与**原样保存**。
 *
 * 与端点用例的分工：那个文件走端点、钉「一次请求 → 一次落盘」；本文件直接钉两个纯函数（`draftFromBody` 与 `defaultLabelFor`）的口径。
 *
 * @module dsh-cost-panel/tests/host/routes/instance-label
 */
import { describe, expect, it } from 'vitest'
import type { ConfigProviderInstance } from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { defaultLabelFor, draftFromBody } from '../../../src/host/routes/instance-ops.ts'

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主订阅',
    sourceProviderId: 'deepseek',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

/** 取 `draftFromBody` 的 label（失败即抛，免得断言落在 `undefined` 上恒真）。 */
function draftLabelOf(body: unknown): string {
  const draft = draftFromBody(body)
  if (!draft.ok) throw new Error(`草稿校验失败：${draft.code}`)
  return draft.value.label
}

describe('6.2 原样保存（需求 1.3 / 1.5「不做裁剪或去重改写」）', () => {
  it('S1 含首尾空白 / 内嵌制表符 / 非 ASCII 的名称逐字进入草稿（`toBe`，不是折叠比对）', () => {
    const raw = '  个人 订阅\t（旧）　- 2 '
    const label = draftLabelOf({ sourceProviderId: 'deepseek', kind: 'deepseek', label: raw })
    expect(label).toBe(raw)
    expect(label).not.toBe(raw.trim())
  })

  it('S2 只含空白的名称不算「缺名称」：原样保存，不兜底成 provider 名', () => {
    const label = draftLabelOf({ sourceProviderId: 'deepseek', kind: 'deepseek', label: '   ' })
    // 与「缺名称」分支的产出（`DeepSeek`）不同：若实现把空白也判成缺名，这里会红。
    expect(label).toBe('   ')
    expect(label).not.toBe('DeepSeek')
  })

  it('S3 键缺省 = 空串（草稿层不做默认命名，缺名兜底只落在端点的追加点）', () => {
    // 单点落点证据：纯函数只交回「未命名」这一事实，不自己拼 provider 名——否则端点与纯函数两处都会兜底，序号唯一性就没有唯一串行点。
    const label = draftLabelOf({ sourceProviderId: 'deepseek', kind: 'deepseek' })
    expect(label).toBe('')
  })

  it('S4 同一 provider 下的显式重名照存（去重改写只作用于缺名称这一支）', () => {
    const label = draftLabelOf({ sourceProviderId: 'deepseek', kind: 'deepseek', label: '备用' })
    expect(label).toBe('备用')
  })
})

describe('6.2 默认命名（需求 1.5「provider 名 + 同 provider 下重名追加序号」）', () => {
  it('L1 无同 provider 实例 → 基名 = provider 品牌名', () => {
    expect(defaultLabelFor('deepseek', [])).toBe('DeepSeek')
    expect(defaultLabelFor('opencode-go', [])).toBe('OpenCode Go')
  })

  it('L2 基名被占用 → 追加 ` 2`；连占两个 → ` 3`（自 2 起，逐字可追溯）', () => {
    const base = defaultLabelFor('deepseek', [])
    const second = defaultLabelFor('deepseek', [makeInstance({ label: base })])
    const third = defaultLabelFor('deepseek', [makeInstance({ label: base }), makeInstance({ id: 'b', label: second })])

    expect(second).toBe(`${base} 2`)
    expect(second.slice(0, base.length)).toBe(base)
    expect(third).toBe(`${base} 3`)
  })

  it('L3 取第一个空闲序号：中间被删掉后空位要回填', () => {
    const base = defaultLabelFor('deepseek', [])
    const existing = [makeInstance({ label: base }), makeInstance({ id: 'b', label: `${base} 3` })]
    expect(defaultLabelFor('deepseek', existing)).toBe(`${base} 2`)
  })

  it('L4 占用只看同一 provider：别家同名不算冲突', () => {
    const existing = [makeInstance({ sourceProviderId: 'openrouter', kind: 'openrouter', label: 'DeepSeek' })]
    expect(defaultLabelFor('deepseek', existing)).toBe('DeepSeek')
    expect(defaultLabelFor('openrouter', existing)).toBe('OpenRouter')
    const withBase = [
      ...existing,
      makeInstance({ id: 'b', sourceProviderId: 'openrouter', kind: 'openrouter', label: 'OpenRouter' }),
    ]
    expect(defaultLabelFor('openrouter', withBase)).toBe('OpenRouter 2')
  })

  it('L5 空名实例占的是基名（展示层回退成 provider 名，故它已经叫基名了）', () => {
    const empty = makeInstance({ label: '' })
    expect(defaultLabelFor('deepseek', [empty])).toBe('DeepSeek 2')
  })

  it('L6 用户自起名与基名不同 → 不占基名（只在真重名时追号）', () => {
    const named = [makeInstance({ label: '个人' })]
    expect(defaultLabelFor('deepseek', named)).toBe('DeepSeek')
    // 但用户起的名字本身被占用时也追号——否则两张卡会同名（同名判定范围 = 同 provider 下全部名）。
    const twice = [...named, makeInstance({ id: 'b', label: 'DeepSeek' })]
    expect(defaultLabelFor('deepseek', twice)).toBe('DeepSeek 2')
  })
})

describe('1.2 实例写入校验（需求 4.1 / 2.6）', () => {
  it('D1 通道不属预置五家：opencode-go-2 通道 + opencode-go 方案进入草稿', () => {
    const draft = draftFromBody({ sourceProviderId: 'opencode-go-2', kind: 'opencode-go' })
    expect(draft.ok).toBe(true)
    if (!draft.ok) return
    expect(draft.value.sourceProviderId).toBe('opencode-go-2')
    expect(draft.value.kind).toBe('opencode-go')
  })

  it('D2 通道为空串被拒（invalid-field）', () => {
    const draft = draftFromBody({ sourceProviderId: '', kind: 'deepseek' })
    expect(draft.ok).toBe(false)
    if (draft.ok) return
    expect(draft.code).toBe('invalid-field')
  })

  it('D3 通道非字符串被拒（invalid-field）', () => {
    const draft = draftFromBody({ sourceProviderId: 42, kind: 'deepseek' })
    expect(draft.ok).toBe(false)
    if (draft.ok) return
    expect(draft.code).toBe('invalid-field')
  })

  it('D4 方案不在五套内被拒（unknown-kind）', () => {
    const draft = draftFromBody({ sourceProviderId: 'opencode-go-2', kind: 'api-key' })
    expect(draft.ok).toBe(false)
    if (draft.ok) return
    expect(draft.code).toBe('unknown-kind')
  })

  it('D5 非五家通道的默认名回落通道原名', () => {
    expect(defaultLabelFor('opencode-go-2', [])).toBe('opencode-go-2')
  })
})
