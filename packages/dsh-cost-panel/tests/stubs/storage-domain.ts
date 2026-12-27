/**
 * 内存存储领域夹具：按宿主 domain 契约实现 `open(spec)` 缝（存量校验、按名单开、关闭释放名称）、
 * 同步内存读、串行异步写链（持久化成功后才改内存并发 `domain/changed`）、普通写失败与
 * `unknown-state` 注入、操作历史与事件投递；不访问 `~/.dsh`、文件系统或网络。
 *
 * @module dsh-cost-panel/tests/stubs/storage-domain
 */
import type { Domain, DomainChanged, DomainSpec, DomainTableSpec } from '@deepseek-ai/dsh-storage-domain'

/** 宿主 domain 层定义的错误码。 */
export type StorageDomainDomainErrorCode =
  | 'already-open'
  | 'facet-unsupported'
  | 'invalid-record'
  | 'missing-key'
  | 'closed'

/** 宿主后端透传给 domain 层的错误码。 */
export type StorageDomainBackendErrorCode =
  | 'backend-not-found'
  | 'malformed-medium'
  | 'version-mismatch'
  | 'unknown-state'

/** 记录被拒绝时的表与键。 */
export interface StorageDomainRecordLocation {
  readonly table: string
  readonly key: string
}

/**
 * 夹具抛出的错误：与宿主 `DomainError` / `StorageError` 同形的 `name`（按错误码所属层）、
 * `code` 与 `detail`，消费方按 `code` 分支即可。
 */
export class StorageDomainFixtureError extends Error {
  readonly code: StorageDomainDomainErrorCode | StorageDomainBackendErrorCode
  readonly detail: StorageDomainRecordLocation | undefined

  /**
   * @param code - 错误码。
   * @param message - 诊断信息。
   * @param options - 错误层（决定 `name`）、记录位置与 cause。
   */
  constructor(
    code: StorageDomainDomainErrorCode | StorageDomainBackendErrorCode,
    message: string,
    options: {
      layer?: 'domain' | 'backend'
      detail?: StorageDomainRecordLocation
      cause?: unknown
    } = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = (options.layer ?? 'domain') === 'backend' ? 'StorageError' : 'DomainError'
    this.code = code
    this.detail = options.detail
  }
}

/** 夹具记录的操作名；读操作不记录。 */
export type StorageDomainOperationName = 'open' | 'close' | 'put' | 'update' | 'delete' | 'deleteMany'

/** 一条操作历史，供断言写入次数、顺序与失败原因。 */
export interface StorageDomainOperation {
  readonly domain: string
  readonly operation: StorageDomainOperationName
  readonly table: string
  readonly key: string
  readonly result: 'applied' | 'failed' | 'skipped'
  readonly error?: string
}

/** 一条预置在介质里的记录，`value` 原样存放并用 spec 的 schema 在 open 时校验。 */
export interface StorageDomainSeedRecord {
  readonly table: string
  readonly key: string
  readonly value: unknown
}

/** 某个域名在介质里的快照。 */
export interface StorageDomainPersisted {
  readonly version: number
  readonly tables: Record<string, Record<string, unknown>>
}

/** 夹具构造选项。 */
export interface StorageDomainFixtureOptions {
  /** 每次写入持久化成功后或 `emitChange` 直接投递时调用（apply 测试接 `ctx.emit`）。 */
  emit?(change: DomainChanged): void
}

