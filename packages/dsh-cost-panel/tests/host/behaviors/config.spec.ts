/**
 * dsh-cost-panel 配置模型：默认值 / schema 校验 / volatile 派生面 / refreshMs 钳制；取值断言一律经 `plain()`（= `readConfigValues(ConfigSchema(raw))`）。
 *
 * @module dsh-cost-panel/tests/host/behaviors/config
 */
import { describe, it, expect } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import {
  DEFAULT_LOW_THRESHOLD_PERCENT,
  DEFAULT_PROGRESS,
  DEFAULT_QUOTA_CONFIG,
  DEFAULT_WARN_THRESHOLD,
  PROVIDER_IDS,
  readConfigValues,
  type DomainConfigSnapshot,
} from '../../../src/shared/config-runtime.ts'
import type { RouteConfig } from '../../../src/shared/route.ts'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import { DEFAULT_QUOTA_THRESHOLDS } from '../../../src/host/behaviors/quota.ts'
import {
  type ConfigValues,
  type ConfigProviderInstance,
  type PanelProviderId,
} from '../../../src/shared/types/index.ts'
import { CONFIG_PROVIDER_KINDS, PANEL_PROVIDERS } from '../../../src/shared/constants.ts'
import { CHANNELS } from '../../../src/host/behaviors/registry.ts'

interface SchemaNode {
  meta?: { role?: unknown; default?: unknown; volatile?: boolean }
  dict?: Record<string, SchemaNode>
}

/**
 * 解析 → 普通值快照（volatile 字段输出引用，读值一律经 `.get()`）；生产侧同一投影点是 `readConfigValues()`，故断言的就是 host 消费面真正拿到的值。
 */
const plain = (raw: unknown): ConfigValues =>
  readConfigValues((ConfigSchema as unknown as (value: unknown) => Config)(raw))

/**
 * 值面缺省快照：默认值只有一个真源——schema 的 `.default(...)`，故「未传 config」的形态就是 `plain({})`。
 */
const defaults = (): ConfigValues => plain({})

/**
 * schema 缺省输出的原始投影：「某键不在 schema 默认行里」这类断言必须看原始输出（schemastery 对未声明键原样透传）才有判定力。
 */
const schemaDefaults = (): { providers: Record<string, Record<string, unknown>> } =>
  (ConfigSchema as unknown as (value: unknown) => { providers: Record<string, Record<string, unknown>> })({})

