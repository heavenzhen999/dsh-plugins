/**
 * 实例三个写端点 × `/state` 的跨端点联动：真实 `apply()` + 真实路由 + 内存领域存储夹具，锁「写端点 → 领域持久化 → 配置现值 → `/state` 投影」这条链路，且非目标实例逐字节不变。
 *
 * @module dsh-cost-panel/tests/host/behaviors/instances-integration
 */
import { mkdtemp, rm } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import type {
  ConfigValues,
  ConfigProviderInstance,
  PanelProviderId,
  StateView,
} from '../../../src/shared/types/index.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../src/shared/config-runtime.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import type { InstanceListResponse } from '../../../src/shared/protocol.ts'
import { PATH_INSTANCES, PATH_STATE, instancePath } from '../../../src/shared/protocol.ts'
import type { WebRoute } from '../../stubs/dsh-host-webserver.ts'
import { createWebServerStub } from '../../stubs/dsh-host-webserver.ts'
import { COST_PANEL_DOMAIN_NAME, STATE_KEY, STATE_TABLE } from '../../../src/host/behaviors/storage-domain.ts'
import { createStorageDomainFixture, type StorageDomainFixture } from '../../stubs/storage-domain.ts'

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

function twoInstances(): ConfigProviderInstance[] {
  return [
    makeInstance(),
    makeInstance({
      id: 'inst-b',
      label: '旁观者',
      sourceProviderId: 'openrouter',
      kind: 'openrouter',
      thresholds: { rollingMinAvailablePercent: 11, weeklyMinAvailablePercent: 22, monthlyMinAvailablePercent: 33 },
    }),
  ]
}

function volatileWith(instances: ConfigProviderInstance[]): Config {
  const row = (): ConfigValues['providers'][PanelProviderId] => ({})
  const plain: ConfigValues = {
    providers: {
      deepseek: { ...row(), baseUrl: 'https://legacy.invalid' },
      'opencode-go': row(),
      openrouter: row(),
      'command-code': row(),
      'open-design': row(),
    },
    configProviders: instances,
    refreshMs: 300_000,
    route: { entries: [], limitModeByInstance: {} },
  }
  return (ConfigSchema as unknown as (value: unknown) => Config)(plain)
}

interface Exchange {
  status: number
  body: string
}

function makeReq(init: { method: string; url: string; body?: unknown }): IncomingMessage {
  const payload = init.body === undefined ? '' : JSON.stringify(init.body)
  const stream = Readable.from(payload === '' ? [] : [Buffer.from(payload, 'utf8')])
  return Object.assign(stream, {
    method: init.method,
    url: init.url,
    headers: { host: '127.0.0.1:3080' },
    socket: { remoteAddress: '127.0.0.1' },
  }) as unknown as IncomingMessage
}

function makeRes(): { captured: Exchange; res: ServerResponse } {
  const captured: Exchange = { status: 0, body: '' }
  const res = {
    writeHead(status: number): unknown {
      captured.status = status
      return res
    },
    end(body?: unknown): void {
      captured.body = typeof body === 'string' ? body : String(body ?? '')
    },
  } as unknown as ServerResponse
  return { captured, res }
}

/** 按方法 + URL 选路由（exact 先命中，与宿主两张表的匹配顺序一致）。 */
function routeFor(routes: readonly WebRoute[], url: string): WebRoute {
  const exact = routes.find((route) => route.kind === 'exact' && route.path === url)
  if (exact !== undefined) return exact
  const prefix = routes.find((route) => route.kind === 'prefix' && url.startsWith(`${route.path}/`))
  if (prefix === undefined) throw new Error(`route not registered: ${url}`)
  return prefix
}

interface Harness {
  exchange(init: { method: string; url: string; body?: unknown }): Promise<Exchange>
  state(): Promise<StateView>
  /** 每次成功落到领域存储的实例数组快照（领域持久化的观察点；空数组即「删空」）。 */
  readonly writes: Array<ConfigProviderInstance[] | undefined>
  /** 配置编辑调用计数：实例/路由常规写一律不经它（它只服务于升级期清旧键）。 */
  readonly edits: { count: number }
  /** 让下一次领域写失败（后端抛错，领域记录原样）。 */
  failNextWrite(reason: string): void
  dispose(): Promise<void>
}