/** 内存存储领域夹具：seam 兼容的 `open(spec)` 与测试控制面。 */
export interface StorageDomainFixture {
  /** 打开一个领域；只支持无 `global` 槽的 spec（本包领域无全局槽）。 */
  open<S extends DomainSpec>(spec: S): Promise<Domain<S>>
  /** 当前已打开且未关闭的域名。 */
  openedNames(): readonly string[]
  /** 预置某个域名的介质记录与版本（构造损坏记录、版本不符等存量场景）。 */
  seed(domain: string, records: readonly StorageDomainSeedRecord[], options?: { version?: number }): void
  /** 某个域名的介质快照。 */
  persisted(domain: string): StorageDomainPersisted | undefined
  /** 已发生的生命周期与写操作，按发生顺序。 */
  history(): readonly StorageDomainOperation[]
  /** 已投递的 `domain/changed` 事件，按投递顺序。 */
  events(): readonly DomainChanged[]
  /** 让接下来的 count 次写以普通后端失败拒绝（内存与事件都不变）。 */
  failWrites(count?: number, error?: Error): void
  /** 让接下来的 count 次写以 `unknown-state` 拒绝并隔离该域。 */
  failWritesUnknownState(count?: number): void
  /** 让接下来的 count 次 open 以期后端错误码失败。 */
  failOpen(code: StorageDomainBackendErrorCode, count?: number): void
  /** 阻断写入持久化并返回释放函数，用于断言持久化完成前内存与事件不变。 */
  holdWrites(): () => void
  /** 不经写入直接投递一条 `domain/changed`（模拟外部变更）。 */
  emitChange(change: DomainChanged): void
  /** 以「域的其他持有者」身份改写已打开域的记录并投递 `domain/changed`：不占本包写链、不记操作历史。 */
  externalPut(domain: string, table: string, key: string, value: unknown): void
}

interface Medium {
  version: number
  tables: Map<string, Map<string, unknown>>
}

function noop(): void {}

function errorCodeOf(error: unknown): string {
  return error instanceof StorageDomainFixtureError
    ? error.code
    : error instanceof Error
      ? error.message
      : String(error)
}

function acceptsVersion(spec: DomainSpec, storedVersion: number): boolean {
  if (storedVersion === spec.version) return true
  return (spec.compatibleVersions ?? []).includes(storedVersion)
}

/** 建一个独立的内存领域夹具；每个测试各建一个，介质互不可见。 */
export function createStorageDomainFixture(options: StorageDomainFixtureOptions = {}): StorageDomainFixture {
  return new MemoryDomainFixture(options)
}

class MemoryDomainFixture implements StorageDomainFixture {
  private readonly mediums = new Map<string, Medium>()
  private readonly reserved = new Set<string>()
  private readonly opened = new Map<string, FixtureDomain>()
  private readonly eventLog: DomainChanged[] = []
  private readonly operationLog: StorageDomainOperation[] = []
  private readonly openFailures: StorageDomainFixtureError[] = []
  private readonly writeFailures: Error[] = []
  private readonly holds: Promise<void>[] = []
  private readonly emit: ((change: DomainChanged) => void) | undefined

  constructor(options: StorageDomainFixtureOptions) {
    this.emit = options.emit
  }

  async open<S extends DomainSpec>(spec: S): Promise<Domain<S>> {
    if (this.reserved.has(spec.name)) {
      const error = this.domainError('already-open', `domain '${spec.name}' is already open`)
      this.recordOperation(spec.name, 'open', '', '', 'failed', error.code)
      throw error
    }
    this.reserved.add(spec.name)
    try {
      const injected = this.openFailures.shift()
      if (injected !== undefined) throw injected
      const stored = this.mediums.get(spec.name)
      if (stored !== undefined && !acceptsVersion(spec, stored.version)) {
        throw this.backendError(
          'version-mismatch',
          `domain '${spec.name}': stored version ${stored.version} does not match spec version ${spec.version}`,
        )
      }
      const declared: Record<string, DomainTableSpec> = spec.tables
      const records = new Map<string, Map<string, unknown>>()
      for (const [tableName, table] of Object.entries(declared)) {
        const parsed = new Map<string, unknown>()
        for (const [key, raw] of stored?.tables.get(tableName) ?? new Map<string, unknown>()) {
          parsed.set(key, this.parseRecord(spec.name, tableName, key, table, raw))
        }
        records.set(tableName, parsed)
      }
      const medium = stored ?? { version: spec.version, tables: new Map<string, Map<string, unknown>>() }
      for (const tableName of Object.keys(declared)) {
        if (!medium.tables.has(tableName)) medium.tables.set(tableName, new Map<string, unknown>())
      }
      this.mediums.set(spec.name, medium)
      const domain = new FixtureDomain(this, spec.name, records)
      this.opened.set(spec.name, domain)
      this.recordOperation(spec.name, 'open', '', '', 'applied')
      return domain as unknown as Domain<S>
    } catch (error) {
      this.reserved.delete(spec.name)
      this.recordOperation(spec.name, 'open', '', '', 'failed', errorCodeOf(error))
      throw error
    }
  }

