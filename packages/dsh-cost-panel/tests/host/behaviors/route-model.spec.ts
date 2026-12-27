/**
 * 路由数据模型与配置面：条目键集、限制模式两档、跳过原因六值、结论四字段；键集守护一律走类型级互斥（`ExactKeys`），`Object.keys` 快照给契约加字段时不会红。
 *
 * @module dsh-cost-panel/tests/host/behaviors/route-model
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LIMIT_MODE,
  DEFAULT_ROUTE_WINDOW,
  LIMIT_MODES,
  ROUTE_CONFIG_DEFAULTS,
  ROUTE_SKIP_REASONS,
  ROUTE_WINDOWS,
} from '../../../src/shared/route.ts'
import type {
  LimitMode,
  RouteConfig,
  RouteEntry,
  RouteEntryVerdict,
  RouteRecommendation,
  RouteSkipReason,
  RouteVerdict,
  RouteWindow,
} from '../../../src/shared/route.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { limitModeOf } from '../../../src/shared/config-runtime.ts'
import type { ModelCandidate } from '../../../src/shared/types/index.ts'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'

/** `T` 必须是字面量 `true`，否则类型检查失败（本文件的假值型断言即红）。 */
type AssertTrue<T extends true> = T

/**
 * 键集**恰好**相等：`T` 不多于 `K`（反向）且 `K` 不多于 `T`（正向）。
 *
 * 与 `Object.keys()` 快照的区别：给 `T` 加一个字段，本类型立刻变 `false`，
 * `AssertTrue<false>` 在 `tsc` 阶段报错——契约漂移被门禁挡住，而不是靠用例作者记得改。
 */
type ExactKeys<T, K extends string> = [Exclude<keyof T, K>] extends [never]
  ? [Exclude<K, keyof T>] extends [never]
    ? true
    : false
  : false

/**
 * 字符串字面量联合的**成员面**恰好相等（双向覆盖）。
 *
 * 与 {@link ExactKeys} 分开：`keyof T` 对字符串字面量联合会退化成 `String.prototype` 的
 * 方法键（`'toString' | 'charAt' | …`），不表达成员集合，故成员表断言用 `[T] extends [K]`
 * 的联合包含关系。
 */
type ExactMembers<T extends string, K extends string> = [T] extends [K] ? ([K] extends [T] ? true : false) : false

/** 段位声明成员面：三项必须全覆盖（少一项 / 多一项都是类型错误）。 */
const WINDOW_MATRIX: Readonly<Record<RouteWindow, true>> = {
  offPeak: true,
  peak: true,
  both: true,
}

const LIMIT_MODE_MATRIX: Readonly<Record<LimitMode, true>> = {
  threshold: true,
  unavailable: true,
}

/**
 * 跳过原因成员面：六值 = 四类窗口原因 + `instance-broken`（损坏实例）+ `lower-priority`（顺序语义）。
 */
const SKIP_REASON_MATRIX: Readonly<Record<RouteSkipReason, true>> = {
  'instance-broken': true,
  'out-of-window': true,
  'status-missing': true,
  'threshold-reached': true,
  unavailable: true,
  'lower-priority': true,
}

const WINDOW_SKIP_REASONS: readonly RouteSkipReason[] = [
  'threshold-reached',
  'unavailable',
  'status-missing',
  'out-of-window',
]

const parsed = (raw: unknown): { route?: { entries: RouteEntry[]; limitModeByInstance: Record<string, LimitMode> } } =>
  (
    ConfigSchema as unknown as (value: unknown) => {
      route?: { entries: RouteEntry[]; limitModeByInstance: Record<string, LimitMode> }
    }
  )(raw)

describe('RouteWindow · 时段声明（需求 2.1）', () => {
  it('恰为三个取值，顺序固定为 仅闲时 / 仅忙时 / 两者皆可', () => {
    expect(ROUTE_WINDOWS).toEqual(['offPeak', 'peak', 'both'])
    expect(Object.keys(WINDOW_MATRIX).sort()).toEqual([...ROUTE_WINDOWS].sort())
  })

  it('全角：ROUTE_WINDOWS 与 `RouteWindow` 成员面互为子集（不多不少）', () => {
    const registered: readonly RouteWindow[] = ROUTE_WINDOWS
    expect(registered).toHaveLength(3)
    expect(Object.keys(WINDOW_MATRIX)).toHaveLength(ROUTE_WINDOWS.length)
  })

  it('缺省为「两者皆可」', () => {
    expect(DEFAULT_ROUTE_WINDOW).toBe('both')
    expect(ROUTE_WINDOWS).toContain(DEFAULT_ROUTE_WINDOW)
  })
})

