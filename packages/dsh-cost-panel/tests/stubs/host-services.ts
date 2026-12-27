/**
 * 宿主服务桩工厂：`ctx.llm` 目录、`ctx.settings.describe` 脱敏投影、`ctx.credentials` 的
 * `resolve`/`describe`。只提供设计里 Service Interface 的最小结构面，供测试装配
 * `HarnessProviderProbeDeps` / `CredentialResolverDeps` 的惰性 getter。
 *
 * 安全约束：凭据桩的明文值只接受可辨识占位值（`placeholderSecret`），空白串仅用于模拟
 * 「空值」，任何形似真实密钥的字符串一律在构造期抛错。
 *
 * @module dsh-cost-panel/tests/stubs/host-services
 */

// 占位凭据

/** 占位凭据前缀：夹具明文一律以此开头，便于断言「出现的不是真实密钥」。 */
export const PLACEHOLDER_SECRET_PREFIX = 'stub-placeholder:'

/** 由引用名生成可辨识的占位明文（同一个 ref 恒得同一值，便于断言）。 */
export function placeholderSecret(ref: string): string {
  return `${PLACEHOLDER_SECRET_PREFIX}${ref}`
}

/** 是否为本模块认可的占位凭据。 */
export function isPlaceholderSecret(value: unknown): boolean {
  return typeof value === 'string' && value.startsWith(PLACEHOLDER_SECRET_PREFIX)
}

/** 凭据值只允许占位值或空白串（空值形态）；其余一律拒绝，避免真实密钥进夹具。 */
function assertCredentialValue(value: unknown, where: string): void {
  if (typeof value !== 'string' || value.trim() === '' || isPlaceholderSecret(value)) return
  throw new TypeError(`${where} 只接受占位凭据（${PLACEHOLDER_SECRET_PREFIX} 前缀），收到非占位明文`)
}

// llm 目录

/** 与设计 `LlmProviderInfoLike` 同构（宿主 `ctx.llm.listProviders()` 的元素面）。 */
export interface LlmProviderInfoLike {
  readonly id: string
  readonly name?: string
}

/** 与设计 `LlmConfigurableProviderLike` 同构（宿主 `ctx.llm.listConfigurableProviders()` 的元素面）。 */
export interface LlmConfigurableProviderLike {
  readonly provider: string
  readonly displayName?: string
  readonly settingsNs: string
  readonly settingsPath: readonly string[]
  readonly declared?: boolean
  readonly defaultBaseURL?: string
  readonly baseURLEnv?: readonly string[]
  readonly nativeAuth?: { readonly env: readonly string[]; readonly oauth: boolean }
  readonly error?: string
}

/** 目录条目的夹具形态：`settingsNs` / `settingsPath` 可省略，由工厂按 provider 生成。 */
export interface LlmConfigurableProviderStub extends Omit<LlmConfigurableProviderLike, 'settingsNs' | 'settingsPath'> {
  readonly settingsNs?: string
  readonly settingsPath?: readonly string[]
}

/** 目录读面缝（`ctx.llm`）。 */
export interface LlmCatalogSeam {
  listProviders?(): readonly LlmProviderInfoLike[]
  listConfigurableProviders?(): readonly LlmConfigurableProviderLike[]
}

export type LlmCatalogMethod = 'listProviders' | 'listConfigurableProviders'

export interface LlmCatalogStubOptions {
  /** provider id 列表或完整条目；缺省为空（模拟目录里没有通道）。 */
  providers?: readonly (string | LlmProviderInfoLike)[]
  /** 可配置目录条目（用于定位设置命名空间与路径）。 */
  configurable?: readonly LlmConfigurableProviderStub[]
  /** 缺失的方法（模拟服务面不完整）。 */
  omit?: readonly LlmCatalogMethod[]
  /** 抛错的方法（模拟宿主目录读取失败）。 */
  throwOn?: readonly LlmCatalogMethod[]
}

export interface LlmCatalogStub extends LlmCatalogSeam {
  readonly calls: { listProviders: number; listConfigurableProviders: number }
}

function toConfigurableEntry(stub: LlmConfigurableProviderStub): LlmConfigurableProviderLike {
  return {
    ...stub,
    settingsNs: stub.settingsNs ?? 'llm-pi-ai',
    settingsPath: stub.settingsPath ?? ['providers', stub.provider],
  }
}

/** 建 llm 目录桩：列表可配置、方法可缺失/抛错，并记录调用次数。 */
export function createLlmCatalogStub(options: LlmCatalogStubOptions = {}): LlmCatalogStub {
  const providers = (options.providers ?? []).map((entry) => (typeof entry === 'string' ? { id: entry } : { ...entry }))
  const configurable = (options.configurable ?? []).map(toConfigurableEntry)
  const calls = { listProviders: 0, listConfigurableProviders: 0 }
  const omitted = options.omit ?? []
  const throwing = options.throwOn ?? []

  const listProviders = (): readonly LlmProviderInfoLike[] => {
    calls.listProviders += 1
    if (throwing.includes('listProviders')) throw new Error('llm.listProviders failed (stub)')
    return providers.map((entry) => ({ ...entry }))
  }

  const listConfigurableProviders = (): readonly LlmConfigurableProviderLike[] => {
    calls.listConfigurableProviders += 1
    if (throwing.includes('listConfigurableProviders')) throw new Error('llm.listConfigurableProviders failed (stub)')
    return configurable.map((entry) => ({ ...entry, settingsPath: [...entry.settingsPath] }))
  }

  return {
    calls,
    ...(omitted.includes('listProviders') ? {} : { listProviders }),
    ...(omitted.includes('listConfigurableProviders') ? {} : { listConfigurableProviders }),
  }
}