  openedNames(): readonly string[] {
    return [...this.opened.keys()]
  }

  seed(domain: string, records: readonly StorageDomainSeedRecord[], options: { version?: number } = {}): void {
    const existing = this.mediums.get(domain)
    const medium: Medium = {
      version: options.version ?? existing?.version ?? 1,
      tables: existing?.tables ?? new Map<string, Map<string, unknown>>(),
    }
    for (const record of records) {
      const table = medium.tables.get(record.table) ?? new Map<string, unknown>()
      table.set(record.key, record.value)
      medium.tables.set(record.table, table)
    }
    this.mediums.set(domain, medium)
  }

  persisted(domain: string): StorageDomainPersisted | undefined {
    const medium = this.mediums.get(domain)
    if (medium === undefined) return undefined
    const tables: Record<string, Record<string, unknown>> = {}
    for (const [tableName, records] of medium.tables) tables[tableName] = Object.fromEntries(records)
    return { version: medium.version, tables }
  }

  history(): readonly StorageDomainOperation[] {
    return [...this.operationLog]
  }

  events(): readonly DomainChanged[] {
    return [...this.eventLog]
  }

  failWrites(count = 1, error: Error = new Error('存储后端的写入失败')): void {
    for (let index = 0; index < count; index += 1) this.writeFailures.push(error)
  }

  failWritesUnknownState(count = 1): void {
    for (let index = 0; index < count; index += 1) {
      this.writeFailures.push(
        this.backendError('unknown-state', 'domain write rejected: storage backend reports unknown-state'),
      )
    }
  }

  failOpen(code: StorageDomainBackendErrorCode, count = 1): void {
    for (let index = 0; index < count; index += 1) {
      this.openFailures.push(this.backendError(code, `domain open rejected: storage backend reports ${code}`))
    }
  }

  holdWrites(): () => void {
    let release = (): void => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    this.holds.push(gate)
    return () => {
      release()
      const index = this.holds.indexOf(gate)
      if (index >= 0) this.holds.splice(index, 1)
    }
  }

  emitChange(change: DomainChanged): void {
    this.publish(change)
  }

  externalPut(domain: string, table: string, key: string, value: unknown): void {
    const opened = this.opened.get(domain)
    if (opened === undefined) throw this.domainError('closed', `domain '${domain}' is not open`)
    opened.externalPut(table, key, value)
  }

  /** 内部：投递事件并记录；监听器失败不影响已持久化的写入（与宿主同口径）。 */
  publish(change: DomainChanged): void {
    this.eventLog.push(change)
    if (this.emit === undefined) return
    try {
      this.emit(change)
    } catch {
      // 监听器故障只丢这一次通知，写入结果已提交。
    }
  }

  /** 内部：追加一条操作历史。 */
  recordOperation(
    domain: string,
    operation: StorageDomainOperationName,
    table: string,
    key: string,
    result: StorageDomainOperation['result'],
    error?: string,
  ): void {
    this.operationLog.push({ domain, operation, table, key, result, error })
  }

  /** 内部：域层错误。 */
  domainError(
    code: StorageDomainDomainErrorCode,
    message: string,
    detail?: StorageDomainRecordLocation,
  ): StorageDomainFixtureError {
    return new StorageDomainFixtureError(code, message, detail === undefined ? {} : { detail })
  }

  /** 内部：后端层错误（`name` 为 `StorageError`）。 */
  backendError(code: StorageDomainBackendErrorCode, message: string): StorageDomainFixtureError {
    return new StorageDomainFixtureError(code, message, { layer: 'backend' })
  }

  /** 内部：按 spec 的 schema 校验一条存量记录。 */
  parseRecord(domain: string, table: string, key: string, declaration: DomainTableSpec, raw: unknown): unknown {
    const parsed = declaration.valueSchema.safeParse(raw)
    if (parsed.success) return parsed.data
    throw new StorageDomainFixtureError(
      'invalid-record',
      `domain '${domain}': stored record '${key}' in table '${table}' does not match its schema`,
      { detail: { table, key }, cause: parsed.error },
    )
  }

