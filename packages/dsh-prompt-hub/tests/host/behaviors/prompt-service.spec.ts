import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { StoreWriteError, createPromptStore, type PromptStore } from '../../../src/host/behaviors/store.ts'
import {
  createPromptService,
  type PromptError,
  type PromptService,
} from '../../../src/host/behaviors/prompt-service.ts'
import type { PromptEntry } from '../../../src/shared/prompt-entry.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(HERE, '..', '..', '..')
const SERVICE_SOURCE = join(PKG_ROOT, 'src', 'host', 'behaviors', 'prompt-service.ts')

function makeEntry(id: string, overrides: Partial<PromptEntry> = {}): PromptEntry {
  return {
    id,
    title: `标题-${id}`,
    body: `正文-${id}`,
    tags: ['t1', 't2'],
    createdAt: '2026-11-13T00:00:00.000Z',
    updatedAt: '2026-11-13T00:00:00.000Z',
    ...overrides,
  }
}

interface FakeStore {
  readonly store: PromptStore
  readonly state: { entries: PromptEntry[]; saves: PromptEntry[][] }
}

function makeFakeStore(entries: readonly PromptEntry[] = [], failWith?: Error): FakeStore {
  const state = { entries: [...entries], saves: [] as PromptEntry[][] }
  const store: PromptStore = {
    filePath: '/tmp/dsh-prompt-hub-fake/prompts.json',
    async load() {
      return { kind: 'ok', entries: [...state.entries] }
    },
    async save(next) {
      if (failWith !== undefined) throw failWith
      state.saves.push([...next])
      state.entries = [...next]
    },
  }
  return { store, state }
}

function clockSequence(...instants: readonly string[]): () => Date {
  let index = 0
  return () => new Date(instants[Math.min(index++, instants.length - 1)] ?? '2026-11-13T00:00:00.000Z')
}

function idSequence(...ids: readonly string[]): () => string {
  let index = 0
  return () => ids[Math.min(index++, ids.length - 1)] ?? `id-${index}`
}

function idsOf(entries: readonly PromptEntry[]): string[] {
  return entries.map((entry) => entry.id)
}

/** 断言失败分支并返回错误对象（避免在每处写一遍 `if (!result.ok)` 收窄）。 */
function errorOf(result: { ok: true } | { ok: false; error: PromptError }): PromptError {
  if (result.ok) throw new Error('期望失败分支，实际成功')
  return result.error
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//gu, '').replace(/^\s*\/\/.*$/gmu, '')
}

function makeService(
  fake: FakeStore,
  options: { readonly now?: () => Date; readonly generateId?: () => string } = {},
): PromptService {
  return createPromptService({
    store: fake.store,
    now: options.now ?? clockSequence('2026-11-13T00:00:00.000Z'),
    generateId: options.generateId ?? idSequence('new-id'),
  })
}

describe('列表（需求 4.2：按 updatedAt 降序）', () => {
  it('按 updatedAt 降序返回，与存储顺序无关', async () => {
    const fake = makeFakeStore([
      makeEntry('old', { updatedAt: '2026-11-13T00:00:01.000Z' }),
      makeEntry('newest', { updatedAt: '2026-11-13T00:00:03.000Z' }),
      makeEntry('middle', { updatedAt: '2026-11-13T00:00:02.000Z' }),
    ])

    const entries = await makeService(fake).list()

    expect(idsOf(entries)).toEqual(['newest', 'middle', 'old'])
  })

  it('updatedAt 相同时保持存储顺序（稳定排序，新增在前）', async () => {
    const fake = makeFakeStore([
      makeEntry('first', { updatedAt: '2026-11-13T00:00:01.000Z' }),
      makeEntry('second', { updatedAt: '2026-11-13T00:00:01.000Z' }),
    ])

    expect(idsOf(await makeService(fake).list())).toEqual(['first', 'second'])
  })

  it('每次从存储读取，不缓存（外部改动下次可见）', async () => {
    const fake = makeFakeStore([makeEntry('a', { updatedAt: '2026-11-13T00:00:01.000Z' })])
    const service = makeService(fake)

    expect(idsOf(await service.list())).toEqual(['a'])

    fake.state.entries.push(makeEntry('b', { updatedAt: '2026-11-13T00:00:02.000Z' }))

    expect(idsOf(await service.list())).toEqual(['b', 'a'])
  })

  it('只读：list 不触发 save', async () => {
    const fake = makeFakeStore([makeEntry('a')])

    await makeService(fake).list()

    expect(fake.state.saves).toHaveLength(0)
  })
})

