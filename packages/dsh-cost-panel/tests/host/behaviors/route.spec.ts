/**
 * `evaluateRoute` 判定的判定表驱动契约：两档 × 九行逐行落成用例，并补流程决策（逐条完整评估、不短路）与三条边界；判定链不读时钟、不读文件、不发请求。
 *
 * @module dsh-cost-panel/tests/host/behaviors/route
 */
import { describe, expect, it, vi } from 'vitest'
import type { BalanceView, ProviderPriceTierName, WindowDimension } from '../../../src/shared/types/index.ts'
import {
  DEFAULT_LIMIT_MODE,
  ROUTE_SKIP_REASONS,
  type LimitMode,
  type RouteEntry,
  type RouteSkipReason,
  type RouteWindow,
} from '../../../src/shared/route.ts'
import { DEFAULT_QUOTA_THRESHOLDS } from '../../../src/host/behaviors/quota.ts'
import { evaluateRoute, type RouteEvaluationInput, type RouteInstanceView } from '../../../src/host/behaviors/route.ts'

const T0 = 1_700_000_000_000

const A = 'inst-a'
const B = 'inst-b'

const HEALTHY: Partial<Record<WindowDimension, number>> = { rolling: 80, weekly: 90, monthly: 95 }

function entry(over: Partial<RouteEntry> = {}): RouteEntry {
  return { id: 'e1', instanceId: A, model: 'gpt-5', window: 'both', ...over }
}

function instanceView(over: Partial<RouteInstanceView> = {}): RouteInstanceView {
  return { id: A, label: 'OpenCode Go · 个人', broken: false, ...over }
}

function view(over: Partial<BalanceView> = {}): BalanceView {
  return { providerId: 'opencode-go', currency: null, status: 'ok', fetchedAt: T0, ...over }
}

function windows(
  remaining: Partial<Record<WindowDimension, number>>,
): Partial<Record<WindowDimension, { percentUsed: number }>> {
  const out: Partial<Record<WindowDimension, { percentUsed: number }>> = {}
  for (const dimension of ['rolling', 'weekly', 'monthly'] as const) {
    const value = remaining[dimension]
    if (value !== undefined) out[dimension] = { percentUsed: 100 - value }
  }
  return out
}

function input(over: Partial<RouteEvaluationInput> = {}): RouteEvaluationInput {
  return {
    entries: [entry()],
    instances: new Map([[A, instanceView()]]),
    views: new Map([[A, view({ percentByWindow: windows(HEALTHY) })]]),
    limitModes: {},
    thresholds: {},
    tier: 'peak',
    ...over,
  }
}

interface Row {
  name: string
  mode: LimitMode
  window?: RouteWindow
  tier?: ProviderPriceTierName
  broken?: boolean
  instanceExists?: boolean
  view?: BalanceView | undefined
  remaining?: Partial<Record<WindowDimension, number>>
  expected: RouteSkipReason | 'available'
}

