/**
 * 旧配置迁移（`host/behaviors/storage-migration.ts`）的契约：导入规划按 loader 条目的原始配置判定旧键
 * 是否存在、领域为空时把旧实例（白名单投影 + 通道别名归一）与旧路由规划成待导入状态、领域已有
 * 字段时一律不覆盖；旧键清理只在原始配置确有旧键时经可注入延迟器推后发起，删除 `configProviders`
 * 与 `route` 并保留其它键，成功只写一次，失败 / 缺配置编辑 / 缺条目告警且可重试，并发重试合并为
 * 一次在途清理，卸载取消未触发的延迟任务。夹具全为内存实现，不读写真实用户配置目录或网络。
 *
 * @module dsh-cost-panel/tests/host/behaviors/storage-migration
 */
import { describe, expect, it } from 'vitest'
import { Config as ConfigSchema } from '../../../src/host/behaviors/config.ts'
import { parseCostPanelDomainState } from '../../../src/host/behaviors/storage-domain.ts'
import {
  createLegacyStorageMigration,
  type ConfigEditorLike,
  type LegacyStorageMigrationDeps,
} from '../../../src/host/behaviors/storage-migration.ts'
import type { Config } from '../../../src/shared/types/index.ts'
import {
  DEEPSEEK_OFFICIAL_CHANNEL,
  DEFAULT_QUOTA_CONFIG,
  readConfigValues,
} from '../../../src/shared/config-runtime.ts'
import { DEFAULT_ROUTE_WINDOW, type RouteConfig } from '../../../src/shared/route.ts'
import type { ConfigProviderInstance } from '../../../src/shared/types/index.ts'

/** 生产 schema 解析出的有效配置：与启动期同形（`route` 带默认值、`refreshMs` 为 volatile 引用）。 */
function parsedConfig(raw: Record<string, unknown> = {}): Config {
  return (ConfigSchema as unknown as (value: unknown) => Config)(raw)
}

/** 原始配置（loader 条目未解析的那一份）的取值器。 */
function rawOf(raw: Record<string, unknown>): () => Record<string, unknown> {
  return () => raw
}

/** 值面实例：五键齐全；个别用例按需覆盖（额外键用来验证白名单投影）。 */
function makeInstance(over: Partial<ConfigProviderInstance> = {}): ConfigProviderInstance {
  return {
    id: 'inst-a',
    label: '主订阅',
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...over,
  }
}

/** 值面路由：一条条目 + 一条限制模式映射。 */
function makeRoute(over: Partial<RouteConfig> = {}): RouteConfig {
  return {
    entries: [
      {
        id: 'entry-a',
        instanceId: 'inst-a',
        model: 'gpt-x',
        reasoningEffort: '',
        window: DEFAULT_ROUTE_WINDOW,
      },
    ],
    limitModeByInstance: { 'inst-a': 'unavailable' },
    ...over,
  }
}

/** 原始配置里的旧键形态：两个旧键 + 两个需保留的其它键。 */
function legacyRaw(): Record<string, unknown> {
  return {
    configProviders: [makeInstance()],
    route: makeRoute(),
    refreshMs: 300_000,
    providers: { deepseek: { warnThreshold: 5 } },
  }
}

interface EditorHarness {
  editor: ConfigEditorLike
  /** 已发起的编辑次数（被拒的也计入，用于「只写一次」判定）。 */
  calls: number
  entries: unknown[]
  /** 重放最后一次被接受的 change 回调，返回宿主本来会写入的配置。 */
  produce(current: Record<string, unknown>): Record<string, unknown>
}

/** 配置编辑替身：默认接受编辑，可按尝试序号注入拒绝；`change` 由用例显式重放。 */
function makeEditor(behavior?: (attempt: number) => Promise<void> | void): EditorHarness {
  let change:
    | ((current: Record<string, unknown>, inherited: Record<string, unknown>) => Record<string, unknown>)
    | undefined
  const harness: EditorHarness = {
    calls: 0,
    entries: [],
    editor: {
      async edit(entry, next) {
        const attempt = harness.calls
        harness.calls += 1
        harness.entries.push(entry)
        await behavior?.(attempt)
        change = next
      },
    },
    produce(current) {
      if (change === undefined) throw new Error('配置编辑未被接受，无 change 可重放')
      return change(current, current)
    },
  }
  return harness
}

interface DeferHarness {
  defer: (task: () => void) => () => void
  /** 已排队、尚未执行的延迟任务。 */
  tasks: (() => void)[]
  /** 宿主侧调用过的取消函数。 */
  cancels: (() => void)[]
  /** 执行全部已排队的任务（模拟定时器到点），执行后清空队列。 */
  flush(): void
}

