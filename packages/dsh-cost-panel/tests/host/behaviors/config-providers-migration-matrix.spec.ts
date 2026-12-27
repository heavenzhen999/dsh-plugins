/**
 * 旧配置 → 实例数组迁移的输入矩阵：四类输入 + 幂等；行为语义变更时与 `config-providers-migration.spec.ts` 两处需同步维护。
 *
 * @module dsh-cost-panel/tests/host/behaviors/config-providers-migration-matrix
 */
import { describe, it, expect } from 'vitest'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import {
  DEFAULT_QUOTA_CONFIG,
  migrateLegacyProviders,
  readConfigValues,
  type LegacyProvidersInput,
} from '../../../src/shared/config-runtime.ts'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import {
  type ChannelId,
  type ConfigValues,
  type ConfigProviderRow,
  type PanelProviderId,
  type ProviderQuotaConfig,
} from '../../../src/shared/types/index.ts'
import { PANEL_PROVIDERS } from '../../../src/shared/constants.ts'

/**
 * 实例值面的键集（唯一真源：`shared/types/index.ts` 的 `ConfigProviderInstance`）：凭据不是实例属性，旧键读入即剥离，故结果键集恒为这五项。
 */
const INSTANCE_FIELDS = ['id', 'label', 'sourceProviderId', 'kind', 'thresholds'] as const

const hostOf = (raw: unknown): Config => (ConfigSchema as unknown as (value: unknown) => Config)(raw)
const plain = (raw: unknown): ConfigValues => readConfigValues(hostOf(raw))
/** 领域已就绪但快照尚无 `configProviders` 字段：按旧 `providers` 行走迁移投影。 */
const legacyProjected = (raw: unknown): ConfigValues => readConfigValues(hostOf(raw), {})

const LEGACY_QUOTAS: Record<PanelProviderId, ProviderQuotaConfig> = {
  deepseek: { rollingMinAvailablePercent: 21, weeklyMinAvailablePercent: 11, monthlyMinAvailablePercent: 6 },
  'opencode-go': { rollingMinAvailablePercent: 22, weeklyMinAvailablePercent: 12, monthlyMinAvailablePercent: 7 },
  openrouter: { rollingMinAvailablePercent: 23, weeklyMinAvailablePercent: 13, monthlyMinAvailablePercent: 8 },
  'command-code': { rollingMinAvailablePercent: 24, weeklyMinAvailablePercent: 14, monthlyMinAvailablePercent: 9 },
  'open-design': { rollingMinAvailablePercent: 25, weeklyMinAvailablePercent: 15, monthlyMinAvailablePercent: 10 },
}

function legacyProviders(): Record<PanelProviderId, ConfigProviderRow> {
  const rows = {} as Record<PanelProviderId, ConfigProviderRow>
  for (const id of PANEL_PROVIDERS) {
    rows[id] = {
      ...CONFIG_DEFAULTS.providers[id],
      apiKey: `sk-legacy-${id}`,
      baseUrl: `https://legacy.example/${id}`,
      warnThreshold: 7,
      lowThresholdPercent: 9,
      progress: { dimension: 'weekly' },
      quota: { ...LEGACY_QUOTAS[id] },
    }
  }
  return rows
}

function snapshot(providers: Record<PanelProviderId, ConfigProviderRow>): LegacyProvidersInput {
  return { providers, refreshMs: CONFIG_DEFAULTS.refreshMs }
}

/**
 * 旧键 → 升级后的**现通道标识**；写字面表而不调用 `normalizeChannelId()`——用被测函数算期望值，归一出错时两边会一起错。
 */
const LEGACY_CHANNEL: Record<PanelProviderId, ChannelId> = {
  deepseek: 'deepseek-official',
  'opencode-go': 'opencode-go',
  openrouter: 'openrouter',
  'command-code': 'command-code',
  'open-design': 'open-design',
}

const FULL_LEGACY_CASES = PANEL_PROVIDERS.map((id) => ({ id, thresholds: LEGACY_QUOTAS[id] }))

