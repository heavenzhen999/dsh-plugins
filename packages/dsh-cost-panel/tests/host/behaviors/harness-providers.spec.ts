/**
 * 发现探针的宿主来源验证面：通道存在集合只来自 `ctx.llm` 目录，非敏感配置按目录声明的
 * 设置命名空间与路径从 `ctx.settings.describe({ redactSecrets: true })` 投影读取；
 * 服务缺失或抛错时降级为可观测的空 / 部分结果，任何出口不含明文密钥。
 *
 * @module dsh-cost-panel/tests/host/behaviors/harness-providers
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ACCOUNT_CHANNEL_IDS,
  createHarnessProviderProbe,
  isChannelDiscovered,
  isInstanceDiscovered,
  toActiveProviders,
  toModelCandidates,
  type HarnessActiveProviders,
  type HarnessDiscovery,
  type HarnessProviderProbe,
} from '../../../src/host/behaviors/harness-providers.ts'
import {
  absentServiceGetter,
  createLlmCatalogStub,
  createSettingsDescribeStub,
  serviceGetter,
  throwingServiceGetter,
  type LlmCatalogSeam,
  type LlmConfigurableProviderStub,
  type SettingsDescribeSeam,
  type SettingsDescribeStub,
  type SettingsNamespaceFixture,
} from '../../stubs/host-services.ts'

afterEach(() => {
  vi.unstubAllEnvs()
})

function channelOf(discovery: HarnessDiscovery, id: string): { id: string; baseUrl: string | null; account: boolean } {
  const hit = discovery.activeChannels.find((channel) => channel.id === id)
  if (hit === undefined) throw new Error(`通道 ${id} 未被发现`)
  return hit
}

/** 目录条目夹具：pi-ai 形态（`<ns>.providers.<id>`）。 */
function piAiEntry(provider: string, settingsNs = 'llm-pi-ai'): LlmConfigurableProviderStub {
  return { provider, settingsNs, settingsPath: ['providers', provider] }
}

/** 目录条目夹具：根路径形态（命名空间顶层即该通道 profile）。 */
function rootEntry(provider: string, settingsNs: string): LlmConfigurableProviderStub {
  return { provider, settingsNs, settingsPath: [] }
}

/** pi-ai 形态的命名空间夹具：`providers.<id>` 下各一份通道配置。 */
function piAiNamespace(providers: Record<string, unknown>, ns = 'llm-pi-ai'): SettingsNamespaceFixture {
  return { ns, value: { providers } }
}

interface ProbeFixture {
  providers?: readonly string[]
  configurable?: readonly LlmConfigurableProviderStub[]
  namespaces?: readonly SettingsNamespaceFixture[]
}

interface ProbeHarness {
  settings: SettingsDescribeStub
  probe: HarnessProviderProbe
  refresh(): HarnessDiscovery
}

function buildProbe(fixture: ProbeFixture = {}): ProbeHarness {
  const llm = createLlmCatalogStub({ providers: fixture.providers ?? [], configurable: fixture.configurable ?? [] })
  const settings = createSettingsDescribeStub({ namespaces: fixture.namespaces ?? [] })
  const probe = createHarnessProviderProbe({ llm: serviceGetter(llm), settings: serviceGetter(settings) })
  return { settings, probe, refresh: () => probe.refreshActive() }
}

/** 目录桩的可变外壳：模拟 DSH 侧新增 / 改名 / 移除 provider（每次切换换一份新目录桩）。 */
interface MutableDirectory {
  getter(): LlmCatalogSeam
  use(providers: readonly string[]): void
  reads(): number
}

function mutableDirectory(
  initial: readonly string[],
  configurable: readonly LlmConfigurableProviderStub[] = [],
): MutableDirectory {
  let current = createLlmCatalogStub({ providers: initial, configurable })
  let reads = 0
  return {
    getter: (): LlmCatalogSeam => {
      reads += 1
      return current
    },
    use(providers: readonly string[]): void {
      current = createLlmCatalogStub({ providers, configurable })
    },
    reads: () => reads,
  }
}

