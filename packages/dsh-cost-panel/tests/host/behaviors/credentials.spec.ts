/**
 * 凭据解析的单链单元面：引用名只来自注入的 `credentialRefOf`，取值只经宿主凭据服务
 * `credentials.resolve`；失败路径归一为无凭据且不抛错，明文只出现在 `withSecret` 的回调参数里。
 * 按通道与 Open Design 的分支见 `credentials-by-channel` / `credential-chain`。
 *
 * @module dsh-cost-panel/tests/host/behaviors/credentials
 */
import { describe, expect, it, vi } from 'vitest'
import {
  CREDENTIAL_REF_PATTERN,
  createCredentialResolver,
  credentialRef,
  isCredentialRefName,
  type CredentialResolution,
  type CredentialResolverDeps,
  type ProviderCredentialResolution,
  type ProviderCredentialResolver,
} from '../../../src/host/behaviors/credentials.ts'
import {
  absentServiceGetter,
  createCredentialsStub,
  placeholderSecret,
  serviceGetter,
  throwingServiceGetter,
  type CredentialSeam,
} from '../../stubs/host-services.ts'

/** 通道 → 引用名映射：未登记的通道读作「无引用」。 */
function refMapOf(entries: Record<string, string>): (channelId: string) => string | null {
  return (channelId) => entries[channelId] ?? null
}

/** 可读写替换的惰性 getter：模拟宿主服务晚于解析器构造才挂载。 */
function mutableGetter<T>(): { get: () => T | undefined; mount: (service: T) => void; unmount: () => void } {
  let current: T | undefined
  return {
    get: () => current,
    mount: (service: T): void => {
      current = service
    },
    unmount: (): void => {
      current = undefined
    },
  }
}

/** 跑一次 `withSecret` 取内部结论（含明文），明文只在该回调参数内出现。 */
function internalOf(resolver: ProviderCredentialResolver, channelId: string): Promise<CredentialResolution> {
  return resolver.withSecret(channelId, (resolution) => resolution)
}

describe('credentials · 引用名语法', () => {
  it('pattern 与 DSH REF_PATTERN 同形', () => {
    expect(String(CREDENTIAL_REF_PATTERN)).toBe(String(/^[A-Za-z_][A-Za-z0-9_]*$/))
  })

  it('合法名原样返回', () => {
    for (const name of ['DEEPSEEK_API_KEY', '_X', 'a1', 'OPENCODE_GO_API_KEY']) {
      expect(isCredentialRefName(name)).toBe(true)
      expect(credentialRef(name)).toBe(name)
    }
  })

  it('非法名读作未设置（不抛错）；credentialRef 只在非法时抛 TypeError', () => {
    for (const name of ['my-key', '1KEY', '', 'A B', 'a/b', 'KEY.PEM']) {
      expect(isCredentialRefName(name)).toBe(false)
      expect(() => credentialRef(name)).toThrow(TypeError)
    }
    for (const value of [undefined, null, 42, {}]) {
      expect(isCredentialRefName(value)).toBe(false)
    }
  })
})

