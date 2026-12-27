/**
 * `open_in_editor` 持久化领域声明与最近成功打开项的惰性读写 store：领域身份与版本、
 * 单表 `state` 的固定键 `current`、`{ lastEditorId: string }` 记录校验，以及失败降级的
 * 读、写与幂等关闭。
 *
 * @module dsh-open-in-editor/host/behaviors/last-opened-store
 */
import { defineDomain, domainTable, type Domain } from '@deepseek-ai/dsh-storage-domain'
import { z as zod } from 'zod'

/** 领域名：宿主按 `[a-z][a-z0-9_]*` 校验，不允许连字符。 */
export const LAST_OPENED_DOMAIN_NAME = 'open_in_editor' as const

/** 领域格式版本。 */
export const LAST_OPENED_DOMAIN_VERSION = 1 as const

/** 唯一的表名。 */
export const LAST_OPENED_STATE_TABLE = 'state' as const

/** 唯一的记录键。 */
export const LAST_OPENED_STATE_KEY = 'current' as const

/** 单条持久化记录：最近一次成功打开的 editor id（非空字符串）。 */
export const lastOpenedRecordSchema = zod.object({
  lastEditorId: zod.string().min(1),
})

/** 持久化记录（`state/current` 的值）。 */
export interface LastOpenedRecord {
  readonly lastEditorId: string
}

/**
 * 校验一条持久化记录。
 *
 * @param value - 待校验的记录。
 * @returns 校验后的记录。
 * @throws zod 校验错误：`lastEditorId` 缺失、非字符串或为空字符串。
 */
export function parseLastOpenedRecord(value: unknown): LastOpenedRecord {
  return lastOpenedRecordSchema.parse(value)
}

/** `open_in_editor` 领域声明：版本 1、单表 `state`（唯一键 `current`）。 */
export const lastOpenedDomainSpec = defineDomain({
  name: LAST_OPENED_DOMAIN_NAME,
  version: LAST_OPENED_DOMAIN_VERSION,
  tables: {
    [LAST_OPENED_STATE_TABLE]: domainTable<typeof LAST_OPENED_STATE_KEY, LastOpenedRecord>(lastOpenedRecordSchema),
  },
})

/** 宿主领域设施的最小面：store 只用 `open`，真实设施与测试夹具都满足。 */
export interface StorageDomainFacility {
  open(spec: typeof lastOpenedDomainSpec): Promise<Domain<typeof lastOpenedDomainSpec>>
}

/** 最近成功打开项存储：读、写与关闭均不向调用方抛出异常。 */
export interface LastOpenedStore {
  read(): Promise<string | null>
  write(editorId: string): Promise<boolean>
  close(): Promise<void>
}

/**
 * 建一个最近成功打开项存储：首次读或写时惰性打开领域并缓存句柄；服务缺席、打开/读/写失败
 * 分别降级为 `null`/`false`，打开失败不缓存永久失败；关闭幂等并等待未决打开。
 *
 * @param deps - 宿主领域服务读取面（可抛错，内部捕获）。
 * @returns 最近成功打开项存储。
 */
export function makeLastOpenedStore(deps: { storageDomain(): StorageDomainFacility | undefined }): LastOpenedStore {
  let handle: Domain<typeof lastOpenedDomainSpec> | undefined
  let opening: Promise<Domain<typeof lastOpenedDomainSpec> | null> | undefined
  let closing: Promise<void> | undefined

  function openHandle(): Promise<Domain<typeof lastOpenedDomainSpec> | null> {
    if (opening !== undefined) return opening
    const attempt = (async (): Promise<Domain<typeof lastOpenedDomainSpec> | null> => {
      try {
        const facility = deps.storageDomain()
        if (facility === undefined) return null
        const opened = await facility.open(lastOpenedDomainSpec)
        handle = opened
        return opened
      } catch {
        return null
      }
    })().finally(() => {
      if (opening === attempt) opening = undefined
    })
    opening = attempt
    return attempt
  }

  async function ensureHandle(): Promise<Domain<typeof lastOpenedDomainSpec> | null> {
    if (closing !== undefined) {
      try {
        await closing
      } catch {
        // 关闭自身不抛错；此处兜底任何 await 边界。
      }
    }
    if (handle !== undefined) return handle
    return openHandle()
  }

  return {
    async read(): Promise<string | null> {
      try {
        const current = await ensureHandle()
        if (current === null) return null
        const record = current.table(LAST_OPENED_STATE_TABLE).get(LAST_OPENED_STATE_KEY)
        return record === undefined ? null : record.lastEditorId
      } catch {
        return null
      }
    },

    async write(editorId: string): Promise<boolean> {
      let record: LastOpenedRecord
      try {
        record = parseLastOpenedRecord({ lastEditorId: editorId })
      } catch {
        return false
      }
      try {
        const current = await ensureHandle()
        if (current === null) return false
        await current.table(LAST_OPENED_STATE_TABLE).put(LAST_OPENED_STATE_KEY, record)
        return true
      } catch {
        return false
      }
    },

    async close(): Promise<void> {
      if (closing !== undefined) return closing
      const pending = opening
      const task = (async () => {
        if (pending !== undefined) {
          try {
            await pending
          } catch {
            // 打开失败已降级为 null。
          }
        }
        const current = handle
        handle = undefined
        if (current === undefined) return
        try {
          await current.close()
        } catch {
          // 关闭失败不向调用方暴露。
        }
      })().finally(() => {
        if (closing === task) closing = undefined
      })
      closing = task
      return task
    },
  }
}