let dir: string

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'dsh-cost-instance-integration-'))
  vi.stubEnv('DSH_HOME', dir)
  vi.stubEnv('AMR_HOME', dir)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{"error":"unauthorized"}', { status: 401 })),
  )
})

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await rm(dir, { recursive: true, force: true })
})

/** 已成功落库的领域写操作数（首次装配的导入以 boot 完成时的计数为基线剔除）。 */
function appliedWrites(fixture: StorageDomainFixture): number {
  return fixture
    .history()
    .filter(
      (operation) =>
        operation.result === 'applied' &&
        (operation.operation === 'put' ||
          operation.operation === 'update' ||
          operation.operation === 'delete' ||
          operation.operation === 'deleteMany'),
    ).length
}

/** 领域记录 `state/current` 里当前持久化的实例数组（写端点落点的唯一真源）。 */
function persistedInstances(fixture: StorageDomainFixture): ConfigProviderInstance[] | undefined {
  const record = fixture.persisted(COST_PANEL_DOMAIN_NAME)?.tables[STATE_TABLE]?.[STATE_KEY]
  return (record as { configProviders?: ConfigProviderInstance[] } | undefined)?.configProviders
}

async function boot(instances: ConfigProviderInstance[]): Promise<Harness> {
  const cfg = volatileWith(instances)
  const writes: Array<ConfigProviderInstance[] | undefined> = []
  const edits = { count: 0 }

  /** 宿主 `configEditor` 替身：本次装配没有 loader 条目故不删旧键，实例/路由常规写也不得调用它。 */
  const editor = {
    async edit(): Promise<void> {
      edits.count += 1
    },
  }

  const fixture = createStorageDomainFixture()
  const webServer = createWebServerStub()
  const effectDisposers: Array<() => unknown> = []
  const services = new Map<string, unknown>([
    ['storageDomain', fixture],
    ['configEditor', editor],
  ])
  const ctx = {
    get(name: string): unknown {
      return services.get(name)
    },
    on(): () => void {
      return () => {}
    },
    effect(callback: () => unknown): { dispose(): void } {
      const dispose = callback()
      if (typeof dispose === 'function') effectDisposers.push(dispose as () => unknown)
      return { dispose: (): void => {} }
    },
    tools: { register(): void {} },
    webServer,
    fiber: { entry: 'TEST_LOADER_ENTRY' },
  } as unknown as Context

  const { apply } = await import('../../../src/host/index.ts')
  await apply(ctx, cfg)

  /** 装配自身的那次旧值导入不算「端点写」：以装配完成时的领域写数为基线，之后每多一次写记一份持久化快照。 */
  let observed = appliedWrites(fixture)

  const exchange = async (init: { method: string; url: string; body?: unknown }): Promise<Exchange> => {
    const route = routeFor(webServer.routes, init.url)
    const { captured, res } = makeRes()
    await route.handler(makeReq(init), res)
    const committed = appliedWrites(fixture)
    for (; observed < committed; observed += 1) writes.push(structuredClone(persistedInstances(fixture)))
    return captured
  }

  return {
    exchange,
    writes,
    edits,
    failNextWrite(_reason: string) {
      fixture.failWrites(1)
    },
    async state() {
      const captured = await exchange({ method: 'GET', url: PATH_STATE })
      expect(captured.status, 'GET /state 未返回 200').toBe(200)
      return JSON.parse(captured.body) as StateView
    },
    async dispose() {
      for (const dispose of effectDisposers.splice(0)) {
        try {
          await dispose()
        } catch {
          // 卸载失败不影响断言结果。
        }
      }
    },
  }
}

const listOf = (captured: Exchange): InstanceListResponse => JSON.parse(captured.body) as InstanceListResponse

function errorCode(captured: Exchange): string {
  const envelope = JSON.parse(captured.body) as { error?: { code?: unknown } }
  expect(envelope.error, '缺错误信封').toBeDefined()
  return String(envelope.error?.code)
}