describe('credentials · 按引用经宿主凭据服务解析', () => {
  it('单通道：引用名取自 credentialRefOf，取值与来源取自宿主 resolve', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPENCODE_GO_API_KEY', source: 'credentials-file' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'OPENCODE_GO_API_KEY' }),
    })

    await expect(internalOf(resolver, 'opencode-go')).resolves.toEqual({
      ref: 'OPENCODE_GO_API_KEY',
      value: placeholderSecret('OPENCODE_GO_API_KEY'),
      source: 'credentials-file',
      configured: true,
    })
    expect(stub.resolveCalls).toEqual(['OPENCODE_GO_API_KEY'])
  })

  it('宿主未给来源 → 回落 discovered', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({
      state: 'configured',
      ref: 'HOST_REF',
      source: 'discovered',
    })
  })

  it('宿主来源为空白 → 同样回落 discovered', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', source: '   ' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(internalOf(resolver, 'opencode-go')).resolves.toMatchObject({ source: 'discovered', configured: true })
  })

  it('值两端空白被 trim 后用于取数', async () => {
    const secret = placeholderSecret('TRIMMED_REF')
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>({ resolve: async () => ({ value: `  ${secret}  ` }) }),
      credentialRefOf: refMapOf({ 'opencode-go': 'TRIMMED_REF' }),
    })

    await expect(resolver.withSecret('opencode-go', (resolution) => resolution.value)).resolves.toBe(secret)
  })

  it('引用名两侧空白被 trim 后仍按合法名解析', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'DEEPSEEK_API_KEY' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'deepseek-official': '  DEEPSEEK_API_KEY  ' }),
    })

    await expect(internalOf(resolver, 'deepseek-official')).resolves.toMatchObject({
      ref: 'DEEPSEEK_API_KEY',
      configured: true,
    })
    expect(stub.resolveCalls).toEqual(['DEEPSEEK_API_KEY'])
  })

  it('宿主无该引用（resolve 返回 undefined）→ no-credentials', async () => {
    // 桩里只登记别的引用名：本通道的引用在宿主侧没有对应凭据。
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OTHER_REF' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'MISSING_REF' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    await expect(internalOf(resolver, 'opencode-go')).resolves.toEqual({
      ref: null,
      value: null,
      source: 'none',
      configured: false,
    })
  })

  it.each([
    ['宿主已解析但无值（无 value 字段的对象）', { ref: 'EMPTY_REF', value: null }],
    ['宿主返回纯空白值', { ref: 'BLANK_REF', value: '  ' }],
  ] as const)('%s → 无凭据', async (_label, fixture) => {
    const stub = createCredentialsStub({ fixtures: [fixture] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': fixture.ref }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    await expect(internalOf(resolver, 'opencode-go')).resolves.toEqual({
      ref: null,
      value: null,
      source: 'none',
      configured: false,
    })
  })

  it('宿主 resolve 抛错 → no-credentials，不冒泡', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'THROW_REF', throws: ['resolve'] }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'THROW_REF' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
  })

  it.each([
    ['凭据服务缺席', () => absentServiceGetter<CredentialSeam>()],
    ['凭据服务 getter 抛错', () => throwingServiceGetter<CredentialSeam>()],
  ])('%s → no-credentials，不冒泡', async (_label, getterOf) => {
    const resolver = createCredentialResolver({
      credentials: getterOf(),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
  })

  it('凭据服务缺少 resolve 方法 → no-credentials', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }], omit: ['resolve'] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
  })

  it.each([['my-key'], ['1KEY'], [''], ['   '], ['A B'], ['KEY.PEM']])(
    '非法引用名 %j 不问宿主服务即无凭据',
    async (raw) => {
      const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
      const resolver = createCredentialResolver({
        credentials: serviceGetter<CredentialSeam>(stub),
        credentialRefOf: () => raw,
      })

      await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
      expect(stub.resolveCalls).toEqual([])
    },
  )

  it('credentialRefOf 缺失 / 抛错 / 返回非字符串 → no-credentials，不冒泡', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const seam = serviceGetter<CredentialSeam>(stub)

    const missing = createCredentialResolver({ credentials: seam })
    await expect(missing.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })

    const throwing = createCredentialResolver({
      credentials: seam,
      credentialRefOf: () => {
        throw new Error('ref boom')
      },
    })
    await expect(throwing.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })

    const nonString = createCredentialResolver({
      credentials: seam,
      credentialRefOf: () => 42 as unknown as string,
    })
    await expect(nonString.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(stub.resolveCalls).toEqual([])
  })
})

describe('credentials · 结论面无明文', () => {
  it('resolve 只给状态与来源，键集合固定且不含值', async () => {
    const secret = placeholderSecret('OPENCODE_GO_API_KEY')
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPENCODE_GO_API_KEY', source: 'credentials-file' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'OPENCODE_GO_API_KEY' }),
    })

    const conclusion: ProviderCredentialResolution = await resolver.resolve('opencode-go')
    expect(conclusion).toEqual({ state: 'configured', ref: 'OPENCODE_GO_API_KEY', source: 'credentials-file' })
    expect(Object.keys(conclusion).sort()).toEqual(['ref', 'source', 'state'])
    expect(JSON.stringify(conclusion)).not.toContain(secret)
  })

  it('withSecret：明文只在回调参数内，返回值由调用方决定', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', source: 'credentials-file' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    const header = await resolver.withSecret('opencode-go', (resolution) => {
      expect(Object.keys(resolution).sort()).toEqual(['configured', 'ref', 'source', 'value'])
      expect(resolution.configured).toBe(true)
      return `Bearer ${resolution.value}`
    })
    expect(header).toBe(`Bearer ${placeholderSecret('HOST_REF')}`)
  })

  it('withSecret 的消费回调抛错向上传播（解析链本身不抛）', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(
      resolver.withSecret('opencode-go', () => {
        throw new Error('consume boom')
      }),
    ).rejects.toThrow('consume boom')
  })
})

describe('credentials · 不缓存', () => {
  it('每次解析现取宿主服务：同一 resolver 两次取数读到轮换后的值', async () => {
    const rotated = [placeholderSecret('KEY_V1'), placeholderSecret('KEY_V2')]
    let calls = 0
    const seam: CredentialSeam = {
      resolve: async () => {
        const value = rotated[Math.min(calls, rotated.length - 1)]
        calls += 1
        return { value }
      },
    }
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(seam),
      credentialRefOf: refMapOf({ 'opencode-go': 'ROTATING_KEY' }),
    })

    await expect(resolver.withSecret('opencode-go', (resolution) => resolution.value)).resolves.toBe(rotated[0])
    await expect(resolver.withSecret('opencode-go', (resolution) => resolution.value)).resolves.toBe(rotated[1])
    expect(calls).toBe(2)
  })

  it('每个周期都问一次宿主：结论不落快照', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await resolver.resolve('opencode-go')
    await resolver.resolve('opencode-go')
    expect(stub.resolveCalls).toEqual(['HOST_REF', 'HOST_REF'])
  })
})