describe('新增（需求 4.2：放进列表首位）', () => {
  it('新条目置顶，id 取生成器、时间取注入时钟', async () => {
    const fake = makeFakeStore([makeEntry('existing', { updatedAt: '2026-11-13T00:00:01.000Z' })])
    const service = makeService(fake, {
      now: clockSequence('2026-11-13T00:00:05.000Z'),
      generateId: idSequence('fresh'),
    })

    const result = await service.create({ title: '新标题', body: '新正文', tags: 'a, b a' })

    expect(result.ok).toBe(true)
    const entry = result.ok ? result.entry : undefined
    expect(entry).toEqual({
      id: 'fresh',
      title: '新标题',
      body: '新正文',
      tags: ['a', 'b'],
      createdAt: '2026-11-13T00:00:05.000Z',
      updatedAt: '2026-11-13T00:00:05.000Z',
    })
    expect(idsOf(await service.list())).toEqual(['fresh', 'existing'])
    expect(idsOf(fake.state.saves.at(-1) ?? [])).toEqual(['fresh', 'existing'])
  })

  it('空标题合法（需求 4.6 的显示兜底是派生值），存储 title 保持空串', async () => {
    const fake = makeFakeStore()

    const result = await makeService(fake).create({ body: '只有正文的一行\n第二行' })

    expect(result.ok).toBe(true)
    expect(result.ok ? result.entry.title : 'x').toBe('')
    expect(fake.state.saves.at(-1)?.[0]?.title).toBe('')
  })

  it('正文为空 → invalid-entry（detail 指向 body/empty），且不落盘', async () => {
    const fake = makeFakeStore([makeEntry('existing')])

    const error = errorOf(await makeService(fake).create({ title: '有标题', body: '   ' }))

    expect(error.code).toBe('invalid-entry')
    expect(error.code === 'invalid-entry' ? error.details : []).toEqual([{ field: 'body', reason: 'empty' }])
    expect(fake.state.saves).toHaveLength(0)
    expect(idsOf(await makeService(fake).list())).toEqual(['existing'])
  })

  it('标签超 10 个 → invalid-entry（需求 4.5 由 2.1 判定），不落盘', async () => {
    const fake = makeFakeStore()
    const tags = Array.from({ length: 11 }, (_, index) => `t${index}`)

    const error = errorOf(await makeService(fake).create({ body: '正文', tags }))

    expect(error.code).toBe('invalid-entry')
    expect(error.code === 'invalid-entry' ? error.details : []).toContainEqual({
      field: 'tags',
      reason: 'too-many',
      limit: 10,
    })
    expect(fake.state.saves).toHaveLength(0)
  })

  it('同一草稿连续新增两次 → 两条不同 id，后建在前（新增不是幂等操作）', async () => {
    const fake = makeFakeStore()
    const service = makeService(fake, {
      now: clockSequence('2026-11-13T00:00:01.000Z', '2026-11-13T00:00:02.000Z'),
      generateId: idSequence('id-1', 'id-2'),
    })
    const draft = { title: '同标题', body: '同正文' }

    await service.create(draft)
    await service.create(draft)

    expect(idsOf(await service.list())).toEqual(['id-2', 'id-1'])
  })

  it('写失败 → store-write-failed（带 path 与失败阶段），列表不留幽灵条目', async () => {
    const failure = new StoreWriteError('写不进去', {
      path: '/tmp/dsh-prompt-hub-fake/prompts.json',
      operation: 'rename',
    })
    const fake = makeFakeStore([makeEntry('existing')], failure)

    const error = errorOf(await makeService(fake).create({ body: '正文' }))

    expect(error.code).toBe('store-write-failed')
    expect(error.code === 'store-write-failed' ? error.operation : undefined).toBe('rename')
    expect(idsOf(await makeService(fake).list())).toEqual(['existing'])
  })

  it('并发两次新增不丢条目（服务层串行化读改写）', async () => {
    const fake = makeFakeStore()
    const service = makeService(fake, {
      now: clockSequence('2026-11-13T00:00:01.000Z', '2026-11-13T00:00:02.000Z'),
      generateId: idSequence('a', 'b'),
    })

    await Promise.all([service.create({ body: '第一条' }), service.create({ body: '第二条' })])

    expect(idsOf(await service.list())).toEqual(['b', 'a'])
  })
})

