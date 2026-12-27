/**
 * 实例写面纯函数：请求体校验、默认命名与数组变换。
 *
 * @module dsh-cost-panel/host/routes/instance-ops
 */
import type {
  ChannelId,
  ConfigProviderInstance,
  ConfigProviderKind,
  ProviderQuotaConfig,
} from '../../shared/types/index.ts'
import { CONFIG_PROVIDER_KINDS, PROVIDER_LABELS } from '../../shared/constants.ts'
import { DEFAULT_INSTANCE_LABEL, DEFAULT_QUOTA_CONFIG } from '../../shared/config-runtime.ts'
import { sendError, type CostPanelRoutesDeps, type RouteErrorCode } from './route-face.ts'
import { isChannelId } from '../../shared/values.ts'
import type { ServerResponse } from 'node:http'
import { writeJson } from '@heavenzhen999/dsh-plugin-shared'
import { buildInstanceListResponse } from './state.ts'

/** 失败结果：只带**错误码**，状态码由路由面的满键表（`ROUTE_ERROR_STATUS`）决定 （信封与状态码写出由调用方经共享 `createRouteErrorWriter` 完成，错误码沿用 `client/behaviors/api.ts` 的解码约定）。 */
export interface OpsFailure {
  ok: false
  code: RouteErrorCode
  detail?: string
}

/** 校验结果（成功带值，失败带状态码与错误码）。 */
export type OpsResult<T> = { ok: true; value: T } | OpsFailure

/** 创建请求的合法键集（其余键一律 `invalid-field`，不静默忽略）。 */
const CREATE_KEYS = ['sourceProviderId', 'kind', 'label', 'thresholds'] as const

const UPDATE_KEYS = ['label', 'thresholds'] as const

/** 已废弃的请求键：**按未知键剥离语义忽略、不报错**。`credentialRef` 曾是实例的凭据引用名（18.2 起实例不再有凭据字段，凭据按 provider 解析）。旧客户端 / 旧书签仍可能把它塞进创建或更新载荷：与迁移同一口径，丢弃而不拒绝——拒绝只会让一次本可成功的改名连带失败。 */
const IGNORED_KEYS = ['credentialRef'] as const

/** 更新请求中**创建后不可变**的字段。类型面（`UpdateInstancePayload` 用 `Omit` 摘掉了这两个键）已让越权写入编译期不可表达；这里是**第二道闸**，按运行期键存在性拒绝——绕开类型的请求体同样被拒，不静默忽略。 */
const IMMUTABLE_KEYS = ['sourceProviderId', 'kind'] as const

const THRESHOLD_KEYS = [
  'rollingMinAvailablePercent',
  'weeklyMinAvailablePercent',
  'monthlyMinAvailablePercent',
] as const

/** 创建请求的**已校验**形状（`id` 由端点生成，不来自请求体）。 */
export type InstanceDraft = Omit<ConfigProviderInstance, 'id'>

/** 更新请求的**已校验**形状：只含实际给出的键（空对象 = 只有被剥离的旧键）。 */
export interface InstancePatch {
  label?: string
  thresholds?: ProviderQuotaConfig
}

function fail(code: RouteErrorCode, detail?: string): OpsFailure {
  return detail === undefined ? { ok: false, code } : { ok: false, code, detail }
}

/** 普通数据对象判定（数组 / null / 类实例都不算）。 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value) as unknown
  return proto === Object.prototype || proto === null
}

function isConfigProviderKind(value: unknown): value is ConfigProviderKind {
  return typeof value === 'string' && (CONFIG_PROVIDER_KINDS as readonly string[]).includes(value)
}

/** 品牌名表按通道 id 读取。`PROVIDER_LABELS` 的键域是方案域的五家，通道域更宽（如自建通道 `opencode-go-2` 不在表内），故按「字符串 → 名字」读取，未命中由调用方回落通道原名。 */
const PROVIDER_LABEL_BY_CHANNEL: Readonly<Record<string, string | undefined>> = PROVIDER_LABELS

