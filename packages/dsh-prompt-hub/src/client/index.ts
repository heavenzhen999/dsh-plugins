/**
 * dsh-prompt-hub — client half: the composition root.
 *
 * @module dsh-prompt-hub/client
 */
import type { Context } from '@deepseek-ai/cordis'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { ConfigSlotContext, PluginLocaleFace, SettingsScopeFace } from '@heavenzhen999/dsh-plugin-shared/client'
import { registerPluginLocale } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ConfigValues } from '../shared/types/index.ts'
import { NS, en, zh, type PromptHubKey } from './i18n/index.ts'
import {
  registerPromptHubSlots,
  type PromptHubInputFacade,
  type PromptHubSessionScope,
  type PromptHubSlotContext,
  type PromptHubSlotRegistry,
} from './components/panels/register.ts'
import { PLUGIN_SURFACE_ATTRIBUTE } from './components/panels/clip-action.ts'
import { createClipCapture, mountClipAction, type ClipNotice } from './components/panels/clip-action-capture.ts'
import { mountDesktopClipInteraction, type HostUiConversation } from './components/panels/clip-interaction.ts'
import { ClipActionToast } from './components/panels/clip-action-toast.tsx'
import { registerSettingsCard } from './components/settings/register.ts'
import { readPromptHubConfig } from './components/settings/switches.ts'
import { isDesktopRuntime } from './behaviors/environment.ts'
import { createClientShares } from './behaviors/shares.ts'

/** Services this client entry needs: dictionary, slots, and the config truth source. */
export const inject = ['locale', 'slots', 'configForms']

export type { ClientShares, PanelSession, PanelTriggerRef } from './behaviors/shares.ts'

/** Empty disposer (`ctx.effect` requires its body to return one). */
const NOOP = (): void => {}

const identityTranslate = (key: string): string => key

/** 剪藏提示的自动收起时长：成功 / 截断 3 秒；错误留久一点（用户要读）。 */
const NOTICE_MS = 3000
const NOTICE_ERROR_MS = 6000

/** The subset of ctx services this entry touches through **declared** injection. */
interface PromptHubClientServices {
  locale?: PluginLocaleFace & { bind?(namespace: string): (key: string) => string }
  slots?: PromptHubSlotRegistry
  configForms?: { get?(entryId: string): unknown }
}

/** Read an **undeclared, optional** service. */
function optionalService<T>(ctx: Context, name: string): T | undefined {
  try {
    return (ctx as unknown as { get(service: string): unknown }).get(name) as T | undefined
  } catch {
    return undefined
  }
}

/** Anything that can hold a lifecycle registration (the real `ctx`, in practice). */
interface EffectHost {
  effect(body: () => () => void, label?: string): unknown
}

/** Resolve this package's settings scope. */
function resolveScope(
  configForms: PromptHubClientServices['configForms'],
): SettingsScopeFace<ConfigValues> | undefined {
  const get = configForms?.get
  if (typeof get !== 'function') return undefined
  let scope: unknown
  try {
    scope = get.call(configForms, NS)
  } catch {
    return undefined
  }
  if (typeof scope !== 'object' || scope === null) return undefined
  if (typeof (scope as { getSnapshot?: unknown }).getSnapshot !== 'function') return undefined
  return scope as SettingsScopeFace<ConfigValues>
}

/** Build the translation function from the platform locale. */
function translateOf(locale: PromptHubClientServices['locale']): (key: PromptHubKey) => string {
  const bind = locale?.bind
  if (typeof bind !== 'function') return identityTranslate
  const translate = bind.call(locale, NS)
  return (key: PromptHubKey): string => translate(key)
}

/** Subscribe to scope broadcasts when the face can actually notify. */
function subscribeScope(
  scope: SettingsScopeFace<ConfigValues> | undefined,
  listener: () => void,
): (() => void) | undefined {
  const probe = scope as { subscribe?: unknown } | undefined
  if (probe === undefined || typeof probe.subscribe !== 'function') return undefined
  return (scope as SettingsScopeFace<ConfigValues>).subscribe(listener)
}

/** Keep the gated slot bundle registered exactly while its switch is on; `onDisabled` runs after the tear-down. */
function attachGatedSlot(
  host: EffectHost,
  label: string,
  scope: SettingsScopeFace<ConfigValues> | undefined,
  enabledOf: () => boolean,
  attach: () => () => void,
  onDisabled?: () => void,
): void {
  host.effect(() => {
    let dispose: (() => void) | undefined
    let mounted: boolean | undefined
    const sync = (): void => {
      const enabled = enabledOf()
      if (enabled === mounted) return
      mounted = enabled
      dispose?.()
      dispose = undefined
      if (!enabled) {
        onDisabled?.()
        return
      }
      dispose = attach()
    }
    sync()
    const stop = subscribeScope(scope, sync)
    return (): void => {
      stop?.()
      dispose?.()
      dispose = undefined
      mounted = undefined
    }
  }, label)
}

/** 建剪藏提示的渲染面（插件自己的 portal 宿主）；这里建一个带插件面标记的`div` 挂到 `body`，用 `createRoot` 渲染一条 `ClipActionToast`，到期渲染 `null`（不留空壳）。 */
function createClipNoticeRenderer(): {
  notify(notice: ClipNotice): void
  dispose(): void
} | null {
  if (typeof document === 'undefined') return null
  const host = document.createElement('div')
  host.setAttribute(PLUGIN_SURFACE_ATTRIBUTE, '')
  document.body.append(host)
  const root = createRoot(host)
  let timer: ReturnType<typeof setTimeout> | undefined
  const clear = (): void => {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
  }
  return {
    notify: (notice) => {
      clear()
      root.render(createElement(ClipActionToast, { notice }))
      timer = setTimeout(
        () => {
          timer = undefined
          root.render(createElement(ClipActionToast, { notice: null }))
        },
        notice.tone === 'error' ? NOTICE_ERROR_MS : NOTICE_MS,
      )
    },
    dispose: () => {
      clear()
      root.unmount()
      host.remove()
    },
  }
}