const TABLE: Row[] = [
  {
    name: '实例不存在 → instance-broken（阈值档）',
    mode: 'threshold',
    instanceExists: false,
    expected: 'instance-broken',
  },
  {
    name: '实例不存在 → instance-broken（不可用档）',
    mode: 'unavailable',
    instanceExists: false,
    expected: 'instance-broken',
  },
  {
    name: '实例 broken → instance-broken（阈值档，额度健康也照跳）',
    mode: 'threshold',
    broken: true,
    expected: 'instance-broken',
  },
  {
    name: '实例 broken → instance-broken（不可用档，额度健康也照跳）',
    mode: 'unavailable',
    broken: true,
    expected: 'instance-broken',
  },
  {
    name: '仅闲时条目落在忙时 → out-of-window（阈值档）',
    mode: 'threshold',
    window: 'offPeak',
    tier: 'peak',
    expected: 'out-of-window',
  },
  {
    name: '仅闲时条目落在忙时 → out-of-window（不可用档）',
    mode: 'unavailable',
    window: 'offPeak',
    tier: 'peak',
    expected: 'out-of-window',
  },
  {
    name: '仅忙时条目落在闲时 → out-of-window（阈值档）',
    mode: 'threshold',
    window: 'peak',
    tier: 'offPeak',
    expected: 'out-of-window',
  },
  {
    name: '仅忙时条目落在闲时 → out-of-window（不可用档）',
    mode: 'unavailable',
    window: 'peak',
    tier: 'offPeak',
    expected: 'out-of-window',
  },
  {
    name: '档位无法判定（flat）× 仅闲时 → 可用（阈值档）',
    mode: 'threshold',
    window: 'offPeak',
    tier: 'flat',
    expected: 'available',
  },
  {
    name: '档位无法判定（flat）× 仅闲时 → 可用（不可用档）',
    mode: 'unavailable',
    window: 'offPeak',
    tier: 'flat',
    expected: 'available',
  },
  {
    name: '档位无法判定（flat）× 仅忙时 → 可用（阈值档）',
    mode: 'threshold',
    window: 'peak',
    tier: 'flat',
    expected: 'available',
  },
  {
    name: '档位无法判定（flat）× 仅忙时 → 可用（不可用档）',
    mode: 'unavailable',
    window: 'peak',
    tier: 'flat',
    expected: 'available',
  },
  {
    name: '档位无法判定（flat）× 两者皆可 → 可用（阈值档）',
    mode: 'threshold',
    window: 'both',
    tier: 'flat',
    expected: 'available',
  },
  {
    name: '档位无法判定（flat）× 两者皆可 → 可用（不可用档）',
    mode: 'unavailable',
    window: 'both',
    tier: 'flat',
    expected: 'available',
  },
  // 行 3：无 BalanceView（两档同判）：数据缺失不得当可用。
  { name: '视图键缺失 → status-missing（阈值档）', mode: 'threshold', view: undefined, expected: 'status-missing' },
  { name: '视图键缺失 → status-missing（不可用档）', mode: 'unavailable', view: undefined, expected: 'status-missing' },
  {
    name: "status='unauthorized' → unavailable（阈值档）",
    mode: 'threshold',
    view: view({ status: 'unauthorized' }),
    expected: 'unavailable',
  },
  {
    name: "status='unauthorized' → unavailable（不可用档）",
    mode: 'unavailable',
    view: view({ status: 'unauthorized' }),
    expected: 'unavailable',
  },
  {
    name: "status='no-credentials' → status-missing（阈值档）",
    mode: 'threshold',
    view: view({ status: 'no-credentials' }),
    expected: 'status-missing',
  },
  {
    name: "status='no-credentials' → status-missing（不可用档）",
    mode: 'unavailable',
    view: view({ status: 'no-credentials' }),
    expected: 'status-missing',
  },
  {
    name: "status='error' → status-missing（阈值档）",
    mode: 'threshold',
    view: view({ status: 'error' }),
    expected: 'status-missing',
  },
  {
    name: "status='error' → status-missing（不可用档）",
    mode: 'unavailable',
    view: view({ status: 'error' }),
    expected: 'status-missing',
  },
  {
    name: "status='disabled' → status-missing（阈值档）",
    mode: 'threshold',
    view: view({ status: 'disabled' }),
    expected: 'status-missing',
  },
  {
    name: "status='disabled' → status-missing（不可用档）",
    mode: 'unavailable',
    view: view({ status: 'disabled' }),
    expected: 'status-missing',
  },
  {
    name: 'ok 且无任何窗口数据 → status-missing（阈值档）',
    mode: 'threshold',
    remaining: {},
    expected: 'status-missing',
  },
  {
    name: 'ok 且无任何窗口数据 → status-missing（不可用档）',
    mode: 'unavailable',
    remaining: {},
    expected: 'status-missing',
  },
  {
    name: 'ok 且 5h 剩余低于下限 → threshold-reached（阈值档）',
    mode: 'threshold',
    remaining: { rolling: 5, weekly: 90, monthly: 95 },
    expected: 'threshold-reached',
  },
  {
    name: 'ok 且 5h 剩余低于下限 → 仍可用（不可用档，需求 3.3）',
    mode: 'unavailable',
    remaining: { rolling: 5, weekly: 90, monthly: 95 },
    expected: 'available',
  },
  {
    name: 'ok 且周剩余恰好等于下限 → 可用（阈值档，严格小于才算到限）',
    mode: 'threshold',
    remaining: { rolling: 50, weekly: DEFAULT_QUOTA_THRESHOLDS.weekly, monthly: 95 },
    expected: 'available',
  },
  // 行 8：status = ok 且全部窗口剩余 = 0 —— 两档分判（边界「全部窗口为零」）。
  {
    name: 'ok 且全部窗口剩余为 0 → threshold-reached（阈值档）',
    mode: 'threshold',
    remaining: { rolling: 0, weekly: 0, monthly: 0 },
    expected: 'threshold-reached',
  },
  {
    name: 'ok 且全部窗口剩余为 0 → unavailable（不可用档）',
    mode: 'unavailable',
    remaining: { rolling: 0, weekly: 0, monthly: 0 },
    expected: 'unavailable',
  },
  {
    name: 'ok 且仅 5h 窗口为零 → threshold-reached（阈值档）',
    mode: 'threshold',
    remaining: { rolling: 0, weekly: 90, monthly: 95 },
    expected: 'threshold-reached',
  },
  {
    name: 'ok 且仅 5h 窗口为零 → 可用（不可用档，未「全部为零」）',
    mode: 'unavailable',
    remaining: { rolling: 0, weekly: 90, monthly: 95 },
    expected: 'available',
  },
  { name: '其余（健康，两者皆可，忙时）→ 可用（阈值档）', mode: 'threshold', expected: 'available' },
  { name: '其余（健康，两者皆可，忙时）→ 可用（不可用档）', mode: 'unavailable', expected: 'available' },
  {
    name: '仅闲时条目落在闲时 → 可用（阈值档）',
    mode: 'threshold',
    window: 'offPeak',
    tier: 'offPeak',
    expected: 'available',
  },
  {
    name: '仅闲时条目落在闲时 → 可用（不可用档）',
    mode: 'unavailable',
    window: 'offPeak',
    tier: 'offPeak',
    expected: 'available',
  },
  {
    name: '仅忙时条目落在忙时 → 可用（阈值档）',
    mode: 'threshold',
    window: 'peak',
    tier: 'peak',
    expected: 'available',
  },
  {
    name: '仅忙时条目落在忙时 → 可用（不可用档）',
    mode: 'unavailable',
    window: 'peak',
    tier: 'peak',
    expected: 'available',
  },
]