/** 未声明键检测（返回第一个越界键名，便于 detail 指明）。`IGNORED_KEYS` 里的废弃键不算越界：它们在归一阶段就被丢弃，不影响判定顺序。 */
function firstUnexpectedKey(body: Record<string, unknown>, allowed: readonly string[]): string | undefined {
  return Object.keys(body).find((key) => !allowed.includes(key) && !(IGNORED_KEYS as readonly string[]).includes(key))
}

/** 阈值归一：缺键取 `base` 对应值，给定键必须是非负、≤100 的有限数字。 */
export function normalizeThresholds(raw: unknown, base: ProviderQuotaConfig): OpsResult<ProviderQuotaConfig> {
  if (raw === undefined) return { ok: true, value: { ...base } }
  if (!isPlainObject(raw)) return fail('invalid-field', 'thresholds must be an object')
  const unexpected = firstUnexpectedKey(raw, THRESHOLD_KEYS)
  if (unexpected !== undefined) return fail('invalid-field', `thresholds.${unexpected} is not a threshold`)
  const value: ProviderQuotaConfig = { ...base }
  for (const key of THRESHOLD_KEYS) {
    const entry = raw[key]
    if (entry === undefined) continue
    if (typeof entry !== 'number' || !Number.isFinite(entry) || entry < 0 || entry > 100) {
      return fail('invalid-field', `thresholds.${key} must be a number in [0, 100]`)
    }
    value[key] = entry
  }
  return { ok: true, value }
}

function readString(raw: Record<string, unknown>, key: string, fallback: string): OpsResult<string> {
  const value = raw[key]
  if (value === undefined) return { ok: true, value: fallback }
  if (typeof value !== 'string') return fail('invalid-field', `${key} must be a string`)
  return { ok: true, value }
}

/** 默认名的序号起点：基名被占用后从 ` 2` 开始，不用 ` 1`（` 1` 读起来像「第 1 份」）。 */
const DEFAULT_LABEL_SEQ_START = 2

/** 缺名称实例的默认名。上界 `taken.size + 起点` 保证有限收敛：最多 `taken.size` 个序号被占，故区间内必有空位；末尾的 `return` 是不可达兜底，只为让类型收敛（不写它 TS 会判函数可能无返回）。 */
export function defaultLabelFor(sourceProviderId: ChannelId, existing: readonly ConfigProviderInstance[]): string {
  const base = PROVIDER_LABEL_BY_CHANNEL[sourceProviderId] ?? sourceProviderId
  const taken = new Set<string>()
  for (const instance of existing) {
    if (instance.sourceProviderId !== sourceProviderId) continue
    // 空名实例的展示名回退成基名，故占的是基名而不是空串（见模块头「占用按展示名算」）。
    taken.add(instance.label === '' ? base : instance.label)
  }
  if (!taken.has(base)) return base
  const limit = taken.size + DEFAULT_LABEL_SEQ_START
  for (let seq = DEFAULT_LABEL_SEQ_START; seq <= limit; seq += 1) {
    const candidate = `${base} ${seq}`
    if (!taken.has(candidate)) return candidate
  }
  return `${base} ${limit + 1}`
}

/** 创建请求体 → 已校验草稿。 */
export function draftFromBody(body: unknown): OpsResult<InstanceDraft> {
  if (!isPlainObject(body)) return fail('bad-request', 'body must be a JSON object')
  const unexpected = firstUnexpectedKey(body, CREATE_KEYS)
  if (unexpected !== undefined) return fail('invalid-field', `${unexpected} is not a create field`)

  if (!('sourceProviderId' in body) || !('kind' in body)) {
    return fail('bad-request', 'sourceProviderId and kind are required')
  }
  const sourceProviderId = body['sourceProviderId']
  if (!isChannelId(sourceProviderId)) {
    return fail('invalid-field', 'sourceProviderId must be a non-empty channel id')
  }
  const kind = body['kind']
  if (!isConfigProviderKind(kind)) return fail('unknown-kind', 'kind is not a registered reading scheme')

  const label = readString(body, 'label', DEFAULT_INSTANCE_LABEL)
  if (!label.ok) return label
  const thresholds = normalizeThresholds(body['thresholds'], DEFAULT_QUOTA_CONFIG)
  if (!thresholds.ok) return thresholds

  return {
    ok: true,
    value: {
      label: label.value,
      sourceProviderId,
      kind,
      thresholds: thresholds.value,
    },
  }
}

