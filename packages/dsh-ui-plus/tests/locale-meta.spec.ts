import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const readJson = (relativePath: string): unknown =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8'))

const expectMeta = (value: unknown): void => {
  expect(value).toBeTypeOf('object')
  expect(value).not.toBeNull()
  const meta = (value as { meta?: unknown }).meta
  expect(meta).toBeTypeOf('object')
  expect(meta).not.toBeNull()
  const { title, description } = meta as { title?: unknown; description?: unknown }
  expect(typeof title).toBe('string')
  expect(typeof description).toBe('string')
  expect((title as string).length).toBeGreaterThan(0)
  expect((description as string).length).toBeGreaterThan(0)
}

describe('dsh-ui-plus locale metadata', () => {
  it('ships parseable zh and en locale files with non-empty meta fields', () => {
    expectMeta(readJson('../locale/zh.json'))
    expectMeta(readJson('../locale/en.json'))
  })

  it('provides the Chinese title and description from the design table', () => {
    const zh = readJson('../locale/zh.json') as { meta: { title: string; description: string } }
    expect(zh.meta.title).toBe('界面增强')
    expect(zh.meta.description).toBe(
      'DeepSeek Harness Web GUI 增强：收紧侧边栏展开态的垂直占用，并把脚部动作槽改为每插件一排，由设置卡总开关控制。',
    )
  })

  it('provides the English title and description from the design table', () => {
    const en = readJson('../locale/en.json') as { meta: { title: string; description: string } }
    expect(en.meta.title).toBe('UI enhancements')
    expect(en.meta.description).toBe(
      'DeepSeek Harness Web GUI enhancements: a more compact expanded sidebar layout and a one-plugin-per-row footer action slot, controlled by a settings-card switch.',
    )
  })

  it('keeps package.json description verbatim equal to locale/en.json meta.description', () => {
    const en = readJson('../locale/en.json') as { meta: { description: string } }
    const manifest = readJson('../package.json') as { description?: unknown }
    expect(manifest.description).toBe(en.meta.description)
  })

  it('exports the locale JSON pattern and includes locale in published files', () => {
    const manifest = readJson('../package.json') as {
      exports?: Record<string, unknown>
      files?: unknown
    }
    expect(manifest.exports?.['./locale/*.json']).toBe('./locale/*.json')
    expect(Array.isArray(manifest.files)).toBe(true)
    expect(manifest.files).toContain('locale')
  })
})
