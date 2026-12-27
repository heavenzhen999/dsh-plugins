import { chmod, mkdir, mkdtemp, open, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  PROMPT_HUB_DIR_NAME,
  PROMPT_HUB_DOCUMENT_VERSION,
  PROMPT_HUB_FILE_NAME,
  StoreWriteError,
  createPromptStore,
  resolvePromptHubDir,
  resolvePromptStorePath,
} from '../../../src/host/behaviors/store.ts'
import type { PromptEntry } from '../../../src/shared/prompt-entry.ts'

let sandbox: string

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

function dataFile(): string {
  return join(sandbox, PROMPT_HUB_DIR_NAME, PROMPT_HUB_FILE_NAME)
}

beforeEach(async () => {
  sandbox = await mkdtemp(join(tmpdir(), 'dsh-prompt-hub-store-'))
})

afterEach(async () => {
  // 只读目录用例会把目录降权到 0o500；先恢复可写再递归删，否则清理自身会失败。
  await chmod(sandbox, 0o700).catch(() => {})
  await chmod(join(sandbox, PROMPT_HUB_DIR_NAME), 0o700).catch(() => {})
  await rm(sandbox, { recursive: true, force: true })
})

describe('数据文件路径解析（需求 8.1、8.2）', () => {
  it('缺省 DSH_HOME 时落到 ~/.dsh/prompt-hub/prompts.json', () => {
    expect(resolvePromptHubDir({})).toBe(join(homedir(), '.dsh', PROMPT_HUB_DIR_NAME))
    expect(resolvePromptStorePath({})).toBe(join(homedir(), '.dsh', PROMPT_HUB_DIR_NAME, PROMPT_HUB_FILE_NAME))
  })

  it('DSH_HOME 非空时优先，且与上游 prompt-library 目录不共享路径', () => {
    const home = join(sandbox, 'custom-home')
    expect(resolvePromptHubDir({ DSH_HOME: home })).toBe(join(home, PROMPT_HUB_DIR_NAME))
    expect(resolvePromptStorePath({ DSH_HOME: home })).toBe(join(home, PROMPT_HUB_DIR_NAME, PROMPT_HUB_FILE_NAME))
    expect(resolvePromptHubDir({ DSH_HOME: home })).not.toContain('prompt-library')
  })

  it('DSH_HOME 为空白串时视为未设置', () => {
    expect(resolvePromptStorePath({ DSH_HOME: '   ' })).toBe(
      join(homedir(), '.dsh', PROMPT_HUB_DIR_NAME, PROMPT_HUB_FILE_NAME),
    )
  })

  it('store.filePath 与解析结果一致，可被显式覆盖（测试注入用）', () => {
    expect(createPromptStore({ env: { DSH_HOME: sandbox } }).filePath).toBe(dataFile())
    expect(createPromptStore({ filePath: dataFile() }).filePath).toBe(dataFile())
  })
})

describe('缺文件降级（需求 8.3）', () => {
  it('返回 kind=missing、空列表与 path，且不创建目录', async () => {
    const store = createPromptStore({ filePath: dataFile() })

    const result = await store.load()

    expect(result.kind).toBe('missing')
    expect(result.entries).toEqual([])
    expect(result).toMatchObject({ kind: 'missing', path: dataFile() })
    await expect(readdir(join(sandbox, PROMPT_HUB_DIR_NAME))).rejects.toThrow()
  })

  it('永不抛错（对任意缺失层级都成立）', async () => {
    const store = createPromptStore({ filePath: join(sandbox, 'a', 'b', 'c', 'prompts.json') })
    await expect(store.load()).resolves.toMatchObject({ kind: 'missing', entries: [] })
  })
})