  /** 内部：外部持有者直接落介质（不消费注入失败、不等放行）。 */
  mediumPut(domain: string, table: string, key: string, value: unknown): void {
    const medium = this.mediums.get(domain)
    if (medium === undefined) throw this.backendError('backend-not-found', `domain '${domain}' has no medium`)
    const records = medium.tables.get(table) ?? new Map<string, unknown>()
    records.set(key, value)
    medium.tables.set(table, records)
  }

  /** 内部：写入介质（先消费注入的失败、再等放行），成功即代表持久化完成。 */
  async saveRecord(domain: string, table: string, key: string, value: unknown): Promise<void> {
    const injected = this.writeFailures.shift()
    if (injected !== undefined) throw injected
    await this.waitForHolds()
    const medium = this.mediums.get(domain)
    if (medium === undefined) throw this.backendError('backend-not-found', `domain '${domain}' has no medium`)
    const records = medium.tables.get(table) ?? new Map<string, unknown>()
    records.set(key, value)
    medium.tables.set(table, records)
  }

  /** 内部：从介质删除记录（与 `saveRecord` 同一失败/放行口径）。 */
  async deleteRecords(domain: string, table: string, keys: readonly string[]): Promise<void> {
    const injected = this.writeFailures.shift()
    if (injected !== undefined) throw injected
    await this.waitForHolds()
    const medium = this.mediums.get(domain)
    if (medium === undefined) throw this.backendError('backend-not-found', `domain '${domain}' has no medium`)
    const records = medium.tables.get(table)
    if (records === undefined) return
    for (const key of keys) records.delete(key)
  }

  private async waitForHolds(): Promise<void> {
    while (this.holds.length > 0) await Promise.all([...this.holds])
  }

  /** 内部：close 收尾完成后释放域名并记录历史。 */
  finishClose(domain: string): void {
    this.opened.delete(domain)
    this.reserved.delete(domain)
    this.recordOperation(domain, 'close', '', '', 'applied')
  }
}

class FixtureDomain {
  private readonly fixture: MemoryDomainFixture
  readonly name: string
  private readonly records = new Map<string, Map<string, unknown>>()
  private readonly tables = new Map<string, FixtureTable>()
  private disposing = false
  private closed = false
  private failure: StorageDomainFixtureError | undefined
  private chain: Promise<void> = Promise.resolve()
  private disposal: Promise<void> | undefined

  constructor(fixture: MemoryDomainFixture, name: string, records: Map<string, Map<string, unknown>>) {
    this.fixture = fixture
    this.name = name
    for (const [tableName, tableRecords] of records) {
      this.records.set(tableName, tableRecords)
      this.tables.set(tableName, new FixtureTable(this, tableName, tableRecords))
    }
  }

  get global(): never {
    throw new Error(`domain '${this.name}' declares no global`)
  }

  table(name: string): FixtureTable {
    const table = this.tables.get(name)
    if (table === undefined) throw new Error(`domain '${this.name}' declares no table '${name}'`)
    return table
  }

  close(): Promise<void> {
    this.disposal ??= this.runClose()
    return this.disposal
  }

  assertReadable(): void {
    if (this.closed) throw this.fixture.domainError('closed', `domain '${this.name}' is closed`)
    if (this.failure !== undefined) throw this.failure
  }

  save(table: string, key: string, value: unknown): Promise<void> {
    return this.fixture.saveRecord(this.name, table, key, value)
  }

  remove(table: string, keys: readonly string[]): Promise<void> {
    return this.fixture.deleteRecords(this.name, table, keys)
  }

  emitPut(table: string, key: string, value: unknown): void {
    this.fixture.publish({ domain: this.name, table, key, operation: 'put', value })
  }

  /** 外部持有者写入：改内存记录、落介质并投递 `domain/changed`（不占本域写链）。 */
  externalPut(table: string, key: string, value: unknown): void {
    this.assertReadable()
    const records = this.records.get(table)
    if (records === undefined) throw new Error(`domain '${this.name}' declares no table '${table}'`)
    this.fixture.mediumPut(this.name, table, key, value)
    records.set(key, value)
    this.emitPut(table, key, value)
  }