describe('config schema', () => {
  describe('C1 default values', () => {
    it('providers 恰好五家（v0.3.0 删除面：无 legacy provider 键）', () => {
      expect(Object.keys(schemaDefaults().providers).sort()).toEqual([
        'command-code',
        'deepseek',
        'open-design',
        'opencode-go',
        'openrouter',
      ])
    })

    it('只含旧三键的配置仍能解析：两家新通道缺键取默认（不报错）', () => {
      const parsed = plain({
        providers: {
          deepseek: { warnThreshold: 7 },
          'opencode-go': { lowThresholdPercent: 9 },
          openrouter: {},
        },
        refreshMs: 60_000,
      })
      expect(Object.keys(parsed.providers).sort()).toEqual([
        'command-code',
        'deepseek',
        'open-design',
        'opencode-go',
        'openrouter',
      ])
      for (const id of ['command-code', 'open-design'] as const) {
        expect(parsed.providers[id].warnThreshold, `providers.${id}.warnThreshold`).toBe(DEFAULT_WARN_THRESHOLD)
        expect(parsed.providers[id].lowThresholdPercent, `providers.${id}.lowThresholdPercent`).toBe(
          DEFAULT_LOW_THRESHOLD_PERCENT,
        )
        expect(parsed.providers[id].progress, `providers.${id}.progress`).toEqual({ dimension: 'rolling' })
        expect(parsed.providers[id].quota, `providers.${id}.quota`).toEqual(DEFAULT_QUOTA_CONFIG)
      }
      expect(parsed.providers.deepseek.warnThreshold).toBe(7)
      expect(parsed.providers['opencode-go'].lowThresholdPercent).toBe(9)
      expect(parsed.refreshMs).toBe(60_000)
    })

    it('refreshMs defaults to 300000', () => {
      expect(defaults().refreshMs).toBe(300_000)
    })
  })

  describe('C2 schema runtime validation', () => {
    const base = (): Record<string, unknown> => ({})

    it('refreshMs below min (30000) throws', () => {
      expect(() => ConfigSchema({ ...base(), refreshMs: 1000 })).toThrow()
    })

    it('refreshMs above max (3600000) throws', () => {
      expect(() => ConfigSchema({ ...base(), refreshMs: 5000000 })).toThrow()
    })

    it('refreshMs boundary 30000 passes', () => {
      expect(plain({ ...base(), refreshMs: 30000 }).refreshMs).toBe(30000)
    })

    it('refreshMs boundary 3600000 passes', () => {
      expect(plain({ ...base(), refreshMs: 3600000 }).refreshMs).toBe(3600000)
    })
  })

  describe('C3 设置表单派生面（dsh 0.1.7：命名空间 = profile 条目 id，schema 只标 volatile）', () => {
    const root = () => ConfigSchema as unknown as SchemaNode

    it('可编辑字段带 volatile：五家 × (warnThreshold / lowThresholdPercent / progress.dimension / quota.*) + 顶层 refreshMs', () => {
      for (const id of PROVIDER_IDS) {
        const row = root().dict?.['providers']?.dict?.[id]?.dict
        for (const field of ['warnThreshold', 'lowThresholdPercent']) {
          expect(row?.[field]?.meta?.volatile, `providers.${id}.${field}`).toBe(true)
        }
        expect(row?.['progress']?.dict?.['dimension']?.meta?.volatile, `providers.${id}.progress.dimension`).toBe(true)
        for (const field of ['rollingMinAvailablePercent', 'weeklyMinAvailablePercent', 'monthlyMinAvailablePercent']) {
          expect(row?.['quota']?.dict?.[field]?.meta?.volatile, `providers.${id}.quota.${field}`).toBe(true)
        }
      }
      expect(root().dict?.['refreshMs']?.meta?.volatile).toBe(true)
    })

    it('apiKey / baseUrl **不**标 volatile（设置卡无输入框；只作透传，secret 不进表单）', () => {
      for (const id of PROVIDER_IDS) {
        const row = root().dict?.['providers']?.dict?.[id]?.dict
        expect(row?.['apiKey']?.meta?.volatile, `providers.${id}.apiKey`).toBeUndefined()
        expect(row?.['baseUrl']?.meta?.volatile, `providers.${id}.baseUrl`).toBeUndefined()
      }
    })

    it('PROVIDER_IDS has exactly 5 entries', () => {
      expect(PROVIDER_IDS).toEqual(['deepseek', 'opencode-go', 'openrouter', 'command-code', 'open-design'])
    })

    it('PROVIDER_IDS 与 PANEL_PROVIDERS 同源（单一真源，无第二份顺序表）', () => {
      expect(PROVIDER_IDS).toBe(PANEL_PROVIDERS)
    })
  })

  describe('C5 apiKey 以 role(secret) 声明（脱敏只认 schema 声明）', () => {
    const root = ConfigSchema as unknown as SchemaNode

    it('五家 provider 行的 apiKey 均为 secret，baseUrl 已声明（非 secret）', () => {
      for (const id of PROVIDER_IDS) {
        const row = root.dict?.['providers']?.dict?.[id]
        expect(row, `providers.${id} 未声明`).toBeDefined()
        expect(row?.dict?.['apiKey']?.meta?.role, `providers.${id}.apiKey`).toBe('secret')
        expect(row?.dict?.['baseUrl']).toBeDefined()
        expect(row?.dict?.['baseUrl']?.meta?.role).toBeUndefined()
      }
    })

    it('非 secret 字段（warnThreshold）不得被误标为 secret', () => {
      expect(root.dict?.['providers']?.dict?.['deepseek']?.dict?.['warnThreshold']?.meta?.role).toBeUndefined()
    })

    it('apiKey 缺失时 schema 仍解析通过（凭据可走环境变量回退链）', () => {
      const parsed = plain({})
      expect(parsed.providers.deepseek.apiKey).toBe('')
    })
  })

  describe('C6 registry 通道表与 PANEL_PROVIDERS 同源', () => {
    it('方案表顺序 = PANEL_PROVIDERS，且每项只有 scheme（不带端点与凭据名）', () => {
      expect(CHANNELS.map((scheme) => scheme.scheme)).toEqual([...PANEL_PROVIDERS])
      expect(CHANNELS.some((scheme) => Object.keys(scheme).length !== 1)).toBe(false)
    })
  })

  describe('C7 逐家行字段（v0.7.0：只剩 apiKey / baseUrl / 阈值 / 进度）', () => {
    const root = ConfigSchema as unknown as SchemaNode

    it('行字段面恰好 = apiKey / baseUrl + v0.3.0 三字段 + quota', () => {
      const expected = [
        'apiKey',
        'baseUrl',
        'lowThresholdPercent',
        'progress',
        // 剩余额度下限（额度路由判定的阈值）
        'quota',
        'warnThreshold',
      ]
      for (const id of PROVIDER_IDS) {
        const row = root.dict?.['providers']?.dict?.[id]?.dict
        expect(row, `providers.${id} 未声明`).toBeDefined()
        expect(Object.keys(row ?? {}).sort(), `providers.${id}`).toEqual(expected)
      }
    })

    it('带已裁剪键的用户配置仍可解析，保留字段不受影响', () => {
      // 实测发现：schemastery 对**未声明键**（idleBusy / priceTable / priceOverrides）
      const parsed = plain({
        providers: {
          deepseek: { idleBusy: { mode: 'off' }, priceTable: [{ model: 'x' }] },
        },
        priceOverrides: { 'a/b': { currency: 'CNY', peak: { input: 1, output: 2 }, offPeak: null } },
      } as unknown as ConfigValues)
      expect(parsed.providers.deepseek.warnThreshold).toBe(5)
      expect(parsed.providers.deepseek.lowThresholdPercent).toBe(5)
      expect(parsed.providers.deepseek.progress).toEqual({ dimension: 'rolling' })
      expect(parsed.refreshMs).toBe(300_000)
    })

    it('apiKey 仍是 secret', () => {
      for (const id of PROVIDER_IDS) {
        expect(root.dict?.['providers']?.dict?.[id]?.dict?.['apiKey']?.meta?.role).toBe('secret')
      }
    })
  })

  describe('C10 v0.3.0 provider 行新字段（schema 面）', () => {
    const root = ConfigSchema as unknown as SchemaNode

    const parseRow = (row: Record<string, unknown>) => plain({ providers: { deepseek: row } }).providers.deepseek

    it('三个保留字段五家均已声明（深路径 op 的 schema 归属）', () => {
      for (const id of PROVIDER_IDS) {
        const row = root.dict?.['providers']?.dict?.[id]?.dict
        for (const field of ['warnThreshold', 'lowThresholdPercent', 'progress']) {
          expect(row?.[field], `providers.${id}.${field}`).toBeDefined()
        }
      }
    })

    it('不传新字段时补默认值：5 / 5 / {rolling}（v0.7.0 默认值口径）', () => {
      const row = parseRow({})
      expect(row.warnThreshold).toBe(5)
      expect(row.lowThresholdPercent).toBe(5)
      expect(row.progress).toEqual({ dimension: 'rolling' })
    })

    it('schema 缺省 → 值面投影后五家行同步带默认值', () => {
      for (const id of PROVIDER_IDS) {
        const row = defaults().providers[id]
        expect(row.warnThreshold).toBe(5)
        expect(row.lowThresholdPercent).toBe(5)
        expect(row.progress).toEqual({ dimension: 'rolling' })
      }
    })

    it('导出常量与 schema 默认同源', () => {
      expect(DEFAULT_WARN_THRESHOLD).toBe(5)
      expect(DEFAULT_LOW_THRESHOLD_PERCENT).toBe(5)
      expect(DEFAULT_PROGRESS).toEqual({ dimension: 'rolling' })
    })

    it('warnThreshold / lowThresholdPercent 边界：0 合法，越界抛错', () => {
      expect(parseRow({ warnThreshold: 0 }).warnThreshold).toBe(0)
      expect(parseRow({ lowThresholdPercent: 0 }).lowThresholdPercent).toBe(0)
      expect(parseRow({ lowThresholdPercent: 100 }).lowThresholdPercent).toBe(100)
      expect(() => parseRow({ warnThreshold: -1 })).toThrow()
      expect(() => parseRow({ lowThresholdPercent: -1 })).toThrow()
      expect(() => parseRow({ lowThresholdPercent: 101 })).toThrow()
    })

    it('progress.dimension 只接受 rolling/weekly/monthly（v0.7.0 起 schema 无 show）', () => {
      expect(parseRow({ progress: { dimension: 'monthly' } }).progress).toEqual({ dimension: 'monthly' })
      expect(() => parseRow({ progress: { dimension: 'daily' } })).toThrow()
      expect(parseRow({ progress: { dimension: 'weekly', show: 'yes' } }).progress).toMatchObject({
        dimension: 'weekly',
      })
    })

    it('quota 三字段五家均已声明（工具读取面的 schema 归属）', () => {
      for (const id of PROVIDER_IDS) {
        const quota = root.dict?.['providers']?.dict?.[id]?.dict?.['quota']?.dict
        expect(quota, `providers.${id}.quota 未声明`).toBeDefined()
        expect(Object.keys(quota ?? {}).sort()).toEqual([
          'monthlyMinAvailablePercent',
          'rollingMinAvailablePercent',
          'weeklyMinAvailablePercent',
        ])
      }
    })

    it('不传 quota / 传空对象 → 补默认 20 / 10 / 10', () => {
      expect(parseRow({}).quota).toEqual({
        rollingMinAvailablePercent: 20,
        weeklyMinAvailablePercent: 10,
        monthlyMinAvailablePercent: 10,
      })
      expect(parseRow({ quota: {} }).quota).toEqual(parseRow({}).quota)
    })

    it('schema 缺省 → 值面投影后五家 quota 同步带默认值，且数值取自 quota.ts 单一真源', () => {
      for (const id of PROVIDER_IDS) {
        expect(defaults().providers[id].quota).toEqual(DEFAULT_QUOTA_CONFIG)
      }
      expect(DEFAULT_QUOTA_CONFIG).toEqual({
        rollingMinAvailablePercent: DEFAULT_QUOTA_THRESHOLDS.rolling,
        weeklyMinAvailablePercent: DEFAULT_QUOTA_THRESHOLDS.weekly,
        monthlyMinAvailablePercent: DEFAULT_QUOTA_THRESHOLDS.monthly,
      })
      expect(DEFAULT_QUOTA_THRESHOLDS).toEqual({ rolling: 20, weekly: 10, monthly: 10 })
    })

    it('quota 边界：0 与 100 合法，越界抛错（schema 层拒绝）', () => {
      expect(parseRow({ quota: { rollingMinAvailablePercent: 0 } }).quota?.rollingMinAvailablePercent).toBe(0)
      expect(parseRow({ quota: { weeklyMinAvailablePercent: 100 } }).quota?.weeklyMinAvailablePercent).toBe(100)
      expect(() => parseRow({ quota: { monthlyMinAvailablePercent: -1 } })).toThrow()
      expect(() => parseRow({ quota: { monthlyMinAvailablePercent: 101 } })).toThrow()
    })

    it('quota 部分字段非法 type → 抛错（手改 yaml 的错误在启动期暴露）', () => {
      expect(() => parseRow({ quota: { rollingMinAvailablePercent: 'many' } })).toThrow()
    })
  })

  describe('C11 configProviders 实例数组（20261114-cost-panel-config-providers 1.1）', () => {
    const base = (): Record<string, unknown> => ({})

    const sample = (over: Record<string, unknown> = {}): ConfigProviderInstance =>
      ({
        id: 'inst-deepseek-main',
        label: '主号',
        sourceProviderId: 'deepseek-official',
        kind: 'deepseek',
        thresholds: { ...DEFAULT_QUOTA_CONFIG },
        ...over,
      }) as ConfigProviderInstance

    it('schema 默认空数组：未持久化时该键解析为 []（值面缺省形状同源 CONFIG_DEFAULTS）', () => {
      expect(CONFIG_DEFAULTS.configProviders).toEqual([])
      const parsed = (ConfigSchema as unknown as (value: unknown) => { configProviders?: unknown })({})
      expect(parsed.configProviders).toEqual([])
      expect(plain({}).configProviders).toEqual([])
    })

    it('合法实例原样保留（阈值三键齐备）', () => {
      expect(plain({ ...base(), configProviders: [sample()] }).configProviders).toEqual([sample()])
    })

    it('六种额度类型均被接受（含无 adapter 的 opencode 留位）', () => {
      for (const kind of CONFIG_PROVIDER_KINDS) {
        expect(plain({ ...base(), configProviders: [sample({ kind })] }).configProviders?.[0].kind, kind).toBe(kind)
      }
    })

    it('未知额度类型被拒，错误信息带字段路径 $.configProviders[0].kind', () => {
      expect(() => ConfigSchema({ ...base(), configProviders: [sample({ kind: 'api-key' })] })).toThrow(
        /\$\.configProviders\[0\]\.kind/,
      )
    })

    it('缺字段按 schema 默认值补齐（不再 required）', () => {
      const defaults: Record<string, unknown> = { id: '', sourceProviderId: '', kind: 'deepseek' }
      for (const field of Object.keys(defaults)) {
        const instance = sample() as unknown as Record<string, unknown>
        delete instance[field]
        const parsed = plain({
          ...base(),
          configProviders: [instance as unknown as ConfigProviderInstance],
        })
        expect(parsed.configProviders?.[0]?.[field as keyof ConfigProviderInstance], field).toEqual(defaults[field])
      }
    })

    it('label 可空（缺省得空串，由设计侧派生 provider 名 + 额度类型）', () => {
      const { label: _label, ...withoutLabel } = sample()
      expect(
        plain({ ...base(), configProviders: [withoutLabel as ConfigProviderInstance] }).configProviders?.[0].label,
      ).toBe('')
    })

    it('阈值缺键取既有三窗口默认；越界仍被拒', () => {
      const parsed = plain({ ...base(), configProviders: [sample({ thresholds: {} })] })
      expect(parsed.configProviders?.[0].thresholds).toEqual(DEFAULT_QUOTA_CONFIG)
      expect(() =>
        ConfigSchema({ ...base(), configProviders: [sample({ thresholds: { monthlyMinAvailablePercent: 101 } })] }),
      ).toThrow()
    })

    it('sourceProviderId 是任意非空通道：opencode-go-2 通道 + opencode-go 方案可解析，再次读入仍相同', () => {
      const created = sample({ sourceProviderId: 'opencode-go-2', kind: 'opencode-go' })
      const parsed = plain({ ...base(), configProviders: [created] }).configProviders?.[0]
      expect(parsed).toEqual(created)
      expect(plain({ ...base(), configProviders: [parsed] }).configProviders?.[0]).toEqual(created)
    })

    it('sourceProviderId 空串是元素默认值，不再被拒', () => {
      const parsed = plain({ ...base(), configProviders: [sample({ sourceProviderId: '' })] })
      expect(parsed.configProviders?.[0]?.sourceProviderId).toBe('')
    })

    it('同一通道下多实例并存（通道与方案都相同也不唯一化）', () => {
      const parsed = plain({
        ...base(),
        configProviders: [
          sample({ id: 'a', sourceProviderId: 'opencode-go-2', kind: 'opencode-go' }),
          sample({ id: 'b', sourceProviderId: 'opencode-go-2', kind: 'opencode-go' }),
        ],
      })
      expect(parsed.configProviders).toHaveLength(2)
    })

    it('同一 provider 下多实例并存（数组不做唯一化）', () => {
      const parsed = plain({ ...base(), configProviders: [sample({ id: 'a' }), sample({ id: 'b' })] })
      expect(parsed.configProviders).toHaveLength(2)
    })

    it('实例值面只有五项：schema 不再要求 credentialRef（1.12 / 2.6）', () => {
      const node = (ConfigSchema as unknown as { dict?: Record<string, SchemaNode> }).dict?.['configProviders']
      const instanceDict = (node as unknown as { inner?: { dict?: Record<string, SchemaNode> } }).inner?.dict ?? {}
      expect(Object.keys(instanceDict).sort()).toEqual(['id', 'kind', 'label', 'sourceProviderId', 'thresholds'])
      const withLegacy = { ...sample(), credentialRef: 'DEEPSEEK_API_KEY' } as unknown as ConfigProviderInstance
      const parsed = plain({ ...base(), configProviders: [withLegacy] })
      expect(parsed.configProviders?.[0]).toEqual(sample())
      expect('credentialRef' in (parsed.configProviders?.[0] ?? {})).toBe(false)
    })
  })

  describe('深路径写回 op', () => {
    /**
     * 设置写回一律路径寻址（`['providers', id, field]` 深路径纪律）；本文件只锁 schema 归属与 op 形状。
     */
    const opFor = (id: PanelProviderId, field: string, value: unknown) => ({
      op: 'set' as const,
      path: [
        'providers',
        id,
        field,
        ...(typeof value === 'object' && value !== null && !Array.isArray(value) ? Object.keys(value) : []),
      ],
      value,
    })

    it("warnThreshold 改值 → set 'providers', id, 'warnThreshold'", () => {
      expect(opFor('deepseek', 'warnThreshold', 5)).toEqual({
        op: 'set',
        path: ['providers', 'deepseek', 'warnThreshold'],
        value: 5,
      })
    })

    it('lowThresholdPercent 改值 → 深路径落在该家行内（非顶层伪字段）', () => {
      const op = opFor('opencode-go', 'lowThresholdPercent', 20)
      expect(op.path).toEqual(['providers', 'opencode-go', 'lowThresholdPercent'])
      expect(op.path[0]).toBe('providers')
      expect(op.path).not.toEqual(['lowThresholdPercent'])
    })

    it('progress 改值 → 深路径落在该家行内（v0.7.0 只剩 dimension 一字段）', () => {
      expect(opFor('opencode-go', 'progress', { dimension: 'weekly' }).path).toEqual([
        'providers',
        'opencode-go',
        'progress',
        'dimension',
      ])
      expect(opFor('deepseek', 'progress', { dimension: 'monthly' }).path).toEqual([
        'providers',
        'deepseek',
        'progress',
        'dimension',
      ])
    })

    it('五家均可作 op 首段之后的键（id 恒取自 PANEL_PROVIDERS）', () => {
      for (const id of PANEL_PROVIDERS) {
        expect(opFor(id, 'warnThreshold', 1).path[1]).toBe(id)
      }
    })
  })
})

