/**
 * dsh-prompt-hub — client 取数适配与降级；把宿主的词库四端点收成四个薄函数（列 / 建 / 改 / 删），并把所有失败归一成一套封闭分类。
 *
 * @module dsh-prompt-hub/client/behaviors/api
 */
import {
  PROMPT_HUB_API,
  PROMPT_HUB_STATUS_BY_CODE,
  promptByIdPath,
  type CreatePromptRequest,
  type DeletePromptResponse,
  type PromptDegradeReason,
  type PromptHubErrorCode,
  type UpdatePromptRequest,
} from '../../shared/protocol.ts'
import { asRecord as narrowRecord } from '../../shared/record.ts'
import type { PromptEntry } from '../../shared/prompt-entry.ts'
import { ERROR_KEY_BY_CODE, KEY, type PromptHubKey } from '../i18n/index.ts'

/** 失败族：上层只按它分支，拿不到状态码。 */
export type PromptHubApiErrorKind = 'network' | 'guard' | 'write-failed' | 'invalid' | 'not-found' | 'failed'

/** 一次失败的归一形态：族 + 协议码 + 可直接渲染的文案键（没有状态码位）。 */
export interface PromptHubApiError {
  /** 归一后的族（见模块头的七族）。 */
  readonly kind: PromptHubApiErrorKind
  /** 协议侧的封闭错误码：族由它映射而来，保留它是为了让上层能细看而不必猜文案。 */
  readonly code: PromptHubErrorCode
  /** 文案键（`error.*`），由 `code` 经字典映射取得。 */
  readonly key: PromptHubKey
}

/** 数据面降级：缺文件 / 损坏 / 取数失败时的可读态（不是失败，见模块头）。 */
export interface PromptHubDegrade {
  /** 判别位：与失败结果区分开，上层不必再看别的字段。 */
  readonly kind: 'degraded'
  /** 降级原因：`missing` 文件不存在、`corrupt` 文件损坏、`unavailable` 取数失败。 */
  readonly reason: PromptDegradeReason | 'unavailable'
  /** 数据文件绝对路径：用户按它修复后重启即可载入（取数失败时为空串——没有可给的路径）。 */
  readonly path: string
  /** 文案键（`empty.*`）：缺文件给引导态、损坏给只读提示、取数失败给重试提示。 */
  readonly key: PromptHubKey
}

/** 失败分支：四个函数的共用出口。 */
export interface PromptHubApiFailure {
  readonly ok: false
  readonly error: PromptHubApiError
}

/** 接口调用的结果：成功值（可带降级说明）或失败。 */
export type PromptHubApiResult<T> =
  | { readonly ok: true; readonly value: T; readonly degraded?: PromptHubDegrade | null }
  | PromptHubApiFailure

/** 协议错误码 → 失败族满键映射：`Readonly<Record<…>>` 让缺键在编译期报错。 */
const KIND_BY_CODE: Readonly<Record<PromptHubErrorCode, PromptHubApiErrorKind>> = {
  'loopback-denied': 'guard',
  'body-invalid': 'guard',
  'invalid-entry': 'invalid',
  'not-found': 'not-found',
  'store-write-failed': 'write-failed',
  network: 'network',
  unknown: 'failed',
  internal: 'failed',
}

/** 降级原因 → 文案键满键映射（`missing` 给引导态、`corrupt` 给只读提示）。 */
const DEGRADE_KEY_BY_REASON: Readonly<Record<PromptDegradeReason, PromptHubKey>> = {
  missing: KEY.emptyMissing,
  corrupt: KEY.emptyCorrupt,
}

const CODE_BY_STATUS: Readonly<Partial<Record<number, PromptHubErrorCode>>> = {
  400: 'body-invalid',
  403: 'loopback-denied',
  404: 'not-found',
  502: 'network',
  503: 'network',
  504: 'network',
}

/** 由协议码构造归一失败：client 侧失败对象的唯一构造点。 */
export function promptHubFailure(code: PromptHubErrorCode): PromptHubApiFailure {
  return { ok: false, error: { kind: KIND_BY_CODE[code], code, key: ERROR_KEY_BY_CODE[code] } }
}
const failure = promptHubFailure

/** 码是否落在协议封闭联合里：键集直接取自满键状态表，不抄第二份名单。 */
function isErrorCode(value: unknown): value is PromptHubErrorCode {
  return typeof value === 'string' && Object.hasOwn(PROMPT_HUB_STATUS_BY_CODE, value)
}

/** 本半区把「不是对象」记作 `null`：判据取自 `packages/dsh-prompt-hub/src/shared/record.ts`，这里只换标记，不重写判据。 */
const asRecord = (value: unknown): Record<string, unknown> | null => narrowRecord(value) ?? null

/** 条目形状：四个必要字段齐了才可渲染（缺 id 的行无法定位，丢弃而不是整单失败）。 */
function isEntry(value: unknown): value is PromptEntry {
  const row = asRecord(value)
  if (row === null) return false
  return (
    typeof row.id === 'string' &&
    typeof row.title === 'string' &&
    typeof row.body === 'string' &&
    Array.isArray(row.tags)
  )
}

/** 列表成功载荷：条目 + 降级标记（`null` = 数据面正常）。 */
interface LibraryPayload {
  readonly entries: readonly PromptEntry[]
  readonly degraded: PromptHubDegrade | null
}

