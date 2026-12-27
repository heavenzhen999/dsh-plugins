/**
 * `host/behaviors/last-opened-store.ts` 的契约：`open_in_editor` 领域身份与单表单键声明、
 * 记录校验，以及服务的惰性打开、读写、失败降级、幂等关闭与重开读取；夹具全为内存实现。
 *
 * @module dsh-open-in-editor/tests/host/behaviors/last-opened-store
 */
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import {
  LAST_OPENED_DOMAIN_NAME,
  LAST_OPENED_DOMAIN_VERSION,
  LAST_OPENED_STATE_KEY,
  LAST_OPENED_STATE_TABLE,
  lastOpenedDomainSpec,
  lastOpenedRecordSchema,
  makeLastOpenedStore,
  parseLastOpenedRecord,
  type LastOpenedRecord,
  type StorageDomainFacility,
} from '../../../src/host/behaviors/last-opened-store.ts'

const consoleErrorSpy = vi.spyOn(console, 'error')

afterEach(() => {
  expect(consoleErrorSpy).not.toHaveBeenCalled()
  consoleErrorSpy.mockClear()
})

afterAll(() => {
  consoleErrorSpy.mockRestore()
})

interface FixtureControl {
  readonly facility: StorageDomainFacility
  openCalls(): number
  closeCalls(): number
  activeHandles(): number
  failOpen(count?: number): void
  failGet(count?: number): void
  failPut(count?: number): void
  failClose(count?: number): void
  holdOpen(): () => void
  record(): unknown
}

/**
 * 内存领域设施：open 时按 spec schema 校验存量记录，handle 的 get 同步读、put 按调用顺序排队写，
 * close 后句柄操作抛错；持久记录跨打开/关闭保留。
 */
function createFixture(): FixtureControl {
  const persistedTables = new Map<string, Map<string, unknown>>()
  let openCalls = 0
  let closeCalls = 0
  let activeHandles = 0
  let pendingOpenFailures = 0
  let pendingGetFailures = 0
  let pendingPutFailures = 0
  let pendingCloseFailures = 0
  let openGate: { promise: Promise<void>; release(): void } | undefined

  const facility: StorageDomainFacility = {
    async open(spec) {
      openCalls += 1
      if (pendingOpenFailures > 0) {
        pendingOpenFailures -= 1
        throw new Error('open failed')
      }
      if (openGate !== undefined) await openGate.promise
      if (pendingOpenFailures > 0) {
        pendingOpenFailures -= 1
        throw new Error('open failed')
      }
      const tables = new Map<string, Map<string, unknown>>()
      for (const [tableName, tableSpec] of Object.entries(spec.tables)) {
        let stored = persistedTables.get(tableName)
        if (stored === undefined) {
          stored = new Map<string, unknown>()
          persistedTables.set(tableName, stored)
        }
        for (const value of stored.values()) tableSpec.valueSchema.parse(value)
        tables.set(tableName, stored)
      }
      let closed = false
      activeHandles += 1
      const handle = {
        name: spec.name,
        table(name: string) {
          if (closed) throw new Error('domain closed')
          const table = tables.get(name)
          if (table === undefined) throw new Error(`unknown table ${name}`)
          return {
            get(key: string) {
              if (closed) throw new Error('domain closed')
              if (pendingGetFailures > 0) {
                pendingGetFailures -= 1
                throw new Error('get failed')
              }
              return table.get(key)
            },
            async put(key: string, value: unknown) {
              if (closed) throw new Error('domain closed')
              if (pendingPutFailures > 0) {
                pendingPutFailures -= 1
                throw new Error('put failed')
              }
              await Promise.resolve()
              if (closed) throw new Error('domain closed')
              table.set(key, value)
            },
          }
        },
        async close() {
          if (closed) return
          if (pendingCloseFailures > 0) {
            pendingCloseFailures -= 1
            closed = true
            activeHandles -= 1
            closeCalls += 1
            throw new Error('close failed')
          }
          closed = true
          activeHandles -= 1
          closeCalls += 1
        },
      }
      return handle as unknown as Awaited<ReturnType<StorageDomainFacility['open']>>
    },
  }

  return {
    facility,
    openCalls: () => openCalls,
    closeCalls: () => closeCalls,
    activeHandles: () => activeHandles,
    failOpen(count = 1) {
      pendingOpenFailures += count
    },
    failGet(count = 1) {
      pendingGetFailures += count
    },
    failPut(count = 1) {
      pendingPutFailures += count
    },
    failClose(count = 1) {
      pendingCloseFailures += count
    },
    holdOpen() {
      let release!: () => void
      const promise = new Promise<void>((resolve) => {
        release = resolve
      })
      openGate = { promise, release }
      return () => {
        openGate = undefined
        release()
      }
    },
    record() {
      return persistedTables.get(LAST_OPENED_STATE_TABLE)?.get(LAST_OPENED_STATE_KEY)
    },
  }
}