describe('LimitMode · 限制模式（需求 3.1）', () => {
  it('恰为两档：阈值限制 / 不可用限制', () => {
    expect(LIMIT_MODES).toEqual(['threshold', 'unavailable'])
    expect(Object.keys(LIMIT_MODE_MATRIX).sort()).toEqual([...LIMIT_MODES].sort())
  })

  it('缺省为阈值档（缺键即阈值档，与设计 Logical Data Model 一致）', () => {
    expect(DEFAULT_LIMIT_MODE).toBe('threshold')
    expect(LIMIT_MODES).toContain(DEFAULT_LIMIT_MODE)
  })
})

describe('RouteSkipReason · 跳过原因六值（需求 5.2 / 8.4 + 顺序语义）', () => {
  it('恰为六值，集合与类型成员面一致', () => {
    expect([...ROUTE_SKIP_REASONS].sort()).toEqual(Object.keys(SKIP_REASON_MATRIX).sort())
    expect(ROUTE_SKIP_REASONS).toHaveLength(6)
  })

  it('四类窗口原因齐备：达到阈值 / 额度不可用 / 状态缺失 / 不在适用时段', () => {
    for (const reason of WINDOW_SKIP_REASONS) {
      expect(ROUTE_SKIP_REASONS, reason).toContain(reason)
    }
  })

  it('「实例已损坏」是第五值，且不属于四类窗口原因', () => {
    expect(ROUTE_SKIP_REASONS).toContain('instance-broken')
    expect(WINDOW_SKIP_REASONS).not.toContain('instance-broken')
  })

  it('「可用但优先级低」是第六值，且不属于四类窗口原因', () => {
    expect(ROUTE_SKIP_REASONS).toContain('lower-priority')
    expect(WINDOW_SKIP_REASONS).not.toContain('lower-priority')
  })
})

describe('RouteEntry · 条目形状（需求 1.1 / 2.1）', () => {
  it('四必填键 + 可选思考等级；思考等级缺省即该模型默认档', () => {
    const minimal: RouteEntry = { id: 'entry-1', instanceId: 'inst-1', model: 'gpt-5', window: 'both' }
    expect(minimal.reasoningEffort).toBeUndefined()

    const withEffort: RouteEntry = { ...minimal, reasoningEffort: 'high' }
    expect(withEffort.reasoningEffort).toBe('high')
  })

  it('schema 读回的条目键集恰为 id / instanceId / model / reasoningEffort / window', () => {
    // 断言对象是**实现产出的值**（schema 解析结果），不是本文件写的字面量；契约漂移由
    const route = parsed({
      route: { entries: [{ id: 'e', instanceId: 'i', model: 'm', reasoningEffort: 'high' }] },
    }).route
    expect(Object.keys(route!.entries[0]).sort()).toEqual(['id', 'instanceId', 'model', 'reasoningEffort', 'window'])
  })
})

describe('RouteVerdict · 结论四字段（需求 6.2 / 6.3 / 6.5）', () => {
  it('四字段齐备即有推荐：tier / entriesEmpty / recommended / skipped', () => {
    const verdict: RouteVerdict = {
      tier: 'offPeak',
      entriesEmpty: false,
      recommended: { entryId: 'entry-1', instanceLabel: 'OpenCode Go · 个人', model: 'gpt-5', reasoningEffort: 'high' },
      skipped: [{ entryId: 'entry-2', skipReason: 'threshold-reached' }],
    }
    expect(verdict.tier).toBe('offPeak')
    expect(verdict.entriesEmpty).toBe(false)
    expect(verdict.recommended?.entryId).toBe('entry-1')
    expect(verdict.skipped).toEqual([{ entryId: 'entry-2', skipReason: 'threshold-reached' }])
  })

  it('空列表结论：entriesEmpty 为真、推荐缺席、跳过表为空（与其他跳过情形区分）', () => {
    const verdict: RouteVerdict = { tier: 'peak', entriesEmpty: true, skipped: [] }
    expect(verdict.entriesEmpty).toBe(true)
    expect(verdict.recommended).toBeUndefined()
    expect(verdict.skipped).toEqual([])
  })

  it('跳过项只带条目 id 与原因；推荐项带实例名 / 模型 / 可选等级', () => {
    const skipped: RouteEntryVerdict = { entryId: 'entry-2', skipReason: 'unavailable' }
    expect(skipped.skipReason).toBe('unavailable')

    const picked: RouteRecommendation = { entryId: 'e', instanceLabel: '主号', model: 'deepseek-chat' }
    expect(picked.reasoningEffort).toBeUndefined()
  })
})

