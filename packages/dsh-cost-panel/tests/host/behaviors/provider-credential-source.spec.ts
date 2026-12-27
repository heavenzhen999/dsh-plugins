/**
 * `/state` 只读凭据投影的来源面：四字段完全透传宿主 `credentials.describe(ref)`，掩码缺失即 `null`，
 * 描述缺失/异常降级为未配置常量；`open-design` 由解析结论给出 `amr-profile` 来源与空掩码。
 * 投影出口无明文字段，也不触发任何含明文的取值回调。
 *
 * @module dsh-cost-panel/tests/host/behaviors/provider-credential-source
 */
import { describe, expect, it, vi } from 'vitest'
import {
  createCredentialStateReader,
  UNCONFIGURED_CREDENTIAL_STATE,
  type CredentialStateReader,
  type CredentialStateView,
} from '../../../src/host/behaviors/credential-state.ts'
import type {
  CredentialDescription,
  CredentialResolution,
  CredentialSeam,
  ProviderCredentialResolution,
  ProviderCredentialResolver,
} from '../../../src/host/behaviors/credentials.ts'
import {
  absentServiceGetter,
  createCredentialsStub,
  placeholderSecret,
  serviceGetter,
  throwingServiceGetter,
  type CredentialDescription as StubCredentialDescription,
} from '../../stubs/host-services.ts'

/** 通道 → 引用名映射：未登记的通道读作「无引用」。 */
function refMapOf(entries: Record<string, string>): (channelId: string) => string | null {
  return (channelId) => entries[channelId] ?? null
}

interface ResolverSpy {
  resolver: ProviderCredentialResolver
  resolve: ReturnType<typeof vi.fn>
  withSecret: ReturnType<typeof vi.fn>
}

/** 解析器桩：只回答 `resolve`（Open Design 分支用），`withSecret` 记录是否被调用。 */
function resolverSpy(answer: ProviderCredentialResolution | Error): ResolverSpy {
  const resolve = vi.fn(async () => {
    if (answer instanceof Error) throw answer
    return answer
  })
  const withSecret = vi.fn(async (_channelId: string, consume: (resolution: CredentialResolution) => unknown) =>
    consume({ ref: null, value: null, source: 'none', configured: false }),
  )
  const resolver = { resolve, withSecret } as unknown as ProviderCredentialResolver
  return { resolver, resolve, withSecret }
}

/** 宿主引用通道不该用的解析器：一旦被调用即失败。 */
function unusedResolver(): ResolverSpy {
  return resolverSpy(new Error('宿主引用通道的投影不应经解析器取值'))
}

const DESCRIBED: StubCredentialDescription = {
  configured: true,
  source: 'credentials-file',
  writable: true,
  masked: 'stub-mask:***',
}

function readerOf(options: { description?: CredentialDescription | false; refs?: Record<string, string> } = {}): {
  reader: CredentialStateReader
  stub: ReturnType<typeof createCredentialsStub>
} {
  const fixture =
    options.description === undefined ? { ref: 'HOST_REF' } : { ref: 'HOST_REF', description: options.description }
  const stub = createCredentialsStub({ fixtures: [fixture] })
  const reader = createCredentialStateReader({
    resolver: unusedResolver().resolver,
    credentials: serviceGetter<CredentialSeam>(stub),
    credentialRefOf: refMapOf(options.refs ?? { 'opencode-go': 'HOST_REF' }),
  })
  return { reader, stub }
}

describe('只读投影 · 逐项透传宿主描述', () => {
  it('configured / source / masked / writable 四项原样透传，describe 收到通道自己的引用名', async () => {
    const { reader, stub } = readerOf({ description: DESCRIBED })

    await expect(reader.get('opencode-go')).resolves.toEqual({
      configured: true,
      ref: 'HOST_REF',
      source: 'credentials-file',
      masked: 'stub-mask:***',
      writable: true,
    })
    expect(stub.describeCalls).toEqual(['HOST_REF'])
  })

  it('宿主未给掩码（环境变量来源）→ masked 为 null，configured 仍为 true', async () => {
    const { reader } = readerOf({ description: { configured: true, source: 'env', writable: true } })

    await expect(reader.get('opencode-go')).resolves.toEqual({
      configured: true,
      ref: 'HOST_REF',
      source: 'env',
      masked: null,
      writable: true,
    })
  })

  it('宿主未声明 writable → false；声明 false 也保持 false', async () => {
    const { reader } = readerOf({ description: { configured: true, source: 'env' } })
    await expect(reader.get('opencode-go')).resolves.toMatchObject({ writable: false })

    const readonly = readerOf({ description: { configured: true, writable: false } })
    await expect(readonly.reader.get('opencode-go')).resolves.toMatchObject({ writable: false })
  })

  it('宿主未给 source 或给空串 → 投影不带 source 键', async () => {
    const missing = readerOf({ description: { configured: true } })
    const view = await missing.reader.get('opencode-go')
    expect(view).toEqual({ configured: true, ref: 'HOST_REF', masked: null, writable: false })
    expect(Object.keys(view).sort()).toEqual(['configured', 'masked', 'ref', 'writable'])

    const blank = readerOf({ description: { configured: true, source: '' } })
    await expect(blank.reader.get('opencode-go')).resolves.not.toHaveProperty('source')
  })

  it('宿主 masked 非字符串（运行时违约）→ 面板侧输出 null，不自行补掩码', async () => {
    const { reader } = readerOf({
      description: { configured: true, masked: 42 } as unknown as StubCredentialDescription,
    })

    await expect(reader.get('opencode-go')).resolves.toMatchObject({ configured: true, masked: null })
  })
})