describe('完整旧配置：五行都带写入痕迹', () => {
  for (const { id, thresholds } of FULL_LEGACY_CASES) {
    it(`${id} 行生成唯一一条实例：来源 / 额度类型 / 阈值与旧值一致，且不含凭据键`, () => {
      const migrated = migrateLegacyProviders(snapshot(legacyProviders()))

      expect(migrated).toHaveLength(PANEL_PROVIDERS.length)

      const matched = migrated.filter((instance) => instance.sourceProviderId === LEGACY_CHANNEL[id])
      expect(matched).toHaveLength(1)

      for (const instance of matched) {
        // id 形态不是契约：只钉「非空、按 provider 去重、再迁移后 id 集合不变」——把生成规则钉成字面量会让后续改 id 方案无故转红。
        expect(instance.id.length, id).toBeGreaterThan(0)
        expect(instance.kind, id).toBe(id)
        expect(instance.label, id).toBe('')
        expect(Object.keys(instance).sort(), id).toEqual([...INSTANCE_FIELDS].sort())
        expect('credentialRef' in instance, id).toBe(false)
        expect(instance.thresholds, id).toEqual(thresholds)
      }

      const ids = migrated.map((instance) => instance.id)
      expect(new Set(ids).size, id).toBe(ids.length)
      const again = migrateLegacyProviders({ ...snapshot(legacyProviders()), configProviders: migrated })
      expect(again.map((instance) => instance.id).sort(), id).toEqual(ids.slice().sort())
    })
  }

  it('旧行明文 apiKey / baseUrl 保留作迁移判据，但一个字节都不进实例', () => {
    const migrated = migrateLegacyProviders(snapshot(legacyProviders()))
    expect(migrated).toHaveLength(PANEL_PROVIDERS.length)
    const serialized = JSON.stringify(migrated)
    expect(serialized).not.toContain('sk-legacy-')
    expect(serialized).not.toContain('legacy.example')
    expect(serialized).not.toContain('credentialRef')
  })
})

const EMPTY_LEGACY_CASES = [
  { name: '全默认行、该键未持久化（undefined）', persist: false, withTrace: false },
  { name: '全默认行、该键已持久化为空数组（用户删空）', persist: true, withTrace: false },
  // 空态复活是风险面：只测全默认行的话，闸门写成「空即未迁移」也不会转红。
  { name: '带旧痕迹、该键已持久化为空数组', persist: true, withTrace: true },
] as const

describe('空旧配置：两种持久化状态下都不产实例', () => {
  for (const { name, persist, withTrace } of EMPTY_LEGACY_CASES) {
    it(`${name}：直调迁移为空数组，经 schema 解析后同样为空数组`, () => {
      const providers = withTrace ? legacyProviders() : CONFIG_DEFAULTS.providers
      const direct: LegacyProvidersInput = persist
        ? { ...snapshot(providers), configProviders: [] }
        : snapshot(providers)
      const loaded = persist ? { providers, configProviders: [] } : { providers }

      expect(migrateLegacyProviders(direct)).toEqual([])
      expect(plain(loaded).configProviders).toEqual([])
    })
  }
})

const UNKNOWN_PROVIDER_ID = 'mystery-provider'

function unknownTraceRow(): ConfigProviderRow {
  return {
    apiKey: 'sk-mystery',
    baseUrl: 'https://mystery.example/v1',
    warnThreshold: 9,
    lowThresholdPercent: 17,
    progress: { dimension: 'monthly' },
    quota: { rollingMinAvailablePercent: 31, weeklyMinAvailablePercent: 41, monthlyMinAvailablePercent: 51 },
  }
}

function providersWithUnknownTrace(): Record<PanelProviderId, ConfigProviderRow> {
  const extended: Record<string, ConfigProviderRow> = {
    ...legacyProviders(),
    [UNKNOWN_PROVIDER_ID]: unknownTraceRow(),
  }
  return extended as unknown as Record<PanelProviderId, ConfigProviderRow>
}

