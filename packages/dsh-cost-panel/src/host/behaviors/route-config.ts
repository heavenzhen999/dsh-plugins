/**
 * 额度路由配置的读写与归一：`entries` 数组顺序即优先级，悬空条目只在读取投影时剔除。
 *
 * @module dsh-cost-panel/host/behaviors/route-config
 */
import type { RouteInstanceView } from './route.ts'
import {
  DEFAULT_LIMIT_MODE,
  DEFAULT_ROUTE_WINDOW,
  type LimitMode,
  type NewRouteEntry,
  type RouteConfig,
  type RouteEntry,
  isLimitMode,
  isRouteWindow,
} from '../../shared/route.ts'
import { asObject, isNonEmptyString as nonEmptyString } from '../../shared/values.ts'

/** 条目 id 前缀：`route-<n>`，`n` 单调递增、删除后不复用。 */
const ENTRY_ID_PREFIX = 'route-'

/** 新增条目的载荷与浏览器侧同一份：形状归 `shared/route.ts`。 */
export type { NewRouteEntry }

/** 编辑条目的载荷：`id` 定位，其余字段按需覆盖。 */
export type RouteEntryPatch = Partial<RouteEntry> & { id: string }

/** 移动条目的载荷：`delta` 只接受相邻一档（`-1` 上移 / `1` 下移）。 */
export interface RouteEntryMove {
  id: string
  delta: -1 | 1
}

/** 写限制模式的载荷。 */
export interface LimitModeWrite {
  instanceId: string
  mode: LimitMode
}

/** 读写依赖（全部按调用现取，测试可注入字面量）。 */
export interface RouteConfigDeps {
  read(): unknown
  /** 受理归一后的持久化形状（不含投影剔除）；同步返回 = 已受理。 */
  write(next: RouteConfig): void
  /** 现取当前实例列表（投影与悬空剔除的依据）。 */
  instances(): readonly RouteInstanceView[]
}

/** 配置读写面（`host/routes/route.ts` 注入后按调）。 */
export interface RouteConfigStore {
  /** 归一后的完整配置（外部只读这份投影）。 */
  readRouteConfig(): RouteConfig
  addEntry(input: NewRouteEntry): RouteConfig
  /** 按 id 覆盖条目；未知 id 为幂等空操作。 */
  updateEntry(input: RouteEntryPatch): RouteConfig
  /** 按 id 删除；未知 id 为幂等空操作。 */
  removeEntry(id: string): RouteConfig
  /** 相邻换位；首末边界与未知 id 为幂等空操作。「相邻」按**投影**判定：悬空条目在界面上不可见，不占位次。 */
  moveEntry(input: RouteEntryMove): RouteConfig
  /** 写单个实例的限制模式；未知模式回落阈值档。未知实例为幂等空操作（不造孤儿键）——返回值不区分未知实例与值非法，409 由端点自判。 */
  setLimitMode(input: LimitModeWrite): RouteConfig
}

/** 单个条目的归一：结构不可用返回 `undefined`（调用方丢弃）。- `id` / `instanceId` / `model` 必须是非空字符串；- `window` 非法 / 缺省 → 两者皆可；- `reasoningEffort` 缺省 / 空串 → **不落键**（空串 = 该模型默认档，不伪造占位值）。 */
function normalizeEntry(value: unknown): RouteEntry | undefined {
  const row = asObject(value)
  const id = row['id']
  const instanceId = row['instanceId']
  const model = row['model']
  if (!nonEmptyString(id) || !nonEmptyString(instanceId) || !nonEmptyString(model)) return undefined

  const entry: RouteEntry = {
    id,
    instanceId,
    model,
    window: isRouteWindow(row['window']) ? row['window'] : DEFAULT_ROUTE_WINDOW,
  }
  if (nonEmptyString(row['reasoningEffort'])) entry.reasoningEffort = row['reasoningEffort']
  return entry
}

