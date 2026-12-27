/**
 * 两个写面（`host/behaviors/config-write.ts`）：实例数组与路由配置只经领域存储写入，成功后通知一次提交；失败原样上抛、不谎称成功。
 *
 * @module dsh-cost-panel/tests/host/behaviors/config-write
 */
import { describe, expect, it } from 'vitest'
import type { ConfigProviderInstance } from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { LimitMode, RouteConfig } from '../../../src/shared/route.ts'
import {
  createConfigProvidersWriter,
  createRouteConfigWriter,
  type ConfigWriteDeps,
} from '../../../src/host/behaviors/config-write.ts'

/** 写面只消费领域存储的这两个方法（`ConfigWriteDeps['store']` 的展开，便于夹具就地实现）。 */
type WriteStore = ConfigWriteDeps['store']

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

function routeWith(mode: LimitMode, entries: RouteConfig['entries'] = []): RouteConfig {
  return { entries, limitModeByInstance: { 'inst-a': mode } }
}

function routeEntry(id: string): RouteConfig['entries'][number] {
  return { id, instanceId: 'inst-a', model: 'deepseek-chat', window: 'both' }
}

interface StoreFixture {
  store: WriteStore
  /** 已成功落盘的实例数组（按调用顺序）。 */
  instanceWrites: ConfigProviderInstance[][]
  /** 已成功落盘的路由配置（按调用顺序）。 */
  routeWrites: RouteConfig[]
}

interface StoreOptions {
  /** 实例写失败：抛在落盘之前（等价后端拒绝，磁盘一个字节都不动）。 */
  failInstanceWrite?: Error
  /** 路由写失败：按 payload 选择，同样抛在落盘之前。 */
  failRouteWrite?(next: RouteConfig): Error | undefined
  /** 实例写的落盘闸门：`await` 它之后才算写成功（用于证明写面等的是真实落盘）。 */
  gateInstanceWrite?: Promise<void>
}

/** 领域存储替身：只实现写面消费的两个方法，成功才记账，失败则一个字节都不写。 */
function makeStore(options: StoreOptions = {}): StoreFixture {
  const instanceWrites: ConfigProviderInstance[][] = []
  const routeWrites: RouteConfig[] = []
  return {
    instanceWrites,
    routeWrites,
    store: {
      async writeConfigProviders(next: ConfigProviderInstance[]): Promise<void> {
        if (options.gateInstanceWrite !== undefined) await options.gateInstanceWrite
        if (options.failInstanceWrite !== undefined) throw options.failInstanceWrite
        instanceWrites.push(next)
      },
      async writeRoute(next: RouteConfig): Promise<void> {
        const failure = options.failRouteWrite?.(next)
        if (failure !== undefined) throw failure
        routeWrites.push(next)
      },
    },
  }
}

describe('config-write · 实例写经领域存储', () => {
  it('交给存储的是完整实例数组（一次调用），不是补丁', async () => {
    const { store, instanceWrites } = makeStore()
    const write = createConfigProvidersWriter({ store })
    const next = [makeInstance(), makeInstance({ id: 'inst-b', label: '旁观者' })]

    await write(next)

    expect(instanceWrites).toHaveLength(1)
    expect(instanceWrites[0]).toEqual(next)
  })

  it('删空写 []：交出空数组而不是 undefined（该键仍被持久化）', async () => {
    const { store, instanceWrites } = makeStore()

    await createConfigProvidersWriter({ store })([])

    expect(instanceWrites).toHaveLength(1)
    expect(instanceWrites[0]).toEqual([])
  })

  it('交出的是深拷贝：调用方事后改写自己的数组不影响已落盘内容', async () => {
    const { store, instanceWrites } = makeStore()
    const next = [makeInstance()]
    await createConfigProvidersWriter({ store })(next)
    const recorded = instanceWrites[0]!

    next[0]!.label = '事后改名'
    next[0]!.thresholds.rollingMinAvailablePercent = 99
    expect(recorded[0]?.label).toBe('主订阅')
    expect(recorded[0]?.thresholds.rollingMinAvailablePercent).toBe(DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent)
    expect(recorded).not.toBe(next)
  })

  it('等存储真的落盘后才 resolve（落盘未完成时写 Promise 挂起）', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const { store, instanceWrites } = makeStore({ gateInstanceWrite: gate })
    let settled = false

    const pending = createConfigProvidersWriter({ store })([makeInstance()]).then(() => {
      settled = true
    })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(settled).toBe(false)
    expect(instanceWrites).toHaveLength(0)

    release()
    await pending
    expect(settled).toBe(true)
    expect(instanceWrites).toHaveLength(1)
  })

  it('存储写失败原样上抛（端点据此回 500 write-failed），不谎称成功', async () => {
    const boom = new Error('backend persist failed')
    const { store, instanceWrites } = makeStore({ failInstanceWrite: boom })

    await expect(createConfigProvidersWriter({ store })([makeInstance()])).rejects.toBe(boom)
    expect(instanceWrites).toHaveLength(0)
  })

  it('领域未就绪 / 记录校验失败同样原样上抛（写面不改写成成功）', async () => {
    const notReady = Object.assign(new Error('store is not ready'), { code: 'not-ready' })
    const invalid = Object.assign(new Error('invalid record'), { code: 'invalid-record' })

    await expect(
      createConfigProvidersWriter({ store: makeStore({ failInstanceWrite: notReady }).store })([]),
    ).rejects.toBe(notReady)
    await expect(
      createConfigProvidersWriter({ store: makeStore({ failInstanceWrite: invalid }).store })([makeInstance()]),
    ).rejects.toBe(invalid)
  })

  it('存储设施缺席 → 抛错（端点回 write-failed），不谎称成功', async () => {
    const unavailable: WriteStore = {
      async writeConfigProviders(): Promise<void> {
        throw new Error('storage domain unavailable')
      },
      async writeRoute(): Promise<void> {
        throw new Error('storage domain unavailable')
      },
    }

    await expect(createConfigProvidersWriter({ store: unavailable })([])).rejects.toThrow(/storage domain unavailable/)
  })

  it('写面只经领域存储：只给 store 即可写成功（依赖里没有配置编辑通路）', async () => {
    const { store, instanceWrites, routeWrites } = makeStore()
    const deps: ConfigWriteDeps = { store }

    await createConfigProvidersWriter(deps)([makeInstance()])
    const surface = createRouteConfigWriter(deps)
    surface.write(routeWith('threshold'))
    await surface.settled()

    expect(instanceWrites).toHaveLength(1)
    expect(routeWrites).toHaveLength(1)
    expect(Object.keys(deps)).toEqual(['store'])
  })

  it('提交回调仅在成功后触发一次；失败零次', async () => {
    const commits: string[] = []
    const ok = makeStore()
    await createConfigProvidersWriter({ store: ok.store, onCommitted: () => commits.push('ok') })([makeInstance()])
    expect(commits).toEqual(['ok'])

    const boom = new Error('backend persist failed')
    const bad = makeStore({ failInstanceWrite: boom })
    await expect(
      createConfigProvidersWriter({ store: bad.store, onCommitted: () => commits.push('bad') })([makeInstance()]),
    ).rejects.toBe(boom)
    expect(commits).toEqual(['ok'])
  })

  it('提交回调自身抛错不改写「已落盘」结论', async () => {
    const { store, instanceWrites } = makeStore()

    await expect(
      createConfigProvidersWriter({
        store,
        onCommitted: () => {
          throw new Error('cleanup boom')
        },
      })([makeInstance()]),
    ).resolves.toBeUndefined()
    expect(instanceWrites).toHaveLength(1)
  })
})

