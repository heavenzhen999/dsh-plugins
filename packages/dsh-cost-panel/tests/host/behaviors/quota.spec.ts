/**
 * 三窗口额度判定的表驱动契约：`availablePercent = 100 − usedPercent`、严格小于阈值才不可用、无法判定时 `reason` 区分 no-data 与 fetch-failed；纯函数无 IO 无时钟。
 *
 * @module dsh-cost-panel/tests/host/behaviors/quota
 */
import { describe, expect, it } from 'vitest'
import type {
  BalanceView,
  ConfigProviderRow,
  ProviderQuotaConfig,
  WindowDimension,
} from '../../../src/shared/types/index.ts'
import {
  DEFAULT_QUOTA_THRESHOLDS,
  evaluateWindowQuota,
  normalizeThresholds,
  quotaThresholdsOf,
  type QuotaReason,
  type QuotaThresholds,
  type QuotaWindowResult,
} from '../../../src/host/behaviors/quota.ts'

const T0 = 1_700_000_000_000

function view(over: Partial<BalanceView> = {}): BalanceView {
  return {
    providerId: 'opencode-go',
    currency: null,
    status: 'ok',
    fetchedAt: T0,
    ...over,
  }
}

function windows(
  percent: Partial<Record<WindowDimension, number>>,
): Partial<Record<WindowDimension, { percentUsed: number }>> {
  const out: Partial<Record<WindowDimension, { percentUsed: number }>> = {}
  for (const dimension of ['rolling', 'weekly', 'monthly'] as const) {
    const value = percent[dimension]
    if (typeof value === 'number') out[dimension] = { percentUsed: value }
  }
  return out
}

interface Case {
  name: string
  input: BalanceView | undefined
  thresholds?: Partial<QuotaThresholds>
  available: boolean
  reason: QuotaReason
  /** 期望出现的窗口键（顺序 = 判定顺序，仅断言存在性/省略语义）。 */
  windowKeys: WindowDimension[]
}