/** 延迟器替身：显式控制清理的触发时刻与取消，不依赖真实定时器。 */
function makeDefer(): DeferHarness {
  const tasks: (() => void)[] = []
  const cancels: (() => void)[] = []
  return {
    tasks,
    cancels,
    defer: (task) => {
      tasks.push(task)
      const cancel = (): void => {
        cancels.push(cancel)
      }
      return cancel
    },
    flush() {
      for (const task of tasks.splice(0)) task()
    },
  }
}

interface MigrationHarness {
  migration: ReturnType<typeof createLegacyStorageMigration>
  warns: { message: string; error: unknown }[]
}

/** 迁移服务夹具：默认「无原始配置、无配置编辑、有条目」，需要旧键可清的用例逐个注入。 */
function harness(over: Partial<LegacyStorageMigrationDeps> = {}): MigrationHarness {
  const warns: { message: string; error: unknown }[] = []
  const migration = createLegacyStorageMigration({
    oldConfig: parsedConfig(),
    projectOldConfig: readConfigValues,
    rawEntryConfig: () => undefined,
    configEditor: () => undefined,
    entry: () => 'ENTRY',
    warn: (message, error) => {
      warns.push({ message, error })
    },
    ...over,
  })
  return { migration, warns }
}

describe('storage-migration · 导入规划', () => {
  it('领域为空且旧实例键存在 → 规划出投影后的实例数组', () => {
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [makeInstance()] }),
      rawEntryConfig: rawOf({ configProviders: [makeInstance()] }),
    })
    expect(migration.planImport(undefined)).toEqual({ configProviders: [makeInstance()] })
  })

  it('旧实例键是已持久化的空数组 → 规划空数组（空态不被当成缺失）', () => {
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [] }),
      rawEntryConfig: rawOf({ configProviders: [] }),
    })
    expect(migration.planImport(undefined)).toEqual({ configProviders: [] })
  })

  it('领域记录为空对象 → 视为空领域，照常规划旧实例', () => {
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [makeInstance()] }),
      rawEntryConfig: rawOf({ configProviders: [makeInstance()] }),
    })
    expect(migration.planImport({})).toEqual({ configProviders: [makeInstance()] })
  })

  it('旧实例键缺失 → 不规划任何字段（旧 providers 行迁移继续生效）', () => {
    const { migration } = harness({
      oldConfig: parsedConfig(),
      rawEntryConfig: rawOf({ refreshMs: 300_000 }),
    })
    expect(migration.planImport(undefined)).toBeUndefined()
  })

  it('仅旧路由键存在 → 只规划 route，不伪造实例字段', () => {
    const route = makeRoute()
    const { migration } = harness({
      oldConfig: parsedConfig({ route }),
      rawEntryConfig: rawOf({ route }),
    })
    const plan = migration.planImport(undefined)
    expect(plan).toEqual({ route })
    expect(Object.keys(plan ?? {})).toEqual(['route'])
  })

  it('领域已有实例字段 → 返回 undefined，旧值不覆盖领域', () => {
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [makeInstance()], route: makeRoute() }),
      rawEntryConfig: rawOf({ configProviders: [makeInstance()], route: makeRoute() }),
    })
    expect(migration.planImport({ configProviders: [makeInstance({ id: 'inst-domain' })] })).toBeUndefined()
  })

  it('领域已有路由字段 → 返回 undefined', () => {
    const { migration } = harness({
      oldConfig: parsedConfig({ route: makeRoute() }),
      rawEntryConfig: rawOf({ route: makeRoute() }),
    })
    expect(migration.planImport({ route: makeRoute() })).toBeUndefined()
  })

  it('旧实例经既有白名单投影：未声明的键（凭据、未知字段）不进领域记录', () => {
    const polluted = { ...makeInstance(), apiKey: 'sk-should-not-land', unknownKey: { nested: true } }
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [polluted] }),
      rawEntryConfig: rawOf({ configProviders: [polluted] }),
    })
    const planned = migration.planImport(undefined)?.configProviders ?? []
    expect(planned).toHaveLength(1)
    expect(Object.keys(planned[0] ?? {}).sort()).toEqual(['id', 'kind', 'label', 'sourceProviderId', 'thresholds'])
    expect(planned[0]).toEqual(makeInstance())
  })

  it('规划出的阈值是副本：改动待导入状态不污染解析配置', () => {
    const config = parsedConfig({ configProviders: [makeInstance()] })
    const { migration } = harness({
      oldConfig: config,
      rawEntryConfig: rawOf({ configProviders: [makeInstance()] }),
    })
    const thresholds = migration.planImport(undefined)?.configProviders?.[0]?.thresholds
    expect(thresholds).toBeDefined()
    if (thresholds !== undefined) thresholds.rollingMinAvailablePercent = 77
    expect(config.configProviders?.[0]?.thresholds.rollingMinAvailablePercent).toBe(
      DEFAULT_QUOTA_CONFIG.rollingMinAvailablePercent,
    )
  })

  it('旧实例通道别名归一：旧标识 → 现通道标识', () => {
    const legacy = makeInstance({ sourceProviderId: 'deepseek', kind: 'deepseek' })
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [legacy] }),
      rawEntryConfig: rawOf({ configProviders: [legacy] }),
    })
    expect(migration.planImport(undefined)?.configProviders?.[0]?.sourceProviderId).toBe(DEEPSEEK_OFFICIAL_CHANNEL)
  })

  it('原始配置不可得 → 存在性回落解析配置键，且不发起清理', async () => {
    const defer = makeDefer()
    const editor = makeEditor()
    const { migration } = harness({
      oldConfig: parsedConfig({ configProviders: [makeInstance()], route: makeRoute() }),
      rawEntryConfig: () => undefined,
      configEditor: () => editor.editor,
      defer: defer.defer,
    })
    const plan = migration.planImport(undefined)
    expect(plan?.configProviders).toEqual([makeInstance()])
    expect(plan?.route).toEqual(makeRoute())

    migration.scheduleCleanup()
    expect(defer.tasks).toHaveLength(0)
    await expect(migration.retryCleanup()).resolves.toBe(false)
    expect(editor.calls).toBe(0)
  })

  it('旧实例形状非法 → 领域校验失败、旧键保留且迁移不发起清键', () => {
    const halfRecord = { label: '半份记录' }
    const config: Config = {
      ...parsedConfig(),
      configProviders: [halfRecord] as unknown as ConfigProviderInstance[],
    }
    const raw = { configProviders: [halfRecord] }
    const defer = makeDefer()
    const editor = makeEditor()
    const { migration, warns } = harness({
      oldConfig: config,
      rawEntryConfig: rawOf(raw),
      configEditor: () => editor.editor,
      defer: defer.defer,
    })
    const plan = migration.planImport(undefined)
    expect(plan).toBeDefined()
    expect(() => parseCostPanelDomainState(plan)).toThrow()
    expect(defer.tasks).toHaveLength(0)
    expect(editor.calls).toBe(0)
    expect(warns).toHaveLength(0)
    expect(raw.configProviders).toEqual([halfRecord])
  })

  it('旧路由形状非法（窗口取值越界）→ 领域校验失败、旧键保留', () => {
    const badRoute = {
      entries: [{ id: 'entry-a', instanceId: 'inst-a', model: 'gpt-x', window: 'night' }],
      limitModeByInstance: {},
    }
    const config: Config = { ...parsedConfig(), route: badRoute as unknown as RouteConfig }
    const raw = { route: badRoute }
    const { migration } = harness({ oldConfig: config, rawEntryConfig: rawOf(raw) })
    const plan = migration.planImport(undefined)
    expect(plan).toEqual({ route: badRoute })
    expect(() => parseCostPanelDomainState(plan)).toThrow()
    expect(raw.route).toEqual(badRoute)
  })

  it('规划是纯读：不取配置编辑与条目、不产生配置写', () => {
    const editor = makeEditor()
    let editorGets = 0
    let entryGets = 0
    const { migration, warns } = harness({
      oldConfig: parsedConfig({ configProviders: [makeInstance()] }),
      rawEntryConfig: rawOf({ configProviders: [makeInstance()] }),
      configEditor: () => {
        editorGets += 1
        return editor.editor
      },
      entry: () => {
        entryGets += 1
        return 'ENTRY'
      },
    })
    expect(migration.planImport(undefined)).toEqual({ configProviders: [makeInstance()] })
    expect(editorGets).toBe(0)
    expect(entryGets).toBe(0)
    expect(editor.calls).toBe(0)
    expect(warns).toHaveLength(0)
  })
})

