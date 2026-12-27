/**
 * dsh-open-in-editor — host half。
 *
 * @module dsh-open-in-editor/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { isDirectoryPath } from '@heavenzhen999/dsh-plugin-shared'
import type { Config } from '../shared/types/index.ts'
import { makeEditorRuntime } from './behaviors/editors.ts'
import { makeIconStore } from './behaviors/icons.ts'
import { makeLastOpenedStore, type StorageDomainFacility } from './behaviors/last-opened-store.ts'
import { makeRoutes } from './routes/index.ts'

/** 服务依赖：webServer（路由注册）+ subprocess（用 ctx.subprocess.resolveExecutable 解析可执行文件，属硬激活门）。 */
export const inject = ['webServer', 'subprocess']

/**
 * 重新导出 schema 与值面接口：loader 从**模块根导出**读 `Config`（`resolveConfig(fiber.runtime, …)`），
 * 官方 `dsh-settings` 由此投影 volatile 字段派生设置表单（命名空间 = profile 条目 id `heavenzhen999-dsh-open-in-editor`，
 * 见 `cordis.patch.yml`）。
 */
export { Config } from './behaviors/config.ts'

interface VolatileUpdateBus {
  /** 订阅 loader 的 volatile 值变更（返回 disposer，随 fiber 回收）。 */
  on(event: 'loader/volatile-update', listener: () => void): unknown
}

function menuInjectionEnabled(config: Config): boolean {
  return config.showMenuItems.get() === true || config.showWorkspaceMenu.get() === true
}

/** apply：按 OR 门（showMenuItems ∨ showWorkspaceMenu）注册/摘除路由，并在 volatile 值变更时重判。 */
export function apply(ctx: Context, config: Config): void {
  let disposeRoutes: (() => void) | undefined

  // 内置编辑器运行时只装配一次、寿命随 fiber：探测 / 启动 / SSH 判据都走真实宿主面，不注入替身。
  const editorRuntime = makeEditorRuntime(ctx)
  // 图标存储同样装配一次后注入路由：缓存随 fiber，路由按设置重挂不重建。
  const iconStore = makeIconStore(editorRuntime)
  // 最近成功打开项存储同样装配一次：首次读写时惰性取宿主 storageDomain，缺席/失败降级不抛错。
  const lastOpenedStore = makeLastOpenedStore({
    storageDomain: () => {
      try {
        return ctx.get('storageDomain') as StorageDomainFacility | undefined
      } catch {
        return undefined
      }
    },
  })
  // 随 fiber 释放幂等关闭（热重载先释放旧装配再建新装配，避免同领域重复打开冲突）。
  ctx.effect(() => () => lastOpenedStore.close(), 'open-in-editor: last-opened-store')

  const sync = (): void => {
    if (disposeRoutes !== undefined) {
      disposeRoutes()
      disposeRoutes = undefined
    }
    if (!menuInjectionEnabled(config)) return
    disposeRoutes = ctx.effect(() => {
      const disposers = makeRoutes({
        dirExists: isDirectoryPath,
        editorRuntime,
        iconStore,
        lastOpenedStore,
      }).routes.map((route) => ctx.webServer.register(route))
      return () => {
        for (const dispose of disposers) dispose()
      }
    }, 'open-in-editor: routes')
  }

  // 变更通知入口：loader 的 `loader/volatile-update` 事件 → 重判注册级事实（路由挂/摘）。
  const events = ctx as unknown as VolatileUpdateBus
  events.on('loader/volatile-update', () => {
    sync()
  })
  sync()
}
