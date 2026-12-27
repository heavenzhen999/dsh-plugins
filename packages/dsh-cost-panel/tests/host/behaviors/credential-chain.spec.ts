/**
 * 凭据解析链的端到端语义（解析器级，不经组合根）：引用名 → 宿主凭据服务取值 → 明文只进取数回调；
 * `open-design` 只认本机 AMR 档案，其余通道不读 AMR；任何一环缺失都归一为无凭据且不抛错。
 *
 * @module dsh-cost-panel/tests/host/behaviors/credential-chain
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createCredentialResolver,
  type CredentialResolution,
  type CredentialResolverDeps,
  type CredentialSeam,
  type ProviderCredentialResolver,
} from '../../../src/host/behaviors/credentials.ts'
import {
  absentServiceGetter,
  createCredentialsStub,
  placeholderSecret,
  serviceGetter,
} from '../../stubs/host-services.ts'

/** 通道 → 引用名映射：未登记的通道读作「无引用」。 */
function refMapOf(entries: Record<string, string>): (channelId: string) => string | null {
  return (channelId) => entries[channelId] ?? null
}

async function internalOf(resolver: ProviderCredentialResolver, channelId: string): Promise<CredentialResolution> {
  return resolver.withSecret(channelId, (resolution) => resolution)
}

const NO_CREDENTIAL: CredentialResolution = { ref: null, value: null, source: 'none', configured: false }

describe('凭据链 · 引用解析', () => {
  it('引用名交给宿主凭据服务，来源随引用透传（两条引用两种来源）', async () => {
    const stub = createCredentialsStub({
      fixtures: [
        { ref: 'FIRST_KEY', source: 'credentials-file' },
        { ref: 'SECOND_KEY', source: 'env' },
      ],
    })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'FIRST_KEY', openrouter: 'SECOND_KEY' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({
      state: 'configured',
      ref: 'FIRST_KEY',
      source: 'credentials-file',
    })
    await expect(resolver.resolve('openrouter')).resolves.toEqual({
      state: 'configured',
      ref: 'SECOND_KEY',
      source: 'env',
    })
    expect(stub.resolveCalls).toEqual(['FIRST_KEY', 'SECOND_KEY'])
  })

  it('每条通道每周期只问一次宿主服务', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    await resolver.resolve('opencode-go')
    expect(stub.resolveCalls).toEqual(['HOST_REF'])
  })

  it('宿主没有该引用 → 无凭据（不回落到别通道或面板配置）', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OTHER_CHANNEL_KEY' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'MISSING_REF', openrouter: 'OTHER_CHANNEL_KEY' }),
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(stub.resolveCalls).toEqual(['MISSING_REF'])
  })

  it('非法引用名不问宿主服务 → 无凭据', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: () => 'not-a-valid-ref',
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(stub.resolveCalls).toEqual([])
  })

  it('宿主抛错 → 无凭据，不冒泡、不改走 AMR', async () => {
    const readAmr = vi.fn(() => ({ apiUrl: 'https://amr.example.test', controlKey: placeholderSecret('AMR_KEY') }))
    const stub = createCredentialsStub({ fixtures: [{ ref: 'THROW_REF', throws: ['resolve'] }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'THROW_REF' }),
      amrProfile: readAmr,
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    expect(readAmr).not.toHaveBeenCalled()
  })

  it('依赖面里没有第二级来源：塞进设置读面也不改变结论', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', source: 'credentials-file' }] })
    const deps = {
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      settings: () => ({
        get: () => ({
          providers: { 'opencode-go': { apiKeyEnv: 'PANEL_REF', apiKey: placeholderSecret('PANEL_KEY') } },
        }),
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

describe('凭据链 · Open Design 的 AMR 唯一来源', () => {
  it('命中本地档案 → 来源 amr-profile、引用为空，档案每次解析读一次', async () => {
    const controlKey = placeholderSecret('AMR_CONTROL_KEY')
    const readAmr = vi.fn(() => ({ apiUrl: 'https://amr.example.test', controlKey }))
    const resolver = createCredentialResolver({ amrProfile: readAmr })

    await expect(internalOf(resolver, 'open-design')).resolves.toEqual({
      ref: null,
      value: controlKey,
      source: 'amr-profile',
      configured: true,
    })
    await expect(resolver.resolve('open-design')).resolves.toEqual({
      state: 'configured',
      ref: null,
      source: 'amr-profile',
    })
    expect(readAmr).toHaveBeenCalledTimes(2)
  })

  it('档案缺失 → 无凭据；宿主侧同名引用可解析也不使用', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'OPEN_DESIGN_API_KEY' }] })
    const refOf = vi.fn(refMapOf({ 'open-design': 'OPEN_DESIGN_API_KEY' }))
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refOf,
      amrProfile: () => null,
    })

    await expect(internalOf(resolver, 'open-design')).resolves.toEqual(NO_CREDENTIAL)
    expect(stub.resolveCalls).toEqual([])
    expect(refOf).not.toHaveBeenCalled()
  })

  it('档案读取抛错 → 无凭据，不冒泡', async () => {
    const resolver = createCredentialResolver({
      amrProfile: () => {
        throw new Error('amr boom')
      },
    })

    await expect(internalOf(resolver, 'open-design')).resolves.toEqual(NO_CREDENTIAL)
  })

  it.each(['deepseek-official', 'opencode-go', 'openrouter', 'command-code'])(
    '%s：不读本地档案（零调用），AMR 有值也不兜底',
    async (channelId) => {
      const readAmr = vi.fn(() => ({ apiUrl: 'https://amr.example.test', controlKey: placeholderSecret('AMR_KEY') }))
      const resolver = createCredentialResolver({
        credentials: serviceGetter<CredentialSeam>(createCredentialsStub()),
        credentialRefOf: refMapOf({}),
        amrProfile: readAmr,
      })

      await expect(internalOf(resolver, channelId)).resolves.toEqual(NO_CREDENTIAL)
      expect(readAmr).not.toHaveBeenCalled()
    },
  )
})