/** 实例数组的序列化视图（逐字节比对的唯一形态）。 */
const text = (value: unknown): string => JSON.stringify(value)

/** 配置面序列化视图：跨路径比对只能去掉 host 派生的 `broken`——写端点回包不做发现故不下发该键，`/state` 下发。 */
const stripBroken = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map((entry) => stripBroken(entry))
  if (value === null || typeof value !== 'object') return value
  const copy: Record<string, unknown> = {}
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (key === 'broken') continue
    copy[key] = entry
  }
  return copy
}

const configText = (value: unknown): string => text(stripBroken(value))

describe('实例端点 × /state 联动（3.4）', () => {
  it('创建：响应回声新实例，随后 /state 出现同一实例，旧实例逐字节不变', async () => {
    const harness = await boot([makeInstance()])
    try {
      const before = await harness.state()
      expect(before.instances?.map((entry) => entry.id)).toEqual(['inst-a'])

      const created = await harness.exchange({
        method: 'POST',
        url: PATH_INSTANCES,
        body: {
          sourceProviderId: 'openrouter',
          kind: 'openrouter',
          label: '第二份订阅',
          credentialRef: 'OPENROUTER_KEY_B',
          thresholds: { rollingMinAvailablePercent: 42, weeklyMinAvailablePercent: 21, monthlyMinAvailablePercent: 7 },
        },
      })
      expect(created.status).toBe(200)
      const body = listOf(created)
      expect(body.instances).toHaveLength(2)

      const added = body.instances[1]
      expect(typeof added?.id).toBe('string')
      expect(added?.id).not.toBe('inst-a')
      expect(added).toMatchObject({
        label: '第二份订阅',
        sourceProviderId: 'openrouter',
        kind: 'openrouter',
      })
      expect('credentialRef' in (added as object)).toBe(false)
      expect(added?.thresholds).toEqual({
        rollingMinAvailablePercent: 42,
        weeklyMinAvailablePercent: 21,
        monthlyMinAvailablePercent: 7,
      })

      // 旧实例：配置面序列化后逐字节相同（键序、字段值、派生标记都不得变）。
      expect(configText(body.instances[0])).toBe(configText(before.instances?.[0]))

      const after = await harness.state()
      expect(after.instances?.map((entry) => entry.id)).toEqual(['inst-a', added?.id])
      // 两条路径（写端点响应 / /state 组装点）的实例投影配置面逐字节一致；唯一差异 = 派生标记 `broken`。
      expect(configText(after.instances)).toBe(configText(body.instances))
      expect(after.instances?.every((entry) => typeof entry.broken === 'boolean')).toBe(true)
      expect(body.instances.every((entry) => entry.broken === undefined)).toBe(true)
      expect(harness.writes).toHaveLength(1)
      // 整组回写的唯一副作用：旧标识在这一步惰性收敛成现标识（读入即投影、写回才落盘），除这一个字段外该实例逐字节不变。
      const written = harness.writes[0]?.[0]
      expect(written?.sourceProviderId).toBe('deepseek-official')
      expect(text({ ...written, sourceProviderId: 'deepseek' })).toBe(text(makeInstance()))
      // 常规写落点是领域存储：配置编辑一次都没被调用。
      expect(harness.edits.count).toBe(0)
    } finally {
      await harness.dispose()
    }
  })

  it('通道不属预置五家：opencode-go-2 + opencode-go 创建后落盘，/state 可再读出（同一通道两条）', async () => {
    const harness = await boot([])
    try {
      const first = await harness.exchange({
        method: 'POST',
        url: PATH_INSTANCES,
        body: { sourceProviderId: 'opencode-go-2', kind: 'opencode-go' },
      })
      expect(first.status).toBe(200)
      const second = await harness.exchange({
        method: 'POST',
        url: PATH_INSTANCES,
        body: { sourceProviderId: 'opencode-go-2', kind: 'opencode-go', label: '同通道第二条' },
      })
      expect(second.status).toBe(200)

      // 缺名称那条的默认名回落通道原名（`opencode-go-2` 不在品牌名表里）。
      expect(listOf(second).instances.map((entry) => entry.label)).toEqual(['opencode-go-2', '同通道第二条'])
      expect(harness.writes).toHaveLength(2)
      expect(harness.writes[1]?.map((entry) => entry.sourceProviderId)).toEqual(['opencode-go-2', 'opencode-go-2'])

      const after = await harness.state()
      expect(after.instances?.map((entry) => [entry.sourceProviderId, entry.kind])).toEqual([
        ['opencode-go-2', 'opencode-go'],
        ['opencode-go-2', 'opencode-go'],
      ])
      expect(configText(after.instances)).toBe(configText(listOf(second).instances))
    } finally {
      await harness.dispose()
    }
  })

  it('更新：只有目标实例变化，/state 同步反映且旁观者逐字节不变', async () => {
    const harness = await boot(twoInstances())
    try {
      const before = await harness.state()
      expect(before.instances).toHaveLength(2)

      const patched = await harness.exchange({
        method: 'PATCH',
        url: instancePath('inst-a'),
        body: {
          label: '改名后',
          credentialRef: 'DEEPSEEK_KEY_2',
          thresholds: { rollingMinAvailablePercent: 5, weeklyMinAvailablePercent: 6, monthlyMinAvailablePercent: 7 },
        },
      })
      expect(patched.status).toBe(200)
      const body = listOf(patched)
      expect(body.instances).toHaveLength(2)
      expect(body.instances[0]).toMatchObject({
        id: 'inst-a',
        label: '改名后',
        thresholds: { rollingMinAvailablePercent: 5, weeklyMinAvailablePercent: 6, monthlyMinAvailablePercent: 7 },
      })
      expect(body.instances[0]?.sourceProviderId).toBe(before.instances?.[0]?.sourceProviderId)
      expect(body.instances[0]?.kind).toBe(before.instances?.[0]?.kind)
      expect(body.instances[0]?.sourceProviderId).toBe('deepseek-official')
      expect(body.instances[0]?.kind).toBe('deepseek')
      expect(configText(body.instances[1])).toBe(configText(before.instances?.[1]))

      const after = await harness.state()
      expect(configText(after.instances)).toBe(configText(body.instances))
      expect(text(after.instances?.[1])).toBe(text(before.instances?.[1]))
      expect(after.instances?.[0]?.id).toBe(before.instances?.[0]?.id)
      expect(after.instances?.[0]?.sourceProviderId).toBe(before.instances?.[0]?.sourceProviderId)
      expect(after.instances?.[0]?.kind).toBe(before.instances?.[0]?.kind)
      expect(harness.writes).toHaveLength(1)
      expect(harness.writes[0]).toHaveLength(2)
      expect(harness.writes[0]?.[1]?.label).toBe('旁观者')
      expect(harness.writes[0]?.[1]?.sourceProviderId).toBe('openrouter')
    } finally {
      await harness.dispose()
    }
  })

  it('删除：列表缩短，剩余实例逐字节不变，/state 同步缩短', async () => {
    const harness = await boot(twoInstances())
    try {
      const before = await harness.state()
      const removed = await harness.exchange({ method: 'DELETE', url: instancePath('inst-b') })
      expect(removed.status).toBe(200)
      const body = listOf(removed)
      expect(body.instances.map((entry) => entry.id)).toEqual(['inst-a'])
      expect(configText(body.instances[0])).toBe(configText(before.instances?.[0]))

      const after = await harness.state()
      expect(after.instances?.map((entry) => entry.id)).toEqual(['inst-a'])
      expect(configText(after.instances)).toBe(configText(body.instances))
      expect(harness.writes).toHaveLength(1)
      expect(harness.writes[0]).toHaveLength(1)
    } finally {
      await harness.dispose()
    }
  })

  it('删除最后一个实例：/state 回到空态，且旧 providers 痕迹不被迁移复活', async () => {
    const harness = await boot([makeInstance()])
    try {
      const removed = await harness.exchange({ method: 'DELETE', url: instancePath('inst-a') })
      expect(removed.status).toBe(200)
      expect(listOf(removed).instances).toEqual([])

      const first = await harness.state()
      expect(first.instances).toEqual([])
      const second = await harness.state()
      expect(second.instances).toEqual([])
      expect(text(second.instances)).toBe(text(first.instances))

      expect(Array.isArray(harness.writes[0])).toBe(true)
      expect(harness.writes[0]).toEqual([])
    } finally {
      await harness.dispose()
    }
  })
})

