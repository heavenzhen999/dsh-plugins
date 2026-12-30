/**
 * 快速添加匹配的纯计算面：官方通道只按身份映射、自定义通道只按规范化后的官方端点精确匹配，
 * 资格过滤、顺序保持与非法输入省略都在同一处验证。
 *
 * @module dsh-cost-panel/tests/host/behaviors/quick-add
 */
import { describe, expect, it } from 'vitest'
import type { ChannelId, ConfigProviderInstance, ConfigProviderKind } from '../../../src/shared/types/index.ts'
import type { DiscoveredChannel } from '../../../src/host/behaviors/harness-providers.ts'
import type { ProviderCandidate } from '../../../src/shared/protocol.ts'
import {
  OFFICIAL_ENDPOINT_RULES,
  buildQuickAddSuggestions,
  matchEndpointKind,
  normalizeEndpointBase,
  type QuickAddInput,
} from '../../../src/host/behaviors/quick-add.ts'

function channel(id: ChannelId, baseUrl: string | null = null, account = false): DiscoveredChannel {
  return { id, baseUrl, account }
}

function candidate(providerId: ChannelId, label = providerId): ProviderCandidate {
  return { providerId, label }
}

function instanceOf(sourceProviderId: ChannelId): Pick<ConfigProviderInstance, 'sourceProviderId'> {
  return { sourceProviderId }
}

/** 单条自定义通道的匹配结果（候选表与发现快照各一条，无实例）。 */
function suggestionForCustomChannel(baseUrl: string | null): ConfigProviderKind | null {
  const input = {
    candidates: [candidate('custom-channel')],
    channels: [channel('custom-channel', baseUrl)],
    instances: [],
  }
  const [suggestion] = buildQuickAddSuggestions(input)
  return suggestion?.kind ?? null
}

