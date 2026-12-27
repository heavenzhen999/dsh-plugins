/**
 * 测试替身映射表读取助手：解析 `vitest-base.ts` 的替身表与包 `vitest.config.ts` 的 `stubs` 声明。
 *
 * @module scripts/base/scans/stub-table
 */

import { join } from 'node:path'
import { fileExists, readText, REPO_ROOT } from '../core/repo.mjs'

/** 替身映射表所在文件：替身名 → 被替换 specifier 与替身文件名。 */
export const STUB_TABLE_PATH = 'packages/dsh-plugin-shared/vitest-base.ts'

/** 表内单条登记：一行一条、键为替身名字面量。 */
const STUB_TABLE_ENTRY = /^\s*'([\w-]+)':\s*\{\s*specifier:\s*'([^']+)',\s*file:\s*'([^']+)'\s*\},?$/gm

/** 包 `vitest.config.ts` 的替身声明：`stubs: ['a', 'b']`。 */
const STUB_DECLARATION = /stubs:\s*\[([^\]]*)\]/

/** 声明数组里的替身名字面量。 */
const STUB_QUOTED_NAME = /'([\w-]+)'/g

/**
 * 读替身映射表：返回表内逐条登记。
 *
 * @returns {Array<{ key: string, specifier: string, file: string }>}
 */
export function stubTable() {
  const abs = join(REPO_ROOT, STUB_TABLE_PATH)
  if (!fileExists(abs)) return []
  const out = []
  for (const match of readText(abs).matchAll(STUB_TABLE_ENTRY)) {
    out.push({ key: match[1], specifier: match[2], file: match[3] })
  }
  return out
}

/**
 * 某包 `vitest.config.ts` 声明的替身名。
 *
 * @param {{ dir: string }} pkg - `listPackages()` 的元素。
 * @returns {string[]} 替身名，按声明顺序；无声明或无配置文件时为空。
 */
export function packageStubKeys(pkg) {
  const abs = join(REPO_ROOT, 'packages', pkg.dir, 'vitest.config.ts')
  if (!fileExists(abs)) return []
  const match = STUB_DECLARATION.exec(readText(abs))
  if (match === null) return []
  return [...match[1].matchAll(STUB_QUOTED_NAME)].map((item) => item[1])
}
