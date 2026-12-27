import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const HERE = dirname(fileURLToPath(import.meta.url))

const REPO_ROOT = resolve(HERE, '../../../../..')

const SHARED_MODULES = [
  {
    css: 'packages/dsh-plugin-shared/src/client/components/base/setting-row.module.css',
    exports: 'packages/dsh-plugin-shared/src/client/components/base/classes.ts',
    moduleVar: 'rowCss',
  },
] as const

function moduleClassKeys(relativePath: string): Set<string> {
  const keys = new Set<string>()
  let inComment = false
  for (const raw of readFileSync(resolve(REPO_ROOT, relativePath), 'utf8').split('\n')) {
    if (inComment) {
      if (raw.includes('*/')) inComment = false
      continue
    }
    if (raw.trimStart().startsWith('/*')) {
      if (!raw.includes('*/')) inComment = true
      continue
    }
    if (/^\s/.test(raw)) continue
    for (const match of raw.matchAll(/\.([a-zA-Z][a-zA-Z0-9]*)/g)) keys.add(match[1]!)
  }
  return keys
}

function exportedKeys(relativePath: string, moduleVar: string): Set<string> {
  const keys = new Set<string>()
  const source = readFileSync(resolve(REPO_ROOT, relativePath), 'utf8')
  const pattern = new RegExp(`export const ([a-zA-Z][a-zA-Z0-9]*): string = ${moduleVar}\\.([a-zA-Z][a-zA-Z0-9]*)`, 'g')
  for (const match of source.matchAll(pattern)) {
    // 只取 module 键本身；导出名与键是否同名不在本文件的判据内。
    keys.add(match[2]!)
  }
  return keys
}

/** 真源键集契约：`setting-row.module.css` 的顶层类名集与 `packages/dsh-plugin-shared/src/client/components/base/classes.ts` 的导出键集双向一致。 */
describe('shared 对外键面 module ↔ classes.ts 导出键集双向一致', () => {
  it.each(SHARED_MODULES.map((entry) => [entry.css, entry.exports, entry.moduleVar] as const))(
    '%s 的顶层类名集与 %s 中 %s 的导出键集相等',
    (cssPath, exportsPath, moduleVar) => {
      const inCss = [...moduleClassKeys(cssPath)].sort()
      const inExports = [...exportedKeys(exportsPath, moduleVar)].sort()
      expect(inCss.length, `${cssPath} 未解析出任何顶层类名`).toBeGreaterThan(0)
      expect(inExports.length, `${exportsPath} 未解析出任何 ${moduleVar} 导出键`).toBeGreaterThan(0)
      expect(
        inCss.filter((key) => !inExports.includes(key)),
        `${cssPath} 有未从 ${exportsPath} 导出的类名`,
      ).toEqual([])
      expect(
        inExports.filter((key) => !inCss.includes(key)),
        `${exportsPath} 导出了 ${cssPath} 中不存在的类名`,
      ).toEqual([])
    },
  )
})

describe('插件 CSS token 纪律', () => {
  function cssFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = resolve(dir, entry.name)
      if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : cssFiles(path)
      return entry.name.endsWith('.css') ? [path] : []
    })
  }

  it('全部插件源码 CSS 不得使用页面底色 token（--dsw-alias-bg-base）', () => {
    const packagesDir = resolve(REPO_ROOT, 'packages')
    const hits = readdirSync(packagesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => cssFiles(resolve(packagesDir, entry.name)))
      .filter((file) => readFileSync(file, 'utf8').includes('var(--dsw-alias-bg-base'))
      .map((file) => file.slice(REPO_ROOT.length + 1))
    expect(hits, `以下 CSS 把页面底色当控件面用：\n${hits.join('\n')}`).toEqual([])
  })
})