describe('发现探针 · 通道集合只来自宿主目录', () => {
  it('目录新增、改名、移除各在下一次刷新生效', () => {
    const directory = mutableDirectory(['opencode-go'])
    const probe = createHarnessProviderProbe({
      llm: () => directory.getter(),
      settings: serviceGetter(createSettingsDescribeStub()),
    })

    expect(probe.refreshActive().activeChannels).toEqual([{ id: 'opencode-go', baseUrl: null, account: false }])

    directory.use(['opencode-go', 'openrouter'])
    expect(probe.refreshActive().activeRoutes).toEqual(['opencode-go', 'openrouter'])

    directory.use(['openrouter', 'tokenrouter'])
    expect(probe.refreshActive().activeRoutes).toEqual(['openrouter', 'tokenrouter'])

    directory.use([])
    expect(probe.refreshActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })
    expect(directory.reads()).toBe(4)
  })

  it('目录乱序与重复条目：通道按 id 字典序去重', () => {
    const { refresh } = buildProbe({ providers: ['tokenrouter', 'opencode-go', 'tokenrouter'] })
    expect(refresh().activeChannels.map((channel) => channel.id)).toEqual(['opencode-go', 'tokenrouter'])
  })

  it('目录没有可配置条目：通道仍在，端点与引用为空', () => {
    const { probe, refresh, settings } = buildProbe({ providers: ['my-router'] })
    expect(refresh()).toEqual({
      activeRoutes: ['my-router'],
      activeChannels: [{ id: 'my-router', baseUrl: null, account: false }],
      models: [],
    })
    expect(probe.credentialRefOf('my-router')).toBeNull()
    expect(settings.redactSecretsRequests).toEqual([true])
  })

  it('目录返回结构异常：非数组与非法元素一律跳过，不抛', () => {
    const odd = {
      listProviders: () => JSON.parse('[{"id":"a"},{"name":"no-id"},null,"raw",{"id":"   "},{"id":"b"}]'),
    } as LlmCatalogSeam
    const probe = createHarnessProviderProbe({
      llm: serviceGetter(odd),
      settings: serviceGetter(createSettingsDescribeStub()),
    })
    expect(probe.refreshActive().activeRoutes).toEqual(['a', 'b'])

    const notArray = { listProviders: () => JSON.parse('{"id":"a"}') } as LlmCatalogSeam
    const guarded = createHarnessProviderProbe({
      llm: serviceGetter(notArray),
      settings: serviceGetter(createSettingsDescribeStub()),
    })
    expect(guarded.refreshActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })
  })
})

