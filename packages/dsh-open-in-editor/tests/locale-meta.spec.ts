import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type LocaleFile = { meta?: { title?: unknown; description?: unknown } }
type PackageManifest = { description?: unknown; exports?: Record<string, unknown>; files?: unknown }

const readJson = <T>(relativePath: string): T =>
  JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8')) as T

const EXPECTED_ZH_META = {
  title: '在编辑器中打开',
  description:
    '在会话「更多」菜单、会话行菜单与工作区「…」菜单提供「在应用中打开」子菜单与顶层「复制目录」行：把会话工作区交给本机检测到的编辑器打开，名册含 35 项内置编辑器，列表随附内联图标；设置卡可开关三个菜单入口，并调整已安装软件的显示与顺序。',
}

const EXPECTED_EN_META = {
  title: 'Open in editor',
  description:
    'Open the session workspace in editors detected on this machine: an Open in submenu in the session More, session-row and workspace-row menus, a top-level Copy directory row, inline icons for the 35-editor catalog, and a settings card for the three menu switches plus installed-app visibility and order.',
}

describe('在编辑器中打开插件的 locale 元数据与包清单对齐', () => {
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

  it('中文标题与描述与在编辑器中打开设计值逐字一致', () => {
    expect(readJson<LocaleFile>('../locale/zh.json')).toEqual({ meta: EXPECTED_ZH_META })
  })

  it('英文标题与描述与在编辑器中打开设计值逐字一致', () => {
    expect(readJson<LocaleFile>('../locale/en.json')).toEqual({ meta: EXPECTED_EN_META })
  })

  it('package.json 的 description 与 locale/en.json 的 meta.description 逐字一致', () => {
    const pkg = readJson<PackageManifest>('../package.json')
    const en = readJson<LocaleFile>('../locale/en.json')
    expect(pkg.description).toBe(en.meta?.description)
  })

  it('locale 元数据与包描述不再含旧「覆盖」/Override 口径', () => {
    const zhMeta = readJson<LocaleFile>('../locale/zh.json').meta?.description ?? ''
    const enMeta = readJson<LocaleFile>('../locale/en.json').meta?.description ?? ''
    const pkg = readJson<PackageManifest>('../package.json').description
    expect(zhMeta).not.toContain('覆盖')
    expect(enMeta).not.toMatch(/override/i)
    expect(typeof pkg).toBe('string')
    expect(pkg).not.toMatch(/override/i)
  })

  it('package.json 声明 locale 导出映射并将 locale 列入发布文件', () => {
    const pkg = readJson<PackageManifest>('../package.json')
    expect(pkg.exports?.['./locale/*.json']).toBe('./locale/*.json')
    expect(pkg.files).toContain('locale')
  })
})
