import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type LocaleFile = { meta?: { title?: unknown; description?: unknown } }
type PackageManifest = { description?: unknown; exports?: Record<string, unknown>; files?: unknown }

const readJson = <T>(relativePath: string): T =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8')) as T

const EXPECTED_ZH_META = {
  title: '成本面板',
  description:
    'DeepSeek Harness Web GUI 的只读 LLM 服务商余额与会话成本面板：按配置实例在侧栏显示额度条，提供配置页与 session_usage、cost_route_pick 工具。',
}

const EXPECTED_EN_META = {
  title: 'Cost panel',
  description:
    'Read-only LLM provider balance and session cost panel for DeepSeek Harness Web GUI: sidebar quota bars for each configured instance, a settings page, and the session_usage and cost_route_pick tools.',
}

describe('成本面板的 locale 元数据与包清单对齐', () => {
  it('提供可解析的中英文 locale 文件，且 meta.title 与 meta.description 为非空字符串', () => {
    for (const path of ['../locale/zh.json', '../locale/en.json']) {
      const locale = readJson<LocaleFile>(path)
      const title = locale.meta?.title
      const description = locale.meta?.description
      expect(typeof title, `${path} meta.title`).toBe('string')
      expect(typeof description, `${path} meta.description`).toBe('string')
      if (typeof title !== 'string' || typeof description !== 'string') {
        throw new Error(`${path} meta.title / meta.description 必须为字符串`)
      }
      expect(title.trim(), `${path} meta.title`).not.toBe('')
      expect(description.trim(), `${path} meta.description`).not.toBe('')
    }
  })

  it('中文标题与描述与成本面板设计值逐字一致', () => {
    expect(readJson<LocaleFile>('../locale/zh.json')).toEqual({ meta: EXPECTED_ZH_META })
  })

  it('英文标题与描述与成本面板设计值逐字一致', () => {
    expect(readJson<LocaleFile>('../locale/en.json')).toEqual({ meta: EXPECTED_EN_META })
  })

  it('package.json 的 description 与 locale/en.json 的 meta.description 逐字一致', () => {
    const pkg = readJson<PackageManifest>('../package.json')
    const en = readJson<LocaleFile>('../locale/en.json')
    expect(pkg.description).toBe(en.meta?.description)
  })

  it('package.json 声明 locale 导出映射并将 locale 列入发布文件', () => {
    const pkg = readJson<PackageManifest>('../package.json')
    expect(pkg.exports?.['./locale/*.json']).toBe('./locale/*.json')
    expect(pkg.files).toContain('locale')
  })
})