describe('实例端点错误信封 × /state 不变（3.4）', () => {
  it('kind 不在登记表 → 400 unknown-kind，/state 与写缝都未动', async () => {
    const harness = await boot([makeInstance()])
    try {
      const before = await harness.state()
      const denied = await harness.exchange({
        method: 'POST',
        url: PATH_INSTANCES,
        body: { sourceProviderId: 'deepseek', kind: 'api-key' },
      })
      expect(denied.status).toBe(400)
      expect(errorCode(denied)).toBe('unknown-kind')
      expect(harness.writes).toHaveLength(0)
      expect(text((await harness.state()).instances)).toBe(text(before.instances))
    } finally {
      await harness.dispose()
    }
  })

  it('未知实例 id → 404 instance-not-found（更新与删除各一次），/state 不变', async () => {
    const harness = await boot(twoInstances())
    try {
      const before = await harness.state()
      const patched = await harness.exchange({
        method: 'PATCH',
        url: instancePath('inst-missing'),
        body: { label: '不该落地' },
      })
      expect(patched.status).toBe(404)
      expect(errorCode(patched)).toBe('instance-not-found')

      const removed = await harness.exchange({ method: 'DELETE', url: instancePath('inst-missing') })
      expect(removed.status).toBe(404)
      expect(errorCode(removed)).toBe('instance-not-found')

      expect(harness.writes).toHaveLength(0)
      expect(text((await harness.state()).instances)).toBe(text(before.instances))
    } finally {
      await harness.dispose()
    }
  })

  it('尝试改写 sourceProviderId → 400 immutable-field，/state 不变', async () => {
    const harness = await boot(twoInstances())
    try {
      const before = await harness.state()
      const denied = await harness.exchange({
        method: 'PATCH',
        url: instancePath('inst-a'),
        body: { sourceProviderId: 'openrouter' },
      })
      expect(denied.status).toBe(400)
      expect(errorCode(denied)).toBe('immutable-field')
      expect(harness.writes).toHaveLength(0)
      expect(text((await harness.state()).instances)).toBe(text(before.instances))
    } finally {
      await harness.dispose()
    }
  })

  it('尝试改写 kind → 400 immutable-field，/state 不变', async () => {
    const harness = await boot(twoInstances())
    try {
      const before = await harness.state()
      const denied = await harness.exchange({
        method: 'PATCH',
        url: instancePath('inst-a'),
        body: { kind: 'openrouter' },
      })
      expect(denied.status).toBe(400)
      expect(errorCode(denied)).toBe('immutable-field')
      expect(harness.writes).toHaveLength(0)
      expect(text((await harness.state()).instances)).toBe(text(before.instances))
    } finally {
      await harness.dispose()
    }
  })

  it('写入失败 → 500 write-failed（创建与删除），/state 逐字节不变', async () => {
    const harness = await boot(twoInstances())
    try {
      const before = await harness.state()

      harness.failNextWrite('disk full')
      const created = await harness.exchange({
        method: 'POST',
        url: PATH_INSTANCES,
        body: { sourceProviderId: 'deepseek', kind: 'deepseek', label: '不该落地' },
      })
      expect(created.status).toBe(500)
      expect(errorCode(created)).toBe('write-failed')
      expect(text((await harness.state()).instances)).toBe(text(before.instances))

      harness.failNextWrite('disk full again')
      const removed = await harness.exchange({ method: 'DELETE', url: instancePath('inst-b') })
      expect(removed.status).toBe(500)
      expect(errorCode(removed)).toBe('write-failed')
      expect(text((await harness.state()).instances)).toBe(text(before.instances))
    } finally {
      await harness.dispose()
    }
  })
})