function rowInput(row: Row): RouteEvaluationInput {
  const viewForRow =
    row.view !== undefined
      ? row.view
      : row.remaining !== undefined
        ? view({ percentByWindow: windows(row.remaining) })
        : view({ percentByWindow: windows(HEALTHY) })
  const instances = new Map<string, RouteInstanceView>()
  if (row.instanceExists !== false) instances.set(A, instanceView({ broken: row.broken === true }))
  const views = new Map<string, BalanceView | undefined>()
  if (row.view !== undefined || row.remaining !== undefined || !('view' in row)) views.set(A, viewForRow)
  return {
    entries: [entry({ window: row.window ?? 'both' })],
    instances,
    views,
    limitModes: { [A]: row.mode },
    thresholds: {},
    tier: row.tier ?? 'peak',
  }
}

describe('evaluateRoute — 绝对余额制实例（无百分比窗口）', () => {
  const balanceInput = (overall: Partial<BalanceView>, mode: 'threshold' | 'unavailable'): RouteEvaluationInput => ({
    entries: [entry()],
    instances: new Map([[A, instanceView()]]),
    views: new Map([[A, view({ providerId: 'deepseek', ...overall })]]),
    limitModes: { [A]: mode },
    thresholds: {},
    tier: 'peak',
  })

  it.each([
    ['余额 > 0 → 可用（阈值档）', { remaining: 136.15 }, 'threshold', 'available'],
    ['余额 > 0 → 可用（不可用档）', { remaining: 136.15 }, 'unavailable', 'available'],
    ['只有 total → 可用（阈值档）', { total: 200 }, 'threshold', 'available'],
    ['余额见底 → threshold-reached（阈值档）', { remaining: 0 }, 'threshold', 'threshold-reached'],
    ['余额见底 → unavailable（不可用档）', { remaining: 0 }, 'unavailable', 'unavailable'],
  ] as const)('%s', (_name, overall, mode, expected) => {
    const verdict = evaluateRoute(balanceInput(overall, mode))

    if (expected === 'available') {
      expect(verdict.recommended?.entryId).toBe('e1')
      expect(verdict.skipped).toEqual([])
      return
    }

    expect(verdict.recommended).toBeUndefined()
    expect(verdict.skipped).toEqual([{ entryId: 'e1', skipReason: expected }])
  })
})

