import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { DELETE_KINDS, EDIT_KINDS, READ_KINDS } from '../../../src/host/tools/tool-map.ts'
import { collectBundleProblems } from '../../../scripts/verify-skill-bundle.mjs'

const ROOT = '/repo/packages/dsh-figma-mcp'

describe('随包技能构建守卫', () => {
  it('SKILL.md 在包根、files 覆盖、产物在 lib/ 一级 → 无问题', () => {
    const problems = collectBundleProblems({
      packageRoot: ROOT,
      manifest: { files: ['lib', 'SKILL.md', 'cordis.patch.yml', 'README.md'] },
      exists: () => true,
    })
    expect(problems).toEqual([])
  })

  it('包根缺 SKILL.md → 报缺文件', () => {
    const problems = collectBundleProblems({
      packageRoot: ROOT,
      manifest: { files: ['SKILL.md'] },
      exists: () => false,
    })
    expect(problems.join('\n')).toContain('缺少 SKILL.md')
  })

  it('files 未列出 SKILL.md → 报发布物会漏', () => {
    const problems = collectBundleProblems({
      packageRoot: ROOT,
      manifest: { files: ['lib', 'README.md'] },
      exists: () => true,
    })
    expect(problems.join('\n')).toContain('files 未列出 SKILL.md')
  })

  it('产物挪进子目录（lib/esm/index.js）→ 报产物侧路径漂移', () => {
    const problems = collectBundleProblems({
      packageRoot: ROOT,
      manifest: { files: ['lib', 'SKILL.md'] },
      exists: () => true,
      entryPath: `${ROOT}/lib/esm/index.js`,
    })
    expect(problems.join('\n')).toContain('产物侧路径漂移')
    expect(JSON.stringify(problems)).toContain('lib/SKILL.md')
  })

  it('`*.md` 视为覆盖 SKILL.md', () => {
    const problems = collectBundleProblems({
      packageRoot: ROOT,
      manifest: { files: ['lib', '*.md'] },
      exists: () => true,
    })
    expect(problems).toEqual([])
  })
})

const SKILL_BODY = readFileSync(new URL('../../../SKILL.md', import.meta.url), 'utf8')

function sectionText(body: string, marker: string): string {
  const start = body.indexOf(marker)
  if (start < 0) return ''
  const rest = body.slice(start + marker.length)
  const next = rest.search(/^#{2,3} /m)
  return next < 0 ? rest : rest.slice(0, next)
}

function guideKinds(section: string): string[] {
  return section
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|'))
    .map(
      (line) =>
        line
          .replace(/^\||\|$/g, '')
          .split('|')[0]
          ?.trim() ?? '',
    )
    .filter((cell) => cell !== '' && cell !== 'kind' && !/^:?-{2,}:?$/.test(cell))
    .map((cell) => cell.replace(/`/g, '').trim())
}

const GUIDE_TABLES: ReadonlyArray<{
  marker: string
  name: string
  kinds: readonly string[]
  count: number
}> = [
  { marker: '### 9.2', name: '读取 figma_read', kinds: READ_KINDS, count: 31 },
  { marker: '### 9.3', name: '编辑 figma_edit', kinds: [...EDIT_KINDS], count: 74 },
  { marker: '### 9.4', name: '删除 figma_delete', kinds: [...DELETE_KINDS], count: 8 },
]

const PROJECT_SPEC_PROBES: ReadonlyArray<{ label: string; probe: RegExp }> = [
  { label: 'hex 色值', probe: /#[0-9a-fA-F]{3,8}\b/ },
  { label: 'px/pt 数值', probe: /\b\d+(?:\.\d+)?[ \t]?(?:px|pt)\b/ },
  { label: 'W×H 画板尺寸', probe: /\b\d{2,5}[ \t]*[x×][ \t]*\d{2,5}\b/ },
  { label: '画板尺寸数值', probe: /(?:画板|尺寸)[^\n]{0,8}\d/ },
  { label: '字号数值', probe: /(?:字号|字体)[^\n]{0,8}\d/ },
  { label: '本仓 feature 名', probe: /20261111-figma-tools-context-slim/ },
  { label: '本仓标准路径', probe: /docs\/standards\/[^\s`'")]+\.md/ },
]

function specHits(body: string): string[] {
  return PROJECT_SPEC_PROBES.filter((entry) => entry.probe.test(body)).map((entry) => entry.label)
}

describe('技能正文 · kind → 参数速查（需求 2.1）', () => {
  it('速查节存在，且分列 9.2 / 9.3 / 9.4 三张表', () => {
    expect(SKILL_BODY).toContain('## 9. kind → 参数速查')
    for (const table of GUIDE_TABLES) {
      expect(sectionText(SKILL_BODY, table.marker)).not.toBe('')
    }
  })

  it.each(GUIDE_TABLES)('$name 表覆盖全部 kind 且与常量逐字相等（$count 个）', ({ marker, kinds, count }) => {
    const listed = guideKinds(sectionText(SKILL_BODY, marker))

    expect([...listed].sort()).not.toEqual([])
    expect(listed.length).toBe(count)
    expect(new Set(listed).size).toBe(listed.length)
    expect([...listed].sort()).toEqual([...kinds].sort())
  })
})

describe('技能正文 · 不含项目规格（需求 2.2）', () => {
  it('全篇无 hex 色值、px/pt 数值、画板尺寸数值、字号数值与本仓项目名', () => {
    expect(specHits(SKILL_BODY)).toEqual([])
  })
})

describe('速查断言的有效性（负例）', () => {
  it('kind 名写错一行 → 逐字比对判为不相等（断言不是空转）', () => {
    const mutated = SKILL_BODY.replace('| `outline`', '| `outline2`')
    const listed = guideKinds(sectionText(mutated, '### 9.2'))

    expect(listed).toContain('outline2')
    expect([...listed].sort()).not.toEqual([...READ_KINDS].sort())
  })

  it('规格扫描器能抓到色值、尺寸与项目名（扫描器不是空转）', () => {
    expect(specHits('#1F2933')).toContain('hex 色值')
    expect(specHits('画板 1440×900')).toContain('W×H 画板尺寸')
    expect(specHits('正文字号 16 起')).toContain('字号数值')
    expect(specHits('20261111-figma-tools-context-slim')).toContain('本仓 feature 名')
    expect(specHits('docs/standards/项目标准.md')).toContain('本仓标准路径')
  })
})
