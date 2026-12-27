/**
 * 规则名称：R-PKG-DEPS · 包依赖契约：平台包、workspace 协议、依赖方向与共享包声明
 *
 * 条款：
 * 包依赖声明与引用遵守以下契约：
 *
 * - 平台包只能出现在 `peerDependencies` 与 `devDependencies`：…
 * - workspace 包必须写 `workspace:*`：…
 * - 共享包不得依赖插件包：…
 * - 插件包之间不得互相依赖：…
 * - 从共享包导入却未在 package.json 声明依赖：…
 *
 * 范围：`packages/* /package.json`、`packages/!(dsh-plugin-shared)/src/** /*.{ts,tsx}`、`packages/!(dsh-plugin-shared)/tests/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-pkg/r-pkg-deps.mjs
 */

import { join } from 'node:path'
import { parseImports, REPO_ROOT, srcFiles, testFiles, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-DEPS'

const PLATFORM_PREFIX = '@deepseek-ai/dsh-'
const WORKSPACE_PREFIX = '@heavenzhen999/'
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']
const FORBIDDEN_PLATFORM_FIELDS = ['dependencies', 'optionalDependencies']

function run() {
  const shared = packages.find((pkg) => pkg.isShared)
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/package.json`
    const { pkg: json } = pkg
    for (const field of FORBIDDEN_PLATFORM_FIELDS) {
      for (const dep of Object.keys(json[field] ?? {})) {
        if (dep.startsWith(PLATFORM_PREFIX)) {
          addViolation(
            RULE_NAME,
            file,
            `平台包只允许出现在 peerDependencies 与 devDependencies：${dep}（当前在 ${field}）`,
          )
        }
      }
    }
    for (const field of DEPENDENCY_FIELDS) {
      for (const [dep, version] of Object.entries(json[field] ?? {})) {
        if (dep.startsWith(WORKSPACE_PREFIX) && !String(version).startsWith('workspace:')) {
          addViolation(
            RULE_NAME,
            file,
            `workspace 包必须写 workspace:*：${dep}（当前在 ${field} 为 ${String(version)}）`,
          )
        }
      }
    }
    for (const field of DEPENDENCY_FIELDS) {
      for (const dep of Object.keys(json[field] ?? {})) {
        if (!dep.startsWith(WORKSPACE_PREFIX)) continue
        if (dep === pkg.name) continue
        if (shared !== undefined && dep === shared.name) continue
        if (pkg.isShared) {
          addViolation(RULE_NAME, file, `共享包不得依赖插件包：${dep}`)
        } else {
          addViolation(RULE_NAME, file, `插件包之间不得互相依赖：${dep}`)
        }
      }
    }
  }
  if (shared === undefined) return
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const declared = DEPENDENCY_FIELDS.some((field) => pkg.pkg[field]?.[shared.name] !== undefined)
    if (declared) continue
    for (const path of [...srcFiles(pkg), ...testFiles(pkg)]) {
      for (const { specifier, line } of parseImports(join(REPO_ROOT, path))) {
        if (specifier !== shared.name) continue
        addViolation(RULE_NAME, path, `从共享包导入却未在 package.json 声明依赖：${specifier}`, line)
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
