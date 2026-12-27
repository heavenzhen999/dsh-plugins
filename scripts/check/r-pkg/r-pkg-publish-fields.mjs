/**
 * 规则名称：R-PKG-PUBLISH-FIELDS · package.json 发布字段与模块入口：私有标记、元数据、dsh 声明与入口映射
 *
 * 条款：
 * 发布字段与模块入口：
 *
 * - 共享包 `private` 必须为 true；插件包不得为 true（字段可省略或为 false）
 * - `description` 必须为非空
 * - `license` 必须为 MIT
 * - `repository.url` 必须合规
 * - `repository.directory` 必须合规
 * - `homepage` 必须为 https 地址
 * - `keywords` 必须为非空数组
 * - `publishConfig.access` 必须为 public
 * - `publishConfig.registry` 必须合规
 * - `dsh.manifestVersion` 必须为 1
 * - 声明了 `dsh.client` 时 `dsh.client.platform` 必须为 web
 * - `dsh.bundle.patch` 必须为 `./cordis.patch.yml`
 * - `type`、`main`、`types` 与 `exports` 必须符合包形态对应的入口映射（共享包 `exports` 非空且直指 `./src/**`；非共享包指向构建产物，并包含 `.`、`./package.json`、`./locale/*.json` 键）
 *
 * 范围：`packages/* /package.json`
 *
 * 检查细则：
 * `repository.url` 固定为 `git+https://github.com/heavenzhen999/dsh-plugins.git`；`publishConfig.registry` 固定为 `https://registry.npmjs.org/`。
 * `repository.directory` 为 `packages/<目录>`；`homepage` 为非空 https 地址；`keywords` 为非空字符串数组；`dsh.bundle.patch` 固定为 `./cordis.patch.yml`。
 * 模块入口：`type` 固定为 `module`；`main` 为 `lib/index.js`；`types` 为 `lib/types/index.d.ts`；`exports` 的 `.` 为 `./lib/types/index.d.ts` / `./lib/index.js`，`./client`（存在时检查）为 `./lib/types/client/index.d.ts` / `./lib/client.js`；`./locale/*.json` 与 `./package.json` 指向自身；共享包 `exports` 每个目标值以 `./src/` 开头。
 *
 * @module scripts/check/r-pkg/r-pkg-publish-fields.mjs
 */

import { hasClientHalf, packages } from '../../base/core/repo.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-PUBLISH-FIELDS'

const PUBLISH_REPOSITORY_URL = 'git+https://github.com/heavenzhen999/dsh-plugins.git'
const PUBLISH_LICENSE = 'MIT'
const PUBLISH_NPM_REGISTRY = 'https://registry.npmjs.org/'
const PUBLISH_BUNDLE_PATCH = './cordis.patch.yml'
const MAIN_ENTRY = 'lib/index.js'
const TYPES_ENTRY = 'lib/types/index.d.ts'
const LOCALE_EXPORT_KEY = './locale/*.json'
const PACKAGE_JSON_EXPORT_KEY = './package.json'
const PRODUCT_TARGETS = {
  '.': { types: './lib/types/index.d.ts', default: './lib/index.js' },
  './client': { types: './lib/types/client/index.d.ts', default: './lib/client.js' },
}

