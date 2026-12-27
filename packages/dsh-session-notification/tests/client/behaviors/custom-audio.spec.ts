/** IndexedDB 自定义音频存取：环境 node（`packages/dsh-session-notification/tests/stubs/fake-indexeddb.ts` 注入 globalThis）；只接受 mp3（类型别名命中或 .mp3 后缀），上限 2MB。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_CUSTOM_AUDIO_BYTES,
  deleteCustomAudio,
  getCustomAudio,
  isMp3Audio,
  putCustomAudio,
} from '../../../src/client/behaviors/custom-audio.ts'
import { KEY } from '../../../src/client/i18n/index.ts'
import { createFakeIndexedDB } from '../../stubs/fake-indexeddb.ts'

function audioFile(name: string, type: string, content: string | Uint8Array = 'demo-audio-bytes'): File {
  const bits = typeof content === 'string' ? new TextEncoder().encode(content) : content
  return new File([bits], name, { type })
}

function mp3File(name = 'tone.mp3', content: string | Uint8Array = 'demo-audio-bytes'): File {
  return audioFile(name, 'audio/mpeg', content)
}

/** 直接向 store 注入原始记录，模拟历史版本写入的非 mp3 存量（公开 API 已不接受非 mp3）。 */
async function seedRawRecord(kind: string, value: unknown): Promise<void> {
  const request = indexedDB.open('dsh-session-notification', 1)
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    request.onupgradeneeded = () => {
      const opened = request.result
      if (!opened.objectStoreNames.contains('custom-audio')) opened.createObjectStore('custom-audio')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('custom-audio', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.objectStore('custom-audio').put(value, kind)
  })
}

/** 包装 factory：第 2 次 open 触发 onerror，覆盖「存量非 mp3 记录的删除失败被吞」分支。 */
function failingDeleteOpenFactory(inner: IDBFactory): IDBFactory {
  let opens = 0
  return {
    open(name: string, version?: number): IDBOpenDBRequest {
      opens += 1
      if (opens === 1) return inner.open(name, version)
      // openDb 只按 onerror 判定失败：请求置 error 后异步触发 onerror
      const request: {
        result: undefined
        error: DOMException | null
        onsuccess: ((ev: Event) => void) | null
        onerror: ((ev: Event) => void) | null
        onupgradeneeded: ((ev: Event) => void) | null
        onblocked: ((ev: Event) => void) | null
      } = {
        result: undefined,
        error: new DOMException('open failed', 'UnknownError'),
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      }
      queueMicrotask(() => {
        const handler = request.onerror
        handler?.({} as Event)
      })
      return request as unknown as IDBOpenDBRequest
    },
  } as unknown as IDBFactory
}