describe('发现探针 · 按目录声明的设置位置取值', () => {
  it('非默认命名空间与路径也按目录声明定位（自定义命名空间）', () => {
    const { probe, refresh, settings } = buildProbe({
      providers: ['my-router'],
      configurable: [piAiEntry('my-router', 'custom-llm')],
      namespaces: [
        piAiNamespace(
          { 'my-router': { apiKeyEnv: 'CUSTOM_LLM_KEY', baseURL: 'https://llm.example.com/v1' } },
          'custom-llm',
        ),
      ],
    })

    expect(channelOf(refresh(), 'my-router').baseUrl).toBe('https://llm.example.com/v1')
    expect(probe.credentialRefOf('my-router')).toBe('CUSTOM_LLM_KEY')
    expect(settings.redactSecretsRequests).toEqual([true])
  })

  it('根路径条目：settingsPath 为空时命名空间顶层即 profile', () => {
    const { probe, refresh } = buildProbe({
      providers: ['deepseek-official'],
      configurable: [rootEntry('deepseek-official', 'llm-deepseek')],
      namespaces: [
        {
          ns: 'llm-deepseek',
          value: { apiKeyEnv: 'DEEPSEEK_API_KEY', baseURL: 'https://api.deepseek.com/anthropic' },
        },
      ],
    })

    expect(channelOf(refresh(), 'deepseek-official').baseUrl).toBe('https://api.deepseek.com')
    expect(probe.credentialRefOf('deepseek-official')).toBe('DEEPSEEK_API_KEY')
  })

  it('同一命名空间下两个通道各取自己的 profile，互不串用', () => {
    const { probe, refresh } = buildProbe({
      providers: ['openrouter', 'opencode-go'],
      configurable: [piAiEntry('openrouter'), piAiEntry('opencode-go')],
      namespaces: [
        piAiNamespace({
          openrouter: { apiKeyEnv: 'OPENROUTER_API_KEY', baseURL: 'https://openrouter.example.test/api/v1' },
          'opencode-go': { apiKeyEnv: 'OPENCODE_GO_API_KEY', baseURL: 'https://opencode.example.test/v1' },
        }),
      ],
    })

    const discovery = refresh()
    expect(channelOf(discovery, 'openrouter').baseUrl).toBe('https://openrouter.example.test/api/v1')
    expect(channelOf(discovery, 'opencode-go').baseUrl).toBe('https://opencode.example.test/v1')
    expect(probe.credentialRefOf('openrouter')).toBe('OPENROUTER_API_KEY')
    expect(probe.credentialRefOf('opencode-go')).toBe('OPENCODE_GO_API_KEY')
  })

  it('目录条目指向的设置位置不存在或不是对象：读作未配置，不抛', () => {
    const { probe, refresh } = buildProbe({
      providers: ['ghost', 'shadow', 'missing-ns'],
      configurable: [piAiEntry('ghost'), piAiEntry('shadow'), piAiEntry('missing-ns')],
      namespaces: [{ ns: 'llm-pi-ai', value: { providers: { ghost: 'oops', shadow: {} } } }],
    })

    const discovery = refresh()
    for (const id of ['ghost', 'shadow', 'missing-ns']) {
      expect(channelOf(discovery, id).baseUrl).toBeNull()
      expect(probe.credentialRefOf(id)).toBeNull()
    }
  })

  it('目录条目缺 settingsNs 或 settingsPath 非字符串数组：跳过定位但不丢通道', () => {
    const invalid = [
      { provider: 'no-ns', settingsNs: '   ', settingsPath: ['providers', 'no-ns'] },
      { provider: 'bad-path', settingsNs: 'llm-pi-ai', settingsPath: JSON.parse('["providers", 1]') },
    ] as LlmConfigurableProviderStub[]
    const { probe, refresh } = buildProbe({
      providers: ['no-ns', 'bad-path'],
      configurable: invalid,
      namespaces: [piAiNamespace({ 'no-ns': { apiKeyEnv: 'NO_NS_KEY' }, 'bad-path': { apiKeyEnv: 'BAD_PATH_KEY' } })],
    })

    const discovery = refresh()
    expect(discovery.activeRoutes).toEqual(['bad-path', 'no-ns'])
    expect(discovery.activeChannels.map((channel) => channel.baseUrl)).toEqual([null, null])
    expect(probe.credentialRefs()).toEqual([])
  })
})

