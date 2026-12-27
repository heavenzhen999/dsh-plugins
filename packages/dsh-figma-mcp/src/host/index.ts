/**
 * host 半区唯一入口（组合根）：装配桥挂载、随包技能、工具面与两条路由。`config.enabled` 只管包加载后是否注册工具（profile 行开关决定包是否加载），volatile 变更不重跑 `apply`，重挂由本文件的 `loader/volatile-update` 监听器驱动。
 *
 * @module dsh-figma-mcp/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { createBridgeClient, type BridgeChildLike, type BridgeClient } from './behaviors/bridge-client.ts'
import { createBridgeMount, type BridgeMount } from './behaviors/mount.ts'
import { registerFigmaTools, type ImageAdmission, type ToolRegistryCtx } from './tools/index.ts'
import { createSessionPort } from './behaviors/session-port.ts'
import { createSkillProvider } from './behaviors/skill.ts'
import type { SkillRegistryLike } from './behaviors/skill-contract.ts'
import { makeRoutes, type FigmaMcpRouteDeps } from './routes/index.ts'
import { BRIDGE_ENTRY_RELATIVE, BRIDGE_PACKAGE } from '../shared/bridge.ts'

/** 配置面 schema 再导出：loader 经模块根读 `Config`；`enabled` 只决定包加载后是否注册工具。 */
export { Config } from './behaviors/config.ts'

/** 随包技能正文锚点：本文件在 `src/host/`，上两级即包根。 */
const SKILL_BODY_URL = new URL('../../SKILL.md', import.meta.url)

/** 服务依赖：`webServer` 路由、`tools` 原生工具；`attachments` 故意不进 `inject`——截图是可选能力，缺挂载时降级为文本说明，不让整个插件等它。 */
export const inject = ['webServer', 'tools']

/** `ctx` 生命周期缝（极简替身 ctx 可能没有 `effect`）。 */
interface LifecycleSeam {
  effect?: (setup: () => (() => void) | void) => unknown
}

interface ServiceSeam {
  get?: (name: string) => unknown
}

/** 宿主 `SessionStore` 的极简缝：按 id 取会话对象（只用于沿血缘向上查放行）。 */
interface SessionLookupSeam {
  get?: (id: string) => unknown
}

/** `ctx.inject` 的极简缝：scoped 注入，服务缺席时不执行回调（不阻塞本插件加载）。 */
interface InjectSeam {
  inject?: (deps: readonly string[], callback: (scope: unknown) => void) => unknown
}

/** loader 的 volatile 变更事件面（结构面窄化）：真源在宿主 loader 包，不在本包依赖内，故按最小结构面声明。 */
interface VolatileUpdateBus {
  /** 订阅 loader 的 volatile 值变更（返回 disposer，随 fiber 回收）。 */
  on(event: 'loader/volatile-update', listener: () => void): unknown
}

/** `apply` 的配置实例读值面（结构面窄化）：`enabled` 是 volatile 引用，读即时值一律经 `.get()`。 */
interface VolatileConfigSeam {
  readonly enabled: { get(): boolean }
}

/** 解析桥入口绝对路径（三段式，**不猜路径**）。 */
function resolveBridgeEntry(): string | null {
  const requireFromHere = createRequire(import.meta.url)
  try {
    // 该包的 `bin` 指向 `dist/index.mjs`，故包根解析命中即为入口。
    const resolved = requireFromHere.resolve(BRIDGE_PACKAGE)
    if (existsSync(resolved)) return resolved
  } catch {
    /* 落到包内入口分支 */
  }
  try {
    const manifest = requireFromHere.resolve(`${BRIDGE_PACKAGE}/package.json`)
    const candidate = join(dirname(manifest), BRIDGE_ENTRY_RELATIVE)
    if (existsSync(candidate)) return candidate
  } catch {
    /* 依赖未安装 → 由调用方如实上报 */
  }
  return null
}

/** 桥进程启动适配器（生产实现）：恒用调用方给的命令与参数，禁 npx、禁 shell。 */
function spawnBridge(command: string, args: readonly string[], env: Record<string, string>): BridgeChildLike {
  return spawn(command, [...args], {
    env,
    // MCP stdio server 需要可写 stdin。
    stdio: ['pipe', 'pipe', 'pipe'],
    shell: false,
  }) as unknown as BridgeChildLike
}

