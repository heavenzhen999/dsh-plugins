/**
 * 会话缝：会话级授权只在本模块一处保存。按 `Session.id` 存进程内放行集合——`Session.append` 无 ignorable 通道，插件私有事件扛不过重载；子会话审批策略恒为 `never`，只拿得到父会话 id 才能沿血缘继承。
 *
 * @module dsh-figma-mcp/host/behaviors/session-port
 */
import type { PolicyToolName } from '../tools/tool-map.ts'

/** 宿主 `Session.header` 的最小结构面：本包只用 `parentSession` 判血缘。 */
interface SessionHeaderLike {
  readonly parentSession?: string
}

/** 身份读取所需的宿主 `Session` 最小子集（本包不 import 宿主 session 类型）。 */
interface SessionLike {
  readonly id?: unknown
  readonly header?: SessionHeaderLike
}

/** 沿血缘向上最多走几级；上限只防成环或异常深链，不是业务约束。 */
const MAX_ANCESTOR_HOPS = 8

function idOf(session: unknown): string | undefined {
  const value = (session as SessionLike | undefined)?.id
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/** 父会话 id（fork / subagent 血缘）；无 header 或取值非字符串 → `undefined`。 */
function parentIdOf(session: unknown): string | undefined {
  const value = (session as SessionLike | undefined)?.header?.parentSession
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/** 会话级授权对会话的全部需求（其它模块不得直接触达宿主 `Session` 类型）。 */
export interface FigmaSessionPort {
  /** 本会话自身是否已放行该入口；读取面异常一律降级为「未放行」（照常询问）。 */
  isAllowed(session: unknown, toolName: PolicyToolName): boolean
  /** 本会话或任一连带祖先会话是否已放行该入口；每次调用实时上查，父会话 `forget` 后子会话立即失效。 */
  isAllowedInChain(session: unknown, toolName: PolicyToolName): boolean
  /** 当前会话的父会话 id；根会话返回 `undefined`。 */
  parentSessionId(session: unknown): string | undefined
  /** 记录本会话已放行该入口（破坏性调用成功落地后调用）。 */
  rememberAllow(session: unknown, toolName: PolicyToolName): void
  /** 清空某会话的全部放行记录（撤销入口）。 */
  forget(session: unknown): void
}

/** 生产 adapter 的可选依赖。 */
export interface SessionPortOptions {
  /** 按会话 id 取会话对象；缺失时链查询只能走一跳（再往上要父对象才有 `header.parentSession`）。 */
  readonly resolveSession?: (id: string) => unknown
}

/** 生产 adapter：进程内 `Map<会话 id, 已放行入口集合>`。 */
export function createSessionPort(options: SessionPortOptions = {}): FigmaSessionPort {
  const allowed = new Map<string, Set<PolicyToolName>>()
  const isAllowedById = (id: string, toolName: PolicyToolName): boolean => allowed.get(id)?.has(toolName) ?? false

  return {
    isAllowed(session: unknown, toolName: PolicyToolName): boolean {
      const id = idOf(session)
      return id === undefined ? false : isAllowedById(id, toolName)
    },

    isAllowedInChain(session: unknown, toolName: PolicyToolName): boolean {
      const seen = new Set<string>()
      let currentId = idOf(session)
      let currentObject: unknown = session
      for (let hop = 0; hop < MAX_ANCESTOR_HOPS; hop += 1) {
        if (currentId === undefined || seen.has(currentId)) return false
        seen.add(currentId)
        if (isAllowedById(currentId, toolName)) return true
        const parentId = parentIdOf(currentObject)
        if (parentId === undefined) return false
        // 下一轮只按 id 查放行即可命中直接父会话；解析器只用于继续向上拿祖父的 header。
        currentId = parentId
        currentObject = options.resolveSession?.(parentId)
      }
      return false
    },

    parentSessionId(session: unknown): string | undefined {
      return parentIdOf(session)
    },

    rememberAllow(session: unknown, toolName: PolicyToolName): void {
      const id = idOf(session)
      if (id === undefined) return
      const current = allowed.get(id)
      if (current === undefined) {
        allowed.set(id, new Set<PolicyToolName>([toolName]))
        return
      }
      current.add(toolName)
    },

    forget(session: unknown): void {
      const id = idOf(session)
      if (id !== undefined) allowed.delete(id)
    },
  }
}

/** 测试 adapter：额外暴露放行记录、撤销次数与预置面。 */
export interface FakeSessionPort extends FigmaSessionPort {
  readonly remembered: readonly { readonly session: unknown; readonly toolName: PolicyToolName }[]
  readonly forgotten: number
  setAllowed(session: unknown, toolName: PolicyToolName): void
}

/** 测试 adapter：与生产同语义的纯内存替身（同样支持 `resolveSession`）。 */
export function createFakeSessionPort(options: SessionPortOptions = {}): FakeSessionPort {
  const states = new Map<string, Set<PolicyToolName>>()
  const remembered: { session: unknown; toolName: PolicyToolName }[] = []
  let forgotten = 0

  const isAllowedById = (id: string, toolName: PolicyToolName): boolean => states.get(id)?.has(toolName) ?? false

  const remember = (session: unknown, toolName: PolicyToolName): void => {
    const id = idOf(session)
    if (id === undefined) return
    const current = states.get(id)
    if (current === undefined) {
      states.set(id, new Set<PolicyToolName>([toolName]))
      return
    }
    current.add(toolName)
  }

  return {
    remembered,
    get forgotten(): number {
      return forgotten
    },
    isAllowed(session: unknown, toolName: PolicyToolName): boolean {
      const id = idOf(session)
      return id === undefined ? false : isAllowedById(id, toolName)
    },
    isAllowedInChain(session: unknown, toolName: PolicyToolName): boolean {
      const seen = new Set<string>()
      let currentId = idOf(session)
      let currentObject: unknown = session
      for (let hop = 0; hop < MAX_ANCESTOR_HOPS; hop += 1) {
        if (currentId === undefined || seen.has(currentId)) return false
        seen.add(currentId)
        if (isAllowedById(currentId, toolName)) return true
        const parentId = parentIdOf(currentObject)
        if (parentId === undefined) return false
        currentId = parentId
        currentObject = options.resolveSession?.(parentId)
      }
      return false
    },
    parentSessionId(session: unknown): string | undefined {
      return parentIdOf(session)
    },
    rememberAllow(session: unknown, toolName: PolicyToolName): void {
      remembered.push({ session, toolName })
      remember(session, toolName)
    },
    forget(session: unknown): void {
      forgotten += 1
      const id = idOf(session)
      if (id !== undefined) states.delete(id)
    },
    setAllowed(session: unknown, toolName: PolicyToolName): void {
      remember(session, toolName)
    },
  }
}
