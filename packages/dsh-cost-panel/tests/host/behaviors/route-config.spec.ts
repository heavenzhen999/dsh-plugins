/**
 * `host/behaviors/route-config.ts` 的读写与归一契约：五个写入口各自返回归一后的整份配置、守相对顺序，且悬空条目只在读取投影里剔除、持久化里原样留着。
 *
 * @module dsh-cost-panel/tests/host/behaviors/route-config
 */
import { describe, expect, it } from 'vitest'
import type { RouteInstanceView } from '../../../src/host/behaviors/route.ts'
import {
  createRouteConfig,
  type RouteConfigDeps,
  type NewRouteEntry,
  type RouteConfigStore,
  type RouteEntryPatch,
} from '../../../src/host/behaviors/route-config.ts'
import {
  DEFAULT_LIMIT_MODE,
  ROUTE_WINDOWS,
  type LimitMode,
  type RouteConfig,
  type RouteEntry,
  type RouteWindow,
} from '../../../src/shared/route.ts'

const A = 'inst-a'
const B = 'inst-b'
const C = 'inst-c'

function entry(over: Partial<RouteEntry> = {}): RouteEntry {
  return { id: 'e1', instanceId: A, model: 'gpt-5', window: 'both', ...over }
}

function instanceView(over: Partial<RouteInstanceView> = {}): RouteInstanceView {
  return { id: A, label: '实例 A', broken: false, ...over }
}

const INSTANCES: readonly RouteInstanceView[] = [
  instanceView({ id: A }),
  instanceView({ id: B, label: '实例 B' }),
  instanceView({ id: C, label: '实例 C' }),
]

function config(entries: RouteEntry[], limitModeByInstance: Record<string, string> = {}): RouteConfig {
  return { entries, limitModeByInstance: limitModeByInstance as RouteConfig['limitModeByInstance'] }
}

/**
 * 造一个持久化替身：`read` 交出当前落盘值，`write` 覆盖它并记账；`raw` 刻意是 `unknown`——持久化里可能是任何东西（手改 yaml 的残留），归一必须自己兜住。
 */
function makeDeps(raw: unknown, instances: readonly RouteInstanceView[] = INSTANCES) {
  const writes: RouteConfig[] = []
  let stored: unknown = raw
  const deps: RouteConfigDeps = {
    read: () => stored,
    write: (next) => {
      stored = next
      writes.push(next)
    },
    instances: () => instances,
  }
  return { deps, writes, stored: (): RouteConfig => stored as RouteConfig }
}

function setup(raw: unknown, instances: readonly RouteInstanceView[] = INSTANCES) {
  const harness = makeDeps(raw, instances)
  return { store: createRouteConfig(harness.deps), writes: harness.writes, stored: harness.stored }
}

/** 条目 id 序列（断言顺序用）。 */
function idsOf(store: RouteConfigStore): string[] {
  return store.readRouteConfig().entries.map((item) => item.id)
}