const CASES: Case[] = [
  {
    name: '三窗都远高于下限 → ok',
    input: view({ percentByWindow: windows({ rolling: 10, weekly: 20, monthly: 30 }) }),
    available: true,
    reason: 'ok',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
  {
    name: 'rolling 跌破 20 → rolling-exhausted',
    input: view({ percentByWindow: windows({ rolling: 85, weekly: 20, monthly: 30 }) }),
    available: false,
    reason: 'rolling-exhausted',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
  {
    name: 'weekly 跌破 10（rolling 通过）→ weekly-exhausted',
    input: view({ percentByWindow: windows({ rolling: 10, weekly: 95, monthly: 30 }) }),
    available: false,
    reason: 'weekly-exhausted',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
  {
    name: 'monthly 跌破 10（rolling/weekly 通过）→ monthly-exhausted',
    input: view({ percentByWindow: windows({ rolling: 10, weekly: 20, monthly: 91 }) }),
    available: false,
    reason: 'monthly-exhausted',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
  {
    name: '多维同时触发 → reason 取 rolling（判定顺序第一）',
    input: view({ percentByWindow: windows({ rolling: 85, weekly: 95, monthly: 95 }) }),
    available: false,
    reason: 'rolling-exhausted',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
  {
    name: 'rolling 通过、weekly+monthly 触发 → reason 取 weekly',
    input: view({ percentByWindow: windows({ rolling: 10, weekly: 95, monthly: 95 }) }),
    available: false,
    reason: 'weekly-exhausted',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
  {
    name: '窗口部分缺失：只有 weekly 有数据 → 缺失的键省略、判定只看 weekly',
    input: view({ percentByWindow: windows({ weekly: 95 }) }),
    available: false,
    reason: 'weekly-exhausted',
    windowKeys: ['weekly'],
  },
  {
    name: '窗口部分缺失：rolling 缺、weekly 通过 → ok（缺失窗不参与判定）',
    input: view({ percentByWindow: windows({ weekly: 20, monthly: 30 }) }),
    available: true,
    reason: 'ok',
    windowKeys: ['weekly', 'monthly'],
  },
  {
    name: '三窗全缺（status=ok 但无窗口数据）→ no-data',
    input: view({ percentByWindow: windows({}) }),
    available: false,
    reason: 'no-data',
    windowKeys: [],
  },
  {
    name: 'percentByWindow 整键缺失 → no-data',
    input: view(),
    available: false,
    reason: 'no-data',
    windowKeys: [],
  },
  {
    name: '视图缺失 → no-data',
    input: undefined,
    available: false,
    reason: 'no-data',
    windowKeys: [],
  },
  {
    name: 'status=error → fetch-failed（不假装有额度）',
    input: view({ status: 'error', percentByWindow: windows({ rolling: 1 }) }),
    available: false,
    reason: 'fetch-failed',
    windowKeys: [],
  },
  {
    name: 'status=no-credentials → fetch-failed',
    input: view({ status: 'no-credentials' }),
    available: false,
    reason: 'fetch-failed',
    windowKeys: [],
  },
  {
    name: 'status=disabled → fetch-failed',
    input: view({ status: 'disabled' }),
    available: false,
    reason: 'fetch-failed',
    windowKeys: [],
  },
  {
    name: 'fetchedAt=0（从未成功）→ fetch-failed',
    input: view({ fetchedAt: 0, percentByWindow: windows({ rolling: 1, weekly: 1, monthly: 1 }) }),
    available: false,
    reason: 'fetch-failed',
    windowKeys: [],
  },
  {
    name: '窗口百分比非有限数（NaN）→ 视为该窗无数据 → no-data',
    input: view({ percentByWindow: windows({ rolling: Number.NaN }) }),
    available: false,
    reason: 'no-data',
    windowKeys: [],
  },
  {
    name: '自定义阈值放宽后同一数据转为可用（阈值是判定输入而非常量）',
    input: view({ percentByWindow: windows({ rolling: 85, weekly: 95, monthly: 95 }) }),
    thresholds: { rolling: 0, weekly: 0, monthly: 0 },
    available: true,
    reason: 'ok',
    windowKeys: ['rolling', 'weekly', 'monthly'],
  },
]

describe('evaluateWindowQuota · 表驱动', () => {
  it.each(CASES)('$name', (testCase) => {
    const result = evaluateWindowQuota(testCase.input, testCase.thresholds)

    expect(result.available).toBe(testCase.available)
    expect(result.reason).toBe(testCase.reason)
    expect(Object.keys(result.windows)).toEqual(testCase.windowKeys)
  })
})

describe('evaluateWindowQuota · 边界（严格小于）', () => {
  it('三个窗口各自「剩余恰好等于阈值」→ available:true / reason:ok', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 80, weekly: 90, monthly: 90 }) }))

    expect(result.available).toBe(true)
    expect(result.reason).toBe('ok')
    expect(result.windows.rolling).toEqual({
      usedPercent: 80,
      availablePercent: 20,
      minAvailablePercent: 20,
      ok: true,
    } satisfies QuotaWindowResult)
    expect(result.windows.weekly?.ok).toBe(true)
    expect(result.windows.monthly?.ok).toBe(true)
  })

  it('比阈值少一丝（剩余 19.9 < 20）→ 判为不可用（判别力自证）', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 80.1 }) }))

    expect(result.windows.rolling?.availablePercent).toBeCloseTo(19.9)
    expect(result.windows.rolling?.ok).toBe(false)
    expect(result.available).toBe(false)
    expect(result.reason).toBe('rolling-exhausted')
  })

  it('阈值 0 = 一点剩余都不许：剩余 0 仍算可用，用到 100% 才算不可用', () => {
    const atZero = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 100 }) }), { rolling: 0 })
    expect(atZero.available).toBe(true)

    const negative = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 100.5 }) }), { rolling: 0 })
    expect(negative.available).toBe(false)
  })
})