function makeHarness(options: { serve?: boolean } = {}) {
  const fixture = createFixture()
  let served: StorageDomainFacility | undefined = options.serve === false ? undefined : fixture.facility
  const store = makeLastOpenedStore({ storageDomain: () => served })
  return {
    fixture,
    store,
    serve() {
      served = fixture.facility
    },
    unserve() {
      served = undefined
    },
  }
}

describe('领域声明与记录校验', () => {
  it('域名 open_in_editor 符合宿主命名约束，版本 1，只有 state 表', () => {
    expect(LAST_OPENED_DOMAIN_NAME).toBe('open_in_editor')
    expect(/^[a-z][a-z0-9_]*$/.test(LAST_OPENED_DOMAIN_NAME)).toBe(true)
    expect(LAST_OPENED_DOMAIN_VERSION).toBe(1)
    expect(LAST_OPENED_STATE_TABLE).toBe('state')
    expect(LAST_OPENED_STATE_KEY).toBe('current')
    expect(lastOpenedDomainSpec.name).toBe(LAST_OPENED_DOMAIN_NAME)
    expect(lastOpenedDomainSpec.version).toBe(LAST_OPENED_DOMAIN_VERSION)
    expect(Object.keys(lastOpenedDomainSpec.tables)).toEqual([LAST_OPENED_STATE_TABLE])
  })

  it('记录只接受非空字符串 lastEditorId', () => {
    const valid: LastOpenedRecord = parseLastOpenedRecord({ lastEditorId: 'vscode' })
    expect(valid).toEqual({ lastEditorId: 'vscode' })
    expect(lastOpenedRecordSchema.parse({ lastEditorId: 'zed' })).toEqual({ lastEditorId: 'zed' })
    for (const invalid of [{ lastEditorId: '' }, { lastEditorId: 1 }, { lastEditorId: null }, {}, null]) {
      expect(() => parseLastOpenedRecord(invalid)).toThrow()
      expect(() => lastOpenedRecordSchema.parse(invalid)).toThrow()
    }
  })

  it('表值 schema 就是记录校验 schema', () => {
    const parsed = lastOpenedDomainSpec.tables[LAST_OPENED_STATE_TABLE]?.valueSchema.parse({
      lastEditorId: 'cursor',
    })
    expect(parsed).toEqual({ lastEditorId: 'cursor' })
    expect(() =>
      lastOpenedDomainSpec.tables[LAST_OPENED_STATE_TABLE]?.valueSchema.parse({ lastEditorId: '' }),
    ).toThrow()
  })
})

describe('服务可用时的读写', () => {
  it('无记录读取返回 null，惰性打开一次', async () => {
    const { store, fixture } = makeHarness()
    expect(fixture.openCalls()).toBe(0)
    await expect(store.read()).resolves.toBeNull()
    expect(fixture.openCalls()).toBe(1)
    expect(fixture.activeHandles()).toBe(1)
    await store.close()
  })

  it('首次写入后可读回同一标识，覆盖写以最后一次为准', async () => {
    const { store, fixture } = makeHarness()
    await expect(store.write('vscode')).resolves.toBe(true)
    await expect(store.read()).resolves.toBe('vscode')
    expect(fixture.record()).toEqual({ lastEditorId: 'vscode' })

    await expect(store.write('cursor')).resolves.toBe(true)
    await expect(store.read()).resolves.toBe('cursor')
    expect(fixture.record()).toEqual({ lastEditorId: 'cursor' })
    expect(fixture.openCalls()).toBe(1)
    await store.close()
  })

  it('空字符串写入返回 false 且不打开领域', async () => {
    const { store, fixture } = makeHarness()
    await expect(store.write('')).resolves.toBe(false)
    expect(fixture.openCalls()).toBe(0)
    expect(fixture.activeHandles()).toBe(0)
    await expect(store.write('vscode')).resolves.toBe(true)
  })

  it('并发读写共享一次打开，并发写最后写入者生效', async () => {
    const { store, fixture } = makeHarness()
    const release = fixture.holdOpen()
    const firstRead = store.read()
    const firstWrite = store.write('vscode')
    const secondWrite = store.write('zed')
    expect(fixture.openCalls()).toBe(1)
    release()
    await expect(Promise.all([firstRead, firstWrite, secondWrite])).resolves.toEqual([null, true, true])
    expect(fixture.openCalls()).toBe(1)
    await expect(store.read()).resolves.toBe('zed')
    await store.close()
  })
})

