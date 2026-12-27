/**
 * 装配体：把「配置 → 注册 → 读数面」串成一条。字段现取不缓存（`.volatile()` 写入不重挂插件，快照会读不到新值）；失败一律转成状态（`unparsed` / `failed`）不阻断启动；配置值含 `env` 不落任何日志。
 *
 * @module dsh-open-design-mcp/host/behaviors/assembly
 */
import type { Context } from '@deepseek-ai/cordis'
import type { McpManagedServerStatus, McpManagedServerView } from '@deepseek-ai/dsh-mcp-manager'
import { Config as ConfigSchema } from './config.ts'
import { mountServer } from './registration.ts'
import { parsePastedConfig } from '../../shared/paste.ts'
import { SERVER_NAME } from '../../shared/server.ts'
import type { ManagedServerView, ResolvedConfigView, StatusReaders } from '../../shared/server.ts'

/** 本插件消费的配置面：两个 volatile 引用，取值形态用结构类型声明（schema 真源在 `host/behaviors/config.ts`）。 */
export type VolatileConfig = {
  enabled: { get(): boolean }
  rawConfig: { get(): string }
}

interface LifecycleSeam {
  effect?: (setup: () => (() => void) | void) => unknown
  on?: (event: string, listener: (...args: unknown[]) => void) => unknown
}

/** 管理器只在本文件用到 `list()`（注册走 `packages/dsh-open-design-mcp/src/host/behaviors/registration.ts`，这里不握写路径）。 */
type ReadonlyListManager = { list(): McpManagedServerView[] }

/** 把管理器 `list()` 的嵌套条目摊平成插件侧视图：`state` 原样透传，`toolCount` 只在已连接支存在，`reason` 缺失时不写该键（`undefined` 交给界面兜底文案）。 */
function flattenView(status: McpManagedServerStatus): ManagedServerView {
  if (status.state === 'connected') {
    return { name: SERVER_NAME, state: status.state, toolCount: status.toolCount }
  }
  const lastError = 'lastError' in status ? status.lastError : undefined
  return typeof lastError === 'string'
    ? { name: SERVER_NAME, state: status.state, reason: lastError }
    : { name: SERVER_NAME, state: status.state }
}

/** 把两个 volatile 字段组装成当前解析视图；调用方每次经 `getResolved()` 现取。 */
function resolvedViewOf(enabled: boolean, raw: string): ResolvedConfigView {
  return { enabled, parsed: raw.trim() === '' ? null : parsePastedConfig(raw) }
}

/** 装配插件并交出路由可读的服务面：`readers` 三个方法可在任何时刻反复调用——`getResolved()` 现读 volatile 字段重解析，`getViews()` 取 `list()` 同步快照，`getMountError()` 回最近一次注册失败原因。 */
export function assemblePlugin(ctx: Context, config?: VolatileConfig): StatusReaders {
  const cfg: VolatileConfig = config ?? ConfigSchema({})

  /** 当前持有的 disposer（不变量：插件存在期间最多一个）。 */
  let dispose: (() => void) | null = null
  /** 最近一次注册失败的原因；成功注册或不该注册时清空。 */
  let mountError: string | null = null

  /** 落掉自己持有的注册：disposer 抛错不能中断停用/卸载流程，故只记一条原因（不含配置值）。 */
  const disposeRegistration = (): void => {
    const current = dispose
    dispose = null
    if (current === null) return
    try {
      current()
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      ctx.logger.warn(`open-design dispose: failed reason=${reason}`)
    }
  }

  const getResolved = (): ResolvedConfigView => {
    // 两个字段一律现取：`.volatile()` 写入只派发事件、不重跑 apply，快照会让新值读不到
    return resolvedViewOf(cfg.enabled.get(), cfg.rawConfig.get())
  }

  const getViews = (): ManagedServerView[] => {
    const manager: ReadonlyListManager | null | undefined = ctx.get('mcpManager')
    if (manager === null || manager === undefined || typeof manager.list !== 'function') return []
    const entry = manager.list().find((item) => item.name === SERVER_NAME)
    return entry === undefined ? [] : [flattenView(entry.status)]
  }

  const getMountError = (): string | null => mountError

  /** 按当前配置重放注册：只有「启用 + 原文非空 + 解析成功」三条同时成立才注册，其余一律落掉旧注册，`mountError` 同时清空。 */
  const sync = (): void => {
    const resolved = getResolved()
    const server = resolved.enabled && resolved.parsed !== null && resolved.parsed.ok ? resolved.parsed.server : null

    if (server === null) {
      disposeRegistration()
      mountError = null
      return
    }

    const result = mountServer(ctx, server)
    if (result.ok) {
      dispose = result.dispose
      mountError = null
      return
    }

    // 失败时 mountServer 已落掉自己的旧注册：这里不再持有任何 disposer，原因留给 getMountError()
    dispose = null
    mountError = result.message
  }

  const seam = ctx as unknown as LifecycleSeam

  // 首轮注册与清场收拢在同一条 effect 内：卸载时调用 disposer。
  if (typeof seam.effect === 'function') {
    seam.effect.call(ctx, () => {
      sync()
      return () => {
        disposeRegistration()
      }
    })
  } else {
    sync()
  }

  // volatile 写入不重跑 apply：按新值重解析并重注册（注销旧注册在注册器内部完成）
  if (typeof seam.on === 'function') {
    seam.on.call(ctx, 'loader/volatile-update', () => {
      sync()
    })
  }

  return { getResolved, getViews, getMountError }
}
