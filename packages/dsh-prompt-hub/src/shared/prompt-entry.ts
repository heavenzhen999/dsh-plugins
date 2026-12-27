/**
 * dsh-prompt-hub — 条目形状与归一纯函数（`src/shared/` 共用面）。
 *
 * @module dsh-prompt-hub/shared/prompt-entry
 */

/** 标题上限。 */
export const PROMPT_TITLE_MAX_LENGTH = 200

/** 正文上限。 */
export const PROMPT_BODY_MAX_LENGTH = 20_000

/** 单条条目的标签数量上限。 */
export const PROMPT_TAGS_MAX_COUNT = 10

/** 单个标签的字符数上限。 */
export const PROMPT_TAG_MAX_LENGTH = 24

/** 显示标题兜底取正文首行的字符数上限。 */
export const PROMPT_DISPLAY_TITLE_LENGTH = 40

/** 标签分隔符：逗号或空白；兼容中文逗号 `，`——中文输入法下这是最常见的一段误录，不归一就会变成一个长得离谱的标签再被判 `tag-too-long`，提示与用户意图脱节。 */
const TAG_SEPARATOR = /[\s,，]+/u

/** 来源标记：`role` 可选、`capturedAt` 必填（角色不可判定时只记采集时间）。 */
export interface PromptSource {
  readonly role?: 'user' | 'assistant'
  readonly capturedAt: string
}

/** 不变量：`id` 稳定且唯一；`title` 可为空串；`body` 非空；`tags` ≤10、各 ≤24 字符、去重保序；`createdAt` / `updatedAt` 为 ISO 8601 且 `updatedAt ≥ createdAt`。 */
export interface PromptEntry {
  /** `crypto.randomUUID` 生成的稳定标识（由编排层生成，本模块不产）。 */
  readonly id: string
  /** 可为空串；≤200 字符；显示兜底不写回本字段。 */
  readonly title: string
  /** 非空；≤20000 字符。 */
  readonly body: string
  /** ≤10 个，每个 ≤24 字符，去重保序。 */
  readonly tags: readonly string[]
  readonly source?: PromptSource
  /** ISO 8601 采集时间（由编排层写入）。 */
  readonly createdAt: string
  /** ISO 8601 最后更新时间，单调不减（由编排层写入）。 */
  readonly updatedAt: string
}

/** 待归一的草稿：表单与剪藏两条入口共同的上游形状；`tags` 接受原始字符串（表单里的一整行录入）或已拆好的数组，两种形态都由{@link normalizeEntry} 统一成「修剪 + 去重保序」的数组，调用方不必各自解析。 */
export interface PromptDraft {
  readonly title?: string
  readonly body?: string
  readonly tags?: string | readonly string[]
  readonly source?: PromptSource
}

/** 字段级校验错误。 */
export type PromptFieldError =
  | { readonly field: 'body'; readonly reason: 'empty' }
  | { readonly field: 'tags'; readonly reason: 'too-many' | 'tag-too-long'; readonly limit: number }

/** 归一结果：`errors` 为空才可持久化（`tags` 超限时保留原样供回显，不静默裁剪）。 */
export interface NormalizedEntry {
  /** 修剪并按码点截到 200 的标题；可为空串。 */
  readonly title: string
  /** 修剪并按码点截到 20000 的正文；为空串表示该草稿非法（配合 `errors`）。 */
  readonly body: string
  /** 修剪、去重保序后的标签（不裁剪、不截断，超限由 `errors` 表达）。 */
  readonly tags: readonly string[]
  readonly source?: PromptSource
  /** 列表显示标题：标题非空取标题，否则取正文首行前 40 字符（纯派生，不落盘）。 */
  readonly displayTitle: string
  /** 被静默截断的字段；空数组表示原样保留。 */
  readonly truncated: readonly ('title' | 'body')[]
  /** 字段级错误；空数组表示草稿合法。 */
  readonly errors: readonly PromptFieldError[]
}

/** 把任意输入当字符串处理：非字符串（含 `undefined`）一律视为空串。 */
function trimText(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** 按**码点**截断：正则 / `slice` 按 UTF-16 码元切分会把代理对（emoji 等）切成半个，产生孤立码元；先 `Array.from` 拆成码点再拼接即可避免。 */
function truncateCodePoints(text: string, maxLength: number): string {
  const points = Array.from(text)
  return points.length <= maxLength ? text : points.slice(0, maxLength).join('')
}

/** 标签归一：解析分隔符 → 逐项修剪 → 丢空段 → 去重保序。 */
function normalizeTags(input: PromptDraft['tags']): readonly string[] {
  if (input === undefined) return []
  const parts: readonly string[] = typeof input === 'string' ? input.split(TAG_SEPARATOR) : input
  const seen = new Set<string>()
  const tags: string[] = []
  for (const part of parts) {
    // 类型面已收窄为字符串，但运行期仍可能收到混入的非字符串项：跳过而不是把 `"undefined"`
    // 写成标签（静默脏数据比报错更难排查）。
    if (typeof part !== 'string') continue
    const tag = part.trim()
    if (tag === '' || seen.has(tag)) continue
    seen.add(tag)
    tags.push(tag)
  }
  return tags
}

/** 显示标题兜底：正文首行前 40 字符；正文为空时回空串（不编造占位文案）。 */
function fallbackDisplayTitle(body: string): string {
  const firstLine = body.split('\n', 1)[0]?.trim() ?? ''
  return truncateCodePoints(firstLine, PROMPT_DISPLAY_TITLE_LENGTH)
}

/** 归一草稿并给出字段级错误。 */
export function normalizeEntry(draft: PromptDraft): NormalizedEntry {
  const errors: PromptFieldError[] = []
  const truncated: ('title' | 'body')[] = []

  const rawTitle = trimText(draft.title)
  const title = truncateCodePoints(rawTitle, PROMPT_TITLE_MAX_LENGTH)
  if (title !== rawTitle) truncated.push('title')

  const rawBody = trimText(draft.body)
  const body = truncateCodePoints(rawBody, PROMPT_BODY_MAX_LENGTH)
  if (body !== rawBody) truncated.push('body')
  if (body === '') errors.push({ field: 'body', reason: 'empty' })

  const tags = normalizeTags(draft.tags)
  if (tags.length > PROMPT_TAGS_MAX_COUNT) {
    errors.push({ field: 'tags', reason: 'too-many', limit: PROMPT_TAGS_MAX_COUNT })
  }
  // 同一条草稿里多个标签超长只报一条：错误按字段聚合，重复文案对用户没有增量信息。
  if (tags.some((tag) => Array.from(tag).length > PROMPT_TAG_MAX_LENGTH)) {
    errors.push({ field: 'tags', reason: 'tag-too-long', limit: PROMPT_TAG_MAX_LENGTH })
  }

  const displayTitle = title !== '' ? title : fallbackDisplayTitle(body)

  return {
    title,
    body,
    tags,
    ...(draft.source === undefined ? {} : { source: draft.source }),
    displayTitle,
    truncated,
    errors,
  }
}

/** 只做校验的薄封装：返回归一过程中得到的字段级错误（空数组即合法）。 */
export function validateDraft(draft: PromptDraft): readonly PromptFieldError[] {
  return normalizeEntry(draft).errors
}
