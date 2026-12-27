/**
 * browser half 装配：locale 字典注册 + 按包配置页注册 + 触发引擎接线。
 *
 * @module dsh-session-notification/client
 */
import type { ClientContext, SessionSummary } from '@deepseek-ai/dsh-client-runtime/client'
// type-only：ui-conversation 会话 list 与 ui-settings 的 configForms 服务类型合并；browser 纯度门禁止值 import。
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// type-only：dsh-client-locale 的 ctx.locale 服务类型 + LocaleNamespaceMap 合并。
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：LocaleNamespaceMap 声明合并基座（packages/dsh-session-notification/src/client/contracts/slot-contract.ts 保留官方 keyed 槽座位；本包整条链路走结构面，不为子槽追加 SlotMap 座位）。
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import {
  registerBundleConfigPage,
  registerPluginLocale,
  type SettingsPathOp,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../shared/config.ts'
import type { ConfigValues, EventRow } from '../shared/types/index.ts'
import { configFieldOf } from '../shared/fields.ts'
import { eventKinds, type EventKind } from '../shared/sound.ts'
import { startEngine } from './behaviors/engine.ts'
import { statusFrameOf } from './behaviors/status-frame.ts'
import { NS, dictionaries, type NotificationsKey } from './i18n/index.ts'
import { CONFIG_FIELDS, SettingsCard, type SettingsScopeLike } from './components/settings/settings-card.tsx'
import { playKindSound, setActiveLocale } from './behaviors/sounds.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** dsh-session-notification 字典命名空间（键取自 `i18n` 的 `NS`，不再抄写字面量）。 */
    [NS]: NotificationsKey
  }
}

/** 空 disposer（`ctx.effect` 的回调必须返回 disposer；`registerPluginLocale` 返回 `unknown`）。 */
const NOOP = (): void => {}

const volumeField = configFieldOf('volume')

/** 需要的服务：cordis 注入守卫要求 apply 体内访问的每个 `ctx.*` 服务都必须声明，漏配会在真实 fiber 链抛 `cannot get property ... without inject`。 */
export const inject = ['slots', 'locale', 'sessions', 'configForms', 'uiSession']

/** 本包的 npm 包名（按包配置槽的 key，逐字取 `package.json` 的 `name`）；与配置命名空间 `NS`（profile 条目 id）不是同一个字符串，映射只出现在注册调用里。 */
const PACKAGE_NAME = '@heavenzhen999/dsh-session-notification'

/** `ctx.configForms` 服务结构面（settings scope 取值入口）。 */
interface ConfigFormsLike {
  get<S>(entryId: string): SettingsScopeLike<S>
}

interface SessionListStateLike {
  ids: readonly string[]
  byId: Record<string, SessionSummary>
}

/** ui-session 挂起交互条目的结构视图（官方值为 PendingApproval / PendingQuestion）；不 import 其类型包——版本轨与运行 GUI 不对齐。 */
interface PendingInteractionLike {
  readonly sessionId: string
  readonly kind: string
  readonly key: string
}
interface SessionStatusLike {
  readonly running?: boolean
  readonly pendingInteraction?: PendingInteractionLike | undefined
}
interface HostObservableLike<T> {
  getSnapshot(): T
  subscribe(fn: () => void): () => void
}

/** `ctx.uiSession` 服务面：唯一的会话状态快照来源 `sessionStatus`；旧世代宿主只有 `pendingInteractions`，按口径不启动发声判定，故不声明该面。 */
interface UiSessionLike {
  readonly sessionStatus?: HostObservableLike<ReadonlyMap<string, SessionStatusLike>> | undefined
}

/** 读一行事件里 schema 已删的旧 `sound` 键：该键已不在值面内，但运行期 resolved config 仍可能透传，故按 `unknown` 收窄读取（不做 `any` / `as never`）。 */
function legacySoundOf(row: unknown): unknown {
  if (typeof row !== 'object' || row === null) return undefined
  return (row as { readonly sound?: unknown }).sound
}

/** settings 快照值 → 引擎可用的 Config：缺字段回落 `CONFIG_DEFAULTS`；只有存量 `sound: 'none'` 归一为关闭（纯投影、不写回，落盘迁移由 `startLegacyMuteMigration` 完成）。 */
function configOf(raw: ConfigValues | undefined): Readonly<ConfigValues> {
  const row = (kind: EventKind): EventRow => {
    const r = raw?.[kind]
    const fallback = CONFIG_DEFAULTS[kind]
    const legacySound = legacySoundOf(r)
    return {
      // 旧音色值只剩「静音 → 关闭」一条语义；其余旧值一律按语音处理
      enabled: legacySound === 'none' ? false : (r?.enabled ?? fallback.enabled),
    }
  }
  return {
    volume:
      typeof raw?.volume === 'number' && raw.volume >= volumeField.min && raw.volume <= volumeField.max
        ? raw.volume
        : CONFIG_DEFAULTS.volume,
    completed: row('completed'),
    question: row('question'),
    approval: row('approval'),
  }
}

/** 迁移单行：写成 `{ enabled: false }` 并清掉旧 `sound` 键；一批 op 走 `mutate`（与设置卡同一条写入通道），缺席时回落 `set`，写失败静默。 */
async function writeMuteRow(scope: SettingsScopeLike<ConfigValues>, kind: EventKind): Promise<void> {
  const ops: readonly SettingsPathOp[] = [
    { op: 'set', path: [kind, 'enabled'], value: false },
    { op: 'unset', path: [kind, 'sound'] },
  ]
  try {
    const mutate = scope.mutate
    if (mutate !== undefined) {
      await mutate(ops)
      return
    }
    const set = scope.set
    if (set !== undefined) await set(kind, { enabled: false })
  } catch {
    // 旧配置取值不弹错；写失败静默，下次加载仍按读取侧归一静音。
  }
}