describe('服务缺席与失败降级', () => {
  it('服务缺席时读返回 null、写返回 false，后续提供服务可重试', async () => {
    const { store, fixture, serve } = makeHarness({ serve: false })
    await expect(store.read()).resolves.toBeNull()
    await expect(store.write('vscode')).resolves.toBe(false)
    expect(fixture.openCalls()).toBe(0)

    serve()
    await expect(store.write('vscode')).resolves.toBe(true)
    await expect(store.read()).resolves.toBe('vscode')
    await store.close()
  })

  it('取服务本身抛错时降级而不抛出', async () => {
    const store = makeLastOpenedStore({
      storageDomain() {
        throw new Error('service lookup failed')
      },
    })
    await expect(store.read()).resolves.toBeNull()
    await expect(store.write('vscode')).resolves.toBe(false)
    await store.close()
  })

  it('打开失败降级为 null/false，且不缓存永久失败，后续调用可重试', async () => {
    const { store, fixture } = makeHarness()
    fixture.failOpen(2)
    await expect(store.read()).resolves.toBeNull()
    await expect(store.write('vscode')).resolves.toBe(false)
    expect(fixture.openCalls()).toBe(2)

    await expect(store.write('vscode')).resolves.toBe(true)
    expect(fixture.openCalls()).toBe(3)
    await expect(store.read()).resolves.toBe('vscode')
    await store.close()
  })

  it('读取失败降级为 null，后续读取可重试', async () => {
    const { store, fixture } = makeHarness()
    await store.write('vscode')
    fixture.failGet(1)
    await expect(store.read()).resolves.toBeNull()
    await expect(store.read()).resolves.toBe('vscode')
    await store.close()
  })

  it('写入失败返回 false 并保留旧记录，后续写入可重试', async () => {
    const { store, fixture } = makeHarness()
    await store.write('vscode')
    fixture.failPut(1)
    await expect(store.write('zed')).resolves.toBe(false)
    await expect(store.read()).resolves.toBe('vscode')

    await expect(store.write('zed')).resolves.toBe(true)
    await expect(store.read()).resolves.toBe('zed')
    await store.close()
  })

  it('关闭句柄抛错时 close 不向调用方抛出', async () => {
    const { store, fixture } = makeHarness()
    await store.write('vscode')
    fixture.failClose(1)
    await expect(store.close()).resolves.toBeUndefined()
    expect(fixture.closeCalls()).toBe(1)
  })
})

describe('关闭与重开生命周期', () => {
  it('未打开时 close 幂等且不抛错', async () => {
    const { store, fixture } = makeHarness()
    await expect(store.close()).resolves.toBeUndefined()
    await expect(store.close()).resolves.toBeUndefined()
    expect(fixture.closeCalls()).toBe(0)
    expect(fixture.activeHandles()).toBe(0)
  })

  it('close 幂等释放句柄并清空状态，重开可读回持久记录', async () => {
    const { store, fixture } = makeHarness()
    await store.write('vscode')
    expect(fixture.activeHandles()).toBe(1)

    await store.close()
    await store.close()
    expect(fixture.closeCalls()).toBe(1)
    expect(fixture.activeHandles()).toBe(0)

    await expect(store.read()).resolves.toBe('vscode')
    expect(fixture.openCalls()).toBe(2)
    expect(fixture.activeHandles()).toBe(1)

    await expect(store.write('zed')).resolves.toBe(true)
    await expect(store.read()).resolves.toBe('zed')
    await store.close()
    expect(fixture.activeHandles()).toBe(0)
  })

  it('close 等待未决打开完成后关闭句柄并释放', async () => {
    const { store, fixture } = makeHarness()
    const release = fixture.holdOpen()
    const pendingRead = store.read()
    const closing = store.close()
    expect(fixture.closeCalls()).toBe(0)
    release()
    await closing
    await pendingRead
    expect(fixture.closeCalls()).toBe(1)
    expect(fixture.activeHandles()).toBe(0)

    await expect(store.read()).resolves.toBeNull()
    expect(fixture.openCalls()).toBe(2)
    await store.close()
  })
})
