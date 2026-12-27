/**
 * 实例同时持有通道标识与读数方案标识：两域各自独立、不互相派生，通道显示名只影响展示，旧五家实例反序列化后行为不变。
 *
 * @module dsh-cost-panel/tests/host/behaviors/channel-identity
 */
import { describe, expect, it } from 'vitest'
import { CHANNEL_LABELS, PANEL_PROVIDERS, PROVIDER_LABELS } from '../../../src/shared/constants.ts'
import type {
  ChannelId,
  ConfigValues,
  ConfigProviderInstance,
  ConfigProviderRow,
  PanelProviderId,
  ProviderQuotaConfig,
  ReadingSchemeId,
} from '../../../src/shared/types/index.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'
import { migrateLegacyProviders, type LegacyProvidersInput } from '../../../src/shared/config-runtime.ts'
import { isInstanceDiscovered, toActiveProviders } from '../../../src/host/behaviors/harness-providers.ts'

const QUOTA = {
  rollingMinAvailablePercent: 20,
  weeklyMinAvailablePercent: 10,
  monthlyMinAvailablePercent: 10,
}

const SELF_HOSTED_CHANNEL: ChannelId = 'my-gateway'

function persisted(instances: ConfigProviderInstance[]): ConfigValues {
  return { ...CONFIG_DEFAULTS, configProviders: instances }
}

function legacyRow(apiKey: string): LegacyProvidersInput {
  return {
    ...CONFIG_DEFAULTS,
    providers: { ...CONFIG_DEFAULTS.providers, deepseek: { ...CONFIG_DEFAULTS.providers.deepseek, apiKey } },
    configProviders: undefined,
  }
}

describe('实例的通道标识与读数方案标识', () => {
  it('自建通道可绑定任一读数方案，两个取值互不改写', () => {
    const instance: ConfigProviderInstance = {
      id: 'inst-self',
      label: '自建网关',
      sourceProviderId: SELF_HOSTED_CHANNEL,
      kind: 'deepseek',
      thresholds: QUOTA,
    }
    expect(instance.sourceProviderId).toBe('my-gateway')
    expect(instance.kind).toBe('deepseek')
  })

  it('方案域仍是五套，不被通道扩展，也不由通道派生', () => {
    const schemes: readonly ReadingSchemeId[] = PANEL_PROVIDERS
    expect(schemes).toEqual(['deepseek', 'opencode-go', 'openrouter', 'command-code', 'open-design'])
    expect(schemes).not.toContain(SELF_HOSTED_CHANNEL)
  })

  it('同一通道可建多个实例，各持自己的方案', () => {
    const instances: ConfigProviderInstance[] = [
      { id: 'inst-a', label: 'A', sourceProviderId: SELF_HOSTED_CHANNEL, kind: 'deepseek', thresholds: QUOTA },
      { id: 'inst-b', label: 'B', sourceProviderId: SELF_HOSTED_CHANNEL, kind: 'openrouter', thresholds: QUOTA },
    ]
    const projected = migrateLegacyProviders(persisted(instances))
    expect(projected.map((item) => [item.sourceProviderId, item.kind])).toEqual([
      ['my-gateway', 'deepseek'],
      ['my-gateway', 'openrouter'],
    ])
  })

  it('已持久化的异构实例读入后通道与方案各自保留，不被改写成另一方', () => {
    const [projected] = migrateLegacyProviders(
      persisted([
        { id: 'inst-x', label: 'X', sourceProviderId: SELF_HOSTED_CHANNEL, kind: 'command-code', thresholds: QUOTA },
      ]),
    )
    expect(projected.sourceProviderId).toBe('my-gateway')
    expect(projected.kind).toBe('command-code')
    expect(projected.thresholds).toEqual(QUOTA)
  })

  it('旧五家实例（通道与方案同名）迁移后方案与阈值不变', () => {
    const [projected] = migrateLegacyProviders(legacyRow('dummy-test-key'))
    expect(projected.id).toBe('legacy-deepseek')
    expect(projected.label).toBe('')
    expect(projected.kind).toBe('deepseek')
    expect(projected.thresholds).toEqual(CONFIG_DEFAULTS.providers.deepseek.quota)
  })
})

function legacyQuotaOf(index: number): ProviderQuotaConfig {
  return {
    rollingMinAvailablePercent: 10 + index,
    weeklyMinAvailablePercent: 20 + index,
    monthlyMinAvailablePercent: 30 + index,
  }
}