describe('只读投影 · 描述缺失与异常一律降级为未配置', () => {
  it.each([
    ['通道没有宿主凭据引用', 'MISSING'],
    ['引用名为空串', ''],
  ] as const)('%s → 未配置常量，且不问 describe', async (_label, ref) => {
    const { reader, stub } = readerOf({ refs: ref === 'MISSING' ? {} : { 'opencode-go': ref } })

    await expect(reader.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
    expect(stub.describeCalls).toEqual([])
  })

  it('宿主未实现 describe → 未配置常量', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', description: DESCRIBED }], omit: ['describe'] })
    const reader = createCredentialStateReader({
      resolver: unusedResolver().resolver,
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(reader.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('宿主 describe 返回 undefined（未配置形态）→ 未配置常量', async () => {
    const { reader } = readerOf({ description: false })

    await expect(reader.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('宿主描述报 configured:false → 未配置常量，且不沿用其掩码', async () => {
    const { reader } = readerOf({ description: { configured: false, masked: 'ignored-mask' } })

    await expect(reader.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('宿主 describe 抛错 → 未配置常量，refresh 也不抛错', async () => {
    const reader = createCredentialStateReader({
      resolver: unusedResolver().resolver,
      credentials: serviceGetter<CredentialSeam>(
        createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', throws: ['describe'] }] }),
      ),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(reader.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
    await expect(reader.refresh('opencode-go')).resolves.toBeUndefined()
    expect(reader.peek('opencode-go')).toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('凭据服务缺席 / getter 抛错 / credentialRefOf 抛错 → 未配置常量，不冒错', async () => {
    const resolver = unusedResolver().resolver
    const validRef = (): string => 'HOST_REF'

    const absent = createCredentialStateReader({ resolver, credentialRefOf: validRef })
    await expect(absent.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)

    const throwingSeam = createCredentialStateReader({
      resolver,
      credentials: throwingServiceGetter<CredentialSeam>(),
      credentialRefOf: validRef,
    })
    await expect(throwingSeam.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)

    const throwingRef = createCredentialStateReader({
      resolver,
      credentials: absentServiceGetter<CredentialSeam>(),
      credentialRefOf: () => {
        throw new Error('ref boom')
      },
    })
    await expect(throwingRef.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('描述只有 configured:true → 输出「已配置、无来源、空掩码、不可写」的最小投影', async () => {
    const { reader } = readerOf({ description: { configured: true } })

    await expect(reader.get('opencode-go')).resolves.toEqual({
      configured: true,
      ref: 'HOST_REF',
      masked: null,
      writable: false,
    })
  })
})

describe('只读投影 · Open Design 由解析结论给出来源', () => {
  function openDesignReader(answer: ProviderCredentialResolution | Error): {
    reader: CredentialStateReader
    resolver: ResolverSpy
    stub: ReturnType<typeof createCredentialsStub>
    refOf: ReturnType<typeof vi.fn>
  } {
    const resolver = resolverSpy(answer)
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPEN_DESIGN_API_KEY', description: DESCRIBED }] })
    const refOf = vi.fn(refMapOf({ 'open-design': 'OPEN_DESIGN_API_KEY' }))
    const reader = createCredentialStateReader({
      resolver: resolver.resolver,
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refOf,
    })
    return { reader, resolver, stub, refOf }
  }

  it('已配置 → amr-profile 来源、空掩码、不可写，且不走宿主引用与 describe', async () => {
    const { reader, resolver, stub, refOf } = openDesignReader({
      state: 'configured',
      ref: null,
      source: 'amr-profile',
    })

    const view = await reader.get('open-design')
    expect(view).toEqual({ configured: true, source: 'amr-profile', masked: null, writable: false })
    expect(Object.keys(view).sort()).toEqual(['configured', 'masked', 'source', 'writable'])
    expect(resolver.resolve).toHaveBeenCalledWith('open-design')
    expect(refOf).not.toHaveBeenCalled()
    expect(stub.describeCalls).toEqual([])
    expect(resolver.withSecret).not.toHaveBeenCalled()
  })

  it('无凭据 → 未配置常量', async () => {
    const { reader } = openDesignReader({ state: 'no-credentials' })

    await expect(reader.get('open-design')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('解析器抛错 → 未配置常量，不冒泡', async () => {
    const { reader } = openDesignReader(new Error('resolver boom'))

    await expect(reader.get('open-design')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })
})

describe('只读投影 · 出口无明文且不触发取值回调', () => {
  it('投影键集合固定、JSON 不含明文，且宿主引用通道从不上解析器取值', async () => {
    const secret = placeholderSecret('HOST_REF')
    const hostStub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', description: DESCRIBED, value: secret }] })
    const resolver = unusedResolver()
    const reader = createCredentialStateReader({
      resolver: resolver.resolver,
      credentials: serviceGetter<CredentialSeam>(hostStub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    const view: CredentialStateView = await reader.get('opencode-go')
    expect(Object.keys(view).sort()).toEqual(['configured', 'masked', 'ref', 'source', 'writable'])
    expect(JSON.stringify(view)).not.toContain(secret)
    expect(hostStub.resolveCalls).toEqual([])
    expect(resolver.resolve).not.toHaveBeenCalled()
    expect(resolver.withSecret).not.toHaveBeenCalled()
  })

  it('逐项检查：宿主已解析的明文值从不出现在投影任何字段里', async () => {
    const secret = placeholderSecret('HOST_REF')
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', value: secret, description: DESCRIBED }] })
    const reader = createCredentialStateReader({
      resolver: unusedResolver().resolver,
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    const view = await reader.get('opencode-go')
    for (const value of Object.values(view)) expect(String(value)).not.toContain(secret)
  })
})

describe('只读投影 · get / peek / refresh 快照语义', () => {
  it('peek 在 refresh 之前是未配置常量；refresh 之后读到本次投影', async () => {
    const { reader } = readerOf({ description: DESCRIBED })

    expect(reader.peek('opencode-go')).toEqual(UNCONFIGURED_CREDENTIAL_STATE)
    await reader.refresh('opencode-go')
    expect(reader.peek('opencode-go')).toEqual({
      configured: true,
      ref: 'HOST_REF',
      source: 'credentials-file',
      masked: 'stub-mask:***',
      writable: true,
    })
  })

  it('get 不写快照：快照只由 refresh 覆盖', async () => {
    const { reader } = readerOf({ description: DESCRIBED })

    await expect(reader.get('opencode-go')).resolves.toMatchObject({ configured: true })
    expect(reader.peek('opencode-go')).toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('refresh 每次现取宿主：描述变化后下一次 refresh 覆盖旧快照', async () => {
    let description: StubCredentialDescription | undefined = {
      configured: true,
      source: 'credentials-file',
      writable: true,
      masked: 'stub-mask:one',
    }
    const seam: CredentialSeam = { describe: async () => description }
    const reader = createCredentialStateReader({
      resolver: unusedResolver().resolver,
      credentials: serviceGetter<CredentialSeam>(seam),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await reader.refresh('opencode-go')
    expect(reader.peek('opencode-go')).toMatchObject({ source: 'credentials-file', masked: 'stub-mask:one' })

    description = { configured: true, source: 'env', writable: false }
    await reader.refresh('opencode-go')
    expect(reader.peek('opencode-go')).toMatchObject({ source: 'env', masked: null, writable: false })
  })

  it('快照按通道隔离：刷新一条通道不影响另一条的未配置态', async () => {
    const { reader } = readerOf({ description: DESCRIBED })

    await reader.refresh('opencode-go')
    expect(reader.peek('openrouter')).toEqual(UNCONFIGURED_CREDENTIAL_STATE)
  })

  it('服务延迟挂载：先未配置，挂载后下一次 get/refresh 即恢复（不缓存负结果）', async () => {
    let service: CredentialSeam | undefined
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', description: DESCRIBED }] })
    const reader = createCredentialStateReader({
      resolver: unusedResolver().resolver,
      credentials: () => service,
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await expect(reader.get('opencode-go')).resolves.toEqual(UNCONFIGURED_CREDENTIAL_STATE)
    await reader.refresh('opencode-go')
    expect(reader.peek('opencode-go')).toEqual(UNCONFIGURED_CREDENTIAL_STATE)

    service = stub
    await expect(reader.get('opencode-go')).resolves.toMatchObject({ configured: true, masked: 'stub-mask:***' })
    await reader.refresh('opencode-go')
    expect(reader.peek('opencode-go')).toMatchObject({ configured: true })
  })
})
