/** locale 元数据与清单对齐：双语文件存在可解析、meta 字段非空且为设计值，package.json 声明导出与发布文件项。 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const PKG_ROOT = new URL('../', import.meta.url)

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(new URL(rel, PKG_ROOT), 'utf8'))
}

const pkg = readJson('package.json') as {
  description: string
  exports: Record<string, unknown>
  files: string[]
}

const zh = readJson('locale/zh.json') as { meta?: { title?: unknown; description?: unknown } }
const en = readJson('locale/en.json') as { meta?: { title?: unknown; description?: unknown } }

describe('locale 元数据与包清单契约', () => {
  it('zh.json 与 en.json 的 meta.title 与 meta.description 均为非空字符串', () => {
    for (const [lang, locale] of [
      ['zh', zh],
      ['en', en],
    ] as const) {
      const title = locale.meta?.title
      const description = locale.meta?.description
      expect(typeof title, `${lang} meta.title 类型`).toBe('string')
      expect(typeof description, `${lang} meta.description 类型`).toBe('string')
      if (typeof title !== 'string' || typeof description !== 'string') {
        throw new Error(`${lang} meta.title / meta.description 必须为字符串`)
      }
      expect(title.trim().length, `${lang} meta.title 非空`).toBeGreaterThan(0)
      expect(description.trim().length, `${lang} meta.description 非空`).toBeGreaterThan(0)
    }
  })

  it('zh.json 的标题与描述等于设计值', () => {
    expect(zh.meta?.title).toBe('声音提醒')
    expect(zh.meta?.description).toBe(
      'DeepSeek Harness Web GUI 的会话事件声音提醒：在会话树全部空闲、向你提问或请求授权时播放包内语音。',
    )
  })

  it('en.json 的标题与描述等于设计值', () => {
    expect(en.meta?.title).toBe('Sound notifications')
    expect(en.meta?.description).toBe(
      'Session event audio notifications for DeepSeek Harness Web GUI: play bundled voice clips when the session tree becomes idle, asks a question, or requests approval.',
    )
  })

  it('package.json 的 description 与 locale/en.json 的 meta.description 逐字一致', () => {
    expect(pkg.description).toBe(en.meta?.description)
  })

  it('package.json 的 exports 将 ./locale/*.json 映射到同路径，files 包含 locale', () => {
    expect(pkg.exports['./locale/*.json']).toBe('./locale/*.json')
    expect(pkg.files).toContain('locale')
  })
})
