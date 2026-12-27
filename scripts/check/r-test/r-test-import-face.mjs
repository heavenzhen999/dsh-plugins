/**
 * 规则名称：R-TEST-IMPORT-FACE · 测试归属以 spec 的 import 为准
 *
 * 条款：
 * spec 的落点与 import 归属面相容（可归属面按 import 推导：插件 `host/<面>`、共享库 `host`、`client/<类>` 与 `client`；入口、`host/index.ts`、`src/shared/**` 不计，0 面不判）：
 *
 * - 镜像路径须在 `src/` 侧存在。
 * - 跨多面 spec 落入任一面目录或其共同祖先目录。
 * - 镜像下沉路径须在 `src/` 侧存在。
 * - 单面 spec 落入对应面目录。
 *
 *
 * 范围：`packages/* /tests/** /*.{ts,tsx}`、`!packages/* /tests/stubs/**`
 *
 *
 * @module scripts/check/r-test/r-test-import-face.mjs
 */

import { join } from 'node:path'
import { allowedTopDirs } from '../../base/scans/source-layout.mjs'
import { specFaces } from '../../base/scans/test-faces.mjs'
import { dirExists, REPO_ROOT, packages } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-TEST-IMPORT-FACE'

/** 用例文件后缀（`R-TEST-IMPORT-FACE` 只判这些文件）。 */
const TEST_SPEC_SUFFIX = /\.spec\.tsx?$/

function run() {
  const paths = scopedFiles(RULE_NAME)
  for (const pkg of packages) {
    const prefix = `packages/${pkg.dir}/tests/`
    const allowed = new Set(allowedTopDirs(pkg))
    for (const path of paths) {
      if (!path.startsWith(prefix)) continue
      const local = path.split('/').slice(3)
      // 顶层目录越界由 R-REPO-LAYOUT 报出并止于该路径，本判据不叠加。
      if (local.length > 1 && !allowed.has(local[0])) continue
      if (local.length > 1) {
        const parent = local.slice(0, -1).join('/')
        if (!dirExists(join(REPO_ROOT, 'packages', pkg.dir, 'src', parent))) {
          addViolation(RULE_NAME, path, `镜像路径在 src 侧不存在：src/${parent}`)
          continue
        }
      }
      // 只判 spec：非用例辅助文件不参与归属判定。
      if (!TEST_SPEC_SUFFIX.test(path)) continue
      const actual = local.slice(0, -1).join('/')
      const faces = specFaces(pkg, path)
      if (faces.size === 0 || actual === '') continue
      if (faces.size >= 2) {
        if ([...faces].some((face) => actual === face || actual.startsWith(`${face}/`))) continue
        if ([...faces].every((face) => face.startsWith(`${actual}/`))) continue
        addViolation(
          RULE_NAME,
          path,
          `跨 ${faces.size} 个面（${[...faces].sort().join('、')}）的 spec 必须落在其中一个面目录之下或其共同祖先目录，实际在 tests/${actual}/`,
        )
        continue
      }
      const expected = [...faces][0]
      if (actual === expected) continue
      if (actual.startsWith(`${expected}/`)) {
        // 镜像下沉逐段校验：`tests/host/behaviors/sub/` 要求 `src/host/behaviors/sub/` 真实存在。
        if (dirExists(join(REPO_ROOT, 'packages', pkg.dir, 'src', actual))) continue
        addViolation(RULE_NAME, path, `镜像下沉路径在 src 侧不存在：src/${actual}`)
        continue
      }
      addViolation(RULE_NAME, path, `按 import 重算的应落目录是 tests/${expected}/，实际在 tests/${actual}/`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
