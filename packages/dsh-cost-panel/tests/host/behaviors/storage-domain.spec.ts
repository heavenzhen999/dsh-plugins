/**
 * 存储领域（`host/behaviors/storage-domain.ts`）的契约：领域身份与版本、单表固定键、记录 schema 的
 * 默认值/枚举/阈值边界、未知键剥离、记录缺失与空数组三态、合法记录往返顺序保持；以及 store
 * 的生命周期与读面（服务缺席降级、延迟恢复、打开失败不覆盖、关闭幂等与重开读回）、
 * 写入与失败语义（成功立即可见、校验失败不落域、后端失败保留旧值、`unknown-state` 隔离恢复、
 * 并发写互不覆盖）与首次导入（成功后才就绪、失败不产生半写）。夹具全为内存实现，不访问
 * 真实用户配置目录、文件系统或网络。
 *
 * @module dsh-cost-panel/tests/host/behaviors/storage-domain
 */
import { UNIT_NAME_RE } from '@deepseek-ai/dsh-storage'
import { describe, expect, it } from 'vitest'
import { DEFAULT_INSTANCE_LABEL, DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import { DEFAULT_ROUTE_WINDOW, type RouteConfig } from '../../../src/shared/route.ts'
import type { ConfigProviderInstance } from '../../../src/shared/types/index.ts'
import {
  COST_PANEL_DOMAIN_NAME,
  COST_PANEL_DOMAIN_VERSION,
  STATE_KEY,
  STATE_TABLE,
  costPanelDomainSpec,
  createCostPanelStore,
  parseCostPanelDomainState,
  type CostPanelDomainState,
  type CostPanelDomainStore,
  type StorageDomainFacilitySeam,
} from '../../../src/host/behaviors/storage-domain.ts'
import { createStorageDomainFixture, type StorageDomainFixture } from '../../stubs/storage-domain.ts'

function instance(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: 'inst-a', sourceProviderId: 'opencode-go', kind: 'opencode-go', ...over }
}

function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: DEFAULT_INSTANCE_LABEL,
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

function makeRoute(over: Partial<RouteConfig> = {}): RouteConfig {
  return {
    entries: [{ id: 'e1', instanceId: 'inst-a', model: 'deepseek-chat', window: 'peak' }],
    limitModeByInstance: { 'inst-a': 'threshold' },
    ...over,
  }
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const { code } = error as { code?: unknown }
  return typeof code === 'string' ? code : undefined
}

interface HarnessOptions {
  readonly serve?: boolean
  readonly fixture?: StorageDomainFixture
  readonly planImport?: (existing: CostPanelDomainState | undefined) => CostPanelDomainState | undefined
  readonly onReady?: () => void
}

interface StoreHarness {
  readonly fixture: StorageDomainFixture
  readonly store: CostPanelDomainStore
  readonly warns: string[]
  provide(): void
}

/** 每个用例独立的内存设施与 store；`serve: false` 模拟宿主尚未提供服务。 */
function harness(options: HarnessOptions = {}): StoreHarness {
  const fixture = options.fixture ?? createStorageDomainFixture()
  const warns: string[] = []
  let facility: StorageDomainFacilitySeam | undefined = options.serve === false ? undefined : fixture
  const store = createCostPanelStore({
    storageDomain: () => facility,
    planImport: options.planImport ?? (() => undefined),
    warn: (message: string) => {
      warns.push(message)
    },
    onReady: () => {
      options.onReady?.()
    },
  })
  return {
    fixture,
    store,
    warns,
    provide() {
      facility = fixture
    },
  }
}

describe('存储领域声明', () => {
  it('域名匹配宿主 UNIT_NAME_RE，版本 1，只声明 state 表', () => {
    expect(COST_PANEL_DOMAIN_NAME).toBe('cost_panel')
    expect(UNIT_NAME_RE.test(COST_PANEL_DOMAIN_NAME)).toBe(true)
    expect(COST_PANEL_DOMAIN_VERSION).toBe(1)
    expect(STATE_TABLE).toBe('state')
    expect(STATE_KEY).toBe('current')
    expect(costPanelDomainSpec.name).toBe(COST_PANEL_DOMAIN_NAME)
    expect(costPanelDomainSpec.version).toBe(COST_PANEL_DOMAIN_VERSION)
    expect(Object.keys(costPanelDomainSpec.tables)).toEqual([STATE_TABLE])
  })

  it('不启用损坏记录备份跳过策略', () => {
    expect('invalidRecords' in costPanelDomainSpec).toBe(false)
  })

  it('表值 schema 就是记录校验 schema', () => {
    const parsed = costPanelDomainSpec.tables[STATE_TABLE]?.valueSchema.parse({ configProviders: [] })
    expect(parsed).toEqual({ configProviders: [] })
  })
})