/** dsh-prompt-hub client body: dictionaries, settings card, the two switch-gated composer buttons and the clip badge. */
export function apply(ctx: Context): void {
  // The one explicit narrowing cast: platform service types (generic slot map) → the local face.
  const services = ctx as unknown as PromptHubClientServices
  const locale = services.locale
  // Fail open when the dictionary service is absent: never throw, never block page start.
  if (locale === undefined) return

  // `ctx.effect` disposes the registration with the fiber; the body must return a disposer.
  // `registerPluginLocale` lays the shared general layer underneath, overridden by our keys,
  // and hands back the platform's disposer. That disposer MUST be held: a namespace owns at most
  // one dictionary per locale, so a registration left behind by an earlier activation (HMR, a live
  // patch sync, a re-enable) makes the next `register` throw `already has locale` — on the first
  // line of `apply`, before any slot or card is registered, which is exactly "installed but
  // nothing shows".
  ctx.effect(() => {
    const dispose = registerPluginLocale(locale, NS, { zh, en })
    return typeof dispose === 'function' ? (dispose as () => void) : NOOP
  }, `${NS}: dictionaries`)

  const slots = services.slots
  // Without the slot service there is nowhere to register: keep the dictionaries, skip the rest.
  if (slots === undefined) return

  // Resolve the truth source once; both the card and the switch gates read this same instance.
  const scope = resolveScope(services.configForms)
  const readConfig = (): ConfigValues => readPromptHubConfig(scope)
  const t = translateOf(locale)
  const shares = createClientShares({ t })

  // First load: the panel opens on the real library. A failure keeps it empty (guide state), not broken.
  void shares.refresh().catch(() => {})

  // The card rides its own effect and never depends on the button: this is the recovery channel when
  // the switch is off (requirement 7.7). Registration goes to the host's per-package config slot
  // (slot key = package name, config namespace = `NS`); it is not gated on `configForms` — a host
  // without the service still gets the page, rendered from the field defaults by the shared wrapper.
  // The registration returns a disposer unconditionally, so this effect needs no fallback.
  ctx.effect(() => registerSettingsCard(ctx as unknown as ConfigSlotContext), `${NS}: settings card`)

  // Slot ctx is a literal: the registration reads `sessions` / `conversation` through it, and both
  // are optional (a host without them keeps the button, restoring focus falls back to the trigger).
  // Resolve them lazily on each read: client plugins can apply before the host activates
  // sessions/conversation, so snapshotting at apply time would pin undefined and lose host focus
  // for the page lifetime. Never read `ctx.sessions`: that property read is a cordis inject guard
  // and throws for a service outside `inject`.
  const slotCtx: PromptHubSlotContext = {
    slots,
    get sessions() {
      return optionalService<PromptHubSessionScope>(ctx, 'sessions')
    },
    get conversation() {
      return optionalService<{ readonly input?: PromptHubInputFacade }>(ctx, 'conversation')
    },
  }
  // 按钮槽与浮层槽同一条门控：关掉开关先卸载两个条目，再收起各会话打开态；重开只挂回条目，
  // 浮层不会自己弹出。两槽随开关实时挂摘，不重启、不刷新。
  attachGatedSlot(
    ctx,
    `${NS}: composer slots`,
    scope,
    () => readConfig().promptButtonEnabled,
    () => registerPromptHubSlots(slotCtx, shares),
    () => {
      shares.closeAllSessions()
    },
  )

  // 剪藏入口按环境只挂一条路径，由剪藏开关实时挂摘；提示面与入口同生共死。
  const desktop = isDesktopRuntime()
  const refreshLibrary = (): void => {
    void shares.refresh().catch(() => {})
  }
  const mountClipEntry = (): (() => void) => {
    const renderer = createClipNoticeRenderer()
    const notify = (notice: ClipNotice): void => {
      renderer?.notify(notice)
    }
    if (desktop) {
      // 桌面端不建浮标：成功收尾只由 surface 调宿主的 clearSelection/dismiss，引擎侧传 no-op 防双重清理。
      const capture = createClipCapture({
        create: (input) => shares.api.create(input),
        notify,
        t,
        onSaved: refreshLibrary,
        clearSelection: () => {},
        dismiss: () => {},
      })
      const saveClipText = (text: string): Promise<boolean> =>
        capture.save({ text, role: null }).then((outcome) => outcome.ok)
      const offInteraction = mountDesktopClipInteraction(
        {
          slots,
          uiConversation: optionalService<HostUiConversation>(ctx, 'uiConversation'),
        },
        {
          t: (key) => t(key as PromptHubKey),
          saveClipText,
        },
      )
      return (): void => {
        offInteraction()
        renderer?.dispose()
      }
    }
    // 网页端不注册桌面入口：挂自绘浮标，方向按配置实时重算。
    const mount = mountClipAction({
      create: (input) => shares.api.create(input),
      notify,
      t,
      getDirection: () => readConfig().clipAnchorDirection,
      onSaved: refreshLibrary,
    })
    const stop = subscribeScope(scope, () => {
      mount.action.recompute()
    })
    return (): void => {
      stop?.()
      mount.dispose()
      renderer?.dispose()
    }
  }
  attachGatedSlot(ctx, `${NS}: clip entry`, scope, () => readConfig().clipButtonEnabled, mountClipEntry)
}
