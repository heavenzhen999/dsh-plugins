/**
 * 旧「按 provider 单份」配置 → 实例数组的迁移：实例条数 = 旧条数、只留五个值面键、任一条失败即不写盘并降级为空。
 *
 * @module dsh-cost-panel/tests/host/behaviors/config-providers-migration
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
} from '../../../src/shared/types/index.ts'
import { PANEL_PROVIDERS } from '../../../src/shared/constants.ts'

/**
 * 实例值面的键集（唯一真源：`shared/types/index.ts` 的 `ConfigProviderInstance`）；断言键集而非「该键为 undefined」，才能钉住「不残留空串占位」。
 */
const INSTANCE_FIELDS = ['id', 'label', 'sourceProviderId', 'kind', 'thresholds'] as const

const hostOf = (raw: unknown): Config => (ConfigSchema as unknown as (value: unknown) => Config)(raw)
const plain = (raw: unknown): ConfigValues => readConfigValues(hostOf(raw))
/** 领域已就绪但快照尚无 `configProviders` 字段：按旧 `providers` 行走迁移投影。 */
const legacyProjected = (raw: unknown): ConfigValues => readConfigValues(hostOf(raw), {})

const LEGACY_QUOTAS: Record<PanelProviderId, ConfigProviderRow['quota']> = {
  deepseek: { rollingMinAvailablePercent: 21, weeklyMinAvailablePercent: 11, monthlyMinAvailablePercent: 6 },
  'opencode-go': { rollingMinAvailablePercent: 22, weeklyMinAvailablePercent: 12, monthlyMinAvailablePercent: 7 },
  openrouter: { rollingMinAvailablePercent: 23, weeklyMinAvailablePercent: 13, monthlyMinAvailablePercent: 8 },
  'command-code': { rollingMinAvailablePercent: 24, weeklyMinAvailablePercent: 14, monthlyMinAvailablePercent: 9 },
  'open-design': { rollingMinAvailablePercent: 25, weeklyMinAvailablePercent: 15, monthlyMinAvailablePercent: 10 },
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
      quota: { ...(LEGACY_QUOTAS[id] as NonNullable<ConfigProviderRow['quota']>) },
    }
  }
  return rows
}

