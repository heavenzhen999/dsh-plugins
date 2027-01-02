/**
 * browser half 装配：locale 字典注册 + 按包配置页注册 + 播放 / 通知桥接线。
 *
 * @module dsh-session-notification/client
 */
import type { Context } from '@deepseek-ai/cordis'
// type-only：ui-settings 的 configForms 服务类型；browser 纯度门禁止值 import。
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// type-only：dsh-client-locale 的 ctx.locale 服务类型 + LocaleNamespaceMap 合并。
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：api-session-controller 的 ctx.sessions 服务类型（`SessionListState` / `SessionSummary`）。
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
// type-only：LocaleNamespaceMap 声明合并基座（宿主官方键位表在本包的 `/client` 入口；本包整条链路走结构面，不为子槽追加 SlotMap 座位）。
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'
import {
  registerBundleConfigPage,
  registerPluginLocale,
  type ConfigSlotContext,
  type SettingsPathOp,
} from '@heavenzhen999/dsh-plugin-shared/client'
import type { ConfigValues } from '../shared/types/index.ts'
import { eventKinds, type EventKind } from '../shared/sound.ts'
import { createNotificationBridge } from './behaviors/notification-bridge.ts'
import { createPlaybackBridge } from './behaviors/playback-bridge.ts'
import { setActiveLocale } from './behaviors/sounds.ts'
import { NS, dictionaries, type NotificationsKey } from './i18n/index.ts'
import { CONFIG_FIELDS, SettingsCard, type SettingsScopeLike } from './components/settings/settings-card.tsx'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** dsh-session-notification 字典命名空间（键取自 `i18n` 的 `NS`，不再抄写字面量）。 */
    [NS]: NotificationsKey
  }
}

/** 空 disposer（`ctx.effect` 的回调必须返回 disposer；`registerPluginLocale` 返回 `unknown`）。 */
const NOOP = (): void => {}

/** 需要的服务：cordis 注入守卫要求 apply 体内访问的每个 `ctx.*` 服务都必须声明，漏配会在真实 fiber 链抛 `cannot get property ... without inject`；会话打开能力不在此列，按 `ctx.get('uiWorkspace')` 惰性读取。 */
export const inject = ['slots', 'locale', 'configForms']

/** 本包的 npm 包名（按包配置槽的 key，逐字取 `package.json` 的 `name`）；与配置命名空间 `NS`（profile 条目 id）不是同一个字符串，映射只出现在注册调用里。 */
const PACKAGE_NAME = '@heavenzhen999/dsh-session-notification'

/** `ctx.configForms` 服务结构面（settings scope 取值入口）。 */
interface ConfigFormsLike {
  get<S>(entryId: string): SettingsScopeLike<S>
}

/** `ctx.uiWorkspace` 的会话打开面（与 DSH 视图导航服务同形）：通知点击跳转的唯一出口；不占 inject，宿主未提供时点击静默。 */
interface SessionOpenLike {
  openSession?: (sessionId: string) => void
}

/** 读一行事件里 schema 已删的旧 `sound` 键：该键已不在值面内，但运行期 resolved config 仍可能透传，故按 `unknown` 收窄读取（不做 `any` / `as never`）。 */
function legacySoundOf(row: unknown): unknown {
  if (typeof row !== 'object' || row === null) return undefined
  return (row as { readonly sound?: unknown }).sound
}

/** 通知点击的会话打开入口：每次点击现取宿主视图导航服务，缺失即不跳转（`openSession` 抛错由通知桥吞掉）。 */
function sessionOpenerOf(ctx: Context): (sessionId: string) => void {
  return (sessionId) => {
    const workspace = ctx.get('uiWorkspace') as SessionOpenLike | undefined
    workspace?.openSession?.(sessionId)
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

/** Client plugin body：locale 注册 + 官方配置卡注册 + 播放 / 通知桥接线。 */
export function apply(ctx: Context): void {
  // 1) 字典注册（ctx.effect 保证 fiber 卸载回收）。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, dictionaries)
    return NOOP
  }, 'dsh-session-notification: dictionaries')

  // 运行时可能缺 ui-settings（声明了 inject 但宿主裁剪时）；按可选处理（fail-open）。
  const binder = (ctx as { configForms?: ConfigFormsLike }).configForms

  // 2) 配置页注册（槽 key = 包名，取数与字典 NS = profile 条目 id）；宿主未提供 configForms（裁剪 ui-settings）→ 不注册、不抛错。
  if (binder !== undefined) {
    ctx.effect(
      () =>
        registerBundleConfigPage(ctx as unknown as ConfigSlotContext, {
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

  // 4) 事件流桥：role=play 只收播放帧、role=notify 只收通知帧；两条连接互不共用，卸载时一并关闭。
  ctx.effect(() => {
    const playback = createPlaybackBridge()
    const notification = createNotificationBridge({ openSession: sessionOpenerOf(ctx) })
    playback.start()
    notification.start()
    return () => {
      notification.dispose()
      playback.dispose()
    }
  }, 'dsh-session-notification: bridges')
}
