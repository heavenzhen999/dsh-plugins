import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const HERE = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(HERE, '..')
const SRC_DIR = join(PKG_ROOT, 'src')
const CLIENT_DIR = join(SRC_DIR, 'client')
const SHARED_DIR = join(SRC_DIR, 'shared')

const CLIENT_ROOT_DIRS = ['components', 'behaviors', 'contracts', 'i18n'] as const

const CLIENT_ROOT_FILES = ['index.ts'] as const

function relLabel(absolutePath: string): string {
  return relative(PKG_ROOT, absolutePath).split('\\').join('/')
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? listFiles(path) : [path]
  })
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/.*$/gm, '$1')
}

function segmentsFromSrc(absolutePath: string): string[] {
  return relative(SRC_DIR, absolutePath).split('\\').join('/').split('/')
}

describe('src/client 面落点', () => {
  const clientEntries = readdirSync(CLIENT_DIR, { withFileTypes: true })

  it('根目录只出现 components / behaviors / contracts / i18n 与 index.ts', () => {
    const dirs = clientEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    const strayFiles = clientEntries
      .filter((entry) => !entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => !(CLIENT_ROOT_FILES as readonly string[]).includes(name))

    expect(
      dirs.filter((name) => !(CLIENT_ROOT_DIRS as readonly string[]).includes(name)),
      `${relLabel(CLIENT_DIR)} 下出现根目录允许集外的目录`,
    ).toEqual([])
    expect(strayFiles, `${relLabel(CLIENT_DIR)} 根下只允许 ${CLIENT_ROOT_FILES.join(' / ')}`).toEqual([])
  })

  it('组件统一放在 components/<目录> 下且不再下一级，settings 必备', () => {
    const componentsDir = join(CLIENT_DIR, 'components')
    expect(existsSync(componentsDir), '缺少 src/client/components 目录').toBe(true)
    const componentEntries = readdirSync(componentsDir, { withFileTypes: true })
    expect(
      componentEntries.filter((entry) => !entry.isDirectory()).map((entry) => entry.name),
      'components 根下只允许子目录',
    ).toEqual([])
    expect(
      componentEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      'components/settings 是必备目录',
    ).toContain('settings')

    const files = listFiles(CLIENT_DIR)
    const nested = files
      .filter((path) => {
        const segments = segmentsFromSrc(path)
        if (segments[0] !== 'client') return false
        if (segments[1] === 'components') return segments.length > 4
        if ((CLIENT_ROOT_DIRS as readonly string[]).includes(segments[1])) return segments.length > 3
        return segments.length > 2
      })
      .map(relLabel)
    expect(nested, 'components 下只允许 components/<目录>/<文件>，不得再建下一级').toEqual([])

    const orphanStyles = files
      .filter((path) => path.endsWith('.module.css'))
      .filter((path) => {
        const base = path.slice(0, -'.module.css'.length)
        return ![`${base}.tsx`, `${base}.ts`].some((candidate) => existsSync(candidate))
      })
      .map(relLabel)
    expect(orphanStyles, '.module.css 没有同名同目录的组件文件（样式漂在组件之外）').toEqual([])
  })

  it('浏览器侧不出现 node: 内置模块导入（需求 8.7）', () => {
    const offenders = listFiles(CLIENT_DIR)
      .filter((path) => /\.(?:ts|tsx|mts|cts)$/.test(path) || path.endsWith('.d.ts'))
      .flatMap((path) => {
        const code = stripComments(readFileSync(path, 'utf8'))
        return /(['"])node:/.test(code) ? [relLabel(path)] : []
      })
    expect(offenders, 'src/client 下出现 node: 内置模块导入（渲染期读写必须走本机侧通道）').toEqual([])
  })
})

describe('src/shared 共用面纯度', () => {
  const sharedFiles = existsSync(SHARED_DIR) ? listFiles(SHARED_DIR) : []

  it('不出现 .tsx 与 .module.css', () => {
    const offenders = sharedFiles.filter((path) => path.endsWith('.tsx') || path.endsWith('.module.css')).map(relLabel)
    expect(offenders, 'src/shared 是 host 与 client 共用面，不得承载渲染与样式文件').toEqual([])
  })

  it('不出现 node: 导入与 schemastery 依赖（值导入或类型导入都不许）', () => {
    const nodeHits: string[] = []
    const schemaHits: string[] = []
    for (const path of sharedFiles.filter((candidate) => /\.(?:ts|tsx|mts|cts)$/.test(candidate))) {
      const code = stripComments(readFileSync(path, 'utf8'))
      if (/(['"])node:/.test(code)) nodeHits.push(relLabel(path))
      if (/@deepseek-ai\/schemastery/.test(code)) schemaHits.push(relLabel(path))
    }
    expect(nodeHits, 'src/shared 的共用面不得导入 node: 内置模块（宿主与浏览器两半区共用）').toEqual([])
    // schema 面唯一落点是 `packages/dsh-prompt-hub/src/host/behaviors/config.ts`，方向是「schema 面 ← 值面」，不得反向。
    expect(schemaHits, 'src/shared 出现 schemastery 依赖（值面纯度）').toEqual([])
  })

  it('不出现 react / react-dom 的值导入', () => {
    const offenders = sharedFiles
      .filter((path) => /\.(?:ts|tsx|mts|cts)$/.test(path))
      .filter((path) => {
        const code = stripComments(readFileSync(path, 'utf8'))
        // `import type … from 'react'` 放行；值导入与裸副作用导入都会把渲染依赖拖进共用面。
        const valueImport = /import\s+(?!type\b)(?:[^'"]|\n){0,400}?from\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/
        const bareImport = /import\s*['"]react(?:-dom)?(?:\/[^'"]*)?['"]/
        return valueImport.test(code) || bareImport.test(code)
      })
      .map(relLabel)
    expect(offenders, 'src/shared 出现 react / react-dom 值导入（共用面只放类型、常量与无 IO 纯函数）').toEqual([])
  })
})