describe('记录三态', () => {
  it('缺失字段不被默认值填充，解析结果里该键不存在', () => {
    const empty = parseCostPanelDomainState({})
    expect(empty).toEqual({})
    expect(Object.hasOwn(empty, 'configProviders')).toBe(false)
    expect(Object.hasOwn(empty, 'route')).toBe(false)
  })

  it('空数组与已有数据各自保留', () => {
    const empty = parseCostPanelDomainState({ configProviders: [] })
    expect(Object.hasOwn(empty, 'configProviders')).toBe(true)
    expect(empty.configProviders).toEqual([])

    const filled = parseCostPanelDomainState({ configProviders: [instance()] })
    expect(filled.configProviders).toHaveLength(1)
    expect(filled.configProviders?.[0]?.id).toBe('inst-a')
  })
})

describe('实例字段语义', () => {
  it('label 缺省空串，thresholds 缺省三窗口默认值', () => {
    const parsed = parseCostPanelDomainState({ configProviders: [instance()] })
    expect(parsed.configProviders?.[0]).toEqual({
      id: 'inst-a',
      label: DEFAULT_INSTANCE_LABEL,
      sourceProviderId: 'opencode-go',
      kind: 'opencode-go',
      thresholds: { ...DEFAULT_QUOTA_CONFIG },
    })
  })

  it('缺 id / 缺 kind / sourceProviderId 空串 / 阈值越界均被拒', () => {
    expect(() =>
      parseCostPanelDomainState({ configProviders: [{ sourceProviderId: 'x', kind: 'opencode-go' }] }),
    ).toThrow()
    expect(() => parseCostPanelDomainState({ configProviders: [instance({ kind: 'not-a-scheme' })] })).toThrow()
    expect(() => parseCostPanelDomainState({ configProviders: [instance({ sourceProviderId: '' })] })).toThrow()
    expect(() =>
      parseCostPanelDomainState({
        configProviders: [instance({ thresholds: { ...DEFAULT_QUOTA_CONFIG, weeklyMinAvailablePercent: 101 } })],
      }),
    ).toThrow()
    expect(() =>
      parseCostPanelDomainState({
        configProviders: [instance({ thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: -1 } })],
      }),
    ).toThrow()
  })
})

describe('路由字段语义', () => {
  it('条目缺 window 时取默认窗口，reasoningEffort 可缺省也可保留', () => {
    const parsed = parseCostPanelDomainState({
      route: {
        entries: [
          { id: 'e1', instanceId: 'inst-a', model: 'm1' },
          { id: 'e2', instanceId: 'inst-a', model: 'm2', reasoningEffort: 'high', window: 'peak' },
        ],
        limitModeByInstance: { 'inst-a': 'threshold' },
      },
    })
    expect(parsed.route?.entries[0]).toEqual({
      id: 'e1',
      instanceId: 'inst-a',
      model: 'm1',
      window: DEFAULT_ROUTE_WINDOW,
    })
    expect(parsed.route?.entries[1]?.reasoningEffort).toBe('high')
    expect(parsed.route?.entries[1]?.window).toBe('peak')
  })

  it('非法 window / 非法限制模式 / 缺必填条目字段均被拒', () => {
    const route = (over: Record<string, unknown>): Record<string, unknown> => ({
      route: { entries: [], limitModeByInstance: {}, ...over },
    })
    expect(() =>
      parseCostPanelDomainState(
        route({ entries: [{ id: 'e1', instanceId: 'inst-a', model: 'm1', window: 'sometimes' }] }),
      ),
    ).toThrow()
    expect(() => parseCostPanelDomainState(route({ limitModeByInstance: { 'inst-a': 'nope' } }))).toThrow()
    expect(() => parseCostPanelDomainState(route({ entries: [{ id: 'e1', model: 'm1' }] }))).toThrow()
  })

  it('孤儿限制模式键原样保留', () => {
    const parsed = parseCostPanelDomainState({
      route: { entries: [], limitModeByInstance: { 'gone-instance': 'unavailable', 'inst-a': 'threshold' } },
    })
    expect(parsed.route?.limitModeByInstance).toEqual({ 'gone-instance': 'unavailable', 'inst-a': 'threshold' })
  })
})

