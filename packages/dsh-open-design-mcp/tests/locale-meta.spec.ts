import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type LocaleFile = { meta?: { title?: unknown; description?: unknown } }
type PackageManifest = { description?: unknown; exports?: Record<string, unknown>; files?: unknown }

const readJson = <T>(relativePath: string): T =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8')) as T

const EXPECTED_ZH_META = {
  title: 'Open Design MCP',
  description:
    '把本机 Open Design 的 MCP 服务器接入 DeepSeek Harness 会话：解析并即时注册粘贴的配置，自动探测端点，并在设置卡中测试连接。',
}

const EXPECTED_EN_META = {
  title: 'Open Design MCP',
  description:
    'Connect the Open Design MCP server running on this machine to DeepSeek Harness sessions: parse and register pasted configuration, probe the endpoint, and test the connection from the settings card.',
}

describe('Open Design MCP 的 locale 元数据与包清单对齐', () => {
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

  it('中文标题与描述与 Open Design MCP 设计值逐字一致，且描述不是标题的重复', () => {
    const locale = readJson<LocaleFile>('../locale/zh.json')
    expect(locale).toEqual({ meta: EXPECTED_ZH_META })
    expect(locale.meta?.description).not.toBe(locale.meta?.title)
  })

  it('英文标题与描述与 Open Design MCP 设计值逐字一致，且描述不是标题的重复', () => {
    const locale = readJson<LocaleFile>('../locale/en.json')
    expect(locale).toEqual({ meta: EXPECTED_EN_META })
    expect(locale.meta?.description).not.toBe(locale.meta?.title)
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
