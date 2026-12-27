/**
 * 文件系统助手：目录探测与原子写；三个插件包各自实现过「临时文件 + rename」的原子替换，临时名、fsync、失败清理各不一致（一份不清理临时文件、一份不做 fsync）。
 *
 * @module dsh-plugin-shared/host/behaviors/fs
 */
import { mkdir, open, rename, rm } from 'node:fs/promises'
import { closeSync, fsyncSync, mkdirSync, openSync, renameSync, rmSync, statSync, writeSync } from 'node:fs'
import { dirname } from 'node:path'

/** 原子写可选项。 */
export interface AtomicWriteOptions {
  readonly mode?: number
  readonly dirMode?: number
}

/** 原子写失败的阶段。 */
export type AtomicWriteStage = 'mkdir' | 'write' | 'sync' | 'rename'

/** 原子写失败：`stage` 是断点，`cause` 是底层错误。 */
export class AtomicWriteError extends Error {
  readonly stage: AtomicWriteStage

  constructor(filePath: string, stage: AtomicWriteStage, cause: unknown) {
    super(`atomic write failed at ${stage}: ${filePath}`)
    this.name = 'AtomicWriteError'
    this.stage = stage
    this.cause = cause
  }
}

/** 临时文件名：与目标同目录（保证 rename 不跨设备）。 */
function tempPathOf(filePath: string): string {
  return `${filePath}.tmp-${process.pid}`
}

/** 路径存在且为目录。 */
export function isDirectoryPath(target: string): boolean {
  try {
    return statSync(target).isDirectory()
  } catch {
    return false
  }
}

/** 原子写文本文件（异步）：建父目录 → 写临时文件 → fsync → rename。 */
export async function writeFileAtomic(filePath: string, data: string, options: AtomicWriteOptions = {}): Promise<void> {
  const tempPath = tempPathOf(filePath)
  try {
    await mkdir(dirname(filePath), { recursive: true, mode: options.dirMode })
  } catch (cause) {
    throw new AtomicWriteError(filePath, 'mkdir', cause)
  }
  let handle: Awaited<ReturnType<typeof open>> | undefined
  try {
    try {
      handle = await open(tempPath, 'w', options.mode)
      await handle.writeFile(data, 'utf8')
    } catch (cause) {
      throw new AtomicWriteError(filePath, 'write', cause)
    }
    try {
      await handle.sync()
    } catch (cause) {
      throw new AtomicWriteError(filePath, 'sync', cause)
    }
    await handle.close()
    handle = undefined
    try {
      await rename(tempPath, filePath)
    } catch (cause) {
      throw new AtomicWriteError(filePath, 'rename', cause)
    }
  } catch (error) {
    if (handle !== undefined) await handle.close().catch(() => undefined)
    await rm(tempPath, { force: true }).catch(() => undefined)
    throw error
  }
}

/** 原子写文本文件（同步）：与 {@link writeFileAtomic} 同序同语义（含 fsync 与失败清理）。 */
export function writeFileAtomicSync(filePath: string, data: string, options: AtomicWriteOptions = {}): void {
  const tempPath = tempPathOf(filePath)
  try {
    mkdirSync(dirname(filePath), { recursive: true, mode: options.dirMode })
  } catch (cause) {
    throw new AtomicWriteError(filePath, 'mkdir', cause)
  }
  try {
    const fd = openSync(tempPath, 'w', options.mode)
    try {
      writeSync(fd, data)
      try {
        fsyncSync(fd)
      } catch (cause) {
        throw new AtomicWriteError(filePath, 'sync', cause)
      }
    } finally {
      closeSync(fd)
    }
    try {
      renameSync(tempPath, filePath)
    } catch (cause) {
      throw new AtomicWriteError(filePath, 'rename', cause)
    }
  } catch (error) {
    rmSync(tempPath, { force: true })
    throw error instanceof AtomicWriteError ? error : new AtomicWriteError(filePath, 'write', error)
  }
}