/** 更新请求体 → 已校验补丁（只含给出的键）。 */
export function patchFromBody(body: unknown, current: ConfigProviderInstance): OpsResult<InstancePatch> {
  if (!isPlainObject(body)) return fail('bad-request', 'body must be a JSON object')
  const immutable = IMMUTABLE_KEYS.find((key) => key in body)
  if (immutable !== undefined) {
    return fail('immutable-field', `${immutable} cannot be changed after creation`)
  }
  const unexpected = firstUnexpectedKey(body, UPDATE_KEYS)
  if (unexpected !== undefined) return fail('invalid-field', `${unexpected} is not an update field`)

  const patch: InstancePatch = {}
  if ('label' in body) {
    const label = readString(body, 'label', current.label)
    if (!label.ok) return label
    patch.label = label.value
  }
  if ('thresholds' in body) {
    const thresholds = normalizeThresholds(body['thresholds'], current.thresholds)
    if (!thresholds.ok) return thresholds
    patch.thresholds = thresholds.value
  }
  if (Object.keys(patch).length === 0) {
    const stripped = Object.keys(body).some((key) => (IGNORED_KEYS as readonly string[]).includes(key))
    if (stripped) return { ok: true, value: patch }
    return fail('invalid-field', 'no updatable field was given')
  }
  return { ok: true, value: patch }
}

/** 生成目标实例的下一个版本。 */
export function applyPatch(current: ConfigProviderInstance, patch: InstancePatch): ConfigProviderInstance {
  const next: ConfigProviderInstance = { ...current }
  if (patch.label !== undefined) next.label = patch.label
  if (patch.thresholds !== undefined) next.thresholds = { ...patch.thresholds }
  return next
}

/** 按 id 找下标（未命中 -1）。 */
export function indexOfInstance(instances: readonly ConfigProviderInstance[], id: string): number {
  return instances.findIndex((instance) => instance.id === id)
}

/** 由前缀路由 URL 解析实例 id（`undefined` = 路径不含 id 段）。 */
export function instanceIdFromUrl(url: string | undefined, basePath: string): OpsResult<string> {
  const path = (url ?? '').split('?')[0] ?? ''
  if (!path.startsWith(`${basePath}/`)) return fail('invalid-instance-id', 'missing instance id')
  const rawId = path.slice(basePath.length + 1)
  if (rawId === '' || rawId.includes('/')) return fail('invalid-instance-id', 'missing instance id')
  try {
    return { ok: true, value: decodeURIComponent(rawId) }
  } catch {
    return fail('invalid-instance-id', 'malformed percent-encoding')
  }
}

/** 写缝落库并回写列表：缺失写缝与写缝抛错一律 `500 write-failed`。写缝契约是「抛错 = 一个字节都没写」，故这里只回报失败，不回滚、不动读面—— 没有半写状态可言（创建与删除共用本条，不各自复写一份）。 */
export async function persistInstances(
  deps: CostPanelRoutesDeps,
  res: ServerResponse,
  next: ConfigProviderInstance[],
): Promise<void> {
  if (deps.writeConfigProviders === undefined) {
    sendError(res, 'write-failed', 'settings write surface is unavailable')
    return
  }
  try {
    await deps.writeConfigProviders(next)
  } catch {
    sendError(res, 'write-failed')
    return
  }
  writeJson(res, 200, await buildInstanceListResponse(next, deps))
}