describe('custom-audio', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('C1 put + get 往返', () => {
    it('put 后 get 返回同 blob/name/type/size', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)

      const file = mp3File('my-tone.mp3')
      await putCustomAudio('completed', file)

      const got = await getCustomAudio('completed')
      expect(got).not.toBeNull()
      expect(got?.blob).toBe(file)
      expect(got?.name).toBe('my-tone.mp3')
      expect(got?.type).toBe('audio/mpeg')
      expect(got?.size).toBe(file.size)

      const snap = fake.snapshot() as Record<string, { updatedAt: string }>
      const record = snap.completed as { updatedAt: string }
      expect(typeof record.updatedAt).toBe('string')
      expect(Number.isNaN(Date.parse(record.updatedAt))).toBe(false)
    })

    it('kind 隔离：未写入的槽位返回 null', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)
      await putCustomAudio('completed', mp3File('a.mp3'))
      expect(await getCustomAudio('question')).toBeNull()
      expect(await getCustomAudio('approval')).toBeNull()
    })
  })

  describe('C2 校验拒绝（size>2MB / 非 mp3）', () => {
    it('超过 2MB → throw 可显示错误且不落库', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)

      const big = mp3File('big.mp3', new Uint8Array(MAX_CUSTOM_AUDIO_BYTES + 1))
      const err = await putCustomAudio('completed', big).catch((e: Error) => e)
      expect(err).toBeInstanceOf(Error)
      expect((err as Error).message).toBe(KEY.uploadTooLarge)

      expect(fake.snapshot()).toEqual({})
      expect(await getCustomAudio('completed')).toBeNull()
    })

    it('非 mp3（audio/wav）→ throw 且不落库', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)

      const wav = audioFile('note.wav', 'audio/wav')
      const err = await putCustomAudio('approval', wav).catch((e: Error) => e)
      expect(err).toBeInstanceOf(Error)
      expect((err as Error).message).toBe(KEY.invalidAudio)

      expect(fake.snapshot()).toEqual({})
    })
  })

  describe('C7 isMp3Audio 判据（3.1, 3.2）', () => {
    it('audio/mpeg 通过', () => {
      expect(isMp3Audio({ type: 'audio/mpeg', size: 100 })).toBe(true)
    })

    it('别名 audio/mp3 通过（无需后缀）', () => {
      expect(isMp3Audio({ type: 'audio/mp3', size: 100, name: 'blob' })).toBe(true)
    })

    it('type 去空白转小写后命中别名', () => {
      expect(isMp3Audio({ type: ' Audio/X-MPEG-3 ', size: 100, name: 'blob' })).toBe(true)
    })

    it('空 type 但 .mp3 后缀通过', () => {
      expect(isMp3Audio({ type: '', size: 100, name: 'My Tone.MP3' })).toBe(true)
    })

    it('audio/wav 且后缀非 .mp3 被拒', () => {
      expect(isMp3Audio({ type: 'audio/wav', size: 100, name: 'note.wav' })).toBe(false)
    })

    it('空 type 且后缀非 .mp3 被拒', () => {
      expect(isMp3Audio({ type: '', size: 100, name: 'note.wav' })).toBe(false)
    })

    it('恰好 2MB 整合法通过', () => {
      expect(isMp3Audio({ type: 'audio/mpeg', size: MAX_CUSTOM_AUDIO_BYTES })).toBe(true)
    })

    it('超过 2MB 被拒', () => {
      expect(isMp3Audio({ type: 'audio/mp3', size: MAX_CUSTOM_AUDIO_BYTES + 1 })).toBe(false)
    })
  })

  describe('C8 存量非 mp3 记录（3.6）', () => {
    it('读取非 mp3 记录 → 返回 null 且记录被清除', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)
      await seedRawRecord('completed', {
        blob: new Blob([new TextEncoder().encode('legacy')], { type: 'audio/wav' }),
        name: 'legacy.wav',
        type: 'audio/wav',
        size: 6,
        updatedAt: new Date().toISOString(),
      })
      expect((fake.snapshot() as Record<string, unknown>).completed).toBeDefined()

      expect(await getCustomAudio('completed')).toBeNull()
      expect(fake.snapshot()).toEqual({})
    })

    it('存量 mp3 记录照常返回（不被误删）', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)
      await seedRawRecord('approval', {
        blob: new Blob([new TextEncoder().encode('ok')], { type: 'audio/mpeg' }),
        name: 'ok.mp3',
        type: 'audio/mpeg',
        size: 2,
        updatedAt: new Date().toISOString(),
      })

      const got = await getCustomAudio('approval')
      expect(got?.name).toBe('ok.mp3')
      expect(got?.type).toBe('audio/mpeg')
      expect((fake.snapshot() as Record<string, unknown>).approval).toBeDefined()
    })
    it('删除失败（best-effort）被吞 → 仍返回 null 且不抛', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)
      await seedRawRecord('completed', {
        blob: new Blob([new TextEncoder().encode('legacy')], { type: 'audio/wav' }),
        name: 'legacy.wav',
        type: 'audio/wav',
        size: 6,
        updatedAt: new Date().toISOString(),
      })
      // 换装：本次读取的连接放行，best-effort 删除的连接 open 失败（即删除抛错）
      vi.stubGlobal('indexedDB', failingDeleteOpenFactory(fake.indexedDB))

      await expect(getCustomAudio('completed')).resolves.toBeNull()
      expect((fake.snapshot() as Record<string, unknown>).completed).toBeDefined()
    })
  })

  describe('C3 delete 幂等', () => {
    it('删除不存在的 key → resolve 不抛', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)
      await expect(deleteCustomAudio('approval')).resolves.toBeUndefined()
      await expect(deleteCustomAudio('approval')).resolves.toBeUndefined()
      expect(fake.snapshot()).toEqual({})
    })

    it('put 后 delete → get 返回 null（移除还原内置语义）', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)
      await putCustomAudio('question', mp3File('q.mp3'))
      expect(await getCustomAudio('question')).not.toBeNull()

      await deleteCustomAudio('question')
      expect(await getCustomAudio('question')).toBeNull()
      expect(fake.snapshot()).toEqual({})
    })
  })

  describe('C4 QuotaExceeded 回滚', () => {
    it('put 抛 QuotaExceeded → 抛可显示错误、无残留（get → null）', async () => {
      const fake = createFakeIndexedDB({ quotaOnNextPut: true })
      vi.stubGlobal('indexedDB', fake.indexedDB)

      const err = await putCustomAudio('completed', mp3File('x.mp3')).catch((e: Error) => e)
      expect(err).toBeInstanceOf(Error)
      expect((err as Error).message).toBe(KEY.audioErrorQuota)

      expect(await getCustomAudio('completed')).toBeNull()
      expect(fake.snapshot()).toEqual({})
    })
  })

  describe('C5 覆盖语义（同 kind 二次 put）', () => {
    it('get 返回新值且 updatedAt 更新', async () => {
      const fake = createFakeIndexedDB()
      vi.stubGlobal('indexedDB', fake.indexedDB)

      await putCustomAudio('approval', mp3File('old.mp3', 'first-version'))
      const first = await getCustomAudio('approval')
      const firstUpdatedAt = (fake.snapshot() as Record<string, { updatedAt: string }>).approval.updatedAt

      await putCustomAudio('approval', mp3File('new.mp3', 'second-version-longer'))
      const second = await getCustomAudio('approval')

      expect(first?.name).toBe('old.mp3')
      expect(second?.name).toBe('new.mp3')
      expect(second?.type).toBe('audio/mpeg')
      expect(second?.size).not.toBe(first?.size)

      const secondUpdatedAt = (fake.snapshot() as Record<string, { updatedAt: string }>).approval.updatedAt
      // 覆盖后时间戳不早于首次（ISO 毫秒级，两次写入可能落在同一毫秒，允许相等）
      expect(Date.parse(secondUpdatedAt)).toBeGreaterThanOrEqual(Date.parse(firstUpdatedAt))
      expect(typeof secondUpdatedAt).toBe('string')
    })
  })

  describe('C6 环境不可用（额外）', () => {
    it('indexedDB.open 失败 → put/get 抛可显示错误', async () => {
      const fake = createFakeIndexedDB({ openFails: true })
      vi.stubGlobal('indexedDB', fake.indexedDB)

      const putErr = await putCustomAudio('completed', mp3File('a.mp3')).catch((e: Error) => e)
      expect((putErr as Error).message).toBe(KEY.audioErrorOpenFailed)

      const getErr = await getCustomAudio('completed').catch((e: Error) => e)
      expect(getErr).toBeInstanceOf(Error)
    })

    it('无 indexedDB 全局 → put 抛可显示错误（不崩溃）', async () => {
      vi.unstubAllGlobals()
      const err = await putCustomAudio('completed', mp3File('a.mp3')).catch((e: Error) => e)
      expect(err).toBeInstanceOf(Error)
      expect((err as Error).message).toBe(KEY.audioErrorNoIndexedDb)
    })
  })
})