describe('storage-migration · 旧键清理', () => {
  it('有旧键 → 清理推迟到 defer 触发后执行，删除两个旧键并保留其它键', async () => {
    const defer = makeDefer()
    const editor = makeEditor()
    const raw = legacyRaw()
    const { migration } = harness({
      rawEntryConfig: rawOf(raw),
      configEditor: () => editor.editor,
      defer: defer.defer,
    })

    migration.scheduleCleanup()
    expect(editor.calls).toBe(0)
    expect(defer.tasks).toHaveLength(1)

    defer.flush()
    await expect(migration.retryCleanup()).resolves.toBe(true)

    expect(editor.calls).toBe(1)
    expect(editor.entries).toEqual(['ENTRY'])
    const cleaned = editor.produce(raw)
    expect(cleaned).toEqual({ refreshMs: 300_000, providers: { deepseek: { warnThreshold: 5 } } })
    expect(editor.produce(cleaned)).toBe(cleaned)
  })

  it('原始配置无旧键 → 不调度、不调用配置编辑（解析后 route 有默认值不算旧键）', async () => {
    const defer = makeDefer()
    const editor = makeEditor()
    const { migration } = harness({
      rawEntryConfig: rawOf({ refreshMs: 300_000 }),
      configEditor: () => editor.editor,
      defer: defer.defer,
    })
    migration.scheduleCleanup()
    expect(defer.tasks).toHaveLength(0)
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(0)
  })

  it('重复调度合并为一次延迟任务', async () => {
    const defer = makeDefer()
    const editor = makeEditor()
    const { migration } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor.editor,
      defer: defer.defer,
    })
    migration.scheduleCleanup()
    migration.scheduleCleanup()
    expect(defer.tasks).toHaveLength(1)

    defer.flush()
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(1)
  })

  it('清理成功只一次：再次调度与重试都不再写配置', async () => {
    const defer = makeDefer()
    const editor = makeEditor()
    const { migration } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor.editor,
      defer: defer.defer,
    })

    defer.flush()
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(1)

    migration.scheduleCleanup()
    expect(defer.tasks).toHaveLength(0)
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(1)
  })

  it('原始配置不可得 → 不发起清理，重试返回 false 且不告警', async () => {
    const editor = makeEditor()
    const { migration, warns } = harness({ configEditor: () => editor.editor })
    migration.scheduleCleanup()
    await expect(migration.retryCleanup()).resolves.toBe(false)
    expect(editor.calls).toBe(0)
    expect(warns).toHaveLength(0)
  })

  it('配置编辑被拒 → 告警并保留可重试，下一次重试成功且只写一次', async () => {
    const editor = makeEditor((attempt) => {
      if (attempt === 0) throw new Error('profile patch 被 home patch 覆盖')
    })
    const { migration, warns } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor.editor,
    })

    await expect(migration.retryCleanup()).resolves.toBe(false)
    expect(warns).toHaveLength(1)
    expect(warns[0]?.error).toBeInstanceOf(Error)

    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(2)
    expect(warns).toHaveLength(1)
  })

  it('成功写入后的重试：直接 retryCleanup 完成清理，再次重试不再写', async () => {
    const editor = makeEditor()
    const { migration } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor.editor,
    })
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(1)

    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.entries).toEqual(['ENTRY'])
    expect(editor.calls).toBe(1)
  })

  // degrade: cost-panel-config-editor
  it('缺少配置编辑服务 → 告警且可重试，服务恢复后清理成功', async () => {
    const editor = makeEditor()
    let available = false
    const { migration, warns } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => (available ? editor.editor : undefined),
    })

    await expect(migration.retryCleanup()).resolves.toBe(false)
    expect(warns).toHaveLength(1)
    expect(editor.calls).toBe(0)

    available = true
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.calls).toBe(1)
  })

  it('缺少 loader 条目 → 告警且可重试，条目恢复后清理成功', async () => {
    const editor = makeEditor()
    let entry: unknown
    const { migration, warns } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor.editor,
      entry: () => entry,
    })

    await expect(migration.retryCleanup()).resolves.toBe(false)
    expect(warns).toHaveLength(1)
    expect(editor.calls).toBe(0)

    entry = 'ENTRY'
    await expect(migration.retryCleanup()).resolves.toBe(true)
    expect(editor.entries).toEqual(['ENTRY'])
  })

  it('并发重试合并为一次在途清理', async () => {
    const release: { resolve?: () => void } = {}
    const edits: unknown[] = []
    const editor: ConfigEditorLike = {
      async edit(entry) {
        edits.push(entry)
        await new Promise<void>((resolve) => {
          release.resolve = resolve
        })
      },
    }
    const { migration } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor,
    })

    const first = migration.retryCleanup()
    const second = migration.retryCleanup()
    expect(second).toBe(first)
    expect(edits).toHaveLength(1)

    release.resolve?.()
    await expect(first).resolves.toBe(true)
    await expect(second).resolves.toBe(true)
    expect(edits).toHaveLength(1)
  })

  it('卸载取消未触发的延迟清理，且不再接受新的调度', async () => {
    const defer = makeDefer()
    const editor = makeEditor()
    const { migration } = harness({
      rawEntryConfig: rawOf(legacyRaw()),
      configEditor: () => editor.editor,
      defer: defer.defer,
    })
    migration.scheduleCleanup()
    expect(defer.tasks).toHaveLength(1)

    migration.dispose()
    expect(defer.cancels).toHaveLength(1)

    migration.scheduleCleanup()
    expect(defer.tasks).toHaveLength(1)
    defer.flush()
    await expect(migration.retryCleanup()).resolves.toBe(false)
    expect(editor.calls).toBe(0)
  })
})
