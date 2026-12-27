/**
 * 规则名称：R-PKG-SRC-FACETS · `src/` 面职责与共用面内容约束
 *
 * 条款：
 * `src/` 按运行侧分三档：`host`（含 `src/host/index.ts` 与根入口）只放进程侧，`client` 只放浏览器侧，`shared` 只放共用契约；各档遵守以下禁项：
 *
 * - Node 侧面下不得出现 .tsx 文件
 * - Node 侧面下不得有 react 值导入
 * - 浏览器侧面 src/client 下不得有 node: 内置模块导入
 * - 共用目录 src/shared 下不得出现 .tsx 与 .module.css 文件
 * - 共用目录 src/shared 下不得有 react 值导入
 * - 共用目录 src/shared 下不得有 node: 内置模块导入
 *
 * 范围：`packages/* /src/index.ts`、`packages/* /src/{host,client}/** /*.{ts,tsx,css}`、`packages/!(dsh-plugin-shared)/src/shared/** /*.{ts,tsx,css}`
 *
 * @module scripts/check/r-pkg/r-pkg-src-facets.mjs
 */

import { join } from 'node:path'
import { srcPositionOf } from '../../base/scans/source-layout.mjs'
import { parseImports, REPO_ROOT, TS_FILE, packages } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SRC-FACETS'

const NODE_BUILTINS = ['fs', 'fs/promises', 'path', 'child_process', 'os', 'stream', 'util', 'url', 'crypto']

/** 是否为进程侧内置模块说明符：`node:` 前缀，或内置名本身及其子路径。 */
function isNodeBuiltin(specifier) {
  if (specifier.startsWith('node:')) return true
  return NODE_BUILTINS.some((name) => specifier === name || specifier.startsWith(`${name}/`))
}

/** 该文件中出现的值导入模块说明符（type-only 导入除外）。 */
function valueImportSpecifiers(abs) {
  return parseImports(abs)
    .filter((item) => !item.typeOnly)
    .map((item) => item.specifier)
}

/** 是否为 `react` 值导入（含 `react/jsx-runtime` 一类子路径）。 */
function isReactValueSpecifier(specifier) {
  return specifier === 'react' || specifier.startsWith('react/')
}

/** 某条 `src/` 路径落在哪一档归属。 */
function halfOf(path, pkg) {
  const local = path.split('/').slice(3)
  if (local.length === 1) return local[0] === 'index.ts' ? 'host' : undefined
  return srcPositionOf(local.join('/'), pkg.isShared)?.zone
}

function run() {
  const entries = scopedFiles(RULE_NAME)
  for (const pkg of packages) {
    const prefix = `packages/${pkg.dir}/src/`
    for (const path of entries) {
      if (!path.startsWith(prefix)) continue
      const half = halfOf(path, pkg)
      const file = path.split('/').pop() ?? ''
      const specifiers = TS_FILE.test(path) ? valueImportSpecifiers(join(REPO_ROOT, path)) : []
      if (half === 'host') {
        if (file.endsWith('.tsx')) {
          addViolation(RULE_NAME, path, 'Node 侧面下不得出现 .tsx 文件')
        }
        if (specifiers.some(isReactValueSpecifier)) {
          addViolation(RULE_NAME, path, 'Node 侧面下不得有 react 值导入')
        }
      } else if (half === 'client') {
        if (specifiers.some(isNodeBuiltin)) {
          addViolation(RULE_NAME, path, '浏览器侧面 src/client 下不得有 node: 内置模块导入')
        }
      } else if (half === 'shared') {
        if (file.endsWith('.tsx') || file.endsWith('.module.css')) {
          addViolation(RULE_NAME, path, '共用目录 src/shared 下不得出现 .tsx 与 .module.css 文件')
        }
        if (specifiers.some(isReactValueSpecifier)) {
          addViolation(RULE_NAME, path, '共用目录 src/shared 下不得有 react 值导入')
        }
        if (specifiers.some(isNodeBuiltin)) {
          addViolation(RULE_NAME, path, '共用目录 src/shared 下不得有 node: 内置模块导入')
        }
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