describe('旧配置含未知 provider', () => {
  it('直调迁移函数层：只按 PANEL_PROVIDERS 遍历，未知键不产实例', () => {
    const migrated = migrateLegacyProviders(snapshot(providersWithUnknownTrace()))

    expect(migrated).toHaveLength(PANEL_PROVIDERS.length)
    expect(migrated.map((instance) => instance.sourceProviderId)).toEqual(
      PANEL_PROVIDERS.map((id) => LEGACY_CHANNEL[id]),
    )
    const channelIds: readonly ChannelId[] = PANEL_PROVIDERS.map((id) => LEGACY_CHANNEL[id])
    expect(migrated.every((instance) => channelIds.includes(instance.sourceProviderId))).toBe(true)
    expect(JSON.stringify(migrated)).not.toContain('credentialRef')
  })

  it('值面投影层：schema 原样透传未知键，`readConfigValues()` 只按五键投影故它在此消失', () => {
    const parsedHost = hostOf({
      providers: providersWithUnknownTrace(),
    })

    // 第一层：schema 不丢未知键（实测 schemastery 对 object 里未声明的键原样透传）。
    const parsedProviderKeys = Object.keys(parsedHost.providers)
    expect(parsedProviderKeys).toContain(UNKNOWN_PROVIDER_ID)

    const projected = readConfigValues(parsedHost, {})
    expect(Object.keys(projected.providers).sort()).toEqual([...PANEL_PROVIDERS].sort())
    expect(Object.keys(projected.providers)).not.toContain(UNKNOWN_PROVIDER_ID)
    expect(projected.configProviders).toHaveLength(PANEL_PROVIDERS.length)
    expect(projected.configProviders?.map((instance) => instance.sourceProviderId)).toEqual(
      PANEL_PROVIDERS.map((id) => LEGACY_CHANNEL[id]),
    )
    for (const { id, thresholds } of FULL_LEGACY_CASES) {
      const instance = projected.configProviders?.find((item) => item.sourceProviderId === LEGACY_CHANNEL[id])
      expect(instance?.thresholds, id).toEqual(thresholds)
    }
  })
})

describe('旧配置字段缺失：quota 整行缺省', () => {
  it('某行缺 quota：按既有三窗口默认补齐，该行仍生成一条实例', () => {
    const rows = legacyProviders()
    rows.deepseek = { ...rows.deepseek, quota: undefined }

    const parsed = legacyProjected({ providers: rows })

    expect(parsed.configProviders).toHaveLength(PANEL_PROVIDERS.length)
    const instance = parsed.configProviders?.find((item) => item.sourceProviderId === LEGACY_CHANNEL.deepseek)
    expect(instance?.thresholds).toEqual(DEFAULT_QUOTA_CONFIG)

    const direct = migrateLegacyProviders(snapshot(rows))
    expect(direct).toHaveLength(PANEL_PROVIDERS.length)
    expect(direct.find((item) => item.sourceProviderId === LEGACY_CHANNEL.deepseek)?.thresholds).toEqual(
      DEFAULT_QUOTA_CONFIG,
    )
  })
})

describe('旧配置字段缺失：quota 缺某个键', () => {
  it('某行 quota 缺 weekly / monthly：缺键取默认，rolling 取旧值', () => {
    const rows = legacyProviders()
    rows.openrouter = {
      ...rows.openrouter,
      quota: { rollingMinAvailablePercent: 33 } as unknown as ConfigProviderRow['quota'],
    }

    const parsed = legacyProjected({ providers: rows })

    const instance = parsed.configProviders?.find((item) => item.sourceProviderId === 'openrouter')
    expect(instance?.thresholds).toEqual({ ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 33 })

    const directRows = legacyProviders()
    directRows.openrouter = {
      ...directRows.openrouter,
      quota: { rollingMinAvailablePercent: 33 } as unknown as ProviderQuotaConfig,
    }
    const direct = migrateLegacyProviders(snapshot(directRows))
    expect(direct).toHaveLength(PANEL_PROVIDERS.length)
    expect(direct.find((item) => item.sourceProviderId === 'openrouter')?.thresholds).toEqual({
      ...DEFAULT_QUOTA_CONFIG,
      rollingMinAvailablePercent: 33,
    })
  })
})