describe('未知键与往返', () => {
  it('顶层与实例内的未知键被剥离', () => {
    const parsed = parseCostPanelDomainState({
      configProviders: [instance({ extra: 1 })],
      unknownTop: 'x',
    })
    expect(parsed).toEqual({
      configProviders: [
        {
          id: 'inst-a',
          label: DEFAULT_INSTANCE_LABEL,
          sourceProviderId: 'opencode-go',
          kind: 'opencode-go',
          thresholds: { ...DEFAULT_QUOTA_CONFIG },
        },
      ],
    })
  })

  it('合法记录往返解析后字段与数组顺序不变', () => {
    const input = {
      configProviders: [instance({ id: 'inst-b' }), instance({ id: 'inst-a' })],
      route: {
        entries: [
          { id: 'e2', instanceId: 'inst-b', model: 'm2', window: 'both' },
          { id: 'e1', instanceId: 'inst-a', model: 'm1', window: 'offPeak' },
        ],
        limitModeByInstance: { 'inst-b': 'unavailable' },
      },
    }
    const once = parseCostPanelDomainState(input)
    const twice = parseCostPanelDomainState(once)
    expect(once.configProviders?.map((entry) => entry.id)).toEqual(['inst-b', 'inst-a'])
    expect(once.route?.entries.map((entry) => entry.id)).toEqual(['e2', 'e1'])
    expect(Object.keys(once.route?.limitModeByInstance ?? {})).toEqual(['inst-b'])
    expect(twice).toEqual(once)
  })
})

describe('生命周期与读面', () => {
  it('服务缺席时读取回落写入拒绝，服务提供后同一实例恢复就绪', async () => {
    // degrade: cost-panel-storage-domain
    const view = harness({ serve: false })

    await expect(view.store.ensureReady()).resolves.toBe(false)
    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.store.status()).toBe('unavailable')
    expect(view.store.snapshot()).toEqual({ ready: false })
    await expect(view.store.writeConfigProviders([makeInstance()])).rejects.toThrow(/未就绪/)
    expect(view.warns.filter((message) => message.includes('未提供领域存储服务'))).toHaveLength(1)
    expect(view.fixture.openedNames()).toEqual([])

    view.provide()
    await expect(view.store.ensureReady()).resolves.toBe(true)
    expect(view.store.status()).toBe('ready')
    expect(view.store.snapshot()).toEqual({ ready: true, state: {} })
    await view.store.writeConfigProviders([makeInstance()])
    expect(view.store.snapshot()).toEqual({ ready: true, state: { configProviders: [makeInstance()] } })
  })

  it('同一领域已被打开时进入失败态且保留已有记录', async () => {
    const view = harness()
    const seeded = { configProviders: [makeInstance({ id: 'inst-seeded' })] }
    view.fixture.seed(COST_PANEL_DOMAIN_NAME, [{ table: STATE_TABLE, key: STATE_KEY, value: seeded }])
    await view.fixture.open(costPanelDomainSpec)

    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.store.status()).toBe('failed')
    expect(errorCode(view.store.lastError())).toBe('already-open')
    expect(view.store.snapshot()).toEqual({ ready: false })
    expect(view.warns.some((message) => message.includes('already-open'))).toBe(true)
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)).toEqual({
      version: COST_PANEL_DOMAIN_VERSION,
      tables: { [STATE_TABLE]: { [STATE_KEY]: seeded } },
    })
    await expect(view.store.writeRoute(makeRoute())).rejects.toThrow(/未就绪/)
  })

  it('存量记录非法时进入失败态且不删除记录', async () => {
    const view = harness()
    const invalid = { configProviders: [{ id: 'inst-broken', kind: 'opencode-go' }] }
    view.fixture.seed(COST_PANEL_DOMAIN_NAME, [{ table: STATE_TABLE, key: STATE_KEY, value: invalid }])

    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.store.status()).toBe('failed')
    expect(errorCode(view.store.lastError())).toBe('invalid-record')
    expect(view.warns.some((message) => message.includes('invalid-record'))).toBe(true)
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)).toEqual({
      version: COST_PANEL_DOMAIN_VERSION,
      tables: { [STATE_TABLE]: { [STATE_KEY]: invalid } },
    })
    expect(view.store.snapshot()).toEqual({ ready: false })
  })

  it('存量版本不匹配时进入失败态且不改动记录', async () => {
    const view = harness()
    const seeded = { configProviders: [makeInstance()] }
    view.fixture.seed(COST_PANEL_DOMAIN_NAME, [{ table: STATE_TABLE, key: STATE_KEY, value: seeded }], {
      version: COST_PANEL_DOMAIN_VERSION + 1,
    })

    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.store.status()).toBe('failed')
    expect(errorCode(view.store.lastError())).toBe('version-mismatch')
    expect(view.warns.some((message) => message.includes('version-mismatch'))).toBe(true)
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)).toEqual({
      version: COST_PANEL_DOMAIN_VERSION + 1,
      tables: { [STATE_TABLE]: { [STATE_KEY]: seeded } },
    })
    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.fixture.history().filter((operation) => operation.operation === 'open')).toHaveLength(1)
  })

  it('关闭幂等、关闭后拒绝读写，新实例重开读回原记录', async () => {
    const view = harness()
    const seeded = { configProviders: [makeInstance({ id: 'inst-keep' })] }
    view.fixture.seed(COST_PANEL_DOMAIN_NAME, [{ table: STATE_TABLE, key: STATE_KEY, value: seeded }])
    await expect(view.store.ensureReady()).resolves.toBe(true)
    expect(view.store.snapshot()).toEqual({ ready: true, state: seeded })

    const first = view.store.close()
    const second = view.store.close()
    await Promise.all([first, second])
    expect(first).toBe(second)
    expect(view.store.status()).toBe('unavailable')
    expect(view.store.snapshot()).toEqual({ ready: false })
    await expect(view.store.ensureReady()).resolves.toBe(false)
    await expect(view.store.writeConfigProviders([makeInstance()])).rejects.toThrow(/未就绪/)
    expect(view.fixture.openedNames()).toEqual([])

    const reopened = harness({ fixture: view.fixture })
    await expect(reopened.store.ensureReady()).resolves.toBe(true)
    expect(reopened.store.snapshot()).toEqual({ ready: true, state: seeded })
  })
})

