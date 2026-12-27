/**
 * 宿主 `ctx.skills` 提供方契约的镜像与形状校验：不 import 宿主包以免把宿主 skill 包钉进安装树，契约漂移由运行期校验抛带锚点的错误。
 *
 * @module dsh-figma-mcp/host/behaviors/skill-contract
 */

/** 技能来源桶：`bundled` 表示随包提供，与宿主 `SkillSource` 的常用取值一致。 */
export type SkillSourceLike = 'bundled' | (string & {})

/** 调用控制：`list` / `get` 两侧都要求的是这个二元组。 */
export interface SkillInvocationPolicyLike {
  readonly modelInvocable: boolean
  readonly userInvocable: boolean
}

/** 相对资源基准：技能正文里提到的相对路径按它解析。 */
export type SkillResourceBaseLike =
  | { readonly kind: 'directory'; readonly path: string }
  | { readonly kind: 'url'; readonly url: string }
  | { readonly kind: 'opaque'; readonly description: string }

/** 目录候选（宿主 `SkillCandidate`）：`rank` 参与重名裁决，`locator` 回传给 `get`。 */
export interface SkillCandidateLike {
  readonly path?: string
  readonly name: string
  readonly description: string
  readonly whenToUse?: string
  readonly invocation: SkillInvocationPolicyLike
  readonly source: SkillSourceLike
  readonly provider: string
  readonly resourceBase?: SkillResourceBaseLike
  readonly rank: number
  readonly locator: unknown
}

/** 完整定义（宿主 `SkillDefinition`）：候选字段 + 正文 `content`。 */
export interface SkillDefinitionLike {
  readonly path?: string
  readonly name: string
  readonly description: string
  readonly whenToUse?: string
  readonly invocation: SkillInvocationPolicyLike
  readonly source: SkillSourceLike
  readonly provider: string
  readonly resourceBase?: SkillResourceBaseLike
  readonly content: string
}

/** 提供方（宿主 `SkillProvider`）：`list` 给候选，`get` 给正文。 */
export interface SkillProviderLike {
  readonly name: string
  readonly list: (options?: unknown) => Promise<readonly SkillCandidateLike[]>
  readonly get: (candidate?: unknown, options?: unknown) => Promise<SkillDefinitionLike>
}

/** `ctx.skills` 的极简缝：本包只用到注册一个提供方，以及把 disposer 交给作用域。 */
export interface SkillRegistryLike {
  readonly registerProvider?: (create: () => SkillProviderLike) => () => void
  readonly effect?: (setup: () => (() => void) | void) => unknown
}

/** 契约版本锚点：错误信息里带上它，宿主升级后能直接定位要复核的文件。 */
export const CONTRACT_REFERENCE = '@deepseek-ai/dsh-skill 0.2.1-rc.2'

/** 技能名必须 kebab-case（与宿主 `isSkillName` 同一条正则）。 */
export const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** 校验候选满足宿主目录契约；字段缺失或类型不符时抛出（信息含字段名与契约锚点）。 */
export function assertSkillCandidate(value: unknown): SkillCandidateLike {
  const candidate = value as Partial<SkillCandidateLike> | null
  const problems: string[] = []
  problems.push(...checkIdentity(candidate))
  if (typeof candidate?.rank !== 'number' || !Number.isFinite(candidate.rank)) problems.push('rank 必须是有限数字')
  if (candidate?.locator === undefined) problems.push('locator 不能是 undefined')
  failIfAny(problems, '候选')
  return value as SkillCandidateLike
}

/** 校验完整定义满足宿主加载契约；字段缺失或类型不符时抛出（信息含字段名与契约锚点）。 */
export function assertSkillDefinition(value: unknown): SkillDefinitionLike {
  const definition = value as Partial<SkillDefinitionLike> | null
  const problems: string[] = []
  problems.push(...checkIdentity(definition))
  if (typeof definition?.content !== 'string' || definition.content.trim() === '') {
    problems.push('content 必须是非空字符串')
  }
  failIfAny(problems, '定义')
  return value as SkillDefinitionLike
}

function checkIdentity(value: Partial<SkillCandidateLike> | null | undefined): string[] {
  const problems: string[] = []
  if (typeof value?.name !== 'string' || value.name === '') problems.push('name 必须是非空字符串')
  else if (!SKILL_NAME_PATTERN.test(value.name)) problems.push(`name 必须是 kebab-case（实际 "${value.name}"）`)
  if (typeof value?.description !== 'string' || value.description.trim() === '') {
    problems.push('description 必须是非空字符串')
  }
  if (typeof value?.provider !== 'string' || value.provider === '') problems.push('provider 必须是非空字符串')
  if (typeof value?.source !== 'string' || value.source === '') problems.push('source 必须是非空字符串')
  const invocation = value?.invocation as Partial<SkillInvocationPolicyLike> | undefined
  if (typeof invocation?.modelInvocable !== 'boolean') problems.push('invocation.modelInvocable 必须是布尔')
  if (typeof invocation?.userInvocable !== 'boolean') problems.push('invocation.userInvocable 必须是布尔')
  return problems
}

/** 统一抛错形态：字段清单 + 契约锚点。 */
function failIfAny(problems: readonly string[], kind: string): void {
  if (problems.length === 0) return
  throw new Error(`dsh-figma-mcp: 随包技能${kind}不符合宿主契约（${CONTRACT_REFERENCE}）：${problems.join('；')}`)
}