describe('RouteConfig · 配置形状与等价默认值（任务可观察完成项）', () => {
  it('默认常量为空列表 + 空映射（不预填任何条目或限制模式）', () => {
    expect(ROUTE_CONFIG_DEFAULTS.entries).toEqual([])
    expect(ROUTE_CONFIG_DEFAULTS.limitModeByInstance).toEqual({})
  })

  it('空配置经 schema 默认化后即「空列表 + 空映射」，限制模式读作阈值档', () => {
    const route = parsed({}).route
    expect(route).toEqual({ entries: [], limitModeByInstance: {} })
    expect(limitModeOf(route!, 'any-instance')).toBe('threshold')
  })

  it('条目缺省 window 落为 both；条目与限制模式写定后逐项读出', () => {
    const route = parsed({
      route: {
        entries: [{ id: 'e1', instanceId: 'i1', model: 'gpt-5' }],
        limitModeByInstance: { i2: 'unavailable' },
      },
    }).route
    expect(route?.entries).toEqual([
      { id: 'e1', instanceId: 'i1', model: 'gpt-5', reasoningEffort: '', window: 'both' },
    ])
    expect(limitModeOf(route!, 'i2')).toBe('unavailable')
    expect(limitModeOf(route!, 'i1')).toBe('threshold')
  })

  it('思考等级原样保留（schema 不替用户补默认档，空串也照原样留）', () => {
    const route = parsed({
      route: { entries: [{ id: 'e', instanceId: 'i', model: 'm', reasoningEffort: 'max' }] },
    }).route
    expect(route?.entries[0].reasoningEffort).toBe('max')
  })

  it('非法时段 / 非法限制模式被 schema 拒绝，报文带字段路径', () => {
    expect(() => parsed({ route: { entries: [{ id: 'e', instanceId: 'i', model: 'm', window: 'bogus' }] } })).toThrow(
      /\$\.route\.entries\[0\]\.window/,
    )
    expect(() => parsed({ route: { limitModeByInstance: { i1: 'bogus' } } })).toThrow(
      /\$\.route\.limitModeByInstance\.i1/,
    )
  })

  it('条目缺键（id / instanceId / model）按 schema 默认空串补齐（不再 required）', () => {
    for (const field of ['id', 'instanceId', 'model'] as const) {
      const entry: Record<string, unknown> = { id: 'e', instanceId: 'i', model: 'm' }
      delete entry[field]
      const route = parsed({ route: { entries: [entry] } }).route
      expect(route?.entries[0]?.[field], field).toBe('')
    }
  })

  it('值面默认常量与 schema 默认同形（都含 route 的等价默认）', () => {
    const schemaDefaults = (ConfigSchema as unknown as (value: unknown) => { route?: RouteConfig })({})
    expect(schemaDefaults.route).toEqual({ entries: [], limitModeByInstance: {} })
    expect(CONFIG_DEFAULTS.route).toEqual({ entries: [], limitModeByInstance: {} })
  })
})