describe('官方通道按身份映射读数方案', () => {
  it.each<[ChannelId, ConfigProviderKind]>([
    ['deepseek-official', 'deepseek'],
    ['deepseek-account', 'deepseek'],
    ['opencode-go', 'opencode-go'],
    ['openrouter', 'openrouter'],
    ['command-code', 'command-code'],
    ['open-design', 'open-design'],
  ])('%s 映射到 %s', (providerId, kind) => {
    const input = {
      candidates: [candidate(providerId)],
      channels: [channel(providerId)],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([{ providerId, label: providerId, kind }])
  })

  it.each<[ChannelId, ConfigProviderKind]>([
    ['deepseek-official', 'deepseek'],
    ['deepseek-account', 'deepseek'],
    ['opencode-go', 'opencode-go'],
    ['openrouter', 'openrouter'],
    ['command-code', 'command-code'],
    ['open-design', 'open-design'],
  ])('%s 的地址被改写为中转或非法值时仍按身份匹配', (providerId, kind) => {
    const input = {
      candidates: [candidate(providerId)],
      channels: [channel(providerId, 'https://relay.example.com/v1')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([{ providerId, label: providerId, kind }])
  })

  it('官方通道地址为 http 或空值时匹配结果不变', () => {
    const input = {
      candidates: [candidate('openrouter'), candidate('command-code'), candidate('deepseek-official')],
      channels: [
        channel('openrouter', 'http://self-hosted.example.com'),
        channel('command-code', ''),
        channel('deepseek-official', 'not a url'),
      ],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input).map((item) => item.kind)).toEqual(['openrouter', 'command-code', 'deepseek'])
  })

  it('官方通道的地址指向别家官方端点时仍按自己的身份匹配', () => {
    const input = {
      candidates: [candidate('openrouter')],
      channels: [channel('openrouter', 'https://api.deepseek.com')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([
      { providerId: 'openrouter', label: 'openrouter', kind: 'openrouter' },
    ])
  })

  it('自定义通道即使地址看起来像 Open Design 也不按地址匹配', () => {
    expect(
      buildQuickAddSuggestions({
        candidates: [candidate('my-open-design'), candidate('open-design')],
        channels: [channel('my-open-design', 'https://open-design.example.com/api')],
        instances: [],
      }),
    ).toEqual([{ providerId: 'open-design', label: 'open-design', kind: 'open-design' }])
  })

  it('官方端点表里没有 Open Design 的地址规则', () => {
    expect(OFFICIAL_ENDPOINT_RULES.some((rule) => rule.kind === 'open-design')).toBe(false)
  })
})

describe('自定义通道按已登记的官方端点精确匹配', () => {
  it.each<[string, ConfigProviderKind]>([
    ['https://api.deepseek.com', 'deepseek'],
    ['https://openrouter.ai/api/v1', 'openrouter'],
    ['https://api.commandcode.ai/provider/v1', 'command-code'],
    ['https://opencode.ai/zen/go/v1', 'opencode-go'],
    ['https://opencode.ai/inference/go/v1', 'opencode-go'],
  ])('%s 匹配到 %s', (baseUrl, kind) => {
    expect(suggestionForCustomChannel(baseUrl)).toBe(kind)
  })

  it('展示名沿用候选表的 label', () => {
    const input = {
      candidates: [candidate('my-gateway', '我的 OpenRouter')],
      channels: [channel('my-gateway', 'https://openrouter.ai/api/v1')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([
      { providerId: 'my-gateway', label: '我的 OpenRouter', kind: 'openrouter' },
    ])
  })
})

describe('地址规范化', () => {
  it('去掉默认端口、主机小写并去掉路径尾斜杠', () => {
    expect(normalizeEndpointBase('https://API.OpenRouter.AI:443/api/v1/')).toBe('https://api.openrouter.ai/api/v1')
    expect(normalizeEndpointBase('https://api.deepseek.com///')).toBe('https://api.deepseek.com')
    expect(normalizeEndpointBase('  https://api.deepseek.com  ')).toBe('https://api.deepseek.com')
  })

  it('保留非默认端口，不把它当作同一端点', () => {
    expect(normalizeEndpointBase('https://api.deepseek.com:8443')).toBe('https://api.deepseek.com:8443')
  })

  it('拒绝非 https、带凭据、带查询串或片断的地址', () => {
    for (const raw of [
      '',
      '   ',
      null,
      undefined,
      'not a url',
      'http://api.deepseek.com',
      'https://user:secret@api.deepseek.com',
      'https://openrouter.ai/api/v1?utm=1',
      'https://openrouter.ai/api/v1#frag',
    ]) {
      expect(normalizeEndpointBase(raw)).toBeNull()
    }
  })

  it.each<[string]>([
    ['https://openrouter.ai/api/v1/'],
    ['https://OPENROUTER.AI/api/v1'],
    ['https://openrouter.ai:443/api/v1'],
  ])('规范化后与官方端点一致：%s', (baseUrl) => {
    expect(suggestionForCustomChannel(baseUrl)).toBe('openrouter')
  })
})

describe('自定义通道的排除条件', () => {
  it.each<[string, string | null]>([
    ['空地址', ''],
    ['纯空白地址', '   '],
    ['缺地址', null],
    ['http 协议', 'http://api.deepseek.com'],
    ['带查询串', 'https://openrouter.ai/api/v1?utm=1'],
    ['带片断', 'https://openrouter.ai/api/v1#frag'],
    ['带凭据', 'https://user:secret@api.deepseek.com'],
    ['子路径', 'https://api.deepseek.com/anthropic'],
    ['多一层子路径', 'https://openrouter.ai/api/v1/chat/completions'],
    ['非默认端口', 'https://api.deepseek.com:8443'],
    ['未知主机', 'https://openrouter.example.com/api/v1'],
    ['中转网关', 'https://relay.example.com/openrouter/api/v1'],
    ['自建服务', 'https://api.internal.example.com/v1'],
    ['非法 URL', 'api.deepseek.com'],
  ])('%s不进入候选', (_name, baseUrl) => {
    expect(suggestionForCustomChannel(baseUrl)).toBeNull()
  })

  it('地址同时命中多套方案时不匹配', () => {
    const overlappingRules = [
      { kind: 'deepseek' as const, endpoint: 'https://shared.example.com/v1' },
      { kind: 'openrouter' as const, endpoint: 'https://shared.example.com/v1' },
    ]

    expect(matchEndpointKind('https://shared.example.com/v1', overlappingRules)).toBeNull()
  })

  it('同一套方案登记多次仍视为唯一命中', () => {
    const duplicatedRules = [
      { kind: 'opencode-go' as const, endpoint: 'https://opencode.ai/zen/go/v1' },
      { kind: 'opencode-go' as const, endpoint: 'https://opencode.ai/zen/go/v1/' },
    ]

    expect(matchEndpointKind('https://opencode.ai/zen/go/v1', duplicatedRules)).toBe('opencode-go')
  })
})

describe('候选资格与顺序', () => {
  it('已有任意实例的通道不进入候选', () => {
    const input = {
      candidates: [candidate('openrouter'), candidate('deepseek-official'), candidate('my-gateway', '我的 OpenRouter')],
      channels: [
        channel('openrouter'),
        channel('deepseek-official'),
        channel('my-gateway', 'https://openrouter.ai/api/v1'),
      ],
      instances: [instanceOf('openrouter'), instanceOf('my-gateway')],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([
      { providerId: 'deepseek-official', label: 'deepseek-official', kind: 'deepseek' },
    ])
  })

  it('不在候选表里的通道不进入建议', () => {
    const input = {
      candidates: [candidate('openrouter')],
      channels: [channel('openrouter'), channel('command-code', 'https://api.commandcode.ai/provider/v1')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([
      { providerId: 'openrouter', label: 'openrouter', kind: 'openrouter' },
    ])
  })

  it('保持候选表顺序', () => {
    const input = {
      candidates: [candidate('command-code'), candidate('openrouter'), candidate('deepseek-official')],
      channels: [channel('deepseek-official'), channel('openrouter'), channel('command-code')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input).map((item) => item.providerId)).toEqual([
      'command-code',
      'openrouter',
      'deepseek-official',
    ])
  })

  it('同一通道重复出现时只给一条建议', () => {
    const input = {
      candidates: [candidate('openrouter'), candidate('openrouter')],
      channels: [channel('openrouter')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toHaveLength(1)
  })
})

describe('非法或不确定输入不抛错', () => {
  it('空输入返回空列表', () => {
    expect(buildQuickAddSuggestions({ candidates: [], channels: [], instances: [] })).toEqual([])
  })

  it('空通道标识、空展示名与非数组字段被省略而不抛错', () => {
    const input = {
      candidates: [
        candidate('', '空标识'),
        candidate('   ', '纯空白标识'),
        { providerId: null as unknown as ChannelId, label: '空值标识' },
        { providerId: 'openrouter', label: '' },
      ],
      channels: [channel('openrouter')],
      instances: [],
    }

    expect(buildQuickAddSuggestions(input)).toEqual([
      { providerId: 'openrouter', label: 'openrouter', kind: 'openrouter' },
    ])
  })

  it('非数组字段按空输入处理', () => {
    const malformed = { candidates: undefined, channels: null, instances: 'nope' } as unknown as QuickAddInput

    expect(buildQuickAddSuggestions(malformed)).toEqual([])
  })

  it('不修改传入的数组', () => {
    const candidates = Object.freeze([candidate('openrouter'), candidate('command-code')])
    const channels = Object.freeze([channel('openrouter'), channel('command-code')])
    const instances = Object.freeze([instanceOf('custom-channel')])

    expect(() => buildQuickAddSuggestions({ candidates, channels, instances })).not.toThrow()
    expect(candidates.map((item) => item.providerId)).toEqual(['openrouter', 'command-code'])
  })
})