describe('更新（需求 4.3：刷新 updatedAt）', () => {
  it('刷新 updatedAt，正文与标签更新，id 与 createdAt 不变', async () => {
    const fake = makeFakeStore([
      makeEntry('target', {
        title: '旧标题',
        body: '旧正文',
        tags: ['旧'],
        createdAt: '2026-11-13T00:00:01.000Z',
        updatedAt: '2026-11-13T00:00:01.000Z',
      }),
      makeEntry('newer', { updatedAt: '2026-11-13T00:00:09.000Z' }),
    ])
    const service = makeService(fake, { now: clockSequence('2026-11-13T00:00:10.000Z') })

    const result = await service.update('target', { body: '新正文', tags: 'x, y' })

    expect(result.ok).toBe(true)
    expect(result.ok ? result.entry : undefined).toEqual({
      id: 'target',
      title: '旧标题',
      body: '新正文',
      tags: ['x', 'y'],
      createdAt: '2026-11-13T00:00:01.000Z',
      updatedAt: '2026-11-13T00:00:10.000Z',
    })
    expect(idsOf(await service.list())).toEqual(['target', 'newer'])
  })

  it('未给字段保留原值（patch 是合并而非整体替换）', async () => {
    const fake = makeFakeStore([makeEntry('target', { title: '留标题', body: '留正文', tags: ['t1'] })])
    const service = makeService(fake, { now: clockSequence('2026-11-13T00:00:05.000Z') })

    const result = await service.update('target', { body: '换正文' })

    expect(result.ok ? result.entry : undefined).toMatchObject({
      title: '留标题',
      body: '换正文',
      tags: ['t1'],
    })
  })

  it('重复应用同一 patch → 内容不变（幂等），updatedAt 单调不减', async () => {
    const fake = makeFakeStore([makeEntry('target', { body: '旧正文', tags: ['t1'] })])
    const service = makeService(fake, {
      now: clockSequence('2026-11-13T00:00:05.000Z', '2026-11-13T00:00:05.000Z'),
    })
    const patch = { body: '新正文', tags: 'a b' }

    const first = await service.update('target', patch)
    const second = await service.update('target', patch)

    const content = (entry: PromptEntry | undefined) =>
      entry === undefined ? undefined : { title: entry.title, body: entry.body, tags: entry.tags }
    expect(content(second.ok ? second.entry : undefined)).toEqual(content(first.ok ? first.entry : undefined))
    const firstEntry = first.ok ? first.entry : undefined
    const secondEntry = second.ok ? second.entry : undefined
    expect(firstEntry === undefined || secondEntry === undefined).toBe(false)
    expect(Date.parse(secondEntry?.updatedAt ?? '')).toBeGreaterThanOrEqual(Date.parse(firstEntry?.updatedAt ?? ''))
    expect(idsOf(await service.list())).toEqual(['target'])
  })

  it('显式传空串可以清空标题（空标题合法，需求 4.6）', async () => {
    const fake = makeFakeStore([makeEntry('target', { title: '旧标题' })])

    const result = await makeService(fake).update('target', { title: '' })

    expect(result.ok ? result.entry.title : 'x').toBe('')
  })

  it('未知 id → not-found，且不落盘', async () => {
    const fake = makeFakeStore([makeEntry('existing')])

    const error = errorOf(await makeService(fake).update('ghost', { body: '正文' }))

    expect(error.code).toBe('not-found')
    expect(fake.state.saves).toHaveLength(0)
  })

  it('patch 把正文改空 → invalid-entry，原条目原样保留', async () => {
    const fake = makeFakeStore([makeEntry('target', { body: '原正文' })])

    const error = errorOf(await makeService(fake).update('target', { body: '   ' }))

    expect(error.code).toBe('invalid-entry')
    expect(fake.state.saves).toHaveLength(0)
    expect(fake.state.entries[0]?.body).toBe('原正文')
  })
})