describe('发现探针 · 设置只按脱敏投影读取', () => {
  it('describe 恒以 { redactSecrets: true } 请求，每次刷新只请求一次', () => {
    const { settings, refresh } = buildProbe({
      providers: ['my-router'],
      configurable: [piAiEntry('my-router')],
      namespaces: [piAiNamespace({ 'my-router': { apiKeyEnv: 'CUSTOM_LLM_KEY' } })],
    })

    refresh()
    refresh()

    expect(settings.redactSecretsRequests).toEqual([true, true])
    expect(settings.calls).toHaveLength(2)
  })

  it('投影里 apiKey 已被脱敏删除：引用名照常读出，出口不含明文', () => {
    const { probe, refresh } = buildProbe({
      providers: ['my-router'],
      configurable: [piAiEntry('my-router')],
      namespaces: [
        {
          ns: 'llm-pi-ai',
          value: {
            providers: { 'my-router': { apiKeyEnv: 'CUSTOM_LLM_KEY', apiKey: 'placeholder-plain-secret' } },
          },
          secretPaths: [['providers', 'my-router', 'apiKey']],
        },
      ],
    })

    const discovery = refresh()
    expect(probe.credentialRefOf('my-router')).toBe('CUSTOM_LLM_KEY')
    expect(JSON.stringify(discovery)).not.toContain('placeholder-plain-secret')
    expect(JSON.stringify(probe.credentialRefs())).not.toContain('placeholder-plain-secret')
  })

  it('即使描述符仍带 apiKey 字段，也只读 apiKeyEnv 与 baseURL', () => {
    const { probe, refresh } = buildProbe({
      providers: ['my-router'],
      configurable: [piAiEntry('my-router')],
      namespaces: [
        piAiNamespace({
          'my-router': {
            apiKey: 'placeholder-unredacted-secret',
            apiKeyEnv: 'CUSTOM_LLM_KEY',
            baseURL: 'https://llm.example.com/v1',
          },
        }),
      ],
    })

    const discovery = refresh()
    expect(channelOf(discovery, 'my-router').baseUrl).toBe('https://llm.example.com/v1')
    expect(probe.credentialRefOf('my-router')).toBe('CUSTOM_LLM_KEY')
    expect(JSON.stringify(discovery)).not.toContain('placeholder-unredacted-secret')
  })

  it('旧配置文件存在时结果不受影响（发现不读任何文件）', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dsh-cost-probe-'))
    vi.stubEnv('DSH_HOME', dir)
    try {
      // 旧配置文件只为证明「存在也不参与发现」而落盘：探针不读它，内容也不进入任何出口。
      await writeFile(
        join(dir, 'settings.yaml'),
        [
          'llm-pi-ai:',
          '  providers:',
          '    legacy-route:',
          '      apiKey: placeholder-legacy-secret',
          '      baseURL: https://legacy.example.test/v1',
        ].join('\n'),
        'utf8',
      )
      const { refresh } = buildProbe({ providers: ['my-router'] })

      const discovery = refresh()

      expect(discovery.activeChannels).toEqual([{ id: 'my-router', baseUrl: null, account: false }])
      expect(JSON.stringify(discovery)).not.toContain('placeholder-legacy-secret')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('发现探针 · 通道端点', () => {
  it('一般通道读自己配置的 baseURL；空白与非字符串读作未配置', () => {
    const { refresh } = buildProbe({
      providers: ['opencode-go', 'blank', 'numeric'],
      configurable: [piAiEntry('opencode-go'), piAiEntry('blank'), piAiEntry('numeric')],
      namespaces: [
        piAiNamespace({
          'opencode-go': { baseURL: 'https://opencode.example.test/v1' },
          blank: { baseURL: '   ' },
          numeric: { baseURL: 42 },
        }),
      ],
    })

    const discovery = refresh()
    expect(channelOf(discovery, 'opencode-go').baseUrl).toBe('https://opencode.example.test/v1')
    expect(channelOf(discovery, 'blank').baseUrl).toBeNull()
    expect(channelOf(discovery, 'numeric').baseUrl).toBeNull()
  })

  it('未配 baseURL 的一般通道为 null：目录默认地址不改写它', () => {
    const { refresh } = buildProbe({
      providers: ['opencode-go'],
      configurable: [{ ...piAiEntry('opencode-go'), defaultBaseURL: 'https://opencode.example.com' }],
      namespaces: [piAiNamespace({ 'opencode-go': { apiKeyEnv: 'OPENCODE_GO_API_KEY' } })],
    })

    expect(channelOf(refresh(), 'opencode-go').baseUrl).toBeNull()
  })

  it('官方直连取配置端点的 origin', () => {
    const { refresh } = buildProbe({
      providers: ['deepseek-official'],
      configurable: [rootEntry('deepseek-official', 'llm-deepseek')],
      namespaces: [
        {
          ns: 'llm-deepseek',
          value: { apiKeyEnv: 'DEEPSEEK_API_KEY', baseURL: 'https://gateway.example:8443/anthropic' },
        },
      ],
    })

    expect(channelOf(refresh(), 'deepseek-official').baseUrl).toBe('https://gateway.example:8443')
  })

  it('官方直连端点缺失或非法时回落既有默认 origin', () => {
    for (const baseURL of [undefined, 'not-a-url', '   ']) {
      const { refresh } = buildProbe({
        providers: ['deepseek-official'],
        configurable: [rootEntry('deepseek-official', 'llm-deepseek')],
        namespaces: [
          {
            ns: 'llm-deepseek',
            value: { apiKeyEnv: 'DEEPSEEK_API_KEY', ...(baseURL === undefined ? {} : { baseURL }) },
          },
        ],
      })

      expect(channelOf(refresh(), 'deepseek-official').baseUrl).toBe('https://api.deepseek.com')
    }
  })

  it('端点变更后下一次刷新跟随，并 trim 两端空白', () => {
    const namespaces: SettingsNamespaceFixture[] = [
      piAiNamespace({ 'opencode-go': { apiKeyEnv: 'OPENCODE_GO_API_KEY', baseURL: 'https://a.example.test/v1' } }),
    ]
    const { probe, refresh } = buildProbe({
      providers: ['opencode-go'],
      configurable: [piAiEntry('opencode-go')],
      namespaces,
    })

    expect(channelOf(refresh(), 'opencode-go').baseUrl).toBe('https://a.example.test/v1')

    namespaces[0] = piAiNamespace({
      'opencode-go': { apiKeyEnv: 'OPENCODE_GO_API_KEY', baseURL: '  https://b.example.test/v1  ' },
    })
    expect(channelOf(refresh(), 'opencode-go').baseUrl).toBe('https://b.example.test/v1')
    expect(channelOf(probe.getActive(), 'opencode-go').baseUrl).toBe('https://b.example.test/v1')
  })
})

describe('发现探针 · 模型候选', () => {
  it('两个全局模型配置命名空间都产候选，按通道名与模型名排序去重', () => {
    const { refresh } = buildProbe({
      providers: ['deepseek-official', 'opencode-go'],
      namespaces: [
        { ns: 'agent-default-model', value: { provider: 'opencode-go', model: 'mimo-v2.5' } },
        {
          ns: 'subagent-model-selection-settings',
          value: {
            allowedModels: [
              { provider: 'deepseek-official', model: 'deepseek-reasoner' },
              { provider: 'opencode-go', model: 'mimo-v2.5' },
            ],
          },
        },
      ],
    })

    expect(refresh().models).toEqual([
      { provider: 'deepseek-official', model: 'deepseek-reasoner' },
      { provider: 'opencode-go', model: 'mimo-v2.5' },
    ])
  })

  it('半对与非法条目不成对，候选为空数组', () => {
    const { refresh } = buildProbe({
      providers: ['a'],
      namespaces: [
        { ns: 'agent-default-model', value: { provider: 'a' } },
        {
          ns: 'subagent-model-selection-settings',
          value: { allowedModels: [{ provider: 'b' }, { model: 'c' }, 'raw', null, { provider: ' ', model: 'd' }] },
        },
      ],
    })

    expect(refresh().models).toEqual([])
  })

  it('provider 配置命名空间里的 model 字段不产候选', () => {
    const { refresh } = buildProbe({
      providers: ['a'],
      configurable: [piAiEntry('a')],
      namespaces: [piAiNamespace({ a: { model: 'mimo-v2.5' } })],
    })

    expect(refresh().models).toEqual([])
  })

  it('候选不含任何凭据片段（红线）', () => {
    const { refresh } = buildProbe({
      providers: ['opencode-go'],
      configurable: [piAiEntry('opencode-go')],
      namespaces: [
        { ns: 'agent-default-model', value: { provider: 'opencode-go', model: 'mimo-v2.5' } },
        piAiNamespace({
          'opencode-go': { apiKeyEnv: 'OPENCODE_GO_API_KEY', apiKey: 'placeholder-plain-secret' },
        }),
      ],
    })

    const serialized = JSON.stringify(refresh().models)
    expect(serialized).not.toContain('placeholder-plain-secret')
    expect(serialized).not.toContain('OPENCODE_GO_API_KEY')
    expect(serialized).not.toContain('apiKey')
  })
})

describe('发现探针 · 服务缺席与抛错降级', () => {
  // degrade: cost-panel-llm
  it('llm 缺失 → 空发现，不抛', () => {
    const probe = createHarnessProviderProbe({
      llm: absentServiceGetter(),
      settings: serviceGetter(createSettingsDescribeStub()),
    })

    expect(probe.refreshActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })
    expect(probe.credentialRefs()).toEqual([])
  })

  it('llm getter 抛错与 listProviders 抛错 → 同样降级为空发现', () => {
    const thrown = createHarnessProviderProbe({
      llm: throwingServiceGetter(),
      settings: serviceGetter(createSettingsDescribeStub()),
    })
    expect(thrown.refreshActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })

    const failing = createHarnessProviderProbe({
      llm: serviceGetter(createLlmCatalogStub({ providers: ['my-router'], throwOn: ['listProviders'] })),
      settings: serviceGetter(createSettingsDescribeStub()),
    })
    expect(failing.refreshActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })
    expect(failing.credentialRefs()).toEqual([])
  })

  it('目录延迟出现：下一次刷新自动发现通道', () => {
    let catalog: LlmCatalogSeam | undefined
    const probe = createHarnessProviderProbe({
      llm: () => catalog,
      settings: serviceGetter(createSettingsDescribeStub()),
    })

    expect(probe.refreshActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })

    catalog = createLlmCatalogStub({ providers: ['my-router'] })
    expect(probe.refreshActive().activeChannels).toEqual([{ id: 'my-router', baseUrl: null, account: false }])
  })

  // degrade: cost-panel-settings
  it('settings 缺失 → 仅保留通道存在性', () => {
    const probe = createHarnessProviderProbe({
      llm: serviceGetter(createLlmCatalogStub({ providers: ['my-router'] })),
      settings: absentServiceGetter(),
    })

    expect(probe.refreshActive()).toEqual({
      activeRoutes: ['my-router'],
      activeChannels: [{ id: 'my-router', baseUrl: null, account: false }],
      models: [],
    })
    expect(probe.credentialRefOf('my-router')).toBeNull()
  })

  it('settings getter 抛错、describe 抛错或方法缺失 → 只留通道', () => {
    const llm = serviceGetter(createLlmCatalogStub({ providers: ['my-router'] }))
    const expected: HarnessDiscovery = {
      activeRoutes: ['my-router'],
      activeChannels: [{ id: 'my-router', baseUrl: null, account: false }],
      models: [],
    }

    expect(createHarnessProviderProbe({ llm, settings: throwingServiceGetter() }).refreshActive()).toEqual(expected)
    expect(
      createHarnessProviderProbe({
        llm,
        settings: serviceGetter(createSettingsDescribeStub({ throwOnDescribe: true })),
      }).refreshActive(),
    ).toEqual(expected)
    expect(
      createHarnessProviderProbe({
        llm,
        settings: serviceGetter(createSettingsDescribeStub({ omitDescribe: true })),
      }).refreshActive(),
    ).toEqual(expected)
  })

  it('describe 返回非数组 → 只留通道（不崩）', () => {
    const probe = createHarnessProviderProbe({
      llm: serviceGetter(createLlmCatalogStub({ providers: ['my-router'] })),
      settings: serviceGetter({ describe: () => JSON.parse('{"ns":"llm-pi-ai"}') } as SettingsDescribeSeam),
    })

    expect(probe.refreshActive().activeChannels).toEqual([{ id: 'my-router', baseUrl: null, account: false }])
  })

  it('设置读面延迟出现：下一次刷新自动恢复端点与模型候选', () => {
    let service: SettingsDescribeSeam | undefined
    const probe = createHarnessProviderProbe({
      llm: serviceGetter(createLlmCatalogStub({ providers: ['my-router'], configurable: [piAiEntry('my-router')] })),
      settings: () => service,
    })

    expect(channelOf(probe.refreshActive(), 'my-router').baseUrl).toBeNull()

    service = createSettingsDescribeStub({
      namespaces: [
        piAiNamespace({ 'my-router': { apiKeyEnv: 'CUSTOM_LLM_KEY', baseURL: 'https://llm.example.com/v1' } }),
        { ns: 'agent-default-model', value: { provider: 'my-router', model: 'mimo-v2.5' } },
      ],
    })

    const recovered = probe.refreshActive()
    expect(channelOf(recovered, 'my-router').baseUrl).toBe('https://llm.example.com/v1')
    expect(probe.credentialRefOf('my-router')).toBe('CUSTOM_LLM_KEY')
    expect(recovered.models).toEqual([{ provider: 'my-router', model: 'mimo-v2.5' }])
  })
})