describe('旧配置 → 实例数组迁移（1.2）', () => {
  it('完整旧配置加载后：实例条数 = 旧 provider 条数，只剩五个值面键且阈值逐项相等', () => {
    const rows = legacyProviders()
    const parsed = legacyProjected({ providers: rows })

    expect(parsed.configProviders).toHaveLength(PANEL_PROVIDERS.length)

    for (const [index, id] of PANEL_PROVIDERS.entries()) {
      const instance = parsed.configProviders?.[index]
      expect(instance?.sourceProviderId, id).toBe(LEGACY_CHANNEL[id])
      expect(instance?.kind, id).toBe(id)
      expect(Object.keys(instance ?? {}).sort(), id).toEqual([...INSTANCE_FIELDS].sort())
      expect(instance?.thresholds, id).toEqual(LEGACY_QUOTAS[id])
      expect(instance?.label, id).toBe('')
    }
  })

  it('旧行明文 apiKey 只作迁移判据：不进实例、不参与凭据解析；发现目标表五家齐全', () => {
    const migrated = migrateLegacyProviders({ providers: legacyProviders(), refreshMs: CONFIG_DEFAULTS.refreshMs })
    expect(migrated).toHaveLength(PANEL_PROVIDERS.length)
    for (const instance of migrated) {
      expect(Object.keys(instance).sort()).toEqual([...INSTANCE_FIELDS].sort())
      expect('credentialRef' in instance).toBe(false)
    }
    expect(JSON.stringify(migrated)).not.toContain('sk-legacy-')
  })

  it('含旧键的配置样例加载后实例可正常读写；再持久化的结果不含该键', () => {
    const loaded = plain({
      configProviders: [
        {
          id: 'kept',
          label: '主号',
          sourceProviderId: 'deepseek',
          kind: 'deepseek',
          credentialRef: 'DEEPSEEK_API_KEY',
          thresholds: { rollingMinAvailablePercent: 31, weeklyMinAvailablePercent: 12, monthlyMinAvailablePercent: 7 },
        },
      ],
    })

    const instance = loaded.configProviders?.[0]
    expect(instance?.id).toBe('kept')
    expect(instance?.label).toBe('主号')
    expect(instance?.sourceProviderId).toBe('deepseek-official')
    expect(instance?.kind).toBe('deepseek')
    expect(instance?.thresholds).toEqual({
      rollingMinAvailablePercent: 31,
      weeklyMinAvailablePercent: 12,
      monthlyMinAvailablePercent: 7,
    })
    expect(Object.keys(instance ?? {}).sort()).toEqual([...INSTANCE_FIELDS].sort())

    instance!.label = '改名'
    instance!.thresholds.rollingMinAvailablePercent = 44
    expect(loaded.configProviders?.[0].label).toBe('改名')
    expect(loaded.configProviders?.[0].thresholds.rollingMinAvailablePercent).toBe(44)

    const persisted = JSON.stringify(loaded)
    expect(persisted).not.toContain('credentialRef')
    expect(persisted).not.toContain('DEEPSEEK_API_KEY')

    const reloaded = plain({
      configProviders: (JSON.parse(persisted) as { configProviders: unknown }).configProviders,
    })
    expect(reloaded.configProviders).toEqual(loaded.configProviders)
    expect(Object.keys(reloaded.configProviders?.[0] ?? {}).sort()).toEqual([...INSTANCE_FIELDS].sort())
  })

  it('任一条失败：不写盘（值面原样）、实例列表降级为空', () => {
    const rows = legacyProviders()
    rows['command-code'] = {
      ...rows['command-code'],
      quota: { rollingMinAvailablePercent: 'many' } as unknown as ConfigProviderRow['quota'],
    }
    const broken: LegacyProvidersInput = {
      providers: rows,
      refreshMs: CONFIG_DEFAULTS.refreshMs,
    }
    const before = structuredClone(broken)

    expect(migrateLegacyProviders(broken)).toEqual([])
    expect(broken).toEqual(before)
  })

  it('无旧配置痕迹（新装默认值）：不凭空生成实例，缺省仍为空数组', () => {
    expect(CONFIG_DEFAULTS.configProviders).toEqual([])
    expect(plain({}).configProviders).toEqual([])
    expect(
      migrateLegacyProviders({ providers: CONFIG_DEFAULTS.providers, refreshMs: CONFIG_DEFAULTS.refreshMs }),
    ).toEqual([])
  })

  it('旧痕迹判据：只改阈值（无 apiKey / baseUrl）也算旧值，不丢数据；新装默认行不生成实例', () => {
    const rows = {} as Record<PanelProviderId, ConfigProviderRow>
    for (const id of PANEL_PROVIDERS) rows[id] = CONFIG_DEFAULTS.providers[id]
    rows.deepseek = { ...CONFIG_DEFAULTS.providers.deepseek, warnThreshold: 7 }
    const parsed = legacyProjected({ providers: rows })
    expect(parsed.configProviders).toHaveLength(1)
    expect(parsed.configProviders?.[0]?.sourceProviderId).toBe(LEGACY_CHANNEL.deepseek)
    expect(parsed.configProviders?.[0]?.thresholds).toEqual(DEFAULT_QUOTA_CONFIG)
  })

  it('用户删空（该键已持久化为 []）后再读：仍 0 条，旧 providers 痕迹不复活实例', () => {
    const rows = legacyProviders()
    const first = legacyProjected({ providers: rows })
    expect(first.configProviders).toHaveLength(PANEL_PROVIDERS.length)
    const afterDelete = plain({ providers: rows, configProviders: [] })
    expect(afterDelete.configProviders).toEqual([])
    expect(readConfigValues(hostOf({ providers: rows }), { configProviders: [] }).configProviders).toEqual([])
  })

  it('未持久化该键（undefined）时迁移生效：旧 providers 痕迹各生成一条实例', () => {
    const rows = legacyProviders()
    expect(migrateLegacyProviders({ providers: rows, refreshMs: CONFIG_DEFAULTS.refreshMs })).toHaveLength(
      PANEL_PROVIDERS.length,
    )
  })

  it('该键存在但不是首次（非空数组已持久化）：不迁移、原样返回现值', () => {
    const rows = legacyProviders()
    const existing = [
      {
        id: 'user-made',
        label: '手建',
        sourceProviderId: 'openrouter' as const,
        kind: 'openrouter' as const,
        thresholds: { ...DEFAULT_QUOTA_CONFIG },
      },
    ]
    const migrated = migrateLegacyProviders({ providers: rows, configProviders: existing, refreshMs: 300_000 })
    expect(migrated).toEqual(existing)
    expect(migrated).toHaveLength(1)
  })

  it('阈值与旧值逐项相等的边界：旧行 quota 缺键时按既有三窗口默认补齐', () => {
    const rows = legacyProviders()
    rows.deepseek = { ...rows.deepseek, quota: undefined }
    const parsed = legacyProjected({ providers: rows })
    expect(parsed.configProviders?.[0]?.thresholds).toEqual(DEFAULT_QUOTA_CONFIG)
  })
})
