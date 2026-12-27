/**
 * 宿主服务桩工厂的可配置行为与调用记录：llm 目录、settings.describe 脱敏投影、credentials.resolve/describe。
 *
 * @module dsh-cost-panel/tests/stubs/host-services
 */
import { describe, expect, it } from 'vitest'
import {
  absentServiceGetter,
  createCredentialsStub,
  createLlmCatalogStub,
  createSettingsDescribeStub,
  isPlaceholderSecret,
  PLACEHOLDER_SECRET_PREFIX,
  placeholderSecret,
  projectRedactedDescriptor,
  serviceGetter,
  throwingServiceGetter,
} from './host-services.ts'
import type { SettingsDescriptorLike } from './host-services.ts'

interface LlmProfileValue {
  apiKey?: string
  apiKeyEnv?: string
  baseURL?: string
}

interface LlmSettingsValue {
  providers: Record<string, LlmProfileValue>
}

const SECRET_PATH = ['providers', 'opencode-go', 'apiKey'] as const
const SECRET_VALUE = placeholderSecret('custom-llm/providers/opencode-go/apiKey')

const NAMESPACE_FIXTURE = {
  ns: 'custom-llm',
  value: {
    providers: {
      'opencode-go': {
        apiKey: SECRET_VALUE,
        apiKeyEnv: 'OPENCODE_GO_KEY',
        baseURL: 'https://opencode.example/v1',
      },
    },
  },
  secretPaths: [SECRET_PATH],
} as const

function llmValueOf(descriptor: SettingsDescriptorLike): LlmSettingsValue {
  return descriptor.value as LlmSettingsValue
}

describe('占位凭据', () => {
  it('占位值带前缀与 ref，可辨识且非真实密钥形态', () => {
    const value = placeholderSecret('OPENCODE_GO_KEY')
    expect(value.startsWith(PLACEHOLDER_SECRET_PREFIX)).toBe(true)
    expect(value).toContain('OPENCODE_GO_KEY')
    expect(isPlaceholderSecret(value)).toBe(true)
    expect(isPlaceholderSecret('real-looking-key')).toBe(false)
  })

  it('凭据桩拒绝非占位明文，夹具无法写入真实密钥', () => {
    expect(() => createCredentialsStub({ fixtures: [{ ref: 'X_KEY', value: 'real-looking-key' }] })).toThrow(TypeError)
  })
})

describe('llm 目录桩', () => {
  it('provider 列表与目录条目按配置给出，settingsNs/settingsPath 可自定义', () => {
    const stub = createLlmCatalogStub({
      providers: ['deepseek-official', { id: 'opencode-go', name: 'OpenCode Go' }],
      configurable: [
        { provider: 'deepseek-official', settingsNs: 'llm-pi-ai', settingsPath: [] },
        {
          provider: 'opencode-go',
          settingsNs: 'custom-llm',
          settingsPath: ['providers', 'opencode-go'],
          baseURLEnv: ['OPENCODE_BASE_URL'],
        },
      ],
    })

    expect(stub.listProviders?.()).toEqual([{ id: 'deepseek-official' }, { id: 'opencode-go', name: 'OpenCode Go' }])
    const entries = stub.listConfigurableProviders?.() ?? []
    expect(entries.map((entry) => [entry.provider, entry.settingsNs, entry.settingsPath])).toEqual([
      ['deepseek-official', 'llm-pi-ai', []],
      ['opencode-go', 'custom-llm', ['providers', 'opencode-go']],
    ])
    expect(entries[1]?.baseURLEnv).toEqual(['OPENCODE_BASE_URL'])
  })

  it('目录条目缺省 settingsNs/settingsPath 时按 provider 生成', () => {
    const stub = createLlmCatalogStub({ configurable: [{ provider: 'modlens' }] })
    const entries = stub.listConfigurableProviders?.() ?? []
    expect(entries.map((entry) => [entry.settingsNs, entry.settingsPath])).toEqual([
      ['llm-pi-ai', ['providers', 'modlens']],
    ])
  })

  it('方法缺失与抛错可模拟，调用计数照记', () => {
    const stub = createLlmCatalogStub({
      providers: ['deepseek-official'],
      omit: ['listConfigurableProviders'],
      throwOn: ['listProviders'],
    })
    expect(stub.listConfigurableProviders).toBeUndefined()
    expect(() => stub.listProviders?.()).toThrow(/listProviders/)
    expect(stub.calls).toEqual({ listProviders: 1, listConfigurableProviders: 0 })
  })

  it('缺省即可用：两个方法都在且返回空列表', () => {
    const stub = createLlmCatalogStub()
    expect(stub.listProviders?.()).toEqual([])
    expect(stub.listConfigurableProviders?.()).toEqual([])
  })
})