describe('发现探针 · 凭据引用映射', () => {
  it('合法自定义引用名收录，非法名不收录且不抛', () => {
    const { probe, refresh } = buildProbe({
      providers: ['alpha', 'beta'],
      configurable: [piAiEntry('alpha'), piAiEntry('beta')],
      namespaces: [piAiNamespace({ alpha: { apiKeyEnv: 'ALPHA_KEY' }, beta: { apiKeyEnv: 'not a credential ref' } })],
    })

    refresh()

    expect(probe.credentialRefOf('alpha')).toBe('ALPHA_KEY')
    expect(probe.credentialRefOf('beta')).toBeNull()
    expect(probe.credentialRefs()).toEqual(['ALPHA_KEY'])
  })

  it('引用名两端空白被 trim；非字符串与空白读作未配置', () => {
    const { probe, refresh } = buildProbe({
      providers: ['spaced', 'numeric', 'blank'],
      configurable: [piAiEntry('spaced'), piAiEntry('numeric'), piAiEntry('blank')],
      namespaces: [
        piAiNamespace({
          spaced: { apiKeyEnv: '  SPACED_REF  ' },
          numeric: { apiKeyEnv: 42 },
          blank: { apiKeyEnv: '   ' },
        }),
      ],
    })

    refresh()

    expect(probe.credentialRefOf('spaced')).toBe('SPACED_REF')
    expect(probe.credentialRefOf('numeric')).toBeNull()
    expect(probe.credentialRefOf('blank')).toBeNull()
  })

  it('账号类与 open-design 不进入映射，但仍在发现集合里', () => {
    const { probe, refresh } = buildProbe({
      providers: ['deepseek-account', 'open-design', 'openrouter'],
      configurable: [piAiEntry('deepseek-account'), piAiEntry('open-design'), piAiEntry('openrouter')],
      namespaces: [
        piAiNamespace({
          'deepseek-account': { apiKeyEnv: 'ACCOUNT_KEY' },
          'open-design': { apiKeyEnv: 'OPEN_DESIGN_KEY' },
          openrouter: { apiKeyEnv: 'OPENROUTER_API_KEY' },
        }),
      ],
    })

    const discovery = refresh()

    expect(discovery.activeChannels.map((channel) => channel.id)).toEqual([
      'deepseek-account',
      'open-design',
      'openrouter',
    ])
    expect(probe.credentialRefOf('deepseek-account')).toBeNull()
    expect(probe.credentialRefOf('open-design')).toBeNull()
    expect(probe.credentialRefOf('openrouter')).toBe('OPENROUTER_API_KEY')
    expect(probe.credentialRefs()).toEqual(['OPENROUTER_API_KEY'])
    expect(channelOf(discovery, 'deepseek-account').account).toBe(true)
  })

  it('引用集合去重排序；刷新前为空，通道移除后随之消失', () => {
    const directory = mutableDirectory(
      ['alpha', 'beta'],
      [piAiEntry('alpha', 'shared-refs'), piAiEntry('beta', 'shared-refs')],
    )
    const probe = createHarnessProviderProbe({
      llm: () => directory.getter(),
      settings: serviceGetter(
        createSettingsDescribeStub({
          namespaces: [
            {
              ns: 'shared-refs',
              value: { providers: { alpha: { apiKeyEnv: 'ZETA_KEY' }, beta: { apiKeyEnv: 'SHARED_KEY' } } },
            },
          ],
        }),
      ),
    })

    expect(probe.credentialRefs()).toEqual([])

    probe.refreshActive()
    expect(probe.credentialRefs()).toEqual(['SHARED_KEY', 'ZETA_KEY'])

    directory.use(['alpha'])
    probe.refreshActive()
    expect(probe.credentialRefs()).toEqual(['ZETA_KEY'])
    expect(probe.credentialRefOf('beta')).toBeNull()
  })
})