describe('ROUTE_CONFIG_DEFAULTS · 常量防污染', () => {
  it('常量被深冻结：就地改数组或映射都会抛错', () => {
    expect(Object.isFrozen(ROUTE_CONFIG_DEFAULTS)).toBe(true)
    expect(Object.isFrozen(ROUTE_CONFIG_DEFAULTS.entries)).toBe(true)
    expect(Object.isFrozen(ROUTE_CONFIG_DEFAULTS.limitModeByInstance)).toBe(true)
    expect(() => {
      ;(ROUTE_CONFIG_DEFAULTS.entries as RouteEntry[]).push({ id: 'e', instanceId: 'i', model: 'm', window: 'both' })
    }).toThrow(TypeError)
    expect(() => {
      ;(ROUTE_CONFIG_DEFAULTS.limitModeByInstance as Record<string, LimitMode>).i1 = 'unavailable'
    }).toThrow(TypeError)
  })

  it('改值面默认值不污染常量，两者不共享引用', () => {
    const draft = CONFIG_DEFAULTS.route!
    expect(draft).not.toBe(ROUTE_CONFIG_DEFAULTS)
    expect(draft.entries).not.toBe(ROUTE_CONFIG_DEFAULTS.entries)
    expect(draft.limitModeByInstance).not.toBe(ROUTE_CONFIG_DEFAULTS.limitModeByInstance)
    try {
      draft.entries.push({ id: 'e', instanceId: 'i', model: 'm', window: 'both' })
      draft.limitModeByInstance.i1 = 'unavailable'
      expect(ROUTE_CONFIG_DEFAULTS.entries).toEqual([])
      expect(ROUTE_CONFIG_DEFAULTS.limitModeByInstance).toEqual({})
    } finally {
      draft.entries.length = 0
      delete draft.limitModeByInstance.i1
    }
  })
})

describe('ModelCandidate · 模型候选（类型面，票 1.3 的发现结果形状）', () => {
  it('两键：(provider, model)，不含任何凭据片段', () => {
    const candidate: ModelCandidate = { provider: 'opencode-go', model: 'gpt-5' }
    expect(candidate.provider).toBe('opencode-go')
    expect(candidate.model).toBe('gpt-5')
  })
})

describe('shared/route.ts · 不引入运行时依赖', () => {
  it('源码里没有值导入（只允许 route.ts 内的类型导入，编译后消失）', () => {
    const source = readFileSync(new URL('../../../src/shared/route.ts', import.meta.url), 'utf8')
    const valueImports = source
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('import ') && !line.startsWith('import type '))
    expect(valueImports).toEqual([])
  })
})

type RouteVerdictExact = AssertTrue<ExactKeys<RouteVerdict, 'tier' | 'entriesEmpty' | 'recommended' | 'skipped'>>

type RouteConfigExact = AssertTrue<ExactKeys<RouteConfig, 'entries' | 'limitModeByInstance'>>

type RouteEntryExact = AssertTrue<ExactKeys<RouteEntry, 'id' | 'instanceId' | 'model' | 'reasoningEffort' | 'window'>>

type RouteEntryVerdictExact = AssertTrue<ExactKeys<RouteEntryVerdict, 'entryId' | 'skipReason'>>

type RouteRecommendationExact = AssertTrue<
  ExactKeys<RouteRecommendation, 'entryId' | 'instanceLabel' | 'model' | 'reasoningEffort'>
>

type ModelCandidateExact = AssertTrue<ExactKeys<ModelCandidate, 'provider' | 'model' | 'efforts' | 'defaultEffort'>>

type WindowMatrixCovers = AssertTrue<ExactMembers<RouteWindow, keyof typeof WINDOW_MATRIX>>
type LimitModeMatrixCovers = AssertTrue<ExactMembers<LimitMode, keyof typeof LIMIT_MODE_MATRIX>>
type SkipReasonMatrixCovers = AssertTrue<ExactMembers<RouteSkipReason, keyof typeof SKIP_REASON_MATRIX>>

// 类型级契约的值面落点：任一条断言为假，`tsc` 在下面这条元组标注处报错（`true` 不可赋给 `false`）。
const TYPE_CONTRACTS: [
  RouteVerdictExact,
  RouteConfigExact,
  RouteEntryExact,
  RouteEntryVerdictExact,
  RouteRecommendationExact,
  ModelCandidateExact,
  WindowMatrixCovers,
  LimitModeMatrixCovers,
  SkipReasonMatrixCovers,
] = [true, true, true, true, true, true, true, true, true]

describe('类型级契约（编译期断言）', () => {
  it('全部成立', () => {
    expect(TYPE_CONTRACTS.every(Boolean)).toBe(true)
  })
})