// settings.describe 与脱敏投影

/** 与设计 `SettingsDescriptorLike` 同构（`settings.describe` 的返回元素）。 */
export interface SettingsDescriptorLike {
  readonly ns: string
  readonly value?: unknown
  readonly secrets?: readonly { readonly path: readonly string[]; readonly set: boolean }[]
}

/** 命名空间夹具：`secretPaths` 指定脱敏时删除的字段路径。 */
export interface SettingsNamespaceFixture {
  readonly ns: string
  readonly value?: unknown
  /** 敏感字段路径（如 `providers.<id>.apiKey`）：脱敏投影删除该字段并在 `secrets` 里报 `set`。 */
  readonly secretPaths?: readonly (readonly string[])[]
}

export interface SettingsDescribeStubOptions {
  namespaces?: readonly SettingsNamespaceFixture[]
  /** 缺省 `describe` 方法（模拟宿主无该读面）。 */
  omitDescribe?: boolean
  /** `describe` 抛错（`true` 用默认消息，字符串用作消息）。 */
  throwOnDescribe?: boolean | string
}

/** 一次 `describe` 调用记录。 */
export interface SettingsDescribeCall {
  readonly redactSecrets?: boolean
}

/** 设置读面缝（`ctx.settings`）。 */
export interface SettingsDescribeSeam {
  describe?(options?: { readonly redactSecrets?: boolean }): readonly SettingsDescriptorLike[]
}

export interface SettingsDescribeStub extends SettingsDescribeSeam {
  readonly calls: readonly SettingsDescribeCall[]
  /** 每次 `describe` 传入的 `redactSecrets`（未传为 `undefined`）。 */
  readonly redactSecretsRequests: readonly (boolean | undefined)[]
}

function cloneValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneValue)
  if (value !== null && typeof value === 'object') {
    const source = value as Record<string, unknown>
    const copy: Record<string, unknown> = {}
    for (const [key, inner] of Object.entries(source)) copy[key] = cloneValue(inner)
    return copy
  }
  return value
}

function readPath(value: unknown, path: readonly string[]): unknown {
  let cursor: unknown = value
  for (const key of path) {
    if (cursor === null || typeof cursor !== 'object' || Array.isArray(cursor)) return undefined
    cursor = (cursor as Record<string, unknown>)[key]
  }
  return cursor
}

function deletePath(value: unknown, path: readonly string[]): void {
  if (path.length === 0) return
  const parent = readPath(value, path.slice(0, -1))
  if (parent === null || typeof parent !== 'object' || Array.isArray(parent)) return
  delete (parent as Record<string, unknown>)[path[path.length - 1] as string]
}

function secretsOf(fixture: SettingsNamespaceFixture): readonly { path: readonly string[]; set: boolean }[] {
  return (fixture.secretPaths ?? []).map((path) => {
    const raw = readPath(fixture.value, path)
    return { path: [...path], set: raw !== undefined && raw !== null && raw !== '' }
  })
}

/** 脱敏投影助手：返回副本，删除 `secretPaths` 字段并附 `secrets` 清单（`set` 按原值是否已设置）。 */
export function projectRedactedDescriptor(fixture: SettingsNamespaceFixture): SettingsDescriptorLike {
  const value = cloneValue(fixture.value)
  for (const path of fixture.secretPaths ?? []) deletePath(value, path)
  const secrets = secretsOf(fixture)
  return {
    ns: fixture.ns,
    ...(value === undefined ? {} : { value }),
    ...(secrets.length === 0 ? {} : { secrets }),
  }
}

function describeErrorOf(option: boolean | string | undefined): string | null {
  if (option === true) return 'settings.describe failed (stub)'
  if (typeof option === 'string' && option !== '') return option
  return null
}

/**
 * 建 settings 读面桩：任何调用都只返回脱敏投影（无原值回退通道），并记录每次请求参数。
 */
export function createSettingsDescribeStub(options: SettingsDescribeStubOptions = {}): SettingsDescribeStub {
  const namespaces = options.namespaces ?? []
  const calls: SettingsDescribeCall[] = []

  const describe = (request?: { readonly redactSecrets?: boolean }): readonly SettingsDescriptorLike[] => {
    calls.push(request === undefined ? {} : { redactSecrets: request.redactSecrets })
    const message = describeErrorOf(options.throwOnDescribe)
    if (message !== null) throw new Error(message)
    return namespaces.map((fixture) => projectRedactedDescriptor(fixture))
  }

  return {
    get calls() {
      return calls
    },
    get redactSecretsRequests() {
      return calls.map((call) => call.redactSecrets)
    },
    ...(options.omitDescribe === true ? {} : { describe }),
  }
}