describe('首次导入', () => {
  it('导入单次写入成功后才就绪并通知就绪监听者', async () => {
    const imported: CostPanelDomainState = { configProviders: [makeInstance({ id: 'inst-imported' })] }
    const readyCalls: string[] = []
    const view = harness({
      planImport: () => imported,
      onReady: () => {
        readyCalls.push('ready')
      },
    })
    let notifications = 0
    const off = view.store.onReady(() => {
      notifications += 1
    })

    await expect(view.store.ensureReady()).resolves.toBe(true)
    expect(view.store.status()).toBe('ready')
    expect(view.store.snapshot()).toEqual({ ready: true, state: imported })
    expect(notifications).toBe(1)
    expect(readyCalls).toEqual(['ready'])
    expect(view.fixture.history().map((operation) => [operation.operation, operation.result])).toEqual([
      ['open', 'applied'],
      ['put', 'applied'],
    ])
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)?.tables[STATE_TABLE]?.[STATE_KEY]).toEqual(imported)

    off()
    await view.store.close()
  })

  it('导入写入失败不进入就绪且不产生半写', async () => {
    const imported: CostPanelDomainState = { configProviders: [makeInstance({ id: 'inst-imported' })] }
    const view = harness({ planImport: () => imported })
    view.fixture.failWrites(1)

    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.store.status()).toBe('failed')
    expect(view.store.lastError()).toBeInstanceOf(Error)
    expect(view.warns.some((message) => message.includes('导入记录持久化失败'))).toBe(true)
    expect(view.store.snapshot()).toEqual({ ready: false })
    expect(view.fixture.history().map((operation) => [operation.operation, operation.result])).toEqual([
      ['open', 'applied'],
      ['put', 'failed'],
    ])
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)?.tables[STATE_TABLE]).toEqual({})

    await expect(view.store.ensureReady()).resolves.toBe(false)
    expect(view.fixture.history().filter((operation) => operation.operation === 'open')).toHaveLength(1)
  })
})