describe('读取：归一与悬空剔除', () => {
  it('干净配置逐字段原样返回，数组顺序即优先级', () => {
    const raw = config([entry({ id: 'e1' }), entry({ id: 'e2', instanceId: B, model: 'kimi-k2' })])
    const { store } = setup(raw)

    expect(store.readRouteConfig()).toStrictEqual(raw)
    expect(idsOf(store)).toStrictEqual(['e1', 'e2'])
  })

  it('非法时段回落「两者皆可」（含非字符串值）', () => {
    const { store } = setup(
      config([
        entry({ id: 'e1', window: 'offpeak' as unknown as RouteWindow }),
        entry({ id: 'e2', window: 42 as unknown as RouteWindow }),
        entry({ id: 'e3', window: undefined as unknown as RouteWindow }),
      ]),
    )

    expect(store.readRouteConfig().entries.map((item) => item.window)).toStrictEqual(ROUTE_WINDOWS.map(() => 'both'))
  })

  it('未知实例的条目在读取时剔除，其余条目相对顺序不变', () => {
    const { store } = setup(
      config([
        entry({ id: 'e1' }),
        entry({ id: 'e2', instanceId: 'ghost' }),
        entry({ id: 'e3', instanceId: B }),
        entry({ id: 'e4', instanceId: 'ghost-2' }),
        entry({ id: 'e5', instanceId: C }),
      ]),
    )

    expect(idsOf(store)).toStrictEqual(['e1', 'e3', 'e5'])
  })

  it('未知限制模式回落阈值档', () => {
    const { store } = setup(config([], { [A]: 'disabled', [B]: 'unavailable' }))

    expect(store.readRouteConfig().limitModeByInstance).toStrictEqual({
      [A]: DEFAULT_LIMIT_MODE,
      [B]: 'unavailable',
    })
  })

  it('孤儿限制模式键保留不清理（实例已删也留着原口径）', () => {
    const { store } = setup(config([], { gone: 'unavailable', [A]: 'threshold' }))

    expect(store.readRouteConfig().limitModeByInstance).toStrictEqual({ gone: 'unavailable', [A]: 'threshold' })
  })

  it('空串限制模式键是合法键：读取原样保留（不清理也不改写）', () => {
    const { store } = setup(config([], { '': 'unavailable' }))

    expect(store.readRouteConfig().limitModeByInstance).toStrictEqual({ '': 'unavailable' })
  })

  it('脏结构整体兜住：entries 非数组 / 条目缺必填键 → 丢弃该条，不抛错', () => {
    const { store } = setup({
      entries: [
        { id: 'e1', instanceId: A, model: 'gpt-5' },
        { id: 'e2', instanceId: A },
        { instanceId: A, model: 'x' },
        null,
        'nope',
      ],
      limitModeByInstance: 'not-a-map',
    })

    expect(store.readRouteConfig()).toStrictEqual(config([entry({ id: 'e1' })]))
  })

  it('凭空来的空值（从未持久化）读成空配置', () => {
    const { store } = setup(undefined)

    expect(store.readRouteConfig()).toStrictEqual(config([]))
  })

  it('条目没有独立的优先级字段（顺序即唯一真源）', () => {
    const { store } = setup(config([entry({ id: 'e1' })]))

    expect(Object.keys(store.readRouteConfig().entries[0] ?? {}).sort()).toStrictEqual(
      ['id', 'instanceId', 'model', 'window'].sort(),
    )
  })

  it('返回值与持久化互不共享引用（调用方原地改不动存储）', () => {
    const { store, stored } = setup(config([entry({ id: 'e1' })]))

    const read = store.readRouteConfig()
    read.entries.push(entry({ id: 'e99' }))
    read.limitModeByInstance[A] = 'unavailable'

    expect(store.readRouteConfig()).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(stored()).toStrictEqual(config([entry({ id: 'e1' })]))
  })
})

describe('写入口：返回归一后的整份配置', () => {
  it('脏配置经任一写入口后，返回值已是归一投影（调用方不再归一）', () => {
    const { store } = setup({
      entries: [
        entry({ id: 'e1', window: 'PEAK' as unknown as RouteWindow }),
        entry({ id: 'e2', instanceId: 'ghost' }),
        entry({ id: 'e3', instanceId: B, model: 'kimi-k2' }),
      ],
      limitModeByInstance: { [A]: 'weird' },
    })

    const next = store.setLimitMode({ instanceId: A, mode: 'unavailable' })

    expect(next.entries.map((item) => [item.id, item.window])).toStrictEqual([
      ['e1', 'both'],
      ['e3', 'both'],
    ])
    expect(next.limitModeByInstance).toStrictEqual({ [A]: 'unavailable' })
  })

  it('写入持久化的也是归一后的值（脏值不回流）', () => {
    const { store, stored } = setup({ entries: [entry({ id: 'e1', window: 'bogus' as unknown as RouteWindow })] })

    store.addEntry({ instanceId: B, model: 'kimi-k2', window: 'peak' })

    expect(stored()).toStrictEqual(
      config([entry({ id: 'e1' }), entry({ id: 'route-1', instanceId: B, model: 'kimi-k2', window: 'peak' })]),
    )
  })

  it('悬空条目只在读取投影里剔除，持久化里原样保留（不级联删除）', () => {
    const { store, stored } = setup(config([entry({ id: 'e1' }), entry({ id: 'gone', instanceId: 'ghost' })]))

    store.addEntry({ instanceId: B, model: 'kimi-k2', window: 'both' })

    expect(stored().entries.map((item) => item.id)).toStrictEqual(['e1', 'gone', 'route-1'])
    expect(idsOf(store)).toStrictEqual(['e1', 'route-1'])
  })
})