// credentials

/** 与设计 `ResolvedCredentialLike` 同构（`credentials.resolve` 的返回值）。 */
export interface ResolvedCredentialLike {
  readonly value?: string
  readonly source?: string
}

/** 与设计 `CredentialDescription` 同构（`credentials.describe` 的返回值）。 */
export interface CredentialDescription {
  readonly configured: boolean
  readonly source?: string
  readonly writable?: boolean
  readonly masked?: string
}

/** 凭据服务缝（`ctx.credentials`）。 */
export interface CredentialSeam {
  resolve?(ref: unknown): ResolvedCredentialLike | undefined | Promise<ResolvedCredentialLike | undefined>
  describe?(ref: unknown): CredentialDescription | undefined | Promise<CredentialDescription | undefined>
}

export type CredentialMethod = 'resolve' | 'describe'

/**
 * 单个引用名的夹具。
 * - `value` 缺省 = `placeholderSecret(ref)`；`null` = resolve 返回不带值的对象（已解析但无值）；
 *   空白串 = 空值；其它字符串必须是占位值。
 * - `description` 缺省按 resolve 结果给出一致默认；`false` = describe 返回 `undefined`（未配置形态）。
 */
export interface CredentialFixture {
  readonly ref: string
  readonly value?: string | null
  readonly source?: string
  readonly description?: CredentialDescription | false
  /** 按方法模拟宿主抛错。 */
  readonly throws?: readonly CredentialMethod[]
}

export interface CredentialsStubOptions {
  fixtures?: readonly CredentialFixture[]
  /** 缺失的方法（模拟服务面不完整）。 */
  omit?: readonly CredentialMethod[]
}

export interface CredentialsStub extends CredentialSeam {
  readonly resolveCalls: readonly unknown[]
  readonly describeCalls: readonly unknown[]
}

function throwIfStubbed(throws: readonly CredentialMethod[] | undefined, method: CredentialMethod, ref: string): void {
  if (throws?.includes(method) === true) throw new Error(`credentials.${method} failed (stub: ${ref})`)
}

function configuredOf(fixture: CredentialFixture): boolean {
  const value = fixture.value === null ? '' : (fixture.value ?? placeholderSecret(fixture.ref))
  return value.trim() !== ''
}

/** 建凭据服务桩：`resolve` 的值与来源、`describe` 的四项、缺失/抛错均可配置，并记录 ref。 */
export function createCredentialsStub(options: CredentialsStubOptions = {}): CredentialsStub {
  const fixtures = options.fixtures ?? []
  for (const fixture of fixtures) assertCredentialValue(fixture.value, `credentials[${fixture.ref}].value`)
  const byRef = new Map<string, CredentialFixture>()
  for (const fixture of fixtures) byRef.set(fixture.ref, fixture)

  const resolveCalls: unknown[] = []
  const describeCalls: unknown[] = []
  const omitted = options.omit ?? []

  const resolve = async (ref: unknown): Promise<ResolvedCredentialLike | undefined> => {
    resolveCalls.push(ref)
    const fixture = typeof ref === 'string' ? byRef.get(ref) : undefined
    if (fixture === undefined) return undefined
    throwIfStubbed(fixture.throws, 'resolve', fixture.ref)
    if (fixture.value === null) return fixture.source === undefined ? {} : { source: fixture.source }
    const value = fixture.value ?? placeholderSecret(fixture.ref)
    return fixture.source === undefined ? { value } : { value, source: fixture.source }
  }

  const describe = async (ref: unknown): Promise<CredentialDescription | undefined> => {
    describeCalls.push(ref)
    const fixture = typeof ref === 'string' ? byRef.get(ref) : undefined
    if (fixture === undefined) return undefined
    throwIfStubbed(fixture.throws, 'describe', fixture.ref)
    if (fixture.description === false) return undefined
    if (fixture.description !== undefined) return { ...fixture.description }
    return {
      configured: configuredOf(fixture),
      ...(fixture.source === undefined ? {} : { source: fixture.source }),
    }
  }

  return {
    resolveCalls,
    describeCalls,
    ...(omitted.includes('resolve') ? {} : { resolve }),
    ...(omitted.includes('describe') ? {} : { describe }),
  }
}

// 惰性服务 getter（装配 `HarnessProviderProbeDeps` / `CredentialResolverDeps`）

/** 可得服务的 getter：每次读取返回同一个桩。 */
export function serviceGetter<T>(service: T | undefined): () => T | undefined {
  return () => service
}

/** 服务缺席的 getter（返回 `undefined`）。 */
export function absentServiceGetter<T>(): () => T | undefined {
  return () => undefined
}

/** 读取即抛错的 getter（模拟 `ctx.get(...)` 抛错）。 */
export function throwingServiceGetter<T>(message = 'host service getter failed (stub)'): () => T | undefined {
  return () => {
    throw new Error(message)
  }
}
