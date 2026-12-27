/**
 * host 半区唯一入口（组合根）：导出 loader 认的三个契约符号（`Config` / `inject` / `apply`），`apply` 转给装配体；装配实现不在本文件（值导出受门面白名单约束，而集成测试与路由装配点要直接拿 `StatusReaders`）。volatile 写入不重跑 `apply`，注册重放由装配体驱动。
 *
 * @module dsh-open-design-mcp/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import { lstat, readFile, readdir } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { assemblePlugin } from './behaviors/assembly.ts'
import type { VolatileConfig } from './behaviors/assembly.ts'
import { detectServer } from './behaviors/autodetect.ts'
import type { StatKind } from './behaviors/autodetect.ts'
import { DEFAULT_PROBE_TIMEOUT_MS, runProbe } from './behaviors/probe.ts'
import { makeRoutes } from './routes/index.ts'
import type { DetectOutcome } from '../shared/server.ts'

/** 设置表单 schema 的包根再导出：loader 从模块根读它，故必须原样再导出（不得别名、不得内联）。 */
export { Config } from './behaviors/config.ts'

/** 模块级服务依赖：`webServer` 挂三条路由；本插件不注册模型工具（MCP 工具由 `mcpManager` 挂载），故刻意不声明 `tools`——声明用不到的服务只会让插件在宿主早期启动时无端等待。 */
export const inject = ['webServer']

interface LifecycleSeam {
  effect?: (setup: () => (() => void) | void, label?: string) => unknown
  webServer?: { register(route: WebRoute): () => void }
}

/** 路径缺失（而非权限等其它错误）的判定：`statKind` 三分结论里唯一需要错误码的地方。 */
function isMissingPath(error: unknown): boolean {
  const code = (error as { code?: unknown }).code
  return code === 'ENOENT' || code === 'ENOTDIR'
}

/** 端点候选的 `stat` 结论：套接字 / 存在但非套接字 / 不存在。 */
async function statKindOf(path: string): Promise<StatKind> {
  try {
    const info = await lstat(path)
    return info.isSocket() ? 'socket' : 'file'
  } catch (error) {
    // 权限等非「缺失」错误说明路径确实存在，只是不是可连的套接字
    return isMissingPath(error) ? 'missing' : 'file'
  }
}

/** 自动填充的真实实现面（唯一注入点）：`tmpDirs` 首个取 `$TMPDIR`、其后 `/tmp` 回退（顺序即候选优先级），`statKind` 逐路径注入以便逻辑里不出现直接的 `fs` 调用。 */
function makeDetect(): () => Promise<DetectOutcome> {
  return () =>
    detectServer({
      homeDir: homedir(),
      tmpDirs: [tmpdir(), '/tmp'],
      readJson: async (path) => JSON.parse(await readFile(path, 'utf8')) as unknown,
      readDir: (path) => readdir(path),
      statKind: statKindOf,
    })
}

/** apply：host 侧装配入口——先取读数面，再挂路由；路由从不自己读配置。 */
export function apply(ctx: Context, config?: VolatileConfig): void {
  const readers = assemblePlugin(ctx, config)

  const seam = ctx as unknown as LifecycleSeam
  // 必需服务直接属性读取（`inject` 已声明）；极简替身 ctx 读到 undefined 时安静退化。
  const webServer: LifecycleSeam['webServer'] = ctx.webServer
  // 宿主没给 webServer 或 effect 时不挂路由，也不阻断插件启动。
  if (webServer === undefined || typeof webServer.register !== 'function') return
  if (typeof seam.effect !== 'function') return

  // 注册三条、卸载摘除：注册与 disposer 收拢在同一条 effect 内
  seam.effect.call(
    ctx,
    () => {
      const { routes } = makeRoutes({
        readers,
        // 拿到条目后怎么探由装配点决定：预算 15000 ms，探测结果记一条插件日志
        probe: (server) => runProbe(ctx, server, DEFAULT_PROBE_TIMEOUT_MS, { log: (line) => ctx.logger.info(line) }),
        detect: makeDetect(),
      })
      const disposers = routes.map((route) => webServer.register(route))
      return () => {
        for (const dispose of disposers) dispose()
      }
    },
    'dsh-open-design-mcp: routes',
  )
}