describe('发现探针 · 快照与副本', () => {
  it('未刷新前为空发现；刷新后 getActive 与返回副本一致', () => {
    const { probe } = buildProbe({ providers: ['a'] })

    expect(probe.getActive()).toEqual({ activeRoutes: [], activeChannels: [], models: [] })

    const refreshed = probe.refreshActive()
    expect(probe.getActive()).toEqual(refreshed)
  })

  it('返回副本：调用方改动不污染内部快照与引用映射', () => {
    const { probe } = buildProbe({
      providers: ['alpha'],
      configurable: [piAiEntry('alpha')],
      namespaces: [piAiNamespace({ alpha: { apiKeyEnv: 'ALPHA_KEY' } })],
    })

    const first = probe.refreshActive()
    first.activeRoutes.push('tampered')
    first.activeChannels.push(JSON.parse('{"id":"zai"}'))
    first.models.push({ provider: 'tampered', model: 'tampered' })

    expect(probe.getActive().activeRoutes).toEqual(['alpha'])
    expect(probe.getActive().activeChannels).toEqual([{ id: 'alpha', baseUrl: null, account: false }])
    expect(probe.getActive().models).toEqual([])
    expect(probe.credentialRefOf('alpha')).toBe('ALPHA_KEY')
    expect(probe.credentialRefOf('tampered')).toBeNull()
  })
})