describe('evaluateRoute — 判定表（两档 × 九行 × 三种时段声明）', () => {
  it.each(TABLE)('$name', (row) => {
    const verdict = evaluateRoute(rowInput(row))

    if (row.expected === 'available') {
      expect(verdict.recommended?.entryId).toBe('e1')
      expect(verdict.skipped).toEqual([])
      expect(verdict.entriesEmpty).toBe(false)
      return
    }

    expect(verdict.recommended).toBeUndefined()
    expect(verdict.skipped).toEqual([{ entryId: 'e1', skipReason: row.expected }])
    expect(ROUTE_SKIP_REASONS).toContain(row.expected)
  })

  it('判定表每一行都有一档以上可用的期望（表驱动覆盖自检）', () => {
    const modes = new Set(TABLE.map((row) => row.mode))
    expect([...modes].sort()).toEqual(['threshold', 'unavailable'])
    expect(TABLE.length).toBeGreaterThanOrEqual(30)
  })

  it('跳过原因取六值域：五类窗口/实例原因 + 可用但优先级低', () => {
    expect([...ROUTE_SKIP_REASONS]).toHaveLength(6)
    expect(ROUTE_SKIP_REASONS).toContain('lower-priority')
    expect(ROUTE_SKIP_REASONS.filter((reason) => reason === 'lower-priority')).toHaveLength(1)
  })

  it('flat 下仅闲时 / 仅忙时条目仍参与路由，不被判 out-of-window（用户裁定）', () => {
    const flatEntries = [entry({ id: 'e1', window: 'offPeak' }), entry({ id: 'e2', window: 'peak' })]

    for (const mode of ['threshold', 'unavailable'] as const) {
      const verdict = evaluateRoute(input({ entries: flatEntries, tier: 'flat', limitModes: { [A]: mode } }))
      expect(verdict.recommended?.entryId).toBe('e1')
      expect(verdict.skipped).toEqual([{ entryId: 'e2', skipReason: 'lower-priority' }])
      expect(verdict.skipped.some((item) => item.skipReason === 'out-of-window')).toBe(false)
    }

    // 反面对照：实测档位下时段声明照旧参与判定（不是把时段判定整个关掉）。
    const peak = evaluateRoute(input({ entries: flatEntries, tier: 'peak' }))
    expect(peak.recommended?.entryId).toBe('e2')
    expect(peak.skipped).toEqual([{ entryId: 'e1', skipReason: 'out-of-window' }])
  })
})

describe('evaluateRoute — 三条边界', () => {
  it('边界「无视图」：两档同判 status-missing，不因不可用档而放行', () => {
    const views = new Map<string, BalanceView | undefined>()
    for (const mode of ['threshold', 'unavailable'] as const) {
      const verdict = evaluateRoute(input({ views, limitModes: { [A]: mode } }))
      expect(verdict.recommended).toBeUndefined()
      expect(verdict.skipped).toEqual([{ entryId: 'e1', skipReason: 'status-missing' }])
    }
  })

  it('边界「明确不可用」：status=unauthorized 两档同判 unavailable', () => {
    const unauthorized = new Map([[A, view({ status: 'unauthorized' })]])
    for (const mode of ['threshold', 'unavailable'] as const) {
      const verdict = evaluateRoute(input({ views: unauthorized, limitModes: { [A]: mode } }))
      expect(verdict.skipped).toEqual([{ entryId: 'e1', skipReason: 'unavailable' }])
    }
  })

  it('边界「明确不可用」与「无视图」的原因不得混同（需求 3.5）', () => {
    const missing = evaluateRoute(input({ views: new Map() }))
    const unauthorized = evaluateRoute(input({ views: new Map([[A, view({ status: 'unauthorized' })]]) }))
    expect(missing.skipped[0]?.skipReason).toBe('status-missing')
    expect(unauthorized.skipped[0]?.skipReason).toBe('unavailable')
    expect(missing.skipped[0]?.skipReason).not.toBe(unauthorized.skipped[0]?.skipReason)
  })

  it('边界「全部窗口为零」：同一输入在两档下给出不同原因', () => {
    const zeroed = new Map([[A, view({ percentByWindow: windows({ rolling: 0, weekly: 0, monthly: 0 }) })]])
    const threshold = evaluateRoute(input({ views: zeroed, limitModes: { [A]: 'threshold' } }))
    const unavailable = evaluateRoute(input({ views: zeroed, limitModes: { [A]: 'unavailable' } }))
    expect(threshold.skipped).toEqual([{ entryId: 'e1', skipReason: 'threshold-reached' }])
    expect(unavailable.skipped).toEqual([{ entryId: 'e1', skipReason: 'unavailable' }])
  })
})