describe('credentials · 服务就绪一次性回调', () => {
  it('服务在构造时已可得：首次解析触发一次，其后不再触发', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const onServiceAvailable = vi.fn()
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      onServiceAvailable,
    })

    await resolver.resolve('opencode-go')
    await resolver.resolve('opencode-go')
    await resolver.resolve('openrouter')
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)
  })

  it('就绪判据是服务可得，与本次解析是否命中凭据无关', async () => {
    const stub = createCredentialsStub({ fixtures: [] })
    const onServiceAvailable = vi.fn()
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      onServiceAvailable,
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)
  })

  // degrade: cost-panel-credentials
  it('服务缺席：不触发回调、不抛错，结论为无凭据', async () => {
    const onServiceAvailable = vi.fn()
    const resolver = createCredentialResolver({
      credentials: absentServiceGetter<CredentialSeam>(),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      onServiceAvailable,
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(resolver.probeReadiness?.()).toBe(false)
    expect(onServiceAvailable).not.toHaveBeenCalled()
  })

  it('延迟挂载：服务出现后下一次解析恢复取值，且只补一次回调（不缓存负结果）', async () => {
    const service = mutableGetter<CredentialSeam>()
    const onServiceAvailable = vi.fn()
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: service.get,
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      onServiceAvailable,
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(onServiceAvailable).not.toHaveBeenCalled()

    service.mount(stub)
    await expect(resolver.resolve('opencode-go')).resolves.toEqual({
      state: 'configured',
      ref: 'HOST_REF',
      source: 'discovered',
    })
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)

    await resolver.resolve('opencode-go')
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)
  })

  it('probeReadiness：未就绪返回 false；就绪后触发一次并继续返回 true', () => {
    const service = mutableGetter<CredentialSeam>()
    const onServiceAvailable = vi.fn()
    const resolver = createCredentialResolver({ credentials: service.get, onServiceAvailable })

    expect(resolver.probeReadiness?.()).toBe(false)
    expect(onServiceAvailable).not.toHaveBeenCalled()

    service.mount(createCredentialsStub())
    expect(resolver.probeReadiness?.()).toBe(true)
    expect(resolver.probeReadiness?.()).toBe(true)
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)
  })

  it('getter 抛错按不可得处理；恢复后仍能补一次回调', async () => {
    const service = mutableGetter<CredentialSeam>()
    const onServiceAvailable = vi.fn()
    vi.spyOn(service, 'get').mockImplementationOnce(() => {
      throw new Error('ctx.get boom')
    })
    const resolver = createCredentialResolver({ credentials: service.get, onServiceAvailable })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(resolver.probeReadiness?.()).toBe(false)
    expect(onServiceAvailable).not.toHaveBeenCalled()

    service.mount(createCredentialsStub())
    expect(resolver.probeReadiness?.()).toBe(true)
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)
  })

  it('就绪回调自身抛错被吞掉，不影响解析结果与一次性语义', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const onServiceAvailable = vi.fn(() => {
      throw new Error('hook boom')
    })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      onServiceAvailable,
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({
      state: 'configured',
      ref: 'HOST_REF',
      source: 'discovered',
    })
    await resolver.resolve('opencode-go')
    expect(onServiceAvailable).toHaveBeenCalledTimes(1)
  })
})

describe('credentials · 依赖面无设置/配置读面', () => {
  it('凭据只有一个来源：依赖面里没有设置读面与面板配置的明文入口', () => {
    const settingsKeyIsGone: 'settings' extends keyof CredentialResolverDeps ? never : true = true
    const configKeyIsGone: 'config' extends keyof CredentialResolverDeps ? never : true = true
    expect({ settingsKeyIsGone, configKeyIsGone }).toEqual({ settingsKeyIsGone: true, configKeyIsGone: true })
  })

  it('即便把设置读面塞进依赖面，结论仍只取宿主凭据服务的值', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', source: 'credentials-file' }] })
    const deps = {
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      settings: () => ({
        get: () => ({ providers: { 'opencode-go': { apiKey: placeholderSecret('PANEL_KEY') } } }),
      }),
    } as unknown as CredentialResolverDeps
    const resolver = createCredentialResolver(deps)

    await expect(internalOf(resolver, 'opencode-go')).resolves.toEqual({
      ref: 'HOST_REF',
      value: placeholderSecret('HOST_REF'),
      source: 'credentials-file',
      configured: true,
    })
  })
})