describe('凭据链 · 真实 AMR 档案读取（AMR_HOME 指向临时目录）', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'dsh-cost-cred-chain-'))
    vi.stubEnv('AMR_HOME', dir)
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  async function writeAmrConfig(value: unknown): Promise<void> {
    await writeFile(join(dir, 'config.json'), JSON.stringify(value), 'utf8')
  }

  it('prod 档案命中 → 控制密钥经 withSecret 交给取数，结论为 configured/amr-profile', async () => {
    const controlKey = placeholderSecret('AMR_CONTROL_KEY')
    await writeAmrConfig({ profiles: { prod: { apiUrl: 'https://amr.example.test', controlKey } } })
    const resolver = createCredentialResolver({ credentials: absentServiceGetter<CredentialSeam>() })

    await expect(resolver.resolve('open-design')).resolves.toEqual({
      state: 'configured',
      ref: null,
      source: 'amr-profile',
    })
    await expect(resolver.withSecret('open-design', (resolution) => resolution.value)).resolves.toBe(controlKey)
  })

  it('配置文件缺失 → 无凭据（不抛错）', async () => {
    const resolver = createCredentialResolver({})

    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })
  })

  it('控制密钥为空白 → 无凭据', async () => {
    await writeAmrConfig({ profiles: { prod: { apiUrl: 'https://amr.example.test', controlKey: '   ' } } })
    const resolver = createCredentialResolver({})

    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })
  })

  it('档案结构非法（非 JSON / 缺 prod / 原始值）→ 无凭据', async () => {
    const resolver = createCredentialResolver({})

    await writeFile(join(dir, 'config.json'), 'not json', 'utf8')
    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })

    await writeAmrConfig({ profiles: { dev: { apiUrl: 'https://amr.example.test', controlKey: 'x' } } })
    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })

    await writeAmrConfig('plain text')
    await expect(resolver.resolve('open-design')).resolves.toEqual({ state: 'no-credentials' })
  })
})

describe('凭据链 · 无凭据语义', () => {
  it('全缺席（无服务、无引用、无档案）→ 各通道都是 no-credentials，不抛错', async () => {
    const resolver = createCredentialResolver({ amrProfile: () => null })

    for (const channelId of ['deepseek-official', 'opencode-go', 'openrouter', 'command-code', 'open-design']) {
      await expect(resolver.resolve(channelId)).resolves.toEqual({ state: 'no-credentials' })
    }
  })

  it('withSecret 在无凭据时仍执行取数回调，并传入统一的无凭据结论', async () => {
    const resolver = createCredentialResolver({ amrProfile: () => null })
    const consume = vi.fn((resolution: CredentialResolution) => resolution)

    await expect(resolver.withSecret('opencode-go', consume)).resolves.toEqual(NO_CREDENTIAL)
    expect(consume).toHaveBeenCalledTimes(1)
  })

  it('同一通道的 resolve 与 withSecret 结论一致', async () => {
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF', source: 'credentials-file' }] })
    const resolver = createCredentialResolver({
      credentials: serviceGetter<CredentialSeam>(stub),
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
    })

    const conclusion = await resolver.resolve('opencode-go')
    const internal = await internalOf(resolver, 'opencode-go')
    expect(conclusion).toEqual({ state: 'configured', ref: internal.ref, source: internal.source })
    expect(internal.configured).toBe(true)
  })

  it('服务延迟挂载后再次调用即恢复解析（不缓存负结果）', async () => {
    let service: CredentialSeam | undefined
    const stub = createCredentialsStub({ fixtures: [{ ref: 'HOST_REF' }] })
    const resolver = createCredentialResolver({
      credentials: () => service,
      credentialRefOf: refMapOf({ 'opencode-go': 'HOST_REF' }),
      amrProfile: () => null,
    })

    await expect(resolver.resolve('opencode-go')).resolves.toEqual({ state: 'no-credentials' })
    service = stub
    await expect(resolver.resolve('opencode-go')).resolves.toEqual({
      state: 'configured',
      ref: 'HOST_REF',
      source: 'discovered',
    })
  })
})