describe('evaluateRoute — 顺序与不短路', () => {
  const views = new Map([
    [A, view({ percentByWindow: windows({ rolling: 5 }) })],
    [B, view({ percentByWindow: windows(HEALTHY) })],
  ])

  it('第一条可用即成为推荐，其后的可用条目记 lower-priority 且不顶替它', () => {
    const verdict = evaluateRoute(
      input({
        entries: [
          entry({ id: 'e1', instanceId: A }),
          entry({ id: 'e2', instanceId: B }),
          entry({ id: 'e3', instanceId: B, model: 'deepseek-chat' }),
        ],
        instances: new Map([
          [A, instanceView()],
          [B, instanceView({ id: B, label: 'DeepSeek 官方' })],
        ]),
        views,
      }),
    )

    expect(verdict.recommended).toEqual({
      entryId: 'e2',
      instanceLabel: 'DeepSeek 官方',
      model: 'gpt-5',
    })
    // 顺序与输入顺序一致（不排序、不按 id 重排）。
    expect(verdict.skipped).toEqual([
      { entryId: 'e1', skipReason: 'threshold-reached' },
      { entryId: 'e3', skipReason: 'lower-priority' },
    ])
  })

  it('两条都可用：首条推荐，次条 lower-priority（不短路、全评估）', () => {
    const verdict = evaluateRoute(
      input({
        entries: [entry({ id: 'e1' }), entry({ id: 'e2' })],
      }),
    )

    expect(verdict.recommended?.entryId).toBe('e1')
    expect(verdict.skipped).toEqual([{ entryId: 'e2', skipReason: 'lower-priority' }])
  })

  it('推荐之后夹着自身跳过的条目：它保留自身原因，不被 lower-priority 覆盖', () => {
    const verdict = evaluateRoute(
      input({
        entries: [
          entry({ id: 'e1', instanceId: A }),
          entry({ id: 'e2', instanceId: B }),
          entry({ id: 'e3', instanceId: A }),
        ],
        instances: new Map([
          [A, instanceView()],
          [B, instanceView({ id: B, broken: true })],
        ]),
      }),
    )

    expect(verdict.recommended?.entryId).toBe('e1')
    expect(verdict.skipped).toEqual([
      { entryId: 'e2', skipReason: 'instance-broken' },
      { entryId: 'e3', skipReason: 'lower-priority' },
    ])
  })

  it('推荐必不在跳过集合内，且跳过集合内条目 id 唯一', () => {
    const verdict = evaluateRoute(
      input({
        entries: [entry({ id: 'e1' }), entry({ id: 'e2' })],
        instances: new Map([
          [A, instanceView()],
          [B, instanceView({ id: B })],
        ]),
        views: new Map([
          [A, view({ percentByWindow: windows(HEALTHY) })],
          [B, view({ percentByWindow: windows({ rolling: 5 }) })],
        ]),
      }),
    )

    const skippedIds = verdict.skipped.map((item) => item.entryId)
    expect(new Set(skippedIds).size).toBe(skippedIds.length)
    expect(skippedIds).not.toContain(verdict.recommended?.entryId)
  })

  it('无可用条目时 skipped 覆盖全部条目（顺带守住顺序）', () => {
    const brokenInstances = new Map([
      [A, instanceView({ broken: true })],
      [B, instanceView({ id: B, broken: true })],
    ])
    const verdict = evaluateRoute(
      input({
        entries: [entry({ id: 'e1' }), entry({ id: 'e2', instanceId: B }), entry({ id: 'e3' })],
        instances: brokenInstances,
      }),
    )

    expect(verdict.recommended).toBeUndefined()
    expect(verdict.entriesEmpty).toBe(false)
    expect(verdict.skipped.map((item) => item.entryId)).toEqual(['e1', 'e2', 'e3'])
    expect(verdict.skipped.every((item) => item.skipReason === 'instance-broken')).toBe(true)
  })

  it('条目列表为空 → entriesEmpty=true、无推荐、skipped 为空数组、档位照回显', () => {
    const verdict = evaluateRoute(input({ entries: [], tier: 'offPeak' }))
    expect(verdict).toEqual({ tier: 'offPeak', entriesEmpty: true, skipped: [] })
  })

  it('视图按实例 id 取：两个条目同一实例时共用同一份视图', () => {
    const verdict = evaluateRoute(
      input({
        entries: [entry({ id: 'e1', model: 'gpt-5' }), entry({ id: 'e2', model: 'deepseek-chat' })],
      }),
    )
    expect(verdict.recommended).toEqual({ entryId: 'e1', instanceLabel: 'OpenCode Go · 个人', model: 'gpt-5' })
    expect(verdict.skipped).toEqual([{ entryId: 'e2', skipReason: 'lower-priority' }])
  })

  it('思考等级只有条目给了才带出，不伪造默认档', () => {
    const withEffort = evaluateRoute(input({ entries: [entry({ reasoningEffort: 'high' })] }))
    const withoutEffort = evaluateRoute(input({ entries: [entry()] }))
    expect(withEffort.recommended?.reasoningEffort).toBe('high')
    expect(withoutEffort.recommended).toBeDefined()
    expect(withoutEffort.recommended).not.toHaveProperty('reasoningEffort')
  })
})

