import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface LocaleMeta {
  meta: {
    title: string
    description: string
  }
}

const localeUrl = (file: string): URL => new URL(`../locale/${file}`, import.meta.url)

const readLocale = (file: string): LocaleMeta => JSON.parse(readFileSync(localeUrl(file), 'utf8')) as LocaleMeta

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  description: string
  exports: Record<string, unknown>
  files: string[]
}

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.length > 0

describe('插件展示元数据 · 提示词库', () => {
  it('中英文 locale 文件存在且可解析', () => {
    expect(existsSync(localeUrl('zh.json'))).toBe(true)
    expect(existsSync(localeUrl('en.json'))).toBe(true)
    expect(() => readLocale('zh.json')).not.toThrow()
    expect(() => readLocale('en.json')).not.toThrow()
  })

  it('中文 locale 提供设计稿中的展示名与描述', () => {
    const zh = readLocale('zh.json')
    expect(isNonEmptyString(zh.meta?.title)).toBe(true)
    expect(isNonEmptyString(zh.meta?.description)).toBe(true)
    expect(zh.meta.title).toBe('提示词库')
    expect(zh.meta.description).toBe(
      'DeepSeek Harness 的提示词库：输入框旁的提示词按钮、会话内浮层面板与选中文本剪藏，词库数据经本机 host 路由落盘。',
    )
  })

  it('英文 locale 提供对应的展示名与描述', () => {
    const en = readLocale('en.json')
    expect(isNonEmptyString(en.meta?.title)).toBe(true)
    expect(isNonEmptyString(en.meta?.description)).toBe(true)
    expect(en.meta.title).toBe('Prompt library')
    expect(en.meta.description).toBe(
      'Prompt library for DeepSeek Harness: a composer-side prompt button, an in-conversation overlay panel, and clip-to-library, with prompts stored through the host route.',
    )
  })

  it('package.json 的 description 与 locale/en.json 的 meta.description 逐字一致', () => {
    expect(pkg.description).toBe(readLocale('en.json').meta.description)
  })

  it('package.json 导出 locale JSON 并把 locale 目录纳入发布文件', () => {
    expect(pkg.exports['./locale/*.json']).toBe('./locale/*.json')
    expect(pkg.files).toContain('locale')
  })
})
