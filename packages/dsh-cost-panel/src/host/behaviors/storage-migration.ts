/**
 * 旧配置迁移：按 loader 条目的原始配置判定旧键是否仍在，从解析后配置规划首次导入状态，
 * 并在领域就绪后经宿主配置编辑删除旧键（失败保持可重试，卸载取消未触发的清理）。
 *
 * @module dsh-cost-panel/host/behaviors/storage-migration
 */
import type { ConfigValues, Config } from '../../shared/types/index.ts'
import type { CostPanelDomainState } from './storage-domain.ts'

const CONFIG_PROVIDERS_KEY = 'configProviders'
const ROUTE_KEY = 'route'

/** loader 条目上的原始配置（未经 schema 解析）：旧键存在性的判据来源。 */
export type RawEntryConfig = Record<string, unknown>

/** 宿主配置编辑服务的最小结构面（只消费 `edit`）。 */
export interface ConfigEditorLike {
  edit(
    entry: unknown,
    change: (current: Record<string, unknown>, inherited: Record<string, unknown>) => Record<string, unknown>,
  ): Promise<void>
}

/** 迁移服务的依赖：解析配置提供旧值，原始配置与配置编辑按调用现取；`defer` 可注入以控清理时序。 */
export interface LegacyStorageMigrationDeps {
  /** 解析后的有效配置：旧值来源。 */
  oldConfig: Config
  /** 解析配置 → 值面投影：由组合根注入，迁移层不直接调用投影实现。 */
  projectOldConfig(config: Config): ConfigValues
  /** 未被 schema 解析的原始配置；非 loader 装配下返回 `undefined`。 */
  rawEntryConfig(): RawEntryConfig | undefined
  configEditor(): ConfigEditorLike | undefined
  entry(): unknown
  warn(message: string, error?: unknown): void
  /** 把清理推到当前 fiber 激活之后执行，返回取消函数。 */
  defer?(task: () => void): () => void
}

/** 迁移服务：导入规划、旧键清理调度与重试、卸载取消。 */
export interface LegacyStorageMigration {
  planImport(existing: CostPanelDomainState | undefined): CostPanelDomainState | undefined
  scheduleCleanup(): void
  retryCleanup(): Promise<boolean>
  dispose(): void
}

function hasLegacyKeys(config: RawEntryConfig): boolean {
  return CONFIG_PROVIDERS_KEY in config || ROUTE_KEY in config
}

/**
 * 旧键存在性：原始配置可得时只信原始配置——解析后 `route` 带 schema 默认值、恒存在，不能据此判断旧键仍在。
 * 原始配置不可得（无 loader 条目 / 非 loader 装配）时回落到解析配置的键。
 */
function legacyKeyPresence(deps: LegacyStorageMigrationDeps): { configProviders: boolean; route: boolean } {
  const raw = deps.rawEntryConfig()
  if (raw !== undefined) {
    return { configProviders: CONFIG_PROVIDERS_KEY in raw, route: ROUTE_KEY in raw }
  }
  return {
    configProviders: deps.oldConfig.configProviders !== undefined,
    route: deps.oldConfig.route !== undefined,
  }
}

/** 默认延迟器：下一轮事件循环执行，返回取消函数。 */
function defaultDefer(task: () => void): () => void {
  const timer = setTimeout(task, 0)
  return () => {
    clearTimeout(timer)
  }
}

/** 删除两个旧键并保留其它键；传入的原始配置已无旧键时返回原对象，避免一次空写。 */
function withoutLegacyKeys(current: Record<string, unknown>): Record<string, unknown> {
  if (!hasLegacyKeys(current)) return current
  const next: Record<string, unknown> = { ...current }
  delete next[CONFIG_PROVIDERS_KEY]
  delete next[ROUTE_KEY]
  return next
}

/**
 * 建一个迁移服务：规划首次导入状态、调度并重试旧键清理。
 *
 * @param deps - 解析配置、原始配置/条目/配置编辑的现取缝、告警出口与可注入延迟器。
 * @returns 新的迁移服务实例；清理一旦成功即记为完成，同一实例内不再重复写配置。
 */
export function createLegacyStorageMigration(deps: LegacyStorageMigrationDeps): LegacyStorageMigration {
  const defer = deps.defer ?? defaultDefer
  let cleanupDone = false
  let cancelPending: (() => void) | undefined
  let scheduled = false
  let inflight: Promise<boolean> | undefined
  let disposed = false

  function planImport(existing: CostPanelDomainState | undefined): CostPanelDomainState | undefined {
    if (existing !== undefined && (existing.configProviders !== undefined || existing.route !== undefined)) {
      return undefined
    }

    const presence = legacyKeyPresence(deps)
    const planned: CostPanelDomainState = {}

    const configProviders = deps.oldConfig.configProviders
    if (presence.configProviders && configProviders !== undefined) {
      // 白名单投影与通道别名归一一律复用既有投影点；旧键此时必然存在，不会落回 `providers` 行迁移。
      planned.configProviders = deps.projectOldConfig(deps.oldConfig).configProviders
    }

    const route = deps.oldConfig.route
    if (presence.route && route !== undefined) planned.route = route

    if (planned.configProviders === undefined && planned.route === undefined) return undefined
    return planned
  }

  async function runCleanup(): Promise<boolean> {
    const raw = deps.rawEntryConfig()
    // 原始配置不可得：无从判断旧键存在性，也不发起清键。
    if (raw === undefined) return false
    if (!hasLegacyKeys(raw)) {
      cleanupDone = true
      return true
    }

    const editor = deps.configEditor()
    if (editor === undefined) {
      deps.warn('cost panel 缺少配置编辑服务，旧配置键保留待下次启动或写入后重试')
      return false
    }
    const entry = deps.entry()
    if (entry === undefined) {
      deps.warn('cost panel 缺少 loader 条目，旧配置键保留待下次启动或写入后重试')
      return false
    }

    try {
      await editor.edit(entry, withoutLegacyKeys)
      cleanupDone = true
      return true
    } catch (error) {
      deps.warn('cost panel 清除旧配置键失败，领域数据仍为唯一真源，下次启动或写入后重试', error)
      return false
    }
  }

  function retryCleanup(): Promise<boolean> {
    if (disposed) return Promise.resolve(false)
    if (cleanupDone) return Promise.resolve(true)
    if (inflight !== undefined) return inflight
    const run: Promise<boolean> = runCleanup()
      .catch((error: unknown) => {
        deps.warn('cost panel 清除旧配置键过程抛错，旧配置键保留待下次重试', error)
        return false
      })
      .finally(() => {
        if (inflight === run) inflight = undefined
      })
    inflight = run
    return run
  }

  function scheduleCleanup(): void {
    if (disposed || cleanupDone || scheduled) return
    const raw = deps.rawEntryConfig()
    if (raw === undefined || !hasLegacyKeys(raw)) return

    scheduled = true
    let fired = false
    const cancel = defer(() => {
      fired = true
      scheduled = false
      cancelPending = undefined
      void retryCleanup()
    })
    if (!fired) cancelPending = cancel
  }

  function dispose(): void {
    if (disposed) return
    disposed = true
    scheduled = false
    const cancel = cancelPending
    cancelPending = undefined
    cancel?.()
  }

  return { planImport, scheduleCleanup, retryCleanup, dispose }
}
