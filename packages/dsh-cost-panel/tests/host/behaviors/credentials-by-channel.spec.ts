/**
 * 凭据解析的按通道面：引用名由注入的 `credentialRefOf(通道)` 决定，各通道只解析自己的引用，
 * 不借用别通道、也不存在固定的别名表；`open-design` 只认本机 AMR 档案，宿主引用对它不生效。
 *
 * @module dsh-cost-panel/tests/host/behaviors/credentials-by-channel
 */
import { describe, expect, it, vi } from 'vitest'
import type { AmrProfile } from '../../../src/host/behaviors/amr-config.ts'
import {
  createCredentialResolver,
  type CredentialResolution,
  type CredentialSeam,
  type ProviderCredentialResolver,
} from '../../../src/host/behaviors/credentials.ts'
import {
  createCredentialsStub,
  placeholderSecret,
  serviceGetter,
  type CredentialFixture,
} from '../../stubs/host-services.ts'

/** 通道 → 引用名映射：未登记的通道读作「无引用」。 */
function refMapOf(entries: Record<string, string>): (channelId: string) => string | null {
  return (channelId) => entries[channelId] ?? null
}

/** AMR 生产档案夹具：控制密钥只用占位值。 */
function amrProfile(): AmrProfile {
  return { apiUrl: 'https://amr.example.test', controlKey: placeholderSecret('AMR_CONTROL_KEY') }
}

async function internalOf(resolver: ProviderCredentialResolver, channelId: string): Promise<CredentialResolution> {
  return resolver.withSecret(channelId, (resolution) => resolution)
}

describe('凭据按通道解析 · 各通道只解析自己的引用', () => {
  it('同厂两条自建通道各取自己的引用与值，不互相串用', async () => {
    const stub = createCredentialsStub({
      fixtures: [{ ref: 'OPENCODE_GO_API_KEY' }, { ref: 'OPENCODE_GO_2_API_KEY' }],
    })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({
        'opencode-go': 'OPENCODE_GO_API_KEY',
        'opencode-go-2': 'OPENCODE_GO_2_API_KEY',
      }),
    })

    await expect(internalOf(resolver, 'opencode-go-2')).resolves.toEqual({
      ref: 'OPENCODE_GO_2_API_KEY',
      value: placeholderSecret('OPENCODE_GO_2_API_KEY'),
      source: 'discovered',
      configured: true,
    })
    await expect(internalOf(resolver, 'opencode-go')).resolves.toEqual({
      ref: 'OPENCODE_GO_API_KEY',
      value: placeholderSecret('OPENCODE_GO_API_KEY'),
      source: 'discovered',
      configured: true,
    })
    expect(stub.resolveCalls).toEqual(['OPENCODE_GO_2_API_KEY', 'OPENCODE_GO_API_KEY'])
  })

  it('引用映射按通道标识取用，未登记在面板里的通道名同样可解析', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'my_gateway_key' }] })
    const refOf = vi.fn(refMapOf({ 'my-gateway': 'my_gateway_key' }))
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refOf,
    })

    await expect(internalOf(resolver, 'my-gateway')).resolves.toEqual({
      ref: 'my_gateway_key',
      value: placeholderSecret('my_gateway_key'),
      source: 'discovered',
      configured: true,
    })
    expect(refOf).toHaveBeenCalledWith('my-gateway')
  })

  it('本通道没有引用 → 不借用别通道的凭据，也不问宿主服务', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPENCODE_GO_API_KEY' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'OPENCODE_GO_API_KEY' }),
    })

    await expect(resolver.resolve('opencode-go-2')).resolves.toEqual({ state: 'no-credentials' })
    expect(stub.resolveCalls).toEqual([])
  })

  it('账号登录类通道没有凭据引用 → 无凭据，且不触达宿主服务', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'ACCOUNT_KEY' }] })
    const refOf = vi.fn(refMapOf({ deepseek: 'ACCOUNT_KEY' }))
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refOf,
    })

    // 引用映射由发现面给出：账号类通道不在映射里，解析链就没有可问的引用名。
    await expect(resolver.resolve('deepseek-account')).resolves.toEqual({ state: 'no-credentials' })
    expect(refOf).toHaveBeenCalledWith('deepseek-account')
    expect(stub.resolveCalls).toEqual([])
  })
})

describe('凭据按通道解析 · Open Design 只认本机 AMR', () => {
  it('open-design 走 AMR：宿主引用名与宿主凭据一律不参与', async () => {
    const profile = amrProfile()
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPEN_DESIGN_API_KEY' }] })
    const refOf = vi.fn(refMapOf({ 'open-design': 'OPEN_DESIGN_API_KEY' }))
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refOf,
      amrProfile,
    })

    await expect(internalOf(resolver, 'open-design')).resolves.toEqual({
      ref: null,
      value: profile.controlKey,
      source: 'amr-profile',
      configured: true,
    })
    expect(refOf).not.toHaveBeenCalled()
    expect(stub.resolveCalls).toEqual([])
  })

  it('AMR 缺失时不回落到宿主同名引用 → 无凭据', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPEN_DESIGN_API_KEY' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'open-design': 'OPEN_DESIGN_API_KEY' }),
      amrProfile: () => null,
    })

    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })
    expect(stub.resolveCalls).toEqual([])
  })

  it.each([['控制密钥为空串'], ['控制密钥为纯空白']])('AMR %s → 无凭据', async (label) => {
    const controlKey = label === '控制密钥为空串' ? '' : '   '
    const resolver = createCredentialResolver({
      amrProfile: () => ({ apiUrl: 'https://amr.example.test', controlKey }),
    })

    await expect(internalOf(resolver, 'open-design')).resolves.toEqual({
      ref: null,
      value: null,
      source: 'none',
      configured: false,
    })
  })

  it('AMR 读取抛错 → 统一无凭据，不冒泡', async () => {
    const resolver = createCredentialResolver({
      amrProfile: () => {
        throw new Error('amr read boom')
      },
    })

    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })
  })

  it.each(['deepseek-official', 'opencode-go', 'openrouter', 'command-code'])(
    '%s：AMR 有控制密钥也不兜底，读取函数零调用',
    async (channelId) => {
      const readAmr = vi.fn(amrProfile)
      const resolver = createCredentialResolver({
        credentials: serviceGetter<CredentialSeam>(createCredentialsStub()),
        credentialRefOf: refMapOf({}),
        amrProfile: readAmr,
      })

      await expect(resolver.resolve(channelId)).resolves.toEqual({ state: 'no-credentials' })
      expect(readAmr).not.toHaveBeenCalled()
    },
  )
})

describe('凭据按通道解析 · 出口无明文', () => {
  const fixtures: readonly CredentialFixture[] = [{ ref: 'OPENCODE_GO_2_API_KEY', source: 'credentials-file' }]

  it('resolve 的键集合固定且不含值；明文只在 withSecret 回调参数内', async () => {
    const secret = placeholderSecret('OPENCODE_GO_2_API_KEY')
    const stub = createCredentialsStub({ fixtures })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go-2': 'OPENCODE_GO_2_API_KEY' }),
    })

    const conclusion = await resolver.resolve('opencode-go-2')
    expect(conclusion).toEqual({ state: 'configured', ref: 'OPENCODE_GO_2_API_KEY', source: 'credentials-file' })
    expect(Object.keys(conclusion).sort()).toEqual(['ref', 'source', 'state'])
    expect(JSON.stringify(conclusion)).not.toContain(secret)
    await expect(resolver.withSecret('opencode-go-2', (resolution) => resolution.value)).resolves.toBe(secret)
  })
})