describe('settings.describe 桩', () => {
  it('默认按脱敏投影：secret 路径被删除并在 secrets 里报 set', () => {
    const stub = createSettingsDescribeStub({ namespaces: [NAMESPACE_FIXTURE] })
    const descriptors = stub.describe?.() ?? []
    expect(stub.redactSecretsRequests).toEqual([undefined])
    expect(descriptors).toHaveLength(1)
    const descriptor = descriptors[0] as SettingsDescriptorLike
    expect(descriptor.ns).toBe('custom-llm')
    expect(llmValueOf(descriptor).providers['opencode-go']).toEqual({
      apiKeyEnv: 'OPENCODE_GO_KEY',
      baseURL: 'https://opencode.example/v1',
    })
    expect(JSON.stringify(descriptors)).not.toContain(SECRET_VALUE)
    expect(descriptor.secrets).toEqual([{ path: [...SECRET_PATH], set: true }])
  })

  it('记录每次 describe 的 redactSecrets 参数（不传/true 两态，无 false 回退通道）', () => {
    const stub = createSettingsDescribeStub({ namespaces: [NAMESPACE_FIXTURE] })
    stub.describe?.()
    const descriptors = stub.describe?.({ redactSecrets: true }) ?? []
    expect(stub.redactSecretsRequests).toEqual([undefined, true])
    expect(stub.calls).toEqual([{}, { redactSecrets: true }])
    expect(JSON.stringify(descriptors)).not.toContain(SECRET_VALUE)
  })

  it('describe 缺失与抛错可模拟', () => {
    expect(createSettingsDescribeStub({ omitDescribe: true }).describe).toBeUndefined()
    const stub = createSettingsDescribeStub({ namespaces: [], throwOnDescribe: 'settings down (stub)' })
    expect(() => stub.describe?.()).toThrow('settings down (stub)')
    expect(stub.redactSecretsRequests).toEqual([undefined])
  })

  it('脱敏投影是副本，且 secrets 按路径是否已设置报 set', () => {
    const projected = projectRedactedDescriptor({
      ns: 'x',
      value: { here: placeholderSecret('here'), empty: '' },
      secretPaths: [['here'], ['empty'], ['absent']],
    })
    expect(projected.secrets).toEqual([
      { path: ['here'], set: true },
      { path: ['empty'], set: false },
      { path: ['absent'], set: false },
    ])
    expect(projected.value).toEqual({})

    const fixture = { ns: 'x', value: { providers: { p: { apiKeyEnv: 'K' } } }, secretPaths: [] }
    const descriptor = projectRedactedDescriptor(fixture)
    const value = descriptor.value as LlmSettingsValue
    value.providers.p = { apiKeyEnv: 'MUTATED' }
    expect(JSON.stringify(fixture)).not.toContain('MUTATED')
  })
})