describe('config-write · 路由写面（发起 / 提交配对）', () => {
  it('两次交错写：每个 settled 只等自己那一次，前者失败不污染后者成功', async () => {
    const boom = new Error('A persist failed')
    const commits: string[] = []
    const { store, routeWrites } = makeStore({
      failRouteWrite: (next) => (next.limitModeByInstance['inst-a'] === 'threshold' ? boom : undefined),
    })
    const surface = createRouteConfigWriter({ store, onCommitted: () => commits.push('committed') })

    surface.write(routeWith('threshold'))
    surface.write(routeWith('unavailable'))

    // 第一个请求等到的必须是它自己发起的那一次（失败经 write-failed 上报）。
    await expect(surface.settled()).rejects.toBe(boom)
    await expect(surface.settled()).resolves.toBeUndefined()
    // 失败那次没有落盘、也不通知提交；成功的只有后面那次。
    expect(routeWrites).toEqual([routeWith('unavailable')])
    expect(commits).toEqual(['committed'])
  })

  it('落盘顺序 = 发起顺序', async () => {
    const { store, routeWrites } = makeStore()
    const surface = createRouteConfigWriter({ store })

    surface.write(routeWith('threshold'))
    surface.write(routeWith('unavailable'))
    await surface.settled()
    await surface.settled()

    expect(routeWrites.map((route) => route.limitModeByInstance['inst-a'])).toEqual(['threshold', 'unavailable'])
  })

  it('单次写：失败经 settled() 原样抛出（端点据此回 write-failed）', async () => {
    const boom = new Error('backend persist failed')
    const surface = createRouteConfigWriter({ store: makeStore({ failRouteWrite: () => boom }).store })

    surface.write(routeWith('threshold'))
    await expect(surface.settled()).rejects.toBe(boom)
  })

  it('write 同步受理：失败延迟到 settled() 才上报（发起不抛）', async () => {
    const boom = new Error('backend persist failed')
    const surface = createRouteConfigWriter({ store: makeStore({ failRouteWrite: () => boom }).store })

    expect(() => surface.write(routeWith('threshold'))).not.toThrow()
    await expect(surface.settled()).rejects.toBe(boom)
  })

  it('settled 多于 write 调用时直接 resolve（空槽不挂起）', async () => {
    const surface = createRouteConfigWriter({ store: makeStore().store })

    await expect(surface.settled()).resolves.toBeUndefined()
  })

  it('交出去的路由是深拷贝：事后改调用方对象不影响已落盘内容', async () => {
    const { store, routeWrites } = makeStore()
    const surface = createRouteConfigWriter({ store })
    const next = routeWith('threshold', [routeEntry('entry-a')])

    surface.write(next)
    next.entries[0]!.model = '事后改模型'
    next.limitModeByInstance['inst-a'] = 'unavailable'
    await surface.settled()

    const recorded = routeWrites[0]!
    expect(recorded.entries[0]?.model).toBe('deepseek-chat')
    expect(recorded.limitModeByInstance['inst-a']).toBe('threshold')
    expect(recorded).not.toBe(next)
  })

  it('提交回调每次成功写触发一次，失败那次不触发', async () => {
    let commits = 0
    const { store } = makeStore({
      failRouteWrite: (next) =>
        next.limitModeByInstance['inst-a'] === 'threshold' ? new Error('A persist failed') : undefined,
    })
    const surface = createRouteConfigWriter({
      store,
      onCommitted: () => {
        commits += 1
      },
    })

    surface.write(routeWith('threshold'))
    surface.write(routeWith('unavailable'))
    surface.write(routeWith('unavailable'))
    await expect(surface.settled()).rejects.toThrow('A persist failed')
    await surface.settled()
    await surface.settled()

    expect(commits).toBe(2)
  })
})
