/**
 * 包元数据：locale 展示名/描述与 package.json 清单项对齐。
 *
 * @module dsh-figma-mcp/tests/locale-meta
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface LocaleMeta {
  meta: {
    title: string
    description: string
  }
}

const readJson = <T>(relativePath: string): T =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8')) as T

const pkg = readJson<{
  description: string
  exports: Record<string, string>
  files: string[]
}>('../package.json')

const loadLocale = (file: string): LocaleMeta => {
  const url = new URL(`../locale/${file}`, import.meta.url)
  expect(existsSync(url)).toBe(true)
  return readJson<LocaleMeta>(`../locale/${file}`)
}

describe('插件元数据 · locale 与清单声明', () => {
  it('提供可解析的 locale/zh.json 与 locale/en.json，且 meta.title / meta.description 为非空字符串', () => {
    for (const file of ['zh.json', 'en.json']) {
      const locale = loadLocale(file)
      expect(typeof locale.meta.title).toBe('string')
      expect(locale.meta.title.trim().length).toBeGreaterThan(0)
      expect(typeof locale.meta.description).toBe('string')
      expect(locale.meta.description.trim().length).toBeGreaterThan(0)
    }
  })

  it('locale/zh.json 的 meta.title 与 meta.description 与设计取值一致', () => {
    const locale = loadLocale('zh.json')
    expect(locale.meta.title).toBe('Figma MCP')
    expect(locale.meta.description).toBe(
      '通过本机 Figwright 桥读写 Figma 画布：提供 5 个 figma_* 工具、连接测试与状态卡，无需 Personal Access Token。',
    )
  })

  it('locale/en.json 的 meta.title 与 meta.description 与设计取值一致', () => {
    const locale = loadLocale('en.json')
    expect(locale.meta.title).toBe('Figma MCP')
    expect(locale.meta.description).toBe(
      'Read and write the Figma canvas through the Figwright bridge on this machine: five figma_* tools, a connection test, and a status card, with no Personal Access Token required.',
    )
  })

  it('package.json 的 description 与 locale/en.json 的 meta.description 逐字一致', () => {
    const en = loadLocale('en.json')
    expect(pkg.description).toBe(en.meta.description)
  })

  it('package.json 的 exports 将 ./locale/*.json 映射到 ./locale/*.json 且 files 包含 locale', () => {
    expect(pkg.exports['./locale/*.json']).toBe('./locale/*.json')
    expect(pkg.files).toContain('locale')
  })
})
