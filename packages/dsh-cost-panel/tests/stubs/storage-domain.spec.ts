/**
 * 存储领域内存夹具的可观察行为：open 存量校验与单开、同步读异步写链、失败注入、
 * 关闭语义、操作历史与 `domain/changed` 投递。
 *
 * @module dsh-cost-panel/tests/stubs/storage-domain
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import type { DomainChanged, DomainSpec, DomainTableSpec } from '@deepseek-ai/dsh-storage-domain'
import { createStorageDomainFixture } from './storage-domain.ts'

interface FixtureState {
  configProviders?: { id: string }[]
  route?: { entries: { id: string; instanceId: string }[] }
}

const stateSchema = z.object({
  configProviders: z.array(z.object({ id: z.string() })).optional(),
  route: z.object({ entries: z.array(z.object({ id: z.string(), instanceId: z.string() })) }).optional(),
}) as z.ZodType<FixtureState>

function tableSpec<K extends string, V>(valueSchema: z.ZodType<V>): DomainTableSpec<K, V> {
  return { valueSchema }
}

const KEY = 'current' as const

const testSpec = {
  name: 'cost_panel_fixture',
  version: 1,
  tables: { state: tableSpec<typeof KEY, FixtureState>(stateSchema) },
} satisfies DomainSpec

const otherSpec = {
  name: 'cost_panel_fixture_other',
  version: 1,
  tables: { state: tableSpec<typeof KEY, FixtureState>(stateSchema) },
} satisfies DomainSpec

describe('open：存量校验与单开', () => {
  it('空介质打开后表为空，get 返回 undefined', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    expect(table.get(KEY)).toBeUndefined()
    expect(table.size).toBe(0)
    expect([...table.entries()]).toEqual([])
  })

  it('同名域已打开时再次 open 报 already-open', async () => {
    const fixture = createStorageDomainFixture()
    await fixture.open(testSpec)
    await expect(fixture.open(testSpec)).rejects.toMatchObject({ code: 'already-open', name: 'DomainError' })
  })

  it('存量记录不符合 schema 时 open 报 invalid-record 并带表与键', async () => {
    const fixture = createStorageDomainFixture()
    fixture.seed(testSpec.name, [{ table: 'state', key: KEY, value: { configProviders: [{ id: 42 }] } }])
    await expect(fixture.open(testSpec)).rejects.toMatchObject({
      code: 'invalid-record',
      name: 'DomainError',
      detail: { table: 'state', key: KEY },
    })
    expect(fixture.openedNames()).toEqual([])
  })

  it('存量版本与 spec 不符时 open 报 version-mismatch', async () => {
    const fixture = createStorageDomainFixture()
    fixture.seed(testSpec.name, [], { version: 0 })
    await expect(fixture.open(testSpec)).rejects.toMatchObject({ code: 'version-mismatch', name: 'StorageError' })
    expect(fixture.openedNames()).toEqual([])
  })

  it('close 后同名域可重新打开并读回已持久化记录', async () => {
    const fixture = createStorageDomainFixture()
    const first = await fixture.open(testSpec)
    await first.table('state').put(KEY, { configProviders: [{ id: 'a' }] })
    await first.close()
    expect(fixture.openedNames()).toEqual([])
    const second = await fixture.open(testSpec)
    expect(second.table('state').get(KEY)).toEqual({ configProviders: [{ id: 'a' }] })
  })

  it('注入 open 失败后域名释放，下一次 open 成功', async () => {
    const fixture = createStorageDomainFixture()
    fixture.failOpen('version-mismatch')
    await expect(fixture.open(testSpec)).rejects.toMatchObject({ code: 'version-mismatch' })
    const domain = await fixture.open(testSpec)
    expect(domain.table('state').size).toBe(0)
  })

  it('两个域名各自独立打开，介质互不可见', async () => {
    const fixture = createStorageDomainFixture()
    const first = await fixture.open(testSpec)
    const second = await fixture.open(otherSpec)
    await first.table('state').put(KEY, { configProviders: [{ id: 'a' }] })
    expect(second.table('state').get(KEY)).toBeUndefined()
    expect([...fixture.openedNames()].sort()).toEqual([otherSpec.name, testSpec.name].sort())
  })
})

describe('写链：持久化优先、串行、事件', () => {
  it('put 在持久化完成前不改内存也不发事件，完成后内存可见并发一条 put 事件', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    const release = fixture.holdWrites()
    const pending = table.put(KEY, { configProviders: [{ id: 'a' }] })
    await Promise.resolve()
    expect(table.get(KEY)).toBeUndefined()
    expect(fixture.events()).toEqual([])
    release()
    await pending
    expect(table.get(KEY)).toEqual({ configProviders: [{ id: 'a' }] })
    expect(fixture.events()).toEqual([
      { domain: testSpec.name, table: 'state', key: KEY, operation: 'put', value: { configProviders: [{ id: 'a' }] } },
    ])
    expect(fixture.persisted(testSpec.name)).toEqual({
      version: 1,
      tables: { state: { current: { configProviders: [{ id: 'a' }] } } },
    })
  })

  it('连续两次 update 按写链顺序读到前一次结果', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    await table.put(KEY, { configProviders: [] })
    const first = table.update(KEY, (current) => ({
      ...current,
      configProviders: [...(current.configProviders ?? []), { id: 'a' }],
    }))
    const second = table.update(KEY, (current) => ({
      ...current,
      configProviders: [...(current.configProviders ?? []), { id: 'b' }],
    }))
    await Promise.all([first, second])
    expect(table.get(KEY)).toEqual({ configProviders: [{ id: 'a' }, { id: 'b' }] })
    expect(fixture.events().filter((event) => event.operation === 'put')).toHaveLength(3)
  })

  it('update 缺失键报 missing-key', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    await expect(domain.table('state').update(KEY, (current) => current)).rejects.toMatchObject({
      code: 'missing-key',
      name: 'DomainError',
    })
  })

  it('delete 命中返回 true 并发 deleted 事件，缺失返回 false 不发事件', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    await table.put(KEY, { configProviders: [] })
    expect(await table.delete(KEY)).toBe(true)
    expect(await table.delete(KEY)).toBe(false)
    expect(table.get(KEY)).toBeUndefined()
    expect(fixture.events().filter((event) => event.operation === 'deleted')).toEqual([
      { domain: testSpec.name, table: 'state', key: KEY, operation: 'deleted' },
    ])
    expect(fixture.history().at(-1)).toMatchObject({ operation: 'delete', result: 'skipped' })
  })
})

describe('失败注入与 unknown-state 隔离', () => {
  it('普通写失败：reject、内存保持写入前值、不发事件', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    await table.put(KEY, { configProviders: [{ id: 'a' }] })
    fixture.failWrites()
    await expect(table.put(KEY, { configProviders: [{ id: 'b' }] })).rejects.toThrow()
    expect(table.get(KEY)).toEqual({ configProviders: [{ id: 'a' }] })
    expect(fixture.events()).toHaveLength(1)
    expect(fixture.persisted(testSpec.name)?.tables.state).toEqual({ current: { configProviders: [{ id: 'a' }] } })
    expect(fixture.history().at(-1)).toMatchObject({ operation: 'put', result: 'failed' })
  })

  it('注入的写失败次数用尽后写入恢复', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    fixture.failWrites(2)
    await expect(table.put(KEY, { configProviders: [] })).rejects.toThrow()
    await expect(table.put(KEY, { configProviders: [] })).rejects.toThrow()
    await table.put(KEY, { configProviders: [] })
    expect(table.get(KEY)).toEqual({ configProviders: [] })
  })

  it('unknown-state 隔离：写拒绝后读与后续写都拒绝，close 后重开读回旧值', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    await table.put(KEY, { configProviders: [{ id: 'a' }] })
    fixture.failWritesUnknownState()
    await expect(table.put(KEY, { configProviders: [{ id: 'b' }] })).rejects.toMatchObject({
      code: 'unknown-state',
      name: 'StorageError',
    })
    expect(() => table.get(KEY)).toThrowError(/unknown-state/)
    await expect(table.put(KEY, { configProviders: [{ id: 'b' }] })).rejects.toMatchObject({ code: 'unknown-state' })
    await domain.close()
    const reopened = await fixture.open(testSpec)
    expect(reopened.table('state').get(KEY)).toEqual({ configProviders: [{ id: 'a' }] })
  })

  it('事件监听器抛错不影响已持久化写入', async () => {
    const fixture = createStorageDomainFixture({
      emit: () => {
        throw new Error('监听器故障')
      },
    })
    const domain = await fixture.open(testSpec)
    await expect(domain.table('state').put(KEY, { configProviders: [] })).resolves.toBeUndefined()
    expect(domain.table('state').get(KEY)).toEqual({ configProviders: [] })
    expect(fixture.events()).toHaveLength(1)
  })
})

describe('关闭语义', () => {
  it('close 后读抛 closed、写拒绝 closed', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    await table.put(KEY, { configProviders: [] })
    await domain.close()
    expect(() => table.get(KEY)).toThrowError(/closed/)
    expect(() => [...table.entries()]).toThrowError(/closed/)
    await expect(table.put(KEY, { configProviders: [] })).rejects.toMatchObject({ code: 'closed', name: 'DomainError' })
    await expect(table.update(KEY, (current) => current)).rejects.toMatchObject({ code: 'closed' })
    await expect(table.delete(KEY)).rejects.toMatchObject({ code: 'closed' })
  })

  it('close 等待在途写入落定后才释放域名', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    const release = fixture.holdWrites()
    const pending = table.put(KEY, { configProviders: [] })
    const closing = domain.close()
    await Promise.resolve()
    await expect(fixture.open(testSpec)).rejects.toMatchObject({ code: 'already-open' })
    release()
    await pending
    await closing
    expect(fixture.openedNames()).toEqual([])
  })

  it('close 幂等：重复调用共享同一次收尾并只记一条 close 历史', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    await Promise.all([domain.close(), domain.close()])
    expect(fixture.openedNames()).toEqual([])
    expect(fixture.history().filter((entry) => entry.operation === 'close')).toHaveLength(1)
  })
})

describe('操作历史与事件分发', () => {
  it('历史按序记录 open、put、update、delete 及其结果', async () => {
    const fixture = createStorageDomainFixture()
    const domain = await fixture.open(testSpec)
    const table = domain.table('state')
    await table.put(KEY, { configProviders: [] })
    await table.update(KEY, (current) => ({ ...current, route: { entries: [] } }))
    await table.delete(KEY)
    await table.delete(KEY)
    expect(fixture.history().map((entry) => `${entry.operation}:${entry.result}`)).toEqual([
      'open:applied',
      'put:applied',
      'update:applied',
      'delete:applied',
      'delete:skipped',
    ])
  })

  it('emit 回调逐条收到事件，emitChange 可绕过写入直接投递', async () => {
    const received: DomainChanged[] = []
    const fixture = createStorageDomainFixture({ emit: (change) => received.push(change) })
    const domain = await fixture.open(testSpec)
    await domain.table('state').put(KEY, { configProviders: [] })
    const manual: DomainChanged = { domain: testSpec.name, table: 'state', key: KEY, operation: 'deleted' }
    fixture.emitChange(manual)
    expect(received).toEqual(fixture.events())
    expect(received[1]).toEqual(manual)
  })

  it('两个夹具实例的介质互不影响', async () => {
    const first = createStorageDomainFixture()
    const second = createStorageDomainFixture()
    const firstDomain = await first.open(testSpec)
    await firstDomain.table('state').put(KEY, { configProviders: [{ id: 'a' }] })
    const secondDomain = await second.open(testSpec)
    expect(secondDomain.table('state').get(KEY)).toBeUndefined()
    expect(second.persisted(testSpec.name)).toEqual({ version: 1, tables: { state: {} } })
  })
})