describe('evaluateWindowQuota · 回显与省略语义', () => {
  it('thresholds 恒回显三键（含未出现在 windows 里的窗口）', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ weekly: 20 }) }))

    expect(result.thresholds).toEqual({ rolling: 20, weekly: 10, monthly: 10 })
    expect('rolling' in result.windows).toBe(false)
    expect('monthly' in result.windows).toBe(false)
  })

  it('每个窗口回显自己的 minAvailablePercent（逐窗可不同）', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 50, weekly: 50, monthly: 50 }) }), {
      rolling: 60,
      weekly: 40,
      monthly: 10,
    })

    expect(result.windows.rolling?.minAvailablePercent).toBe(60)
    expect(result.windows.weekly?.minAvailablePercent).toBe(40)
    expect(result.windows.monthly?.minAvailablePercent).toBe(10)
    expect(result.reason).toBe('rolling-exhausted')
  })

  it('成功判定时带 sourceStatus 与 fetchedAt（epoch ms）', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 1 }) }))

    expect(result.sourceStatus).toBe('ok')
    expect(result.fetchedAt).toBe(T0)
  })

  it('no-data / fetch-failed 时省略 fetchedAt（**不填 0**）', () => {
    const noView = evaluateWindowQuota(undefined)
    expect('fetchedAt' in noView).toBe(false)
    expect('sourceStatus' in noView).toBe(false)
    expect(noView.windows).toEqual({})

    const neverFetched = evaluateWindowQuota(view({ fetchedAt: 0 }))
    expect('fetchedAt' in neverFetched).toBe(false)
    expect(neverFetched.sourceStatus).toBe('ok')
  })

  it('sourceStatus 原样透传 host 视图的 status（含 disabled）', () => {
    expect(evaluateWindowQuota(view({ status: 'unauthorized' })).sourceStatus).toBe('unauthorized')
    expect(evaluateWindowQuota(view({ status: 'disabled' })).sourceStatus).toBe('disabled')
  })

  it('输出不含窗口之外的多余字段（白名单形状：只读 percentUsed 一个数）', () => {
    const withResets = view({
      percentByWindow: {
        rolling: { percentUsed: 30, resetsAt: T0 + 60_000 },
      },
    })
    const result = evaluateWindowQuota(withResets)

    expect(Object.keys(result.windows.rolling ?? {}).sort()).toEqual([
      'availablePercent',
      'minAvailablePercent',
      'ok',
      'usedPercent',
    ])
  })

  it('传 now 不改变结论（判定不读时钟）', () => {
    const input = view({ percentByWindow: windows({ rolling: 85 }) })

    expect(evaluateWindowQuota(input, undefined, 0)).toEqual(evaluateWindowQuota(input))
    expect(evaluateWindowQuota(input, undefined, T0 + 999_999)).toEqual(evaluateWindowQuota(input))
  })
})

describe('normalizeThresholds · 缺省/非法回落 + 钳制', () => {
  it('缺省 → 默认 20 / 10 / 10', () => {
    expect(normalizeThresholds()).toEqual(DEFAULT_QUOTA_THRESHOLDS)
    expect(DEFAULT_QUOTA_THRESHOLDS).toEqual({ rolling: 20, weekly: 10, monthly: 10 })
  })

  it('非有限数 / 缺键 → 回落默认（NaN / Infinity / undefined）', () => {
    expect(normalizeThresholds({ rolling: Number.NaN, weekly: undefined, monthly: Number.POSITIVE_INFINITY })).toEqual(
      DEFAULT_QUOTA_THRESHOLDS,
    )
  })

  it('越界 → 钳制 [0,100]（不抛错、不静默改成默认）', () => {
    expect(normalizeThresholds({ rolling: -5, weekly: 200, monthly: 0 })).toEqual({
      rolling: 0,
      weekly: 100,
      monthly: 0,
    })
  })

  it('判定入口同样接受非法阈值（回落/钳制后才参与比较）', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 95 }) }), { rolling: Number.NaN })

    // rolling 回落默认 20 → 剩余 5 < 20 → 不可用。
    expect(result.thresholds.rolling).toBe(20)
    expect(result.reason).toBe('rolling-exhausted')
  })
})