describe('写入与失败语义', () => {
  it('成功写后快照立即可见且实例与路由互不覆盖', async () => {
    const view = harness()
    await expect(view.store.ensureReady()).resolves.toBe(true)
    expect(view.store.snapshot()).toEqual({ ready: true, state: {} })

    const instances = [makeInstance({ id: 'inst-a' }), makeInstance({ id: 'inst-b' })]
    await view.store.writeConfigProviders(instances)
    expect(view.store.snapshot()).toEqual({ ready: true, state: { configProviders: instances } })
    expect(view.store.status()).toBe('ready')

    const route = makeRoute()
    await view.store.writeRoute(route)
    expect(view.store.snapshot()).toEqual({ ready: true, state: { configProviders: instances, route } })
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)?.tables[STATE_TABLE]?.[STATE_KEY]).toEqual({
      configProviders: instances,
      route,
    })
  })

  it('写入前校验失败即拒绝，领域未收到任何写', async () => {
    const view = harness()
    await expect(view.store.ensureReady()).resolves.toBe(true)
    await view.store.writeConfigProviders([makeInstance({ label: '既有实例' })])
    const before = view.store.snapshot()
    const writeCount = view.fixture.history().length

    const invalidInstance = makeInstance({
      thresholds: { ...DEFAULT_QUOTA_CONFIG, weeklyMinAvailablePercent: 101 },
    })
    await expect(view.store.writeConfigProviders([invalidInstance])).rejects.toThrow()
    const invalidRoute = {
      entries: [{ id: 'e1', instanceId: 'inst-a', model: 'm1', window: 'sometimes' }],
      limitModeByInstance: {},
    } as unknown as RouteConfig
    await expect(view.store.writeRoute(invalidRoute)).rejects.toThrow()

    expect(view.fixture.history()).toHaveLength(writeCount)
    expect(view.store.snapshot()).toEqual(before)
    expect(view.store.status()).toBe('ready')
  })

  it('普通后端写失败原样拒绝并保留旧数据', async () => {
    const view = harness()
    await expect(view.store.ensureReady()).resolves.toBe(true)
    const initial = [makeInstance({ id: 'inst-old' })]
    await view.store.writeConfigProviders(initial)
    const before = view.store.snapshot()
    const failure = new Error('存储后端的写入失败')
    view.fixture.failWrites(1, failure)

    await expect(view.store.writeConfigProviders([makeInstance({ id: 'inst-new' })])).rejects.toBe(failure)
    expect(view.store.snapshot()).toEqual(before)
    expect(view.store.status()).toBe('ready')
    expect(view.warns.some((message) => message.includes('写入失败'))).toBe(true)

    await view.store.writeConfigProviders([makeInstance({ id: 'inst-new' })])
    expect(view.store.snapshot()).toEqual({
      ready: true,
      state: { configProviders: [makeInstance({ id: 'inst-new' })] },
    })
  })

  it('unknown-state 转失败并释放句柄，重开读回持久态', async () => {
    const view = harness()
    await expect(view.store.ensureReady()).resolves.toBe(true)
    const persisted = [makeInstance({ id: 'inst-persisted' })]
    await view.store.writeConfigProviders(persisted)

    view.fixture.failWritesUnknownState(1)
    await expect(view.store.writeRoute(makeRoute())).rejects.toMatchObject({ code: 'unknown-state' })
    expect(view.store.status()).toBe('failed')
    expect(errorCode(view.store.lastError())).toBe('unknown-state')
    expect(view.store.snapshot()).toEqual({ ready: false })

    await expect(view.store.ensureReady()).resolves.toBe(true)
    expect(view.store.status()).toBe('ready')
    expect(view.store.snapshot()).toEqual({ ready: true, state: { configProviders: persisted } })
    const operations = view.fixture.history().map((operation) => [operation.operation, operation.result])
    expect(operations).toContainEqual(['close', 'applied'])
    expect(operations.filter(([name]) => name === 'open')).toHaveLength(2)
  })

  it('并发与连续写实例和路由互不覆盖', async () => {
    const view = harness()
    await expect(view.store.ensureReady()).resolves.toBe(true)
    const instances = [makeInstance({ id: 'inst-a' })]
    const route = makeRoute()

    await Promise.all([view.store.writeConfigProviders(instances), view.store.writeRoute(route)])
    expect(view.store.snapshot()).toEqual({ ready: true, state: { configProviders: instances, route } })

    const nextRoute: RouteConfig = {
      entries: [
        { id: 'e2', instanceId: 'inst-b', model: 'm2', window: 'offPeak' },
        { id: 'e1', instanceId: 'inst-a', model: 'm1', window: 'both' },
      ],
      limitModeByInstance: { 'inst-b': 'unavailable' },
    }
    await view.store.writeRoute(nextRoute)
    await view.store.writeConfigProviders([makeInstance({ id: 'inst-b' }), makeInstance({ id: 'inst-c' })])
    await view.store.writeRoute(route)
    await view.store.writeConfigProviders([makeInstance({ id: 'inst-d' })])

    expect(view.store.snapshot()).toEqual({
      ready: true,
      state: { configProviders: [makeInstance({ id: 'inst-d' })], route },
    })
    expect(view.fixture.persisted(COST_PANEL_DOMAIN_NAME)?.tables[STATE_TABLE]?.[STATE_KEY]).toEqual({
      configProviders: [makeInstance({ id: 'inst-d' })],
      route,
    })
  })
})