describe('新增条目', () => {
  it('追加到末尾，返回归一后的整份配置', () => {
    const { store, writes } = setup(config([entry({ id: 'e1' })]))

    const next = store.addEntry({ instanceId: B, model: 'kimi-k2', reasoningEffort: 'high', window: 'offPeak' })

    expect(next.entries.map((item) => item.id)).toStrictEqual(['e1', 'route-1'])
    expect(next.entries[1]).toStrictEqual({
      id: 'route-1',
      instanceId: B,
      model: 'kimi-k2',
      reasoningEffort: 'high',
      window: 'offPeak',
    })
    expect(writes).toHaveLength(1)
    expect(writes[0]).toStrictEqual(next)
  })

  it('时段缺省 / 空串 → 两者皆可；思考等级空串 → 不落键', () => {
    const { store } = setup(config([]))

    const next = store.addEntry({ instanceId: A, model: 'gpt-5', reasoningEffort: '' })

    expect(next.entries[0]?.window).toBe('both')
    expect(Object.keys(next.entries[0] ?? {})).not.toContain('reasoningEffort')
  })

  it('条目 id 稳定且删除后不复用', () => {
    const { store } = setup(config([]))

    const first = store.addEntry({ instanceId: A, model: 'gpt-5', window: 'both' })
    const firstId = first.entries[0]?.id
    store.removeEntry(firstId)
    const second = store.addEntry({ instanceId: A, model: 'gpt-5', window: 'both' })

    expect(firstId).toBe('route-1')
    expect(second.entries[0]?.id).toBe('route-2')
    expect(second.entries[0]?.id).not.toBe(firstId)
  })

  it('载荷不能覆盖生成的 id（id 由本模块生成，外部注入无效）', () => {
    const { store, stored } = setup(config([]))

    const next = store.addEntry({ instanceId: A, model: 'gpt-5', id: 'custom-99' } as unknown as NewRouteEntry)

    expect(next.entries[0]?.id).toBe('route-1')
    expect(stored().entries.map((item) => item.id)).toStrictEqual(['route-1'])
  })

  it('指向未知实例时：不落盘、返回现状（写入口不制造新的悬空条目）', () => {
    const { store, writes } = setup(config([entry({ id: 'e1' })]))

    const next = store.addEntry({ instanceId: 'ghost', model: 'gpt-5', window: 'both' })

    expect(next).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(writes).toHaveLength(0)
  })

  it('载荷缺必填键时同样不落盘', () => {
    const { store, writes } = setup(config([]))

    expect(store.addEntry({ instanceId: A, model: '  ' })).toStrictEqual(config([]))
    expect(writes).toHaveLength(0)
  })
})