/** 持久化形状的归一：结构兜底 + 值归一，**不剔除悬空条目**。 */
function normalizePersisted(raw: unknown): RouteConfig {
  const root = asObject(raw)

  const entries: RouteEntry[] = []
  const seen = new Set<string>()
  const rawEntries = Array.isArray(root['entries']) ? root['entries'] : []
  for (const candidate of rawEntries) {
    const entry = normalizeEntry(candidate)
    // 重复 id 只留第一条：两条同 id 会让「按 id 定位」有歧义（顺序调整与删除都会打错条）。
    if (entry === undefined || seen.has(entry.id)) continue
    seen.add(entry.id)
    entries.push(entry)
  }

  const limitModeByInstance: Record<string, LimitMode> = {}
  for (const [instanceId, mode] of Object.entries(asObject(root['limitModeByInstance']))) {
    // 孤儿键保留（实例已删也留着），只有未知**值**回落阈值档。
    limitModeByInstance[instanceId] = isLimitMode(mode) ? mode : DEFAULT_LIMIT_MODE
  }

  return { entries, limitModeByInstance }
}

/** 投影：在持久化形状上按当前实例列表剔除悬空条目。 */
function project(persisted: RouteConfig, instances: readonly RouteInstanceView[]): RouteConfig {
  const known = new Set(instances.map((instance) => instance.id))
  return {
    entries: persisted.entries.filter((entry) => known.has(entry.instanceId)).map((entry) => ({ ...entry })),
    // 映射与持久化同形：返回副本（调用方原地改不动持久化），但不裁剪亲键。
    limitModeByInstance: { ...persisted.limitModeByInstance },
  }
}

/** 深等判据：只用于「这次写入是否改变了配置」（空操作不落盘）。 */
function equalConfig(a: RouteConfig, b: RouteConfig): boolean {
  if (a.entries.length !== b.entries.length) return false
  for (let index = 0; index < a.entries.length; index += 1) {
    const left = a.entries[index]
    const right = b.entries[index]
    if (left === undefined || right === undefined) return false
    if (
      left.id !== right.id ||
      left.instanceId !== right.instanceId ||
      left.model !== right.model ||
      left.reasoningEffort !== right.reasoningEffort ||
      left.window !== right.window
    ) {
      return false
    }
  }
  const leftKeys = Object.keys(a.limitModeByInstance)
  const rightKeys = Object.keys(b.limitModeByInstance)
  if (leftKeys.length !== rightKeys.length) return false
  return leftKeys.every((key) => a.limitModeByInstance[key] === b.limitModeByInstance[key])
}

function nextSeqFrom(entries: readonly RouteEntry[]): number {
  let max = 0
  for (const entry of entries) {
    if (!entry.id.startsWith(ENTRY_ID_PREFIX)) continue
    const tail = entry.id.slice(ENTRY_ID_PREFIX.length)
    if (!/^\d+$/.test(tail)) continue
    max = Math.max(max, Number.parseInt(tail, 10))
  }
  return max + 1
}