describe('损坏降级（需求 8.4）', () => {
  it('非法 JSON → kind=corrupt、空列表、原文件字节不变', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const garbage = '{ "version": 1, "entries": [ 这条不是 JSON '
    await writeFile(dataFile(), garbage, 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    const result = await store.load()

    expect(result.kind).toBe('corrupt')
    expect(result.entries).toEqual([])
    expect(result).toMatchObject({ kind: 'corrupt', path: dataFile() })
    expect(await readFile(dataFile(), 'utf8')).toBe(garbage)
  })

  it('未知 version（升版位）按损坏处理，不猜测、不迁移', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    await writeFile(dataFile(), JSON.stringify({ version: PROMPT_HUB_DOCUMENT_VERSION + 1, entries: [] }), 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt', entries: [] })
  })

  it('version 缺失或类型不符同样按损坏处理', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const store = createPromptStore({ filePath: dataFile() })

    await writeFile(dataFile(), JSON.stringify({ entries: [] }), 'utf8')
    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt' })

    await writeFile(dataFile(), JSON.stringify({ version: '1', entries: [] }), 'utf8')
    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt' })
  })

  it('空文件按损坏处理', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    await writeFile(dataFile(), '', 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt', entries: [] })
  })

  it('filePath 指向目录（EISDIR）按损坏处理，不抛错', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME, PROMPT_HUB_FILE_NAME), { recursive: true })
    const store = createPromptStore({ filePath: dataFile() })

    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt', entries: [] })
  })

  it('entries 非数组 → 损坏', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    await writeFile(dataFile(), JSON.stringify({ version: PROMPT_HUB_DOCUMENT_VERSION, entries: {} }), 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt', entries: [] })
  })

  it('文档合法但个别条目非法时逐条丢弃，不整体判损坏', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const good = makeEntry('keep')
    const doc = {
      version: PROMPT_HUB_DOCUMENT_VERSION,
      entries: [
        good,
        { ...makeEntry('no-body'), body: '   ' }, // 正文为空 → 丢弃
        { ...makeEntry('no-id'), id: '' }, // id 缺失 → 丢弃
        { ...makeEntry('bad-time'), createdAt: 42 }, // 时间戳类型不符 → 丢弃
        'not-an-object',
      ],
    }
    await writeFile(dataFile(), JSON.stringify(doc), 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    const result = await store.load()

    expect(result.kind).toBe('ok')
    expect(result.entries.map((entry) => entry.id)).toEqual(['keep'])
    expect(result).toMatchObject({ kind: 'ok', dropped: 4 })
    expect(result.entries[0]).toMatchObject({ title: good.title, body: good.body, tags: good.tags })
  })

  it('条目字段被归一（修剪标签、去重保序），不改写 id 与时间戳', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const doc = {
      version: PROMPT_HUB_DOCUMENT_VERSION,
      entries: [{ ...makeEntry('norm'), title: '  带空白  ', tags: [' a ', 'a', 'b'] }],
    }
    await writeFile(dataFile(), JSON.stringify(doc), 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    const result = await store.load()

    expect(result.kind).toBe('ok')
    expect(result.entries[0]).toMatchObject({
      id: 'norm',
      title: '带空白',
      tags: ['a', 'b'],
      createdAt: '2026-11-13T00:00:00.000Z',
      updatedAt: '2026-11-13T00:00:00.000Z',
    })
  })
})

