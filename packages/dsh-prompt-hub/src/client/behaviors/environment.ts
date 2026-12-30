/**
 * dsh-prompt-hub — 宿主运行环境判定：只按 preload 注入的桌面标记区分桌面端与网页端。
 *
 * @module dsh-prompt-hub/client/behaviors/environment
 */

/** 以宿主 preload 注入的 `dshDesktop` 标记判定桌面端；只做存在性检查，不读写属性值、不修改 host。 */
export function isDesktopRuntime(host: object = globalThis): boolean {
  return 'dshDesktop' in host
}
