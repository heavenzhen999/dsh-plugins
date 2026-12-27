/**
 * 注册器：唯一持有 disposer 的写路径。先注销再注册（管理器对同名注册同步抛错），只传 `transport` / `command` / `args` / `env` / `cwd` 五键（`name` 走第一个参数，派生展示字段不进 entry）；同步返回结果不抛错，每次 mount 恰一条日志且不含任何 `env` 取值。
 *
 * @module dsh-open-design-mcp/host/behaviors/registration
 */
import type { Context } from '@deepseek-ai/cordis'
import type { McpServerRegistration } from '@deepseek-ai/dsh-mcp-manager'
import { SERVER_NAME } from '../../shared/server.ts'
import type { ParsedServer } from '../../shared/server.ts'

/** 挂载结果：成功支带幂等 disposer，失败支带可读文案。 */
export type MountResult = { ok: true; dispose: () => void } | { ok: false; message: string }

/** 管理器不可用时的文案：指出缺的是什么、后果是什么。 */
const MANAGER_MISSING_MESSAGE = `mcp-manager 不可用：宿主未提供注册能力，${SERVER_NAME} 的工具无法出现在可调用列表中`

/** 注册入口的最小形状：管理器缺席时 `ctx.get('mcpManager')` 回 `undefined`，本文件只消费 `register`。 */
type RegistrationManager = { register(name: string, entry: McpServerRegistration): () => void }
type Registration = { dispose: () => void }

/** 本进程内唯一的活动注册：同一 name 只保留一个，注销后置空；前提是单进程单 manager（一 profile 一进程一 manager + 常量 name），故不为它加 manager 键。 */
let active: Registration | null = null

/** 注册一份配置：先注销自身上一次注册，再按五键注册，成功回幂等 disposer；不抛异常（管理器缺席、同名冲突、旧 disposer 抛错都收在返回值里）。 */
export function mountServer(ctx: Context, server: ParsedServer): MountResult {
  const manager: RegistrationManager | null | undefined = ctx.get('mcpManager')
  if (manager === undefined || manager === null || typeof manager.register !== 'function') {
    return fail(ctx, MANAGER_MISSING_MESSAGE, null)
  }

  // 注册前先注销自己上一次的注册：管理器的同名判定是「已配置或已注册」，留着旧注册必定冲突
  const disposeError = disposePrevious()

  let raw: () => void
  try {
    raw = manager.register(SERVER_NAME, toEntry(server))
  } catch (error) {
    // 同名冲突（或管理器内部校验拒绝）的原文照抄，不吞成「未知错误」
    return fail(ctx, describeError(error), disposeError)
  }

  const registration = createRegistration(raw)
  active = registration
  ctx.logger.info(withPreviousError(`open-design register: ok name=${SERVER_NAME}`, disposeError))
  return { ok: true, dispose: registration.dispose }
}

/** 落掉上一次注册，返回旧 disposer 的抛错文案（无旧注册或注销干净时为 `null`）：清场失败不阻断本次注册，错误也不吞。 */
function disposePrevious(): string | null {
  const previous = active
  if (previous === null) return null
  try {
    previous.dispose()
    return null
  } catch (error) {
    // 正常路径下旧 dispose 已先置空自己的引用；这里再兜一次底，避免旧记录残留
    if (active === previous) active = null
    return describeError(error)
  }
}

/** 造一个幂等 disposer：第二次调用是空操作；先置位再调 `raw`，即使管理器侧注销抛错也不会触发第二次副作用。 */
function createRegistration(raw: () => void): Registration {
  let live = true
  const registration: Registration = {
    dispose: () => {
      if (!live) return
      live = false
      if (active === registration) active = null
      raw()
    },
  }
  return registration
}

/** 拼出交给管理器的条目：恰好五键；`transport` 恒为 `stdio`（`ParsedServer` 只描述 stdio 条目），`cwd` 缺省空串。 */
function toEntry(server: ParsedServer): McpServerRegistration {
  return {
    transport: 'stdio',
    command: server.command,
    args: [...server.args],
    env: { ...server.env },
    cwd: server.cwd ?? '',
  }
}

/** 失败支的唯一出口：记一条结论日志（不含 env 取值）并回文案。 */
function fail(ctx: Context, message: string, previousError: string | null): MountResult {
  const line = withPreviousError(`open-design register: failed name=${SERVER_NAME} reason=${message}`, previousError)
  ctx.logger.warn(line)
  return { ok: false, message }
}
function withPreviousError(line: string, previousError: string | null): string {
  return previousError === null ? line : `${line} previousDisposeFailed=${previousError}`
}
function describeError(error: unknown): string {
  if (error instanceof Error) return error.message === '' ? error.name : error.message
  return String(error)
}