describe('原子写往返（需求 8.5）', () => {
  it('目录不存在时自动创建，写后 load 读到同一份内容', async () => {
    const store = createPromptStore({ filePath: dataFile() })
    const entries = [makeEntry('a'), makeEntry('b', { tags: [] })]

    await store.save(entries)

    const result = await store.load()
    expect(result.kind).toBe('ok')
    expect(result.entries).toEqual(entries)
    expect(JSON.parse(await readFile(dataFile(), 'utf8'))).toEqual({
      version: PROMPT_HUB_DOCUMENT_VERSION,
      entries,
    })
  })

  it('save 前后数据文件 inode 必须变化（排除 copyFile 式就地覆写）', async () => {
    const store = createPromptStore({ filePath: dataFile() })
    await store.save([makeEntry('before')])
    const beforeIno = (await stat(dataFile())).ino

    await store.save([makeEntry('after')])

    // rename 是「换目录项」：新文档的 inode 来自 `.tmp-<pid>` 文件，与旧 inode 必然不同。
    // 就地覆写（copyFile / 直接 writeFile 目标）会保留同一 inode —— 本条就是它的判别位。
    expect((await stat(dataFile())).ino).not.toBe(beforeIno)
  })

  it('rename 后旧 inode 仍能读到完整旧文档（证明未被就地改写）', async () => {
    const store = createPromptStore({ filePath: dataFile() })
    const oldEntries = [makeEntry('old-a'), makeEntry('old-b')]
    await store.save(oldEntries)
    const handle = await open(dataFile(), 'r')

    try {
      await store.save([makeEntry('new')])
      // POSIX 语义：rename 覆盖后，仍持有旧 inode 的句柄读到的是旧文档
      // 就地覆写会让这个句柄读到新内容。
      expect(JSON.parse(await handle.readFile('utf8'))).toEqual({
        version: PROMPT_HUB_DOCUMENT_VERSION,
        entries: oldEntries,
      })
    } finally {
      await handle.close()
    }
  })

  it('不留 .tmp-<pid> 临时文件', async () => {
    const store = createPromptStore({ filePath: dataFile() })
    await store.save([makeEntry('a')])

    const files = await readdir(join(sandbox, PROMPT_HUB_DIR_NAME))
    expect(files).toEqual([PROMPT_HUB_FILE_NAME])
    expect(files.some((name) => name.includes('.tmp-'))).toBe(false)
  })

  it('整文件替换（旧条目不会残留）', async () => {
    const store = createPromptStore({ filePath: dataFile() })
    await store.save([makeEntry('a'), makeEntry('b')])

    await store.save([makeEntry('c')])

    const result = await store.load()
    expect(result.entries.map((entry) => entry.id)).toEqual(['c'])
  })

  it('进程内写队列串行化：并发两次 save 不互相踩踏，终态为最后一次', async () => {
    const store = createPromptStore({ filePath: dataFile() })
    const first = [makeEntry('first-1'), makeEntry('first-2')]
    const second = [makeEntry('second')]

    await Promise.all([store.save(first), store.save(second)])

    const result = await store.load()
    expect(result.kind).toBe('ok')
    expect(result.entries).toEqual(second)
    expect((await readdir(join(sandbox, PROMPT_HUB_DIR_NAME))).filter((name) => name.includes('.tmp-'))).toEqual([])
  })

  it('损坏文件在写入前被改名保留（.corrupt-<timestamp>），用户原文不丢', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const garbage = 'not json at all'
    await writeFile(dataFile(), garbage, 'utf8')
    const store = createPromptStore({ filePath: dataFile() })
    expect((await store.load()).kind).toBe('corrupt')

    await store.save([makeEntry('recovered')])

    const files = await readdir(join(sandbox, PROMPT_HUB_DIR_NAME))
    const backup = files.find((name) => name.startsWith(`${PROMPT_HUB_FILE_NAME}.corrupt-`))
    expect(backup).toBeDefined()
    expect(await readFile(join(sandbox, PROMPT_HUB_DIR_NAME, backup ?? ''), 'utf8')).toBe(garbage)
    expect((await store.load()).entries.map((entry) => entry.id)).toEqual(['recovered'])
  })
})

