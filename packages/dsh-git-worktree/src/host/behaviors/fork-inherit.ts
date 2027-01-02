/**
 * 官方「分叉会话」产出的子会话自动继承父会话的 worktree 归属（host 补记链）。
 *
 * @module dsh-git-worktree/host/behaviors/fork-inherit
 */
import { createUserMessage } from '@deepseek-ai/dsh-llm'

/** 本插件在消息 source kind 上的标识（`plugin:<id>`，与 `packages/dsh-git-worktree/src/host/index.ts` 的 `PLUGIN_ID` 同值）。 */
const PLUGIN_ID = 'dsh-git-worktree'

/** `notice.summary` 字段上限 120（上游 `message.ts` 定义）。 */
const NOTICE_SUMMARY_MAX_CHARS = 120

const EVENT_NAME = 'api-session/added'

/** `api-session/added` payload 的最小结构视图（不 import 官方包，逐字段 typeof 判）。 */
export interface ForkInheritSummaryLike {
  readonly sessionId?: unknown
  readonly parentSessionId?: unknown
  readonly origin?: unknown
  readonly cwd?: unknown
}

/** 宿主事件总线的结构视图（范式：`packages/dsh-cost-panel/src/host/behaviors/install.ts` 中 `ActiveSessionTrackerContext` 的结构视图）。 */
export interface ForkInheritEventBus {
  on(event: string, listener: (summary: unknown) => void): (() => void) | undefined
}

/** fork 继承的依赖面：父会话归属查询与幂等补记通道。 */
export interface ForkInheritDeps {
  /** 父会话归属查询：命中 → `{ name, path }`；未命中/不可判定 → `null`（实现方保证恒不抛）。 */
  lookupParent(sessionId: string): Promise<{ name: string; path: string } | null>
  /** 补记（幂等）：等价 `manager.bindExisting` 的窄面，manifest 只增不改。 */
  bind(input: { name: string; path: string; cwd: string; createdBy: string }): Promise<unknown>
  /** 惰性取（加载期服务可能未挂载）；缺失 → `undefined`。 */
  sessionCwd(sessionId: string): string | undefined
  agentOf(sessionId: string): { inject(message: unknown): void } | undefined
  warn(message: string): void
}

/** 注册 host 补记链：同步返回 disposer，绝不抛。 */
export function registerForkInherit(ctx: ForkInheritEventBus, deps: ForkInheritDeps): () => void {
  const off = ctx.on(EVENT_NAME, (raw: unknown) => {
    try {
      void run(raw, deps).catch((error: unknown) => {
        safeWarn(deps, `fork-inherit: unexpected failure: ${describe(error)}`)
      })
    } catch (error: unknown) {
      safeWarn(deps, `fork-inherit: sync failure: ${describe(error)}`)
    }
  })
  return typeof off === 'function' ? off : () => {}
}

async function run(raw: unknown, deps: ForkInheritDeps): Promise<void> {
  const summary = asSummary(raw)
  const childId = pickString(summary.sessionId)
  if (childId === undefined) return

  try {
    const parentId = pickString(summary.parentSessionId)
    if (parentId === undefined) return

    if (summary.origin === 'subagent') return

    const cwd = pickString(summary.cwd) ?? pickString(deps.sessionCwd(childId))
    if (cwd === undefined) return

    const parent = await deps.lookupParent(parentId)
    if (parent === null) return // 未命中一律静默：父无 worktree / 已 brought-back / 已删除

    await deps.bind({ name: parent.name, path: parent.path, cwd, createdBy: childId })
  } catch (error: unknown) {
    notifyFailure(deps, childId, error)
  }
}

/** 失败可见性：优先在**子会话内**注入提示，`agents` 缺席时退化为 host warn。自身绝不抛。 */
function notifyFailure(deps: ForkInheritDeps, childId: string, error: unknown): void {
  const text = `${PLUGIN_ID}：本次分叉未能自动继承 worktree 归属（原因：${describe(error)}）。如需在该 worktree 内继续，请执行 /worktree mode-on reuse <name> <path>。`
  try {
    const agent = deps.agentOf(childId)
    if (agent !== undefined) {
      agent.inject(
        createUserMessage({
          content: [{ type: 'text', text }],
          source: {
            kind: `plugin:${PLUGIN_ID}`,
            form: 'notice',
            summary: boundNoticeSummary(text),
          },
        }),
      )
      return
    }
    safeWarn(deps, text)
  } catch (nested: unknown) {
    // 「catch 块里再抛」同样不得冒泡到 emit 链路。
    safeWarn(deps, `fork-inherit: failure notification failed: ${describe(nested)}`)
  }
}

/** 日志出口的自我防护：`deps.warn` 抛错也不得冒泡。 */
function safeWarn(deps: ForkInheritDeps, message: string): void {
  try {
    deps.warn(message)
  } catch {
    // 日志是最后一道降级出口，其自身失败无处可说：有意静默。
  }
}

/** `notice.summary` 截断到 120 字符内（超长时保留前 117 字符 + 单字符 `…`）。 */
function boundNoticeSummary(text: string): string {
  return text.length <= NOTICE_SUMMARY_MAX_CHARS ? text : `${text.slice(0, NOTICE_SUMMARY_MAX_CHARS - 1)}…`
}

/** payload 收窄：非对象一律视为空摘要（逐字段判空，不做整体校验）。 */
function asSummary(raw: unknown): ForkInheritSummaryLike {
  if (typeof raw !== 'object' || raw === null) return {}
  return raw as ForkInheritSummaryLike
}

function pickString(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

/** 错误摘要：Error 取 `message`，其余取 String 化结果。 */
function describe(error: unknown): string {
  if (error instanceof Error) return error.message
  return typeof error === 'string' ? error : String(error)
}