/** 包入口的生命周期入口：装配工具面、技能面与路由面，卸载经 ctx.effect 回收。 */
export function apply(ctx: Context, config?: VolatileConfigSeam): void {
  const makeClient = (entryPath: string): BridgeClient =>
    createBridgeClient({ spawn: spawnBridge, resolveEntry: () => entryPath })

  const mount: BridgeMount = createBridgeMount({ resolveEntry: resolveBridgeEntry, createClient: makeClient })

  // 附件服务现取：截图经宿主附件存储留引用（image 块只认引用），未挂载时由 admitImage 降级为文本。
  const readAttachments = (): ImageAdmission | undefined => {
    const seam = ctx as unknown as ServiceSeam
    return typeof seam.get === 'function' ? (seam.get('attachments') as ImageAdmission | undefined) : undefined
  }

  // 会话现取：沿血缘向上查授权需要父会话对象；未装配 sessions 服务时返回 undefined，链查询退化为一跳。
  const readSessionById = (id: string): unknown => {
    const seam = ctx as unknown as ServiceSeam
    const store = typeof seam.get === 'function' ? (seam.get('sessions') as SessionLookupSeam | undefined) : undefined
    return typeof store?.get === 'function' ? store.get(id) : undefined
  }

  // 随包技能：宿主装了就注册；用 scoped 注入而非静态 inject，没装时回调不执行、5 个工具照常注册。
  const injectSeam = ctx as unknown as InjectSeam
  if (typeof injectSeam.inject === 'function') {
    injectSeam.inject(['skills'], (scope) => {
      const skills = scope as SkillRegistryLike
      const registerProvider = skills.registerProvider
      if (typeof registerProvider !== 'function') return
      const disposeProvider = registerProvider(() => createSkillProvider(SKILL_BODY_URL))
      // 作用域销毁时收拢：技能注册与桥/路由同生命周期，不留孤儿 provider。
      if (typeof skills.effect === 'function') skills.effect(() => () => disposeProvider())
    })
  }

  // 工具面：`config.enabled` 为真才注册 5 个 `figma_*`（假 → 0 个，路由照常；桥由首次需要的调用懒挂载）。
  const registerTools = (): (() => void) =>
    registerFigmaTools(
      ctx as unknown as ToolRegistryCtx,
      {
        call: (tool, args) => mount.call(tool, args),
        status: () => mount.status(),
        listFiles: () => mount.listFiles(),
        attachments: readAttachments,
      },
      createSessionPort({ resolveSession: readSessionById }),
    )

  /** 门控判据：省略 config 时按 schema 默认值（`enabled=true`）；读即时值一律经 `.get()`。 */
  const toolsEnabled = (): boolean => config === undefined || config.enabled.get() === true

  // 工具注册态的挂/摘：门未变则不动（幂等），门变化时 dispose-before-register。
  let disposeTools: (() => void) | undefined
  const syncTools = (): void => {
    if (toolsEnabled()) {
      if (disposeTools === undefined) disposeTools = registerTools()
      return
    }
    if (disposeTools === undefined) return
    disposeTools()
    disposeTools = undefined
  }

  // 两条路由的依赖：挂载状态每请求现取；探测走挂载面的 `probe`（复用常驻客户端）。
  const routeDeps: FigmaMcpRouteDeps = {
    mountStatus: () => mount.status(),
    probe: () => mount.probe(),
  }

  const seam = ctx as unknown as LifecycleSeam

  // 工具注册 + 路由注册（不门控）+ volatile 重挂订阅，收拢在同一条 effect 内，卸载时一并释放。
  if (typeof seam.effect === 'function') {
    seam.effect.call(ctx, () => {
      syncTools()
      const disposers = makeRoutes(routeDeps).routes.map((route) => ctx.webServer.register(route))
      const events = ctx as unknown as VolatileUpdateBus
      const off = events.on('loader/volatile-update', () => {
        syncTools()
      })
      return () => {
        for (const dispose of disposers) dispose()
        if (typeof off === 'function') off()
        if (disposeTools !== undefined) {
          disposeTools()
          disposeTools = undefined
        }
        void mount.dispose()
      }
    })
  } else {
    syncTools()
  }
}