describe('写失败结构化错误（需求 8.6）', () => {
  // 只读目录依赖 POSIX 权限位：root 下权限位不生效，Windows 上 `chmod 0o500` 不产生只读语义
  // （用例会假绿），两处都 skip。
  const isRoot = typeof process.getuid === 'function' && process.getuid() === 0

  it.skipIf(isRoot || process.platform === 'win32')(
    '只读目录下 save 抛 StoreWriteError（code=store-write-failed），原文件内容不被破坏',
    async () => {
      const store = createPromptStore({ filePath: dataFile() })
      const original = [makeEntry('original')]
      await store.save(original)
      const before = await readFile(dataFile(), 'utf8')

      // 目录降权为只读：临时文件创建失败（root 下权限位不生效，故上面 skip）。
      await chmod(join(sandbox, PROMPT_HUB_DIR_NAME), 0o500)

      const failure = store.save([makeEntry('rejected')])
      await expect(failure).rejects.toBeInstanceOf(StoreWriteError)
      await expect(failure).rejects.toMatchObject({
        code: 'store-write-failed',
        path: dataFile(),
      })

      expect(await readFile(dataFile(), 'utf8')).toBe(before)
      const files = await readdir(join(sandbox, PROMPT_HUB_DIR_NAME))
      expect(files).toEqual([PROMPT_HUB_FILE_NAME])
    },
  )

  it.skipIf(isRoot || process.platform === 'win32')('损坏文件改名保留失败时抛结构化错误，不静默覆盖原文', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const garbage = 'broken json'
    await writeFile(dataFile(), garbage, 'utf8')
    const store = createPromptStore({ filePath: dataFile() })
    expect((await store.load()).kind).toBe('corrupt')

    // 只读目录：备份改名（同目录 rename）失败。此时宁可整次写入失败，也不能把原文覆盖掉。
    await chmod(join(sandbox, PROMPT_HUB_DIR_NAME), 0o500)

    let error: StoreWriteError | undefined
    try {
      await store.save([makeEntry('would-overwrite')])
    } catch (reason) {
      error = reason as StoreWriteError
    }

    expect(error).toBeInstanceOf(StoreWriteError)
    expect(error?.operation).toBe('rename')
    expect(await readFile(dataFile(), 'utf8')).toBe(garbage)
  })

  it('StoreWriteError 带可读消息与阶段，便于路由映射 500', async () => {
    const blocker = join(sandbox, 'blocker')
    await writeFile(blocker, 'x', 'utf8')
    const store = createPromptStore({ filePath: join(blocker, PROMPT_HUB_DIR_NAME, PROMPT_HUB_FILE_NAME) })

    let error: StoreWriteError | undefined
    try {
      await store.save([makeEntry('a')])
    } catch (reason) {
      error = reason as StoreWriteError
    }

    expect(error).toBeInstanceOf(StoreWriteError)
    expect(error?.code).toBe('store-write-failed')
    expect(error?.message.length ?? 0).toBeGreaterThan(0)
    expect(['mkdir', 'write', 'sync', 'rename']).toContain(error?.operation)
  })
})

describe('存储失败路径补测（读不动的非 ENOENT / 写阶段 mkdir / 条目 source 非法）', () => {
  it('父路径被普通文件占位（ENOTDIR）同样按损坏降级，不抛错', async () => {
    // `prompt-hub` 这个「目录」实际是普通文件：打开 `<它>/prompts.json` 得 ENOTDIR（既不是 ENOENT
    // 也不是 EISDIR），仍必须落 corrupt 分支，而不是把用户挡在一个抛错的界面前。
    await writeFile(join(sandbox, PROMPT_HUB_DIR_NAME), 'occupied', 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    await expect(store.load()).resolves.toMatchObject({ kind: 'corrupt', entries: [] })
  })

  it('建目录阶段失败时 save 抛 StoreWriteError（operation=mkdir），不降级成裸 errno', async () => {
    await writeFile(join(sandbox, PROMPT_HUB_DIR_NAME), 'occupied', 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    await expect(store.save([makeEntry('blocked')])).rejects.toMatchObject({
      code: 'store-write-failed',
      operation: 'mkdir',
      path: dataFile(),
    })
  })

  it('source 形状非法（capturedAt 缺失 / role 越界 / 非对象）只丢该字段，不牵连条目本身', async () => {
    await mkdir(join(sandbox, PROMPT_HUB_DIR_NAME), { recursive: true })
    const doc = {
      version: PROMPT_HUB_DOCUMENT_VERSION,
      entries: [
        { ...makeEntry('keep-source'), source: { role: 'user', capturedAt: '2026-11-13T10:00:00.000Z' } },
        { ...makeEntry('no-stamp'), source: { role: 'user' } },
        { ...makeEntry('bad-role'), source: { role: 'system', capturedAt: '2026-11-13T10:00:00.000Z' } },
        { ...makeEntry('not-object'), source: 'user' },
      ],
    }
    await writeFile(dataFile(), JSON.stringify(doc), 'utf8')
    const store = createPromptStore({ filePath: dataFile() })

    const result = await store.load()

    expect(result.kind).toBe('ok')
    expect(result.entries.map((entry) => entry.id)).toEqual(['keep-source', 'no-stamp', 'bad-role', 'not-object'])
    expect(result).toMatchObject({ kind: 'ok', dropped: 0 })
    expect(result.entries[0]?.source).toEqual({ role: 'user', capturedAt: '2026-11-13T10:00:00.000Z' })
    expect(result.entries.slice(1).map((entry) => entry.source)).toEqual([undefined, undefined, undefined])
  })
})
