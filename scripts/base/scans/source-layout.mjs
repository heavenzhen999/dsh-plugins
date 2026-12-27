/**
 * `src/` 布局投影与导入说明符归属：一级目录白名单、面归属与相对导入解析。
 *
 * 只做形态判定，不产出条目、不拼消息、不读环境变量；供 R-PKG / R-TEST / R-CLIENT 等规则共用。
 *
 * @module scripts/base/scans/source-layout
 */

import { posix } from 'node:path'

/**
 * 插件包 `src/` 下允许的一级目录：主机面容器 `host/`（含入口 `host/index.ts`）、浏览器面 `client/` 与共用目录 `shared/`。
 *
 * 与 `docs/项目结构.md` 的插件包速查树一致。
 */
export const PLUGIN_TOP_DIRS = Object.freeze(['host', 'client', 'shared'])

/** 源码直出共享库 `dsh-plugin-shared` 允许的两个一级目录（`NAME-6` 的共享库例外）。 */
export const SHARED_LIB_DIRS = Object.freeze(['host', 'client'])

/** `src/` 根允许的唯一文件（需求 1.1）。 */
export const SRC_ROOT_FILES = Object.freeze(['index.ts'])

/**
 * `src/client/` 根允许的目录：`components/` 是 UI 容器，其余三个是角色目录。
 */
export const CLIENT_TABLE_DIRS = Object.freeze(['components', 'behaviors', 'contracts', 'i18n'])

/** 主机侧面的四个面目录（位于 `src/host/` 下；`index.ts` 与之同属 主机侧面）。 */
export const HOST_FACE_DIRS = Object.freeze(['tools', 'commands', 'routes', 'behaviors'])

/**
 * 该包 `src/` 下允许的一级目录（插件包 `host` / `client` / `shared`；共享库 `host` / `client`）。
 *
 * @param {{ dir: string, isShared: boolean }} pkg - `listPackages()` 的元素。
 * @returns {readonly string[]} 允许的一级目录名（不含根文件）。
 */
export function allowedTopDirs(pkg) {
  return pkg.isShared ? SHARED_LIB_DIRS : PLUGIN_TOP_DIRS
}

/**
 * 把相对本包 `src/` 的 POSIX 路径投影成所在区与面 / 类别。
 *
 * 只做字符串分段归类，不读文件系统、不判容器是否合法：容器层级与平铺由
 * `scripts/check/r-repo/r-repo-layout.mjs` 与 `.repo-lint.yaml` 的布局表处置。根文件（`index.ts`）、
 * 越界的一级目录（含已并入 `host/` 的 `node/`）与共享库的 `shared/` 返回 `undefined`。
 *
 * @param {string} srcRel - 相对本包 `src/` 的 POSIX 路径（如 `host/behaviors/config.ts`）。
 * @param {boolean} isShared - 是否源码直出共享库。
 * @returns {{ zone: 'host' | 'client' | 'shared', hostFace?: string, clientCategory?: string } | undefined}
 *   `zone` 为所在区；插件 `host/<面>/...` 填 `hostFace`，`host/index.ts` 归 `host` 区但不计面，
 *   `client/<类别>/...` 填 `clientCategory`（新结构下类别是 `components` / `behaviors` / `contracts` / `i18n`）；
 *   共享库的 `host/...` 不填面，`client/...` 的类别照常投影。
 */
export function srcPositionOf(srcRel, isShared) {
  if (typeof srcRel !== 'string' || srcRel === '') return undefined
  const parts = srcRel.split('/')
  if (parts.length < 2) return undefined
  const top = parts[0]
  if (top === 'host') {
    if (isShared) return { zone: 'host' }
    const face = parts.length >= 3 && HOST_FACE_DIRS.includes(parts[1]) ? parts[1] : undefined
    return face === undefined ? { zone: 'host' } : { zone: 'host', hostFace: face }
  }
  if (top === 'client') {
    const category = parts.length >= 3 && CLIENT_TABLE_DIRS.includes(parts[1]) ? parts[1] : undefined
    return category === undefined ? { zone: 'client' } : { zone: 'client', clientCategory: category }
  }
  if (top === 'shared') {
    if (isShared) return undefined
    return { zone: 'shared' }
  }
  return undefined
}

/**
 * 把相对说明符解析成「本包 `src/` 之下的目标文件」。
 *
 * 只做字符串归一化（`posix.normalize`），不读文件系统、不解析别名。说明符不是相对导入、
 * 解析结果越出 `packages/<pkg>/src/`、或解析到别的包时一律 `undefined`（由调用方放行，
 * 交其它条款处置）。
 *
 * @param {string} importerRel - 导入方文件的仓库根相对 POSIX 路径。
 * @param {string} specifier - 导入说明符原样字符串。
 * @returns {{ pkgDir: string, relPath: string, srcRel: string } | undefined}
 *   `pkgDir` 如 `dsh-cost-panel`；`relPath` 为 `packages/<pkg>/src/…` 归一化后的仓库根
 *   相对路径；`srcRel` 为 `src/` 之后的相对路径（如 `host/behaviors/config.ts`）。
 */
export function resolveImporterTarget(importerRel, specifier) {
  if (!specifier.startsWith('.')) return undefined
  const resolved = posix.normalize(posix.join(posix.dirname(importerRel), specifier))
  const parts = resolved.split('/')
  if (parts.length < 4 || parts[0] !== 'packages' || parts[2] !== 'src') return undefined
  const importerParts = importerRel.split('/')
  if (importerParts.length >= 4 && importerParts[0] === 'packages' && importerParts[2] === 'src') {
    // 越出本包 `src/`（跨包）同样按 undefined 处置。
    if (importerParts[1] !== parts[1]) return undefined
  }
  return { pkgDir: parts[1], relPath: resolved, srcRel: parts.slice(3).join('/') }
}
