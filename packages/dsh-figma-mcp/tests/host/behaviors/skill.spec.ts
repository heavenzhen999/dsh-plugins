import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  createSkillProvider,
  parseFrontmatter,
  SKILL_PROVIDER_NAME,
  splitFrontmatter,
  stripFrontmatter,
} from '../../../src/host/behaviors/skill.ts'

const SKILL_BODY_URL = new URL('../../../SKILL.md', import.meta.url)

const SKILL_RAW = readFileSync(fileURLToPath(SKILL_BODY_URL), 'utf8')

interface DefinitionLike {
  readonly name: string
  readonly description: string
  readonly provider: string
  readonly source: string
  readonly path?: string
  readonly content: string
  readonly invocation: Readonly<Record<string, boolean>>
  readonly resourceBase?: { readonly kind: string; readonly path: string }
}

describe('frontmatter 解析', () => {
  it('折叠块 `>` 折叠成单行，忽略块外的缩进残留', () => {
    const raw = '---\nname: figma-draw\ndescription: >\n  第一段\n  第二段\n---\n正文'
    expect(parseFrontmatter(raw)).toEqual({ name: 'figma-draw', description: '第一段 第二段' })
  })

  it('单行值与引号包裹', () => {
    expect(parseFrontmatter('---\nname: a-b\ndescription: "带 空格"\n---\n')).toEqual({
      name: 'a-b',
      description: '带 空格',
    })
    expect(parseFrontmatter("---\nname: a-b\ndescription: 'quoted'\n---\n")).toEqual({
      name: 'a-b',
      description: 'quoted',
    })
  })

  it('只认 name/description，其它键忽略', () => {
    const raw = '---\nname: a-b\ndescription: d\nmetadata:\n  anything: true\n---\n'
    expect(parseFrontmatter(raw)).toEqual({ name: 'a-b', description: 'd' })
  })

  it('没有 frontmatter 时抛错', () => {
    expect(() => parseFrontmatter('# 正文')).toThrow('缺少 `---` 包裹的 frontmatter')
  })

  it('缺 name 或 description 时分别报出缺的键', () => {
    expect(() => parseFrontmatter('---\ndescription: d\n---\n')).toThrow('name')
    expect(() => parseFrontmatter('---\nname: a-b\n---\n')).toThrow('description')
  })

  it('name 不是 kebab-case 时抛错并回显实际值', () => {
    expect(() => parseFrontmatter('---\nname: Figma_Draw\ndescription: d\n---\n')).toThrow('kebab-case')
    expect(() => parseFrontmatter('---\nname: Figma_Draw\ndescription: d\n---\n')).toThrow('Figma_Draw')
  })
})

describe('splitFrontmatter / stripFrontmatter', () => {
  it('剥掉首段 frontmatter 与紧随的空行', () => {
    const raw = '---\nname: x\ndescription: y\n---\n\n# 正文\n内容'
    expect(stripFrontmatter(raw)).toBe('# 正文\n内容')
    expect(splitFrontmatter(raw)?.head).toBe('name: x\ndescription: y')
  })

  it('无 frontmatter 时原样返回', () => {
    expect(stripFrontmatter('# 正文\n内容')).toBe('# 正文\n内容')
    expect(splitFrontmatter('# 正文\n内容')).toBeUndefined()
  })

  it('只有起始 `---` 而没有闭合时视为无 frontmatter（不吞正文）', () => {
    const raw = '---\nname: x\n没有闭合'
    expect(stripFrontmatter(raw)).toBe(raw)
  })

  it('容忍 BOM', () => {
    const raw = '\uFEFF---\nname: x\n---\n\n正文'
    expect(stripFrontmatter(raw)).toBe('正文')
  })
})

describe('随包技能 provider', () => {
  it('list 恒返回单候选，字段齐备且 provider/source 可辨', async () => {
    const provider = createSkillProvider(SKILL_BODY_URL)
    const candidates = await provider.list()

    expect(provider.name).toBe(SKILL_PROVIDER_NAME)
    expect(candidates).toHaveLength(1)
    const [candidate] = candidates
    expect(candidate?.provider).toBe(SKILL_PROVIDER_NAME)
    expect(candidate?.source).toBe('bundled')
    expect(candidate?.rank).toBe(600)
    expect(candidate?.locator).toBeInstanceOf(URL)
  })

  it('候选的 name/description 就是 SKILL.md frontmatter 里那份（单一真相）', async () => {
    const header = parseFrontmatter(SKILL_RAW)
    const provider = createSkillProvider(SKILL_BODY_URL)
    const [candidate] = await provider.list()

    expect(candidate?.name).toBe(header.name)
    expect(candidate?.description).toBe(header.description)
    expect(candidate?.description).not.toContain('本仓')
  })

  it('get 读到包内 SKILL.md 正文，frontmatter 已剥离，path 指向包根那份', async () => {
    const provider = createSkillProvider(SKILL_BODY_URL)
    const definition = (await provider.get()) as unknown as DefinitionLike

    expect(definition.name).toBe(parseFrontmatter(SKILL_RAW).name)
    expect(definition.content.startsWith('---')).toBe(false)
    expect(definition.content).toBe(stripFrontmatter(SKILL_RAW))
    expect(definition.path?.endsWith('SKILL.md')).toBe(true)
    expect(definition.resourceBase?.kind).toBe('directory')
    expect(definition.resourceBase?.path).toBe(dirname(definition.path as string))
  })

  it('正文含必须写进技能的三条硬约束（变体克隆、截图自检、绑定漂移）', async () => {
    const provider = createSkillProvider(SKILL_BODY_URL)
    const definition = (await provider.get()) as unknown as DefinitionLike

    expect(definition.content).toContain('变体优先 `clone_node` + `batch`')
    expect(definition.content).toContain('画完必须截图自检')
    expect(definition.content).toContain('[binding-drifted]')
    expect(definition.content).toContain('set_text_range')
  })
})