const ILLEGAL_QUOTA_CASES = [
  { name: '越界（123）', value: 123 },
  { name: '负数（-1）', value: -1 },
  { name: '非有限数（NaN）', value: Number.NaN },
  { name: '非数字（字符串）', value: 'many' },
] as const

describe('旧配置字段缺失：quota 含非法值', () => {
  for (const { name, value } of ILLEGAL_QUOTA_CASES) {
    it(`某行 quota 的 rolling 为${name}：迁移整体降级为空数组`, () => {
      const rows = legacyProviders()
      rows['command-code'] = {
        ...rows['command-code'],
        quota: {
          rollingMinAvailablePercent: value,
          weeklyMinAvailablePercent: 12,
          monthlyMinAvailablePercent: 8,
        } as unknown as ConfigProviderRow['quota'],
      }

      expect(migrateLegacyProviders(snapshot(rows))).toEqual([])
    })
  }
})

const IDEMPOTENT_CASES = [
  { name: '完整旧配置（迁移出实例后再迁移）', deleted: false },
  // 第二起点不能用「全默认行」：那种 providers 下任何实现都返回空数组，断言恒真。
  { name: '带旧痕迹且已删空（该键持久化为空数组）', deleted: true },
] as const

describe('迁移幂等', () => {
  for (const { name, deleted } of IDEMPOTENT_CASES) {
    it(`${name}：再迁移实例数量与取值不变`, () => {
      const providers = legacyProviders()
      // 闸门失效时会产出的形态：两条起点都必须与它不同，否则断言证明不了闸门还关着。
      const rescan = migrateLegacyProviders(snapshot(providers))
      expect(rescan).toHaveLength(PANEL_PROVIDERS.length)

      const first = migrateLegacyProviders(
        deleted ? { ...snapshot(providers), configProviders: [] } : snapshot(providers),
      )
      const second = migrateLegacyProviders({ ...snapshot(providers), configProviders: first })

      expect(second).toEqual(first)
      expect(second).toHaveLength(first.length)

      if (deleted) {
        expect(first).toEqual([])
        expect(second).not.toEqual(rescan)
        return
      }

      // 若第二次仍扫旧 `providers` 重新生成实例，label 会被重置成空串而转红。
      expect(first).toHaveLength(PANEL_PROVIDERS.length)
      const edited = first.map((instance, index) => ({ ...instance, label: `#${String(index)}` }))
      expect(migrateLegacyProviders({ ...snapshot(providers), configProviders: edited })).toEqual(edited)
    })
  }
})

describe('矩阵汇总', () => {
  it('完整旧配置的实例顺序与 PANEL_PROVIDERS 一致，阈值逐条对应各自旧值', () => {
    const migrated = migrateLegacyProviders(snapshot(legacyProviders()))

    // id 的生成规则不是契约（design 只规定实例的六个键），故这里不钉字面形态，只钉三件事：
    const ids = migrated.map((instance) => instance.id)
    expect(ids).toHaveLength(PANEL_PROVIDERS.length)
    expect(new Set(ids).size).toBe(PANEL_PROVIDERS.length)
    for (const id of ids) expect(typeof id === 'string' && id.length > 0).toBe(true)

    // 实例与 provider 的对应关系走 `sourceProviderId`（顺序 = PANEL_PROVIDERS，重复即红），
    expect(migrated.map((instance) => instance.sourceProviderId)).toEqual(
      PANEL_PROVIDERS.map((id) => LEGACY_CHANNEL[id]),
    )

    const again = migrateLegacyProviders({ ...snapshot(legacyProviders()), configProviders: migrated })
    for (const providerId of PANEL_PROVIDERS) {
      const before = migrated.find((instance) => instance.sourceProviderId === LEGACY_CHANNEL[providerId])?.id
      const after = again.find((instance) => instance.sourceProviderId === LEGACY_CHANNEL[providerId])?.id
      expect(after, providerId).toBe(before)
    }

    expect(migrated.map((instance) => instance.thresholds)).toEqual(PANEL_PROVIDERS.map((id) => LEGACY_QUOTAS[id]))
  })
})
