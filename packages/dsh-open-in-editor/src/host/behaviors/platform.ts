/**
 * dsh-open-in-editor — 平台事实单真源：三平台常量、判定与 Linux XDG 缺省目录。
 *
 * @module dsh-open-in-editor/host/behaviors/platform
 */

export const PLATFORM = {
  darwin: 'darwin',
  win32: 'win32',
  linux: 'linux',
} as const

/** 本包支持的平台（= {@link PLATFORM} 的取值联合）。 */
export type SupportedPlatform = (typeof PLATFORM)[keyof typeof PLATFORM]

/** 平台归一：三平台之外回 `undefined`。 */
export function supportedPlatformOf(platform: NodeJS.Platform): SupportedPlatform | undefined {
  return platform === PLATFORM.darwin || platform === PLATFORM.win32 || platform === PLATFORM.linux
    ? platform
    : undefined
}

/** 是否 macOS：darwin 上命中应用包恒为「系统按应用包打开」（`open -a`），图标走应用包提取。 */
export function isMacPlatform(platform: NodeJS.Platform): boolean {
  return platform === PLATFORM.darwin
}

/** 是否 Windows：注册表读取只在 win32 上跑子进程。 */
export function isWindowsPlatform(platform: NodeJS.Platform): boolean {
  return platform === PLATFORM.win32
}

/** Linux 的 `XDG_DATA_DIRS` 缺省值：用户级目录之后按此顺序查找。 */
export const LINUX_XDG_DATA_DIRS: readonly string[] = ['/usr/local/share', '/usr/share']

/** Linux 的 `XDG_DATA_HOME` 缺省值（相对 `HOME`）：用户级数据目录。 */
export const LINUX_XDG_HOME_SUBDIR = '.local/share'