/** 建配置读写面。五个写入口的公共骨架：归一当前持久化值 → 施加变更 → 与归一前比较 → 有变化才落盘 → 返回按当前实例列表投影的完整配置。 */
export function createRouteConfig(deps: RouteConfigDeps): RouteConfigStore {
  /** 条目 id 的单调序号（本 store 生命周期内只增不减）。「删除后不复用」无法只从现有条目推导——删掉最后一个条目后，`max+1` 会退回同一个 数字。故这里记住已发出的最大值，并在每次取号时与持久化里的最大值取大：既保证 本进程内不复用，也接得住别处写进来更大序号的配置。 */
  let issuedSeq = 0

  function commit(before: RouteConfig, after: RouteConfig): RouteConfig {
    if (!equalConfig(before, after)) deps.write(after)
    return project(after, deps.instances())
  }

  function current(): RouteConfig {
    return normalizePersisted(deps.read())
  }

  /** 该实例 id 是否在**当前**实例列表里（写入口不制造新的悬空条目）。 */
  function instanceExists(instanceId: string): boolean {
    return deps.instances().some((instance) => instance.id === instanceId)
  }

  /** 造一个与既有 id 不冲突的新条目 id（单调，删除后不复用）。 */
  function makeEntryId(persisted: RouteConfig): string {
    issuedSeq = Math.max(issuedSeq, nextSeqFrom(persisted.entries))
    let candidate = `${ENTRY_ID_PREFIX}${issuedSeq}`
    const taken = new Set(persisted.entries.map((entry) => entry.id))
    while (taken.has(candidate)) {
      issuedSeq += 1
      candidate = `${ENTRY_ID_PREFIX}${issuedSeq}`
    }
    issuedSeq += 1
    return candidate
  }

  return {
    readRouteConfig(): RouteConfig {
      return project(current(), deps.instances())
    },

    addEntry(input: NewRouteEntry): RouteConfig {
      const before = current()
      // 生成 id 放在展开之后：端点是收 JSON body 的，运行时不受 `NewRouteEntry` 的类型约束，载荷自带 `id` 不得覆盖生成值（design：id 由 route-config 生成，稳定、删除后不复用）。
      const entry = normalizeEntry({ ...input, id: makeEntryId(before) })
      // 载荷结构性不可用（缺实例 / 空模型），或指向当前不存在的实例：不落盘、返回现状。与 的不变量一致——写入口不制造新的悬空条目；**既有**的悬空 条目仍原样留在持久化里（不在写入时级联删除），故读取投影才是剔除点。
      if (entry === undefined || !instanceExists(entry.instanceId)) return project(before, deps.instances())
      return commit(before, { ...before, entries: [...before.entries, entry] })
    },

    updateEntry(input: RouteEntryPatch): RouteConfig {
      const before = current()
      const index = before.entries.findIndex((entry) => entry.id === input.id)
      if (index < 0) return project(before, deps.instances())

      const existing = before.entries[index]
      if (existing === undefined) return project(before, deps.instances())
      // id 不可变：用既有 id 覆盖载荷里的 id（改名会打断「按 id 定位」的一致性）。未声明的字段（`undefined`）不参与覆盖，避免一次改模型把时段顺手清掉。
      const merged: Record<string, unknown> = { ...existing, id: existing.id }
      for (const [key, value] of Object.entries(input)) {
        if (key === 'id' || value === undefined) continue
        merged[key] = value
      }
      const nextEntry = normalizeEntry(merged)
      // 归一失败或改指到不存在的实例：不落盘、返回现状（与 addEntry 同一口径）。
      if (nextEntry === undefined || !instanceExists(nextEntry.instanceId)) return project(before, deps.instances())

      const entries = [...before.entries]
      entries[index] = nextEntry
      return commit(before, { ...before, entries })
    },

    removeEntry(id: string): RouteConfig {
      const before = current()
      const entries = before.entries.filter((entry) => entry.id !== id)
      if (entries.length === before.entries.length) return project(before, deps.instances())
      return commit(before, { ...before, entries })
    },

    moveEntry(input: RouteEntryMove): RouteConfig {
      const before = current()
      // 相邻关系在**投影**上判定：悬空条目在界面上不可见、不占位次。按持久化下标换位会让 `[e1, ghost, e2]` 里 e2 的「上移」与 ghost 换位——投影纹丝不动、磁盘却被改写一次。
      const projected = project(before, deps.instances())
      // 非相邻 delta / 未知 id：幂等空操作（不换位、不落盘）。
      if (input.delta !== -1 && input.delta !== 1) return projected
      const index = projected.entries.findIndex((entry) => entry.id === input.id)
      if (index < 0) return projected
      const target = index + input.delta
      // 首末边界同样取投影首末：`[e1, ghost]` 里 e1 已是可见末条，下移是空操作且**不落盘**。
      if (target < 0 || target >= projected.entries.length) return projected

      const reordered = [...projected.entries]
      const moving = reordered[index]
      const swapped = reordered[target]
      if (moving === undefined || swapped === undefined) return projected
      reordered[index] = swapped
      reordered[target] = moving

      // 可见条目按新顺序重占原可见槽位；悬空条目留在自己的槽位（不挪位、不删除）。
      const visible = new Set(projected.entries.map((entry) => entry.id))
      let cursor = 0
      const entries = before.entries.map((entry) => {
        if (!visible.has(entry.id)) return entry
        const next = reordered[cursor]
        cursor += 1
        return next ?? entry
      })
      return commit(before, { ...before, entries })
    },

    setLimitMode(input: LimitModeWrite): RouteConfig {
      const before = current()
      // 空实例 id 是脏载荷（不可能是某条实例的键）；未知实例同理：写入口不凭空造孤儿键 ——孤儿键的语义是实例删除后的「残留」（保留不清理），不是「可对不存在的实例新建」。与 `addEntry` / `updateEntry` 同口径；返回值不区分未知实例与值非法，409 由端点自判。
      if (!nonEmptyString(input.instanceId) || !instanceExists(input.instanceId)) {
        return project(before, deps.instances())
      }
      const mode = isLimitMode(input.mode) ? input.mode : DEFAULT_LIMIT_MODE
      return commit(before, {
        ...before,
        limitModeByInstance: { ...before.limitModeByInstance, [input.instanceId]: mode },
      })
    },
  }
}