describe('发现判据 · 账号类与通道存在性', () => {
  it('账号登记表钉住：当前只登记 `deepseek-account` 一家', () => {
    expect(ACCOUNT_CHANNEL_IDS).toEqual(['deepseek-account'])
  })

  it('命中登记表或以 `-account` 结尾即账号类，其余一律普通通道', () => {
    expect(
      toActiveProviders(['deepseek-account', 'my-account', 'opencode-go-2', 'deepseek-official', 'accountable'])
        .activeChannels,
    ).toEqual([
      { id: 'accountable', baseUrl: null, account: false },
      { id: 'deepseek-account', baseUrl: null, account: true },
      { id: 'deepseek-official', baseUrl: null, account: false },
      { id: 'my-account', baseUrl: null, account: true },
      { id: 'opencode-go-2', baseUrl: null, account: false },
    ])
  })

  it('通道存在判据只看在不在通道集合，端点与凭据不参与', () => {
    const active: HarnessActiveProviders = toActiveProviders(['deepseek-account', 'deepseek-official', 'opencode-go'])

    expect(isChannelDiscovered('opencode-go', active)).toBe(true)
    expect(isChannelDiscovered('deepseek-account', active)).toBe(true)
    expect(isChannelDiscovered('my-gateway', active)).toBe(false)
    expect(isInstanceDiscovered({ sourceProviderId: 'opencode-go' }, active)).toBe(true)
    expect(isInstanceDiscovered({ sourceProviderId: 'my-gateway' }, active)).toBe(false)
  })

  it('toModelCandidates：同 (provider, model) 只留一份，不同通道的同名模型各留一份', () => {
    expect(
      toModelCandidates([
        { provider: 'opencode-go', model: 'mimo-v2.5' },
        { provider: 'opencode-go', model: 'mimo-v2.5' },
        { provider: 'opencode-go-2', model: 'mimo-v2.5' },
        { provider: 'deepseek-official', model: 'deepseek-chat' },
      ]),
    ).toEqual([
      { provider: 'deepseek-official', model: 'deepseek-chat' },
      { provider: 'opencode-go', model: 'mimo-v2.5' },
      { provider: 'opencode-go-2', model: 'mimo-v2.5' },
    ])
  })
})