function legacyFiveRowConfig(): LegacyProvidersInput {
  const providers = {} as Record<PanelProviderId, ConfigProviderRow>
  PANEL_PROVIDERS.forEach((id, index) => {
    providers[id] = { ...CONFIG_DEFAULTS.providers[id], apiKey: `dummy-${id}-key`, quota: legacyQuotaOf(index) }
  })
  return { ...CONFIG_DEFAULTS, providers, configProviders: undefined }
}

const CURRENT_CHANNEL_IDS: readonly ChannelId[] = [
  'deepseek-official',
  'opencode-go',
  'openrouter',
  'command-code',
  'open-design',
]

describe('旧配置兼容回归（迁移投影）', () => {
  it('五家同名旧配置读入后实例数不变，阈值逐家原样保留', () => {
    const migrated = migrateLegacyProviders(legacyFiveRowConfig())
    expect(migrated).toHaveLength(PANEL_PROVIDERS.length)
    expect(migrated.map((instance) => instance.id)).toEqual(PANEL_PROVIDERS.map((id) => `legacy-${id}`))
    expect(migrated.map((instance) => instance.kind)).toEqual([...PANEL_PROVIDERS])
    expect(migrated.map((instance) => instance.thresholds)).toEqual(
      PANEL_PROVIDERS.map((_, index) => legacyQuotaOf(index)),
    )
  })

  it('旧标识归一到现通道：deepseek 读入即成 deepseek-official，其余四家不变', () => {
    const migrated = migrateLegacyProviders(legacyFiveRowConfig())
    expect(migrated.map((instance) => instance.sourceProviderId)).toEqual([...CURRENT_CHANNEL_IDS])
    expect(migrated.some((instance) => instance.sourceProviderId === 'deepseek')).toBe(false)
  })

  it('旧配置不因通道域换而误判损坏：五家实例在现通道发现结果里全部在册', () => {
    const active = toActiveProviders([...CURRENT_CHANNEL_IDS])
    for (const instance of migrateLegacyProviders(legacyFiveRowConfig())) {
      expect(isInstanceDiscovered(instance, active), `${instance.id} 被误判为损坏`).toBe(true)
    }
  })

  it('已持久化但仍是旧标识的实例同样归一（读入面一次性收口，且幂等）', () => {
    const stale: ConfigProviderInstance[] = [
      {
        id: 'inst-legacy-deepseek',
        label: '旧标签',
        sourceProviderId: 'deepseek',
        kind: 'deepseek',
        thresholds: legacyQuotaOf(0),
      },
    ]
    const [normalized] = migrateLegacyProviders(persisted(stale))
    expect(normalized).toEqual({ ...stale[0], sourceProviderId: 'deepseek-official' })
    const [again] = migrateLegacyProviders(persisted([normalized]))
    expect(again).toEqual(normalized)
  })

  it('归一不搬迁数据：入参配置一个字节都不改', () => {
    const config = legacyFiveRowConfig()
    const before = structuredClone(config)
    migrateLegacyProviders(config)
    expect(config).toEqual(before)
  })
})

describe('CHANNEL_LABELS · 通道显示名', () => {
  it('已知通道取品牌显示名（通道名而非方案名）', () => {
    expect(CHANNEL_LABELS['deepseek-official']).toBe('DeepSeek')
    expect(CHANNEL_LABELS.openrouter).toBe('OpenRouter')
  })

  it('缺失即回落通道原名', () => {
    const labelOf = (channel: ChannelId): string => CHANNEL_LABELS[channel] ?? channel
    expect(CHANNEL_LABELS[SELF_HOSTED_CHANNEL]).toBeUndefined()
    expect(labelOf(SELF_HOSTED_CHANNEL)).toBe('my-gateway')
  })

  it('通道名表与方案品牌名表相互独立，方案下拉仍读 PROVIDER_LABELS', () => {
    expect(Object.keys(PROVIDER_LABELS).sort()).toEqual([...PANEL_PROVIDERS].sort())
    const outsideScheme = Object.keys(CHANNEL_LABELS).filter(
      (key) => !(PANEL_PROVIDERS as readonly string[]).includes(key),
    )
    expect(outsideScheme).toContain('deepseek-official')
  })
})