describe('删除（需求 4.4：不进入回收站、不可恢复）', () => {
  it('删除后列表与落盘内容都不再含该条（无回收站记录）', async () => {
    const fake = makeFakeStore([
      makeEntry('keep', { updatedAt: '2026-11-13T00:00:01.000Z' }),
      makeEntry('drop', { updatedAt: '2026-11-13T00:00:02.000Z' }),
    ])
    const service = makeService(fake)

    const result = await service.remove('drop')

    expect(result.ok).toBe(true)
    expect(idsOf(await service.list())).toEqual(['keep'])
    expect(idsOf(fake.state.saves.at(-1) ?? [])).toEqual(['keep'])
    expect(JSON.stringify(fake.state.saves.at(-1))).not.toContain('drop')
  })

  it('再次删除同一 id → not-found（删除不可恢复）', async () => {
    const fake = makeFakeStore([makeEntry('only')])
    const service = makeService(fake)

    await service.remove('only')
    const error = errorOf(await service.remove('only'))

    expect(error.code).toBe('not-found')
  })

  it('未知 id → not-found，且不落盘', async () => {
    const fake = makeFakeStore([makeEntry('existing')])

    const error = errorOf(await makeService(fake).remove('ghost'))

    expect(error.code).toBe('not-found')
    expect(fake.state.saves).toHaveLength(0)
  })
})

describe('时间单调性（设计 §PromptService 不变量：updatedAt 单调不减）', () => {
  it('注入时钟回退时，updatedAt 不早于既有最大值', async () => {
    const fake = makeFakeStore([makeEntry('existing', { updatedAt: '2026-11-13T00:00:30.000Z' })])
    const service = makeService(fake, { now: clockSequence('2026-11-13T00:00:01.000Z') })

    const result = await service.create({ body: '正文' })

    expect(result.ok ? result.entry.updatedAt : '').toBe('2026-11-13T00:00:30.000Z')
    expect(idsOf(await service.list())).toEqual(['new-id', 'existing'])
  })
})

describe('真实存储往返（2.2 的 createPromptStore）', () => {
  let sandbox: string

  beforeEach(async () => {
    sandbox = await mkdtemp(join(tmpdir(), 'dsh-prompt-hub-service-'))
  })

  afterEach(async () => {
    await rm(sandbox, { recursive: true, force: true })
  })

  it('新增 → 更新 → 删除 后重新装配读到的顺序与内容一致', async () => {
    const filePath = join(sandbox, 'prompts.json')
    const now = clockSequence('2026-11-13T00:00:01.000Z', '2026-11-13T00:00:02.000Z', '2026-11-13T00:00:03.000Z')
    const ids = idSequence('a', 'b', 'c')
    const service = createPromptService({
      store: createPromptStore({ filePath }),
      now,
      generateId: ids,
    })

    await service.create({ title: 'A', body: '正文 A' })
    await service.create({ title: 'B', body: '正文 B' })
    await service.update('a', { body: '正文 A 改' })
    await service.remove('b')

    const reloaded = createPromptService({ store: createPromptStore({ filePath }) })
    const entries = await reloaded.list()

    expect(idsOf(entries)).toEqual(['a'])
    expect(entries[0]).toMatchObject({ title: 'A', body: '正文 A 改' })
    expect(await readFile(filePath, 'utf8')).not.toContain('正文 B')
  })
})

describe('边界（设计 §PromptService：不解析 HTTP、不碰文件系统）', () => {
  it('模块源码不导入 node 内置模块、不解析 HTTP', async () => {
    const source = stripComments(await readFile(SERVICE_SOURCE, 'utf8'))

    expect(source).not.toMatch(/from\s+'node:/u)
    expect(source).not.toMatch(/\brequire\(/u)
    expect(source).not.toMatch(/from\s+'(?:node:)?(?:http|https|fastify)'/u)
    expect(source).not.toMatch(/\bfetch\(/u)
    expect(source).toMatch(/from\s+'\.\/store\.ts'/u)
  })
})