describe('编辑条目', () => {
  it('只改该条的模型与思考等级，其余条目原值不动', () => {
    const { store } = setup(
      config([
        entry({ id: 'e1', model: 'gpt-5', window: 'peak' }),
        entry({ id: 'e2', instanceId: B, model: 'kimi-k2', reasoningEffort: 'low' }),
        entry({ id: 'e3', instanceId: C, model: 'glm-5' }),
      ]),
    )

    const next = store.updateEntry({ id: 'e2', model: 'kimi-k3', reasoningEffort: 'high' })

    expect(next.entries).toStrictEqual([
      entry({ id: 'e1', model: 'gpt-5', window: 'peak' }),
      { id: 'e2', instanceId: B, model: 'kimi-k3', reasoningEffort: 'high', window: 'both' },
      entry({ id: 'e3', instanceId: C, model: 'glm-5' }),
    ])
  })

  it('非法时段经写入口归一回「两者皆可」', () => {
    const { store } = setup(config([entry({ id: 'e1' })]))

    expect(store.updateEntry({ id: 'e1', window: 'dusk' as unknown as RouteWindow }).entries[0]?.window).toBe('both')
  })

  it('改 id 不生效（id 不可变）', () => {
    const { store } = setup(config([entry({ id: 'e1' })]))

    const renamed = store.updateEntry({ id: 'e1', model: 'gpt-6', id2: 'x' } as unknown as RouteEntryPatch)
    expect(renamed.entries[0]?.id).toBe('e1')
  })

  it('未知 id 为幂等空操作（不落盘）', () => {
    const { store, writes } = setup(config([entry({ id: 'e1' })]))

    const untouched = store.updateEntry({ id: 'nope', model: 'gpt-6' })
    expect(untouched).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(writes).toHaveLength(0)
  })

  it('改指到不存在的实例：不落盘、返回现状', () => {
    const { store, writes } = setup(config([entry({ id: 'e1' })]))

    expect(store.updateEntry({ id: 'e1', instanceId: 'ghost' })).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(writes).toHaveLength(0)
  })

  it('清空思考等级 = 回落默认档（键消失，不留空串）', () => {
    const { store } = setup(config([entry({ id: 'e1', reasoningEffort: 'high' })]))

    expect(Object.keys(store.updateEntry({ id: 'e1', reasoningEffort: '' }).entries[0] ?? {})).not.toContain(
      'reasoningEffort',
    )
  })

  it('思考等级写 null 等于清掉该键（只收非空字符串）', () => {
    const { store } = setup(config([entry({ id: 'e1', reasoningEffort: 'high' })]))

    const nulled = store.updateEntry({ id: 'e1', reasoningEffort: null } as unknown as RouteEntryPatch)

    expect(Object.keys(nulled.entries[0] ?? {})).not.toContain('reasoningEffort')
  })
})

describe('删除条目', () => {
  it('只移除该条，其余条目的相对顺序不变', () => {
    const { store } = setup(
      config([entry({ id: 'e1' }), entry({ id: 'e2', instanceId: B }), entry({ id: 'e3', instanceId: C })]),
    )

    const next = store.removeEntry('e2')

    expect(next.entries.map((item) => item.id)).toStrictEqual(['e1', 'e3'])
  })

  it('删除不存在的 id 为幂等空操作（不落盘）', () => {
    const { store, writes } = setup(config([entry({ id: 'e1' })]))

    expect(store.removeEntry('nope')).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(writes).toHaveLength(0)
  })
})

describe('上移下移', () => {
  const three = config([entry({ id: 'e1' }), entry({ id: 'e2', instanceId: B }), entry({ id: 'e3', instanceId: C })])

  it('下移一条：与后一条换位', () => {
    const { store } = setup(three)

    expect(store.moveEntry({ id: 'e1', delta: 1 }).entries.map((item) => item.id)).toStrictEqual(['e2', 'e1', 'e3'])
  })

  it('上移一条：与前一条换位', () => {
    const { store } = setup(three)

    expect(store.moveEntry({ id: 'e3', delta: -1 }).entries.map((item) => item.id)).toStrictEqual(['e1', 'e3', 'e2'])
  })

  it('首条上移是幂等空操作：返回与原配置相等的内容', () => {
    const { store, writes } = setup(three)

    expect(store.moveEntry({ id: 'e1', delta: -1 })).toStrictEqual(three)
    expect(writes).toHaveLength(0)
  })

  it('末条下移是幂等空操作：返回与原配置相等的内容', () => {
    const { store, writes } = setup(three)

    expect(store.moveEntry({ id: 'e3', delta: 1 })).toStrictEqual(three)
    expect(writes).toHaveLength(0)
  })

  it('单条列表两个方向都是空操作', () => {
    const one = config([entry({ id: 'e1' })])
    const { store, writes } = setup(one)

    expect(store.moveEntry({ id: 'e1', delta: -1 })).toStrictEqual(one)
    expect(store.moveEntry({ id: 'e1', delta: 1 })).toStrictEqual(one)
    expect(writes).toHaveLength(0)
  })

  it('未知 id 与越界 delta 都是幂等空操作', () => {
    const { store, writes } = setup(three)

    expect(store.moveEntry({ id: 'nope', delta: 1 })).toStrictEqual(three)
    expect(store.moveEntry({ id: 'e1', delta: 2 as unknown as -1 })).toStrictEqual(three)
    expect(writes).toHaveLength(0)
  })

  it('移动只换位、不改条目其余字段', () => {
    const { store } = setup(config([entry({ id: 'e1', window: 'peak' }), entry({ id: 'e2', instanceId: B })]))

    expect(store.moveEntry({ id: 'e1', delta: 1 }).entries).toStrictEqual([
      entry({ id: 'e2', instanceId: B }),
      entry({ id: 'e1', window: 'peak' }),
    ])
  })

  it('持久化含悬空条目时按投影判定相邻：上移一次可见顺序即变，悬空条目原地不动', () => {
    const { store, stored } = setup(
      config([
        entry({ id: 'e1' }),
        entry({ id: 'ghost', instanceId: 'inst-gone' }),
        entry({ id: 'e2', instanceId: B }),
      ]),
    )

    expect(idsOf(store)).toStrictEqual(['e1', 'e2'])

    expect(store.moveEntry({ id: 'e2', delta: -1 }).entries.map((item) => item.id)).toStrictEqual(['e2', 'e1'])
    // 可见条目按投影顺序重占原可见槽位，悬空条目在原槽位不动。
    expect(stored().entries.map((item) => item.id)).toStrictEqual(['e2', 'ghost', 'e1'])
  })

  it('悬空条目不影响边界判定：可见末条下移、可见首条上移都不落盘', () => {
    const tail = setup(config([entry({ id: 'e1' }), entry({ id: 'ghost', instanceId: 'inst-gone' })]))
    expect(tail.store.moveEntry({ id: 'e1', delta: 1 })).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(tail.writes).toHaveLength(0)

    const head = setup(config([entry({ id: 'ghost', instanceId: 'inst-gone' }), entry({ id: 'e1' })]))
    expect(head.store.moveEntry({ id: 'e1', delta: -1 })).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(head.writes).toHaveLength(0)
  })
})