describe('evaluateRoute — 注入面与纯函数性', () => {
  it('阈值按实例注入：同一视图在两个阈值下判定不同', () => {
    const views = new Map([[A, view({ percentByWindow: windows({ rolling: 40, weekly: 90, monthly: 95 }) })]])
    const loose = evaluateRoute(input({ views, thresholds: { [A]: { rolling: 20, weekly: 10, monthly: 10 } } }))
    const strict = evaluateRoute(input({ views, thresholds: { [A]: { rolling: 50, weekly: 10, monthly: 10 } } }))
    expect(loose.recommended?.entryId).toBe('e1')
    expect(strict.skipped).toEqual([{ entryId: 'e1', skipReason: 'threshold-reached' }])
  })

  it('限制模式缺键按默认阈值档判定', () => {
    const verdict = evaluateRoute(input({ limitModes: {} }))
    expect(DEFAULT_LIMIT_MODE).toBe('threshold')
    expect(verdict.recommended).toBeDefined()

    const strictView = new Map([[A, view({ percentByWindow: windows({ rolling: 5 }) })]])
    const skippedByDefault = evaluateRoute(input({ views: strictView, limitModes: {} }))
    expect(skippedByDefault.skipped).toEqual([{ entryId: 'e1', skipReason: 'threshold-reached' }])
  })

  it('不读时钟：判定期间 Date.now 一次都没被调用', () => {
    const nowSpy = vi.spyOn(Date, 'now')
    try {
      evaluateRoute(input())
    } finally {
      expect(nowSpy).not.toHaveBeenCalled()
      nowSpy.mockRestore()
    }
  })

  it('同一输入必得同一输出（不依赖调用次序）', () => {
    const build = (): RouteEvaluationInput =>
      input({
        entries: [entry({ id: 'e1' }), entry({ id: 'e2', window: 'offPeak' })],
        instances: new Map([
          [A, instanceView()],
          [B, instanceView({ id: B })],
        ]),
        views: new Map([
          [A, view({ percentByWindow: windows(HEALTHY) })],
          [B, view({ percentByWindow: windows({ rolling: 5 }) })],
        ]),
      })
    expect(evaluateRoute(build())).toEqual(evaluateRoute(build()))
  })

  it('返回值只有四字段，且每条跳过记录只有 entryId 与 skipReason', () => {
    const verdict = evaluateRoute(input({ views: new Map() }))
    expect(Object.keys(verdict).sort()).toEqual(['entriesEmpty', 'skipped', 'tier'])
    for (const item of verdict.skipped) {
      expect(Object.keys(item).sort()).toEqual(['entryId', 'skipReason'])
    }
  })

  it('half-built 视图（status=ok 但 fetchedAt=0）按「额度状态缺失」处理，不冒充可用', () => {
    const verdict = evaluateRoute(input({ views: new Map([[A, view({ fetchedAt: 0 })]]) }))
    expect(verdict.recommended).toBeUndefined()
    expect(verdict.skipped).toEqual([{ entryId: 'e1', skipReason: 'status-missing' }])
  })
})