function moduleEntryProblem(json, isShared) {
  if (json.type !== 'module') return '`type` 必须为 module'
  if (isShared) {
    const exportsObject = json.exports
    if (
      exportsObject === null ||
      typeof exportsObject !== 'object' ||
      Array.isArray(exportsObject) ||
      Object.keys(exportsObject).length === 0
    ) {
      return '共享包 `exports` 必须为非空对象'
    }
    for (const [key, target] of Object.entries(exportsObject)) {
      const values =
        typeof target === 'string'
          ? [target]
          : target !== null && typeof target === 'object' && !Array.isArray(target)
            ? Object.values(target)
            : [target]
      for (const value of values) {
        if (typeof value === 'string' && value.startsWith('./src/')) continue
        return `\`exports["${key}"]\` 的 ${String(value)} 未直指 ./src/**`
      }
    }
    return null
  }
  if (json.main !== MAIN_ENTRY) return '`main` 必须为 lib/index.js'
  if (json.types !== TYPES_ENTRY) return '`types` 必须为 lib/types/index.d.ts'
  const exportsObject = json.exports
  if (exportsObject === null || typeof exportsObject !== 'object' || Array.isArray(exportsObject)) {
    return '`exports` 必须为对象'
  }
  for (const key of ['.', PACKAGE_JSON_EXPORT_KEY, LOCALE_EXPORT_KEY]) {
    if (exportsObject[key] === undefined) return `\`exports\` 缺 ${key} 键`
  }
  if (exportsObject[LOCALE_EXPORT_KEY] !== LOCALE_EXPORT_KEY) {
    return '`exports["./locale/*.json"]` 必须为 ./locale/*.json'
  }
  if (exportsObject[PACKAGE_JSON_EXPORT_KEY] !== PACKAGE_JSON_EXPORT_KEY) {
    return '`exports["./package.json"]` 必须为 ./package.json'
  }
  const allowedKeys = new Set(['.', './client', PACKAGE_JSON_EXPORT_KEY, LOCALE_EXPORT_KEY])
  for (const key of Object.keys(exportsObject)) {
    if (allowedKeys.has(key)) continue
    return `\`exports\` 多出 ${key} 键`
  }
  const hasClient = hasClientHalf(json)
  const productKeys = ['.']
  if (hasClient && exportsObject['./client'] !== undefined) productKeys.push('./client')
  for (const key of productKeys) {
    const target = exportsObject[key]
    if (target === null || typeof target !== 'object' || Array.isArray(target)) {
      return `\`exports["${key}"]\` 必须含 types / default 双键`
    }
    const expected = PRODUCT_TARGETS[key]
    for (const sub of ['types', 'default']) {
      if (target[sub] === undefined) return `\`exports["${key}"]\` 缺 ${sub} 子键`
      if (target[sub] !== expected[sub]) return `\`exports["${key}"].${sub}\` 必须为 ${expected[sub]}`
    }
  }
  return null
}

function run() {
  for (const pkg of packages) {
    const file = `packages/${pkg.dir}/package.json`
    const { pkg: json } = pkg
    let privateError
    if (pkg.isShared) {
      if (json.private !== true) privateError = '共享包 `private` 必须为 true'
    } else if (json.private === true) {
      privateError = '插件包 `private` 不得为 true'
    }
    if (privateError !== undefined) addViolation(RULE_NAME, file, privateError)
    const entryProblem = moduleEntryProblem(json, pkg.isShared)
    if (entryProblem !== null) addViolation(RULE_NAME, file, entryProblem)
    if (pkg.isShared) continue
    if (typeof json.description !== 'string' || json.description.trim() === '') {
      addViolation(RULE_NAME, file, '`description` 必须为非空字符串')
    }
    if (json.license !== PUBLISH_LICENSE) addViolation(RULE_NAME, file, '`license` 必须为 MIT')
    if (json.repository?.url !== PUBLISH_REPOSITORY_URL) {
      addViolation(RULE_NAME, file, `\`repository.url\` 必须为 ${PUBLISH_REPOSITORY_URL}`)
    }
    if (json.repository?.directory !== `packages/${pkg.dir}`) {
      addViolation(RULE_NAME, file, `\`repository.directory\` 必须为 packages/${pkg.dir}`)
    }
    if (typeof json.homepage !== 'string' || !/^https:\/\/\S+$/.test(json.homepage)) {
      addViolation(RULE_NAME, file, '`homepage` 必须为非空 https 地址')
    }
    if (
      !Array.isArray(json.keywords) ||
      json.keywords.length === 0 ||
      !json.keywords.every((keyword) => typeof keyword === 'string' && keyword.trim() !== '')
    ) {
      addViolation(RULE_NAME, file, '`keywords` 必须为非空字符串数组')
    }
    if (json.publishConfig?.access !== 'public') {
      addViolation(RULE_NAME, file, '`publishConfig.access` 必须为 public')
    }
    if (json.publishConfig?.registry !== PUBLISH_NPM_REGISTRY) {
      addViolation(RULE_NAME, file, `\`publishConfig.registry\` 必须为 ${PUBLISH_NPM_REGISTRY}`)
    }
    if (json.dsh?.manifestVersion !== 1) {
      addViolation(RULE_NAME, file, '`dsh.manifestVersion` 必须为 1')
    }
    if (hasClientHalf(json) && json.dsh?.client?.platform !== 'web') {
      addViolation(RULE_NAME, file, '`dsh.client.platform` 必须为 web')
    }
    if (json.dsh?.bundle?.patch !== PUBLISH_BUNDLE_PATCH) {
      addViolation(RULE_NAME, file, '`dsh.bundle.patch` 必须为 ./cordis.patch.yml')
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