/** 把列表响应里的降级标记收成可读形态；不认识的标记不当降级。 */
function degradeOf(row: Record<string, unknown>): PromptHubDegrade | null {
  const reason = row.degraded
  if (reason !== 'missing' && reason !== 'corrupt') return null
  return {
    kind: 'degraded',
    reason,
    path: typeof row.path === 'string' ? row.path : '',
    key: DEGRADE_KEY_BY_REASON[reason],
  }
}

/** `GET /prompts` 响应解码；`entries` 不是数组即视为契约解不出。 */
function decodeLibrary(body: unknown): LibraryPayload | null {
  const row = asRecord(body)
  if (row === null || !Array.isArray(row.entries)) return null
  const entries = row.entries.filter(isEntry)
  // 任何一行不合形状都说明响应与契约对不上：**不静默丢行**。整份上报成契约失败，界面给可读
  // 失败态；丢行则会让「保存过的那几条」在列表里凭空消失，用户会以为没存上（9.1 评审 S2 的
  // 「不伪造数据」口径对部分行同样成立）。空数组仍按正常空词库处理。
  if (entries.length !== row.entries.length) return null
  return { entries, degraded: degradeOf(row) }
}

/** 新增 / 更新的响应解码：必须回整条条目。 */
function decodeEntry(body: unknown): PromptEntry | null {
  const row = asRecord(body)
  if (row === null) return null
  return isEntry(row.entry) ? row.entry : null
}

/** 删除的响应解码：只认 `removed: true`（不提供恢复入口）。 */
function decodeRemoved(body: unknown): DeletePromptResponse | null {
  const row = asRecord(body)
  return row !== null && row.removed === true ? { removed: true } : null
}

/** client 侧取数面：五个薄函数，入参出参都取协议 DTO。 */
export interface PromptHubApi {
  /** 列出全部条目（宿主已按更新时间降序给出）。 */
  list(): Promise<PromptHubApiResult<readonly PromptEntry[]>>
  /** 新增一条：成功回整条条目（含宿主写出的 id 与时间戳）。 */
  create(input: CreatePromptRequest): Promise<PromptHubApiResult<PromptEntry>>
  /** 更新一条：缺省字段不改；未知 id 归 `not-found`。 */
  update(id: string, input: UpdatePromptRequest): Promise<PromptHubApiResult<PromptEntry>>
  /** 删除一条：不可恢复、不进回收站。 */
  remove(id: string): Promise<PromptHubApiResult<DeletePromptResponse>>
}

/** `createPromptHubApi` 选项（测试注入用）。 */
export interface PromptHubApiOptions {
  /** fetch 替身；缺省用 `globalThis.fetch`（每次调用延迟取，避免 unbound 绑定问题）。 */
  readonly fetchImpl?: typeof fetch
}

/** 一次请求的结果：成功带解出的响应体，失败带归一分类。 */
type Transport = { readonly ok: true; readonly body: unknown } | PromptHubApiFailure

/** 读 JSON 体；非 JSON 响应体当 `null`（下面按状态码归类）。 */
async function readBody(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/** 发一次请求并归一出失败：三处出口不共用同一个兜底码。 */
async function transport(doFetch: typeof fetch, path: string, init: RequestInit): Promise<Transport> {
  let response: Response
  try {
    response = await doFetch(path, init)
  } catch {
    return failure('network')
  }
  const body = await readBody(response)
  if (response.ok) return { ok: true, body }
  const code = envelopeCode(body) ?? CODE_BY_STATUS[response.status] ?? 'unknown'
  return failure(code)
}

/** 取信封里的码；结构不对或码不在封闭联合里返回 `null`。 */
function envelopeCode(body: unknown): PromptHubErrorCode | null {
  const row = asRecord(body)
  if (row === null) return null
  const error = asRecord(row.error)
  if (error === null) return null
  return isErrorCode(error.code) ? error.code : null
}

/** 不带 body 的请求 init（列表、删除）。 */
function plainInit(method: string): RequestInit {
  return { method, headers: { accept: 'application/json' } }
}

/** 带 JSON body 的请求 init（新增、更新）。 */
function jsonInit(method: string, body: unknown): RequestInit {
  return {
    method,
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }
}

/** 建一个取数实例。 */
export function createPromptHubApi(options: PromptHubApiOptions = {}): PromptHubApi {
  const doFetch: typeof fetch = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init))

  return {
    async list() {
      const sent = await transport(doFetch, PROMPT_HUB_API.prompts, plainInit('GET'))
      if (!sent.ok) return sent
      const library = decodeLibrary(sent.body)
      if (library === null) return failure('unknown')
      return { ok: true, value: library.entries, degraded: library.degraded }
    },

    async create(input) {
      const sent = await transport(doFetch, PROMPT_HUB_API.prompts, jsonInit('POST', input))
      if (!sent.ok) return sent
      const entry = decodeEntry(sent.body)
      return entry === null ? failure('unknown') : { ok: true, value: entry }
    },

    async update(id, input) {
      const sent = await transport(doFetch, promptByIdPath(id), jsonInit('PATCH', input))
      if (!sent.ok) return sent
      const entry = decodeEntry(sent.body)
      return entry === null ? failure('unknown') : { ok: true, value: entry }
    },

    async remove(id) {
      const sent = await transport(doFetch, promptByIdPath(id), plainInit('DELETE'))
      if (!sent.ok) return sent
      const removed = decodeRemoved(sent.body)
      return removed === null ? failure('unknown') : { ok: true, value: removed }
    },
  }
}
