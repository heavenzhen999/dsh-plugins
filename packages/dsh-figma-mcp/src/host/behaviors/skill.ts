/**
 * 随包技能提供方：技能发现只扫固定目录，故把包内 `SKILL.md` 直接注册成 provider（不落副本，避免升级后陈旧），`name` / `description` 只在 frontmatter 写一份。
 *
 * @module dsh-figma-mcp/host/behaviors/skill
 */
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  SKILL_NAME_PATTERN,
  assertSkillCandidate,
  assertSkillDefinition,
  type SkillCandidateLike,
  type SkillDefinitionLike,
  type SkillProviderLike,
  type SkillResourceBaseLike,
} from './skill-contract.ts'

/** provider 注册名（`ctx.skills` 内的唯一标识）。 */
export const SKILL_PROVIDER_NAME = 'dsh-figma-mcp'

/** 模型与用户两侧都可调用（与宿主内置随包技能同档）。 */
const INVOCATION = { modelInvocable: true, userInvocable: true } as const

/** 随包技能的排位（宿主 `BUNDLED_SKILL_RANK` 同值：同名时用户目录技能优先）。 */
const BUNDLED_SKILL_RANK = 600

/** 从 `SKILL.md` frontmatter 解析出的路由字段。 */
export interface SkillFrontmatter {
  readonly name: string
  /** 路由描述：写清触发与不触发。 */
  readonly description: string
}

/** 把 Markdown 拆成 frontmatter 头与正文；没有 `---` 包裹的 frontmatter 时返回 `undefined`。 */
export function splitFrontmatter(raw: string): { readonly head: string; readonly body: string } | undefined {
  const normalized = stripBom(raw)
  const lines = normalized.split('\n')
  if (lines[0]?.trim() !== '---') return undefined
  const close = lines.findIndex((line, index) => index > 0 && line.trim() === '---')
  if (close < 0) return undefined
  return { head: lines.slice(1, close).join('\n'), body: lines.slice(close + 1).join('\n') }
}

/** 去掉 frontmatter：经 provider 走 `name` / `description` 字段，正文里保留会让模型看到重复开头。 */
export function stripFrontmatter(raw: string): string {
  const split = splitFrontmatter(raw)
  if (split === undefined) return stripBom(raw)
  return split.body.replace(/^\n+/, '')
}

/** 解析 frontmatter 的 `name` 与 `description`（支持 `>` / `|` 块）；缺键或名字非 kebab-case 即抛错，不退化成一个无从路由的空壳。 */
export function parseFrontmatter(raw: string): SkillFrontmatter {
  const split = splitFrontmatter(raw)
  if (split === undefined) throw new Error('缺少 `---` 包裹的 frontmatter')
  const fields = parseFields(split.head)
  const problems: string[] = []
  const name = fields.get('name')
  const description = fields.get('description')
  if (name === undefined || name === '') problems.push('name')
  else if (!SKILL_NAME_PATTERN.test(name)) problems.push(`name（须 kebab-case，实际 "${name}"）`)
  if (description === undefined || description === '') problems.push('description')
  if (problems.length > 0) throw new Error(`frontmatter 缺少或非法：${problems.join('、')}`)
  return { name: name as string, description: description as string }
}

/** 造一个只含本包技能的 provider：`list` / `get` 每次现读包内文件；读不到或形状不符时抛错，由宿主降级为技能不出现。 */
export function createSkillProvider(skillBodyUrl: URL): SkillProviderLike {
  // 路径由入口注入的 URL 推导：本模块不假设包根布局。
  const path = fileURLToPath(skillBodyUrl)
  const resourceBase: SkillResourceBaseLike = { kind: 'directory', path: dirname(path) }
  return {
    name: SKILL_PROVIDER_NAME,
    async list(): Promise<readonly SkillCandidateLike[]> {
      const header = parseOrThrow(path, await readRaw(path))
      return [
        assertSkillCandidate({
          ...baseFields(resourceBase),
          ...header,
          rank: BUNDLED_SKILL_RANK,
          locator: skillBodyUrl,
        }),
      ]
    },
    async get(): Promise<SkillDefinitionLike> {
      const raw = await readRaw(path)
      const header = parseOrThrow(path, raw)
      return assertSkillDefinition({
        ...baseFields(resourceBase),
        ...header,
        path,
        content: stripFrontmatter(raw),
      })
    },
  }
}

function baseFields(
  resourceBase: SkillResourceBaseLike,
): Pick<SkillCandidateLike, 'invocation' | 'source' | 'provider' | 'resourceBase'> {
  return { invocation: INVOCATION, source: 'bundled', provider: SKILL_PROVIDER_NAME, resourceBase }
}

async function readRaw(path: string): Promise<string> {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    throw new Error(
      `dsh-figma-mcp: 随包技能正文读不到：${path}（插件已装但 SKILL.md 缺失，figma-draw 不会出现在技能目录）`,
      { cause: error },
    )
  }
}

function parseOrThrow(path: string, raw: string): SkillFrontmatter {
  try {
    return parseFrontmatter(raw)
  } catch (error) {
    throw new Error(`dsh-figma-mcp: 随包技能 ${path}：${(error as Error).message}`, { cause: error })
  }
}

function stripBom(raw: string): string {
  return raw.replace(/^\uFEFF/, '')
}

/** 解析 frontmatter 头的标量字段：支持 `key: value`、`key: >`、`key: |`，非 `key:` 形态的行忽略。 */
function parseFields(head: string): Map<string, string> {
  const lines = head.split('\n')
  const fields = new Map<string, string>()
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (line === undefined || /^\s/.test(line)) continue
    const match = /^([A-Za-z0-9_-]+):(.*)$/.exec(line)
    if (match === null) continue
    const key = match[1] as string
    const rest = match[2] as string
    const inline = rest.trim()
    if (inline !== '>' && inline !== '|') {
      if (inline !== '') fields.set(key, unquote(inline))
      continue
    }
    const parts: string[] = []
    let cursor = index + 1
    while (cursor < lines.length) {
      const next = lines[cursor]
      if (next === undefined || !/^\s+\S/.test(next)) break
      parts.push(next.trim())
      cursor += 1
    }
    index = cursor - 1
    fields.set(key, inline === '>' ? parts.join(' ') : parts.join('\n'))
  }
  return fields
}

function unquote(value: string): string {
  const quoted = /^(['"])(.*)\1$/.exec(value)
  return quoted === null ? value : (quoted[2] as string)
}
