/**
 * 测试 spec 的「可归属面」派生（`R-TEST-IMPORT-FACE` / `R-TEST-ROOT-PLACEMENT` 共用）。
 *
 * @module scripts/base/scans/test-faces
 */

import { join } from 'node:path'
import { parseImports, REPO_ROOT } from '../core/repo.mjs'
import { resolveImporterTarget, srcPositionOf } from './source-layout.mjs'

/**
 * spec 的导入归属面集合。
 *
 * 只算「可归属面」：插件包 `host/<面>`（`tools` / `commands` / `routes` / `behaviors`）
 * 与 `client/<类别>` / `client` 各计一面；共享库 `src/host/**` 统一计 `host` 面，
 * `client/<类别>` / `client` 照常。包入口 `index.ts`、`host/index.ts` 与 `src/shared/`
 * 一律不计——它们不为 spec 定义落点，计入面数会把多面 spec 放走。
 *
 * @param {{ dir: string, isShared: boolean }} pkg - `listPackages()` 的元素。
 * @param {string} path - 仓库根相对的测试文件路径。
 * @returns {Set<string>} 面名集合；零 `src/` 导入时为空集。
 */
export function specFaces(pkg, path) {
  const faces = new Set()
  for (const { specifier } of parseImports(join(REPO_ROOT, path))) {
    const target = resolveImporterTarget(path, specifier)
    if (target === undefined || target.pkgDir !== pkg.dir) continue
    const position = srcPositionOf(target.srcRel, pkg.isShared)
    if (position === undefined) continue
    if (position.zone === 'host') {
      if (pkg.isShared) faces.add('host')
      else if (position.hostFace !== undefined) faces.add(`host/${position.hostFace}`)
    } else if (position.zone === 'client') {
      faces.add(position.clientCategory === undefined ? 'client' : `client/${position.clientCategory}`)
    }
  }
  return faces
}