describe('写限制模式', () => {
  it('写入两档并返回归一后的整份配置', () => {
    const { store, writes } = setup(config([entry({ id: 'e1' })], { [A]: 'threshold' }))

    const next = store.setLimitMode({ instanceId: B, mode: 'unavailable' })

    expect(next.limitModeByInstance).toStrictEqual({ [A]: 'threshold', [B]: 'unavailable' })
    expect(next.entries).toStrictEqual([entry({ id: 'e1' })])
    expect(writes).toHaveLength(1)
  })

  it('未知模式回落阈值档', () => {
    const { store } = setup(config([]))

    expect(
      store.setLimitMode({ instanceId: A, mode: 'off' as unknown as LimitMode }).limitModeByInstance,
    ).toStrictEqual({
      [A]: 'threshold',
    })
  })

  it('写入即在下一读可见：不经缓存、无需失效（改口径一次刷新内生效）', () => {
    const harness = makeDeps(config([], {}))
    const store = createRouteConfig(harness.deps)

    store.setLimitMode({ instanceId: A, mode: 'unavailable' })
    const reader = createRouteConfig(harness.deps)

    expect(reader.readRouteConfig().limitModeByInstance).toStrictEqual({ [A]: 'unavailable' })
    expect(store.readRouteConfig().limitModeByInstance).toStrictEqual({ [A]: 'unavailable' })
  })

  it('空实例 id 是脏载荷：不落盘、不造孤儿键', () => {
    const { store, writes } = setup(config([]))

    expect(store.setLimitMode({ instanceId: '  ', mode: 'unavailable' })).toStrictEqual(config([]))
    expect(writes).toHaveLength(0)
  })

  it('未知实例不造孤儿键：不落盘、返回现状（端点据此回 409）', () => {
    const { store, writes, stored } = setup(config([entry({ id: 'e1' })]))

    const next = store.setLimitMode({ instanceId: 'ghost', mode: 'unavailable' })

    expect(next).toStrictEqual(config([entry({ id: 'e1' })]))
    expect(next.limitModeByInstance).not.toHaveProperty('ghost')
    expect(writes).toHaveLength(0)
    expect(stored().limitModeByInstance).not.toHaveProperty('ghost')
  })

  it('孤儿键不被顺手清理（写别的实例时原样留着）', () => {
    const { store, stored } = setup(config([], { gone: 'unavailable' }))

    store.setLimitMode({ instanceId: A, mode: 'threshold' })

    expect(stored().limitModeByInstance).toStrictEqual({ gone: 'unavailable', [A]: 'threshold' })
  })
})