/** 存量旧静音值的一次性迁移：幂等判据 = 该行仍带旧 `sound: 'none'`，故不会把用户事后写入的 `enabled: true` 压回 `false`。 */
function startLegacyMuteMigration(scope: SettingsScopeLike<ConfigValues>): () => void {
  let off: (() => void) | undefined
  let done = false
  const settle = (): void => {
    done = true
    off?.()
  }
  const attempt = (): void => {
    if (done) return
    const snap = scope.getSnapshot()
    if (snap.status === 'unavailable') {
      settle()
      return
    }
    if (snap.status !== 'ready') return
    const muted = eventKinds.filter((kind) => legacySoundOf(snap.value?.[kind]) === 'none')
    if (muted.length === 0) {
      settle()
      return
    }
    settle()
    for (const kind of muted) void writeMuteRow(scope, kind)
  }
  attempt()
  if (!done) off = scope.subscribe(attempt)
  return () => {
    done = true
    off?.()
  }
}

/** Client plugin body：locale 注册 + 官方配置卡注册 + 引擎接线。 */
export function apply(ctx: ClientContext): void {
  // 1) 字典注册（ctx.effect 保证 fiber 卸载回收）。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, dictionaries)
    return NOOP
  }, 'dsh-session-notification: dictionaries')

  // 运行时可能缺 ui-settings（声明了 inject 但宿主裁剪时）；按可选处理（fail-open）。
  const binder = (ctx as { configForms?: ConfigFormsLike }).configForms
  // ui-session 服务（web GUI 恒有）：sessionStatus 是唯一判定来源，缺失即整包静默（不启动引擎、不订阅、不发声）。
  const uiSessionLike = (ctx as unknown as { uiSession?: UiSessionLike }).uiSession
  const statusSource = uiSessionLike?.sessionStatus

  // 2) 配置页注册（槽 key = 包名，取数与字典 NS = profile 条目 id）；宿主未提供 configForms（裁剪 ui-settings）→ 不注册、不抛错。
  if (binder !== undefined) {
    ctx.effect(
      () =>
        registerBundleConfigPage(ctx, {
          packageName: PACKAGE_NAME,
          namespace: NS,
          fields: CONFIG_FIELDS,
          card: SettingsCard,
        }),
      'dsh-session-notification: bundle-config-page',
    )
  }

  // 2.5) 旧静音值一次性迁移：写回走 configForms 的 scope 通道（与设置卡同一路径），不直接改 settings.yaml。
  ctx.effect(() => {
    const scope = binder?.get<ConfigValues>(NS)
    if (scope === undefined) return NOOP
    return startLegacyMuteMigration(scope)
  }, 'dsh-session-notification: legacy-mute-migration')

  // 3) locale 接线：订阅 locale 快照，切语言影响语音播报 URL（LocaleRuntime 提供 getLocale/subscribe）。
  ctx.effect(() => {
    const sync = (): void => {
      setActiveLocale(ctx.locale.getLocale().active === 'zh' ? 'zh' : 'en')
    }
    sync()
    const off = ctx.locale.subscribe(sync)
    return () => {
      off()
    }
  }, 'dsh-session-notification: locale')

  // 4) 宿主不提供会话状态快照（含只有旧世代 pendingInteractions 的宿主）→ 完成注册后直接返回：不启动判定、不订阅、不发声、不抛错。
  if (statusSource === undefined) return

  // 5) 引擎接线（一条链：状态表 × 列表行 → 帧 → 引擎 → 播放）；deps 与 EngineDeps 对齐。
  ctx.effect(() => {
    const scope: SettingsScopeLike<ConfigValues> | undefined = binder?.get<ConfigValues>(NS)
    const stop = startEngine({
      getConfig: () => {
        const snap = scope?.getSnapshot()
        return configOf(snap?.status === 'ready' ? snap.value : undefined)
      },
      statusSubscribe: (fn) => {
        const emit = (): void => {
          const listState = ctx.sessions.list.getSnapshot() as SessionListStateLike
          fn(statusFrameOf(statusSource.getSnapshot(), listState.byId))
        }
        // 两个快照都订阅：父行晚于子行出现时，列表自身的变化也必须重新成帧，否则树结构要等下一次状态变化才更新。
        // 两次订阅与首帧构建是同一个原子单元：任一步抛错都必须先释放已建好的订阅再抛，否则订阅会留在宿主 store 里继续回调一个已失败/已卸载的 fiber（表现为 [client-store] subscriber failed）。
        const offFns: Array<() => void> = []
        try {
          offFns.push(statusSource.subscribe(emit))
          offFns.push(ctx.sessions.list.subscribe(emit))
          emit()
        } catch (error) {
          for (const off of offFns) off()
          throw error
        }
        return () => {
          for (const off of offFns) off()
        }
      },
      play: (kind, cfg) => playKindSound(kind, cfg),
      schedule: (ms, fn) => {
        const timer = setTimeout(fn, ms)
        return () => clearTimeout(timer)
      },
    })
    return (): void => {
      stop()
    }
  }, 'dsh-session-notification: engine')
}