/** 造一条合法的实例值面（五个键齐全，阈值取默认）。 */
function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主订阅',
    sourceProviderId: 'deepseek-official',
    kind: 'deepseek',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

/**
 * 领域就绪快照的投影（`readConfigValues(config, domain)`）：快照字段**存在**即取快照（含空数组）、**缺失**才回落旧路径，两者语义严格区分。
 */
describe('config projection · 领域快照', () => {
  const host = (raw: unknown): Config => (ConfigSchema as unknown as (value: unknown) => Config)(raw)
  /** 投影结果的两个可选键在输出里恒存在（旧行迁移与默认路由副本保证），收窄后断言无需再逐处判空。 */
  const narrow = (
    values: ConfigValues,
  ): ConfigValues & { configProviders: ConfigProviderInstance[]; route: RouteConfig } => ({
    ...values,
    configProviders: values.configProviders!,
    route: values.route!,
  })
  const project = (raw: unknown, domain: DomainConfigSnapshot) => narrow(readConfigValues(host(raw), domain))
  const fallback = (config: Config) => narrow(readConfigValues(config))

  it('快照 configProviders 存在：用快照数组，不再读插件配置里的旧实例键', () => {
    const snapshotInstance = makeInstance({ id: 'inst-snapshot' })
    const configInstance = makeInstance({ id: 'inst-from-config' })

    const projected = project({ configProviders: [configInstance] }, { configProviders: [snapshotInstance] })

    expect(projected.configProviders.map((instance) => instance.id)).toEqual(['inst-snapshot'])
  })

  it('快照 configProviders 为空数组：原样返回 []，不因空而回落到旧 providers 行', () => {
    const projected = project({ providers: { deepseek: { apiKey: 'sk-legacy-deepseek' } } }, { configProviders: [] })

    expect(projected.configProviders).toEqual([])
  })

  it('快照缺 configProviders 字段：按旧规则从 providers 行迁移（不读插件配置旧键）', () => {
    const projected = project(
      {
        providers: { deepseek: { apiKey: 'sk-legacy-deepseek' } },
        configProviders: [makeInstance({ id: 'inst-from-config' })],
      },
      { route: { entries: [], limitModeByInstance: {} } },
    )

    expect(projected.configProviders).toHaveLength(1)
    expect(projected.configProviders[0]?.kind).toBe('deepseek')
    expect(projected.configProviders[0]?.sourceProviderId).toBe('deepseek-official')
    expect(projected.configProviders.map((instance) => instance.id)).not.toContain('inst-from-config')
  })

  it('快照缺 configProviders 且旧 providers 行无写入痕迹：输出空数组', () => {
    const projected = project({}, {})

    expect(projected.configProviders).toEqual([])
  })

  it('快照数组逐项按白名单投影：多余键（含凭据）不进输出，来源通道归一', () => {
    const raw = {
      ...makeInstance({ id: 'inst-a', sourceProviderId: 'deepseek' }),
      credentialRef: 'env:x',
    } as unknown as ConfigProviderInstance

    const projected = project({}, { configProviders: [raw] })
    const instance = projected.configProviders[0]!

    expect(Object.keys(instance).sort()).toEqual(['id', 'kind', 'label', 'sourceProviderId', 'thresholds'])
    expect(instance.sourceProviderId).toBe('deepseek-official')
  })

  it('快照 route 存在：返回独立深拷贝，孤儿限制模式键原样保留', () => {
    const route: RouteConfig = {
      entries: [{ id: 'entry-a', instanceId: 'inst-a', model: 'deepseek-chat', window: 'both' }],
      limitModeByInstance: { 'inst-a': 'unavailable', 'inst-gone': 'threshold' },
    }

    const projected = project({}, { route })

    expect(projected.route).toEqual(route)
    expect(projected.route).not.toBe(route)
    expect(projected.route.entries).not.toBe(route.entries)
    expect(projected.route.entries[0]).not.toBe(route.entries[0])
    expect(projected.route.limitModeByInstance).not.toBe(route.limitModeByInstance)

    // 改返回值不污染快照：三层容器各自独立。
    projected.route.entries[0]!.model = '事后改模型'
    projected.route.limitModeByInstance['inst-a'] = 'threshold'
    expect(route.entries[0]?.model).toBe('deepseek-chat')
    expect(route.limitModeByInstance['inst-a']).toBe('unavailable')
  })

  it('快照 route 缺失：返回独立默认路由副本，两次投影不共容器、可自由改写', () => {
    const first = project({}, {})
    const second = project({}, {})

    expect(first.route).toEqual({ entries: [], limitModeByInstance: {} })
    expect(first.route).not.toBe(second.route)
    expect(first.route.entries).not.toBe(second.route.entries)
    expect(first.route.limitModeByInstance).not.toBe(second.route.limitModeByInstance)
    expect(() =>
      first.route.entries.push({ id: 'entry-a', instanceId: 'inst-a', model: 'm', window: 'both' }),
    ).not.toThrow()
  })

  it('无快照（回落）：schema 默认 configProviders 为空数组（旧 providers 痕迹不触发迁移），route 原样透传同一引用', () => {
    const config = host({
      providers: { deepseek: { apiKey: 'sk-legacy-deepseek' } },
      route: { entries: [], limitModeByInstance: { 'inst-x': 'unavailable' } },
    })

    const projected = fallback(config)

    expect(projected.configProviders).toEqual([])
    expect(projected.route).toBe(config.route)
  })

  it('无快照且插件配置已持久化 configProviders：原样投影（空数组不复活）', () => {
    const projected = fallback(host({ configProviders: [] }))

    expect(projected.configProviders).toEqual([])
  })

  it('providers 与 refreshMs 仍从插件配置现读（快照不含这两项）', () => {
    const projected = project(
      { refreshMs: 900_000, providers: { deepseek: { warnThreshold: 42 } } },
      { configProviders: [makeInstance()] },
    )

    expect(projected.refreshMs).toBe(900_000)
    expect(projected.providers.deepseek.warnThreshold).toBe(42)
  })
})