  emitDeleted(table: string, key: string): void {
    this.fixture.publish({ domain: this.name, table, key, operation: 'deleted' })
  }

  missingKey(table: string, key: string): StorageDomainFixtureError {
    return this.fixture.domainError(
      'missing-key',
      `domain '${this.name}' table '${table}' has no record '${key}' to update`,
    )
  }

  enqueue<T>(
    operation: StorageDomainOperationName,
    table: string,
    key: string,
    job: () => Promise<T>,
    resultOf?: (value: T) => 'applied' | 'skipped',
  ): Promise<T> {
    if (this.disposing) {
      const error = this.fixture.domainError('closed', `domain '${this.name}' is closed`)
      this.fixture.recordOperation(this.name, operation, table, key, 'failed', error.code)
      return Promise.reject(error)
    }
    const run = async (): Promise<T> => {
      if (this.failure !== undefined) {
        this.fixture.recordOperation(this.name, operation, table, key, 'failed', this.failure.code)
        throw this.failure
      }
      try {
        const value = await job()
        this.fixture.recordOperation(this.name, operation, table, key, resultOf?.(value) ?? 'applied')
        return value
      } catch (error) {
        if (error instanceof StorageDomainFixtureError && error.code === 'unknown-state') this.failure = error
        this.fixture.recordOperation(this.name, operation, table, key, 'failed', errorCodeOf(error))
        throw error
      }
    }
    const result = this.chain.then(run)
    this.chain = result.then(noop, noop)
    return result
  }

  private async runClose(): Promise<void> {
    this.disposing = true
    await this.chain
    this.closed = true
    this.fixture.finishClose(this.name)
  }
}

class FixtureTable {
  private readonly domain: FixtureDomain
  private readonly tableName: string
  private readonly records: Map<string, unknown>

  constructor(domain: FixtureDomain, tableName: string, records: Map<string, unknown>) {
    this.domain = domain
    this.tableName = tableName
    this.records = records
  }

  get(key: string): unknown {
    this.domain.assertReadable()
    return this.records.get(key)
  }

  entries(): IterableIterator<[string, unknown]> {
    this.domain.assertReadable()
    return [...this.records.entries()][Symbol.iterator]()
  }

  keys(): IterableIterator<string> {
    this.domain.assertReadable()
    return [...this.records.keys()][Symbol.iterator]()
  }

  get size(): number {
    this.domain.assertReadable()
    return this.records.size
  }

  put(key: string, value: unknown): Promise<void> {
    return this.domain.enqueue('put', this.tableName, key, async () => {
      await this.domain.save(this.tableName, key, value)
      this.records.set(key, value)
      this.domain.emitPut(this.tableName, key, value)
    })
  }

  delete(key: string): Promise<boolean> {
    return this.domain.enqueue(
      'delete',
      this.tableName,
      key,
      async () => {
        if (!this.records.has(key)) return false
        await this.domain.remove(this.tableName, [key])
        this.records.delete(key)
        this.domain.emitDeleted(this.tableName, key)
        return true
      },
      (deleted) => (deleted ? 'applied' : 'skipped'),
    )
  }

  deleteMany(keys: readonly string[]): Promise<number> {
    return this.domain.enqueue(
      'deleteMany',
      this.tableName,
      [...keys].join(','),
      async () => {
        const present = [...new Set(keys)].filter((key) => this.records.has(key))
        if (present.length === 0) return 0
        await this.domain.remove(this.tableName, present)
        for (const key of present) this.records.delete(key)
        for (const key of present) this.domain.emitDeleted(this.tableName, key)
        return present.length
      },
      (removed) => (removed === 0 ? 'skipped' : 'applied'),
    )
  }

  update(key: string, fn: (current: unknown) => unknown): Promise<unknown> {
    return this.domain.enqueue('update', this.tableName, key, async () => {
      if (!this.records.has(key)) throw this.domain.missingKey(this.tableName, key)
      const next = fn(this.records.get(key))
      await this.domain.save(this.tableName, key, next)
      this.records.set(key, next)
      this.domain.emitPut(this.tableName, key, next)
      return next
    })
  }
}
