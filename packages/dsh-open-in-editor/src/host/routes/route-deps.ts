/**
 * 路由面的共用注入面（跨动作共用助手的落点）。
 *
 * @module dsh-open-in-editor/host/routes/route-deps
 */
import type { EditorRuntime } from '../behaviors/editors.ts'
import type { IconStore } from '../behaviors/icons.ts'
import type { LastOpenedStore } from '../behaviors/last-opened-store.ts'

// 依赖面放在这里而不是面清单 host/routes/index.ts：面 barrel 不得导入同包其它面，否则形成环。
/** 路由面依赖面（组合根注入；两个动作文件共用一份）。 */
export interface RouteDeps {
  /** 目录存在性判定（两条动作路由共用；生产实现 = 共享包 `isDirectoryPath`）。 */
  dirExists: (p: string) => boolean
  editorRuntime: EditorRuntime
  /** 图标存储（组合根注入）：由 `makeIconStore(editorRuntime)` 装配一次，寿命 = fiber。 */
  iconStore: IconStore
  /** 最近成功打开项存储（组合根注入一次，两条动作路由共用同一句柄；存储自身按 fail-open 降级）。 */
  lastOpenedStore: LastOpenedStore
}
