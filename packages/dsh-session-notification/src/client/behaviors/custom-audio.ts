/**
 * IndexedDB 自定义音频存取（browser 半区）：只接受 mp3（≤ 2MB），违规抛可显示错误且不落库；任何失败只静默跳过本次播放、不降级。
 *
 * @module dsh-session-notification/client/behaviors/custom-audio
 */
import type { EventKind } from '../../shared/sound.ts'
import { KEY, type NotificationsKey } from '../i18n/index.ts'

/** 单文件大小上限：2MB。 */
export const MAX_CUSTOM_AUDIO_BYTES = 2 * 1024 * 1024

/** mp3 的 MIME 别名集合（浏览器与各系统上报的常见写法）。 */
export const MP3_TYPES: ReadonlySet<string> = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/x-mp3',
  'audio/mpeg3',
  'audio/x-mpeg-3',
  'audio/mpg',
])

/** IndexedDB 库名 / store 名（全插件唯一占用，禁止自造）。 */
const DB_NAME = 'dsh-session-notification'
const STORE_NAME = 'custom-audio'
const DB_VERSION = 1

/** 自定义提示音的存储记录：音频主体与展示名。 */
export interface CustomAudioRecord {
  blob: Blob
  name: string
  type: string
  size: number
  updatedAt: string
}

/** 可显示错误：`key` 是 locale 键，设置卡按 `instanceof` 判定后经注入的 `t()` 翻译。 */
export class CustomAudioError extends Error {
  readonly key: NotificationsKey

  constructor(key: NotificationsKey) {
    super(key)
    this.name = 'CustomAudioError'
    this.key = key
  }
}
function displayError(key: NotificationsKey): Error {
  return new CustomAudioError(key)
}

/** 前置校验：size ≤ 2MB，且 type（去空白转小写）命中 MP3_TYPES 或 name 以小写 `.mp3` 结尾。 */
export function isMp3Audio(file: { type?: string; size: number; name?: string }): boolean {
  if (typeof file !== 'object' || file === null) return false
  if (!Number.isFinite(file.size) || file.size > MAX_CUSTOM_AUDIO_BYTES) return false
  const type = typeof file.type === 'string' ? file.type.trim().toLowerCase() : ''
  if (MP3_TYPES.has(type)) return true
  const name = typeof file.name === 'string' ? file.name.toLowerCase() : ''
  return name.endsWith('.mp3')
}

function getIndexedDb(): IDBFactory | undefined {
  try {
    if (typeof indexedDB !== 'undefined') return indexedDB
  } catch {
    // 全局读也可能抛（沙箱 / 隐私模式 SecurityError）：按「没有 indexedDB」降级，别让设置页崩在启动期。
  }
  return undefined
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const idb = getIndexedDb()
    if (!idb) {
      reject(displayError(KEY.audioErrorNoIndexedDb))
      return
    }
    let request: IDBOpenDBRequest
    try {
      request = idb.open(DB_NAME, DB_VERSION)
    } catch {
      reject(displayError(KEY.audioErrorOpenFailed))
      return
    }
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(displayError(KEY.audioErrorOpenFailed))
    request.onblocked = () => reject(displayError(KEY.audioErrorBlocked))
  })
}

/** 事务级单次操作：结果一律以 `tx.oncomplete` 为准；请求错误使事务 abort → reject 可显示错误。 */
function runStoreOp<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return openDb().then((db) => {
    return new Promise<T | null>((resolve, reject) => {
      let tx: IDBTransaction
      try {
        tx = db.transaction(STORE_NAME, mode)
      } catch (err) {
        db.close()
        reject(toStoreError(err))
        return
      }
      let settled = false
      const finish = (result: T | null): void => {
        if (!settled) {
          settled = true
          resolve(result)
        }
      }
      const fail = (err: unknown): void => {
        if (!settled) {
          settled = true
          reject(toStoreError(err))
        }
      }
      const store = tx.objectStore(STORE_NAME)
      const request = fn(store)
      request.onerror = () => fail(request.error)
      tx.onerror = () => fail(tx.error)
      tx.onabort = () => fail(tx.error)
      tx.oncomplete = () => {
        db.close()
        finish((request.result ?? null) as T | null)
      }
    })
  })
}

function toStoreError(cause: unknown): Error {
  const err = cause as { name?: string } | null
  if (err && typeof err.name === 'string' && err.name === 'QuotaExceededError') {
    return displayError(KEY.audioErrorQuota)
  }
  if (err && typeof err.name === 'string' && (err.name === 'NotFoundError' || err.name === 'InvalidStateError')) {
    return displayError(KEY.audioErrorUnavailable)
  }
  return displayError(KEY.audioErrorSaveFailed)
}

/** 读该 kind 槽位：无记录 → null；存量非 mp3 记录 best-effort 删除（失败吞掉）并返回 null；open/读失败 reject（播放路径静默吞掉）。 */
export async function getCustomAudio(kind: EventKind): Promise<Omit<CustomAudioRecord, 'updatedAt'> | null> {
  const record = await runStoreOp<CustomAudioRecord>('readonly', (store) => store.get(kind))
  if (!record) return null
  if (!isMp3Audio({ type: record.type, size: record.size, name: record.name })) {
    try {
      await deleteCustomAudio(kind)
    } catch {
      /* best-effort：删除失败不影响播放（调用方回退内置语音） */
    }
    return null
  }
  return { blob: record.blob, name: record.name, type: record.type, size: record.size }
}

/** 写入/覆盖该 kind 槽位；校验失败、open 失败、QuotaExceeded 均抛可显示错误且不落库。 */
export async function putCustomAudio(kind: EventKind, file: File): Promise<void> {
  if (!Number.isFinite(file.size) || file.size > MAX_CUSTOM_AUDIO_BYTES) {
    throw displayError(KEY.uploadTooLarge)
  }
  if (!isMp3Audio(file)) {
    throw displayError(KEY.invalidAudio)
  }
  const value: CustomAudioRecord = {
    blob: file,
    name: file.name,
    type: file.type,
    size: file.size,
    updatedAt: new Date().toISOString(),
  }
  await runStoreOp('readwrite', (store) => store.put(value, kind))
}

/** 删除该 kind 槽位（移除 = 还原内置）；key 不存在不抛 → 幂等。 */
export async function deleteCustomAudio(kind: EventKind): Promise<void> {
  await runStoreOp('readwrite', (store) => store.delete(kind))
}
