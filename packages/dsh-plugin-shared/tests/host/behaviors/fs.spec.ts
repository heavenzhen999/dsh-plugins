import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { AtomicWriteError, isDirectoryPath, writeFileAtomic, writeFileAtomicSync } from '../../../src/index.ts'

const roots: string[] = []

function makeRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'dsh-shared-fs-'))
  roots.push(root)
  return root
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('isDirectoryPath', () => {
  it('目录 true；文件 / 缺失 false', () => {
    const root = makeRoot()
    const file = join(root, 'a.txt')
    writeFileSync(file, 'x')
    expect(isDirectoryPath(root)).toBe(true)
    expect(isDirectoryPath(file)).toBe(false)
    expect(isDirectoryPath(join(root, 'missing'))).toBe(false)
  })
})

describe('writeFileAtomic', () => {
  it('建父目录、写全文、不留临时文件', async () => {
    const root = makeRoot()
    const target = join(root, 'nested', 'dir', 'doc.json')
    await writeFileAtomic(target, '{"a":1}\n')
    expect(readFileSync(target, 'utf8')).toBe('{"a":1}\n')
    expect(readdirSync(join(root, 'nested', 'dir'))).toEqual(['doc.json'])
  })

  it('覆盖既有内容', async () => {
    const root = makeRoot()
    const target = join(root, 'doc.json')
    writeFileSync(target, 'old')
    await writeFileAtomic(target, 'new')
    expect(readFileSync(target, 'utf8')).toBe('new')
  })

  it('父路径被文件占用时抛 AtomicWriteError（stage = mkdir）', async () => {
    const root = makeRoot()
    const blocker = join(root, 'blocker')
    writeFileSync(blocker, '')
    const error = await writeFileAtomic(join(blocker, 'doc.json'), 'x').catch((thrown: unknown) => thrown)
    expect(error).toBeInstanceOf(AtomicWriteError)
    expect((error as AtomicWriteError).stage).toBe('mkdir')
    expect((error as AtomicWriteError).name).toBe('AtomicWriteError')
  })

  it('dirMode 作用于新建父目录', async () => {
    const root = makeRoot()
    const target = join(root, 'private', 'doc.json')
    await writeFileAtomic(target, 'x', { dirMode: 0o700 })
    expect(statSync(join(root, 'private')).mode & 0o777).toBe(0o700)
  })

  it('mode 作用于写入后的新文件', async () => {
    const root = makeRoot()
    const target = join(root, 'secret.json')
    await writeFileAtomic(target, 'x', { mode: 0o600 })
    expect(statSync(target).mode & 0o777).toBe(0o600)
  })

  it('目标位置被目录占用时抛 AtomicWriteError（stage = rename），且不留临时文件', async () => {
    const root = makeRoot()
    const target = join(root, 'occupied')
    mkdirSync(target)
    const error = await writeFileAtomic(target, 'x').catch((thrown: unknown) => thrown)
    expect(error).toBeInstanceOf(AtomicWriteError)
    expect((error as AtomicWriteError).stage).toBe('rename')
    expect(readdirSync(root)).toEqual(['occupied'])
  })
})

describe('writeFileAtomicSync', () => {
  it('建父目录、写全文、覆盖、不留临时文件', () => {
    const root = makeRoot()
    const target = join(root, 'a', 'b', 'doc.json')
    writeFileAtomicSync(target, 'first')
    expect(readFileSync(target, 'utf8')).toBe('first')
    writeFileAtomicSync(target, 'second')
    expect(readFileSync(target, 'utf8')).toBe('second')
    expect(readdirSync(join(root, 'a', 'b'))).toEqual(['doc.json'])
  })

  it('失败抛 AtomicWriteError（同步面与异步面同形）', () => {
    const root = makeRoot()
    const blocker = join(root, 'blocker')
    writeFileSync(blocker, '')
    let caught: unknown
    try {
      writeFileAtomicSync(join(blocker, 'doc.json'), 'x')
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(AtomicWriteError)
    expect((caught as AtomicWriteError).stage).toBe('mkdir')
  })

  it('目标位置被目录占用时抛 AtomicWriteError（stage = rename），且不留临时文件', () => {
    const root = makeRoot()
    const target = join(root, 'occupied')
    mkdirSync(target)
    let caught: unknown
    try {
      writeFileAtomicSync(target, 'x')
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(AtomicWriteError)
    expect((caught as AtomicWriteError).stage).toBe('rename')
    expect(readdirSync(root)).toEqual(['occupied'])
  })
})