describe('凭据服务桩', () => {
  it('resolve 返回占位值与来源并记录 ref', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPENCODE_GO_KEY', source: 'env' }] })
    await expect(stub.resolve?.('OPENCODE_GO_KEY')).resolves.toEqual({
      value: placeholderSecret('OPENCODE_GO_KEY'),
      source: 'env',
    })
    expect(stub.resolveCalls).toEqual(['OPENCODE_GO_KEY'])
  })

  it('resolve 支持缺失引用、空值、无值对象与抛错', async () => {
    const stub = createCredentialsStub({
      fixtures: [
        { ref: 'BLANK_KEY', value: '   ', source: 'env' },
        { ref: 'UNSET_KEY', value: null, source: 'file' },
        { ref: 'BOOM_KEY', throws: ['resolve'] },
      ],
    })
    await expect(stub.resolve?.('MISSING_KEY')).resolves.toBeUndefined()
    await expect(stub.resolve?.('BLANK_KEY')).resolves.toEqual({ value: '   ', source: 'env' })
    await expect(stub.resolve?.('UNSET_KEY')).resolves.toEqual({ source: 'file' })
    await expect(stub.resolve?.('BOOM_KEY')).rejects.toThrow(/resolve/)
    expect(stub.resolveCalls).toEqual(['MISSING_KEY', 'BLANK_KEY', 'UNSET_KEY', 'BOOM_KEY'])
  })

  it('describe 逐项透传 configured/source/writable/masked', async () => {
    const stub = createCredentialsStub({
      fixtures: [
        { ref: 'ENV_KEY', description: { configured: true, source: 'env', writable: false } },
        {
          ref: 'MASKED_KEY',
          description: { configured: true, source: 'file', writable: true, masked: 'stub-placeholder:KEY' },
        },
      ],
    })
    await expect(stub.describe?.('ENV_KEY')).resolves.toEqual({ configured: true, source: 'env', writable: false })
    await expect(stub.describe?.('MASKED_KEY')).resolves.toEqual({
      configured: true,
      source: 'file',
      writable: true,
      masked: 'stub-placeholder:KEY',
    })
    expect(stub.describeCalls).toEqual(['ENV_KEY', 'MASKED_KEY'])
  })

  it('describe 支持缺失引用、未配置形态与抛错', async () => {
    const stub = createCredentialsStub({
      fixtures: [
        { ref: 'NO_DESCRIPTION', description: false },
        { ref: 'BOOM_KEY', throws: ['describe'] },
      ],
    })
    await expect(stub.describe?.('MISSING_KEY')).resolves.toBeUndefined()
    await expect(stub.describe?.('NO_DESCRIPTION')).resolves.toBeUndefined()
    await expect(stub.describe?.('BOOM_KEY')).rejects.toThrow(/describe/)
    expect(stub.describeCalls).toEqual(['MISSING_KEY', 'NO_DESCRIPTION', 'BOOM_KEY'])
  })

  it('describe 未显式配置时按 resolve 结果给出一致默认，不臆造 writable/masked', async () => {
    const stub = createCredentialsStub({
      fixtures: [
        { ref: 'DEFAULT_KEY', source: 'env' },
        { ref: 'BLANK_KEY', value: '' },
      ],
    })
    await expect(stub.describe?.('DEFAULT_KEY')).resolves.toEqual({ configured: true, source: 'env' })
    await expect(stub.describe?.('BLANK_KEY')).resolves.toEqual({ configured: false })
  })

  it('方法缺失可模拟（服务面不完整）', () => {
    const stub = createCredentialsStub({ omit: ['describe'] })
    expect(stub.describe).toBeUndefined()
    expect(stub.resolve).toBeTypeOf('function')
  })
})

describe('服务读面 getter', () => {
  it('可得服务原样返回，缺席返回 undefined', () => {
    const stub = createLlmCatalogStub({ providers: ['deepseek-official'] })
    expect(serviceGetter(stub)()).toBe(stub)
    expect(absentServiceGetter()()).toBeUndefined()
  })

  it('读取即抛错可模拟', () => {
    expect(() => throwingServiceGetter('credentials down (stub)')()).toThrow('credentials down (stub)')
  })
})