describe('quotaThresholdsOf · 配置行 → 生效阈值', () => {
  const row = (quota?: Partial<ProviderQuotaConfig>): ConfigProviderRow =>
    quota === undefined ? {} : { quota: quota as ProviderQuotaConfig }

  it('行缺省 / quota 缺省 → 默认值', () => {
    expect(quotaThresholdsOf(undefined)).toEqual(DEFAULT_QUOTA_THRESHOLDS)
    expect(quotaThresholdsOf(row())).toEqual(DEFAULT_QUOTA_THRESHOLDS)
  })

  it('部分配置 → 缺的字段回落默认，已配置的字段原样生效', () => {
    expect(quotaThresholdsOf(row({ rollingMinAvailablePercent: 35 }))).toEqual({ rolling: 35, weekly: 10, monthly: 10 })
  })

  it('三字段齐全 → 原样生效', () => {
    expect(
      quotaThresholdsOf(
        row({
          rollingMinAvailablePercent: 0,
          weeklyMinAvailablePercent: 100,
          monthlyMinAvailablePercent: 50,
        }),
      ),
    ).toEqual({ rolling: 0, weekly: 100, monthly: 50 })
  })

  it('越界 / 非有限数 → 钳制或回落（手改配置文件的兜底）', () => {
    expect(
      quotaThresholdsOf(
        row({
          rollingMinAvailablePercent: 999,
          weeklyMinAvailablePercent: -1,
          monthlyMinAvailablePercent: Number.NaN,
        }),
      ),
    ).toEqual({ rolling: 100, weekly: 0, monthly: 10 })
  })
})

describe('evaluateWindowQuota · 通用三窗口判定', () => {
  it('情形一：任一窗口达标 → available:false，reason 取第一个命中的窗口，其余窗口照常回显', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({ rolling: 85, weekly: 20, monthly: 30 }) }))

    expect(result.available).toBe(false)
    expect(result.reason).toBe('rolling-exhausted')
    expect(Object.keys(result.windows)).toEqual(['rolling', 'weekly', 'monthly'])
    expect(result.windows.rolling?.ok).toBe(false)
    expect(result.windows.weekly?.ok).toBe(true)
    expect(result.windows.monthly?.ok).toBe(true)
  })

  it('情形二：全部窗口为零（剩余全是 0）→ 三窗全部 ok:false，available:false', () => {
    const thresholds: QuotaThresholds = { rolling: 20, weekly: 10, monthly: 10 }
    const result = evaluateWindowQuota(
      view({ percentByWindow: windows({ rolling: 100, weekly: 100, monthly: 100 }) }),
      thresholds,
    )

    expect(result.available).toBe(false)
    // 判定顺序第一的窗口命名 reason（零剩余不可能通过任何正阈值）。
    expect(result.reason).toBe('rolling-exhausted')
    expect(result.windows.rolling).toEqual({
      usedPercent: 100,
      availablePercent: 0,
      minAvailablePercent: 20,
      ok: false,
    } satisfies QuotaWindowResult)
    expect(result.windows.weekly?.ok).toBe(false)
    expect(result.windows.monthly?.ok).toBe(false)
  })

  it('情形三：无窗口数据（status=ok 但一个窗口都没有）→ reason:no-data，windows 为空且不带 fetchedAt', () => {
    const result = evaluateWindowQuota(view({ percentByWindow: windows({}) }))

    expect(result.available).toBe(false)
    expect(result.reason).toBe('no-data')
    expect(result.windows).toEqual({})
    expect('fetchedAt' in result).toBe(false)
    expect(result.sourceStatus).toBe('ok')
  })
})
