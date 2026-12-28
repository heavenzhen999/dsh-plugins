/**
 * dsh-open-in-editor — browser half 最终接线。
 *
 * @module dsh-open-in-editor/client
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
// type-only：ctx.configForms + 设置槽 SlotMap 合并（settings.trigger/header/action/close/section…）
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：header.utilities SlotMap（自建打开菜单落点）
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import {
  registerPluginLocale,
  CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
  type ContextMenuObservableSnapshot,
  type ContextMenusLike,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, NS, zh, type OpenInEditorKey } from './i18n/index.ts'
import { createOpenInEditorMenuFace } from './components/menu/open-in-app-menu.tsx'
import { OpenInAppMenuSeat } from './components/menu/open-in-app-menu-seat.tsx'
import { OPEN_IN_EDITOR_MENU_SERVICE } from './components/menu/service.ts'
import { setWorkspacePathDeps } from './behaviors/session-path.ts'
import {
  openInAppMenuSlotMeta,
  readShowMenuItems,
  readWorkspaceMenuConfig,
  type SettingsScopeLike,
} from './components/menu/register.ts'
import { registerContextMenuIcons, type ContextMenuSlotsLike } from './components/menu/context-menu-register.ts'
import { registerWorkspaceMenuContribution } from './components/menu/workspace-menu-contribution.ts'
import { registerSettingsCard } from './components/settings/register.ts'
import type { ConfigValues } from '../shared/types/index.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** dsh-open-in-editor 字典命名空间（= profile 条目 id）。 */
    [NS]: OpenInEditorKey
  }
}

/**
 * noop disposer：`registerPluginLocale` 的返回值是不透明 `unknown`，`ctx.effect` 的回调必须返回 disposer，
 * 故自带一个（与 figma-mcp / git-worktree 同款）。
 */
const NOOP = (): void => {}

type SettingsScopeOf<T> = SettingsScopeLike<T> & { subscribe(listener: () => void): () => void }

// 声明两处必须同步：本数组（服务名）+ package.json 的 dsh.client.inject（运行期模块 id）；漏声明会在真实 fiber 链上抛。
/**
 * 需要的服务：sessions（槽位标准 props 的会话面）、slots（槽位注册）、locale（字典注册/绑定）、configForms（设置命名空间读取；
 * fail-open）。
 */
export const inject = ['sessions', 'slots', 'locale', 'configForms', 'workspaces']

interface ContextMenusCandidate {
  register?: unknown
  notify?: unknown
}

/** 结构化判空窄化可选 `contextMenus` 服务：非对象或缺少 `register`/`notify` 视为缺失。 */
function contextMenusOf(value: unknown): ContextMenusLike | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const candidate = value as ContextMenusCandidate
  if (typeof candidate.register !== 'function' || typeof candidate.notify !== 'function') return undefined
  return value as unknown as ContextMenusLike
}

interface LocaleObservableCandidate {
  getSnapshot?: unknown
  subscribe?: unknown
}

/** 适配 locale 服务为贡献 `observe` 使用的可观察源；方法缺席时返回 `undefined`（fail-open）。 */
function localeSourceOf(locale: unknown): ContextMenuObservableSnapshot<unknown> | undefined {
  if (typeof locale !== 'object' || locale === null) return undefined
  const candidate = locale as LocaleObservableCandidate
  if (typeof candidate.getSnapshot !== 'function' || typeof candidate.subscribe !== 'function') return undefined
  const source = locale as {
    getSnapshot(): unknown
    subscribe(listener: () => void): () => void
  }
  return {
    getSnapshot: () => source.getSnapshot(),
    subscribe: (listener: () => void) => source.subscribe(listener),
  }
}

/** 按本包命名空间绑定翻译坐席；locale 缺 `bind` 时恒等回退（fail-open）。 */
function localeTranslateOf(
  locale: unknown,
  ns: string,
): (key: string, params?: Record<string, string | number | undefined>) => string {
  const bind = (locale as { bind?: unknown } | undefined)?.bind
  if (typeof bind !== 'function') return (key: string): string => key
  try {
    const translate = (bind as (this: unknown, name: string) => unknown).call(locale, ns)
    if (typeof translate === 'function') {
      return translate as (key: string, params?: Record<string, string | number | undefined>) => string
    }
  } catch {
    // locale 服务被裁剪或 bind 不可用 → 恒等回退（不写控制台）。
  }
  return (key: string): string => key
}

/** 槽注册服务面窄化（真实 SlotRegistry 的泛型签名与图标槽窄接口结构兼容）。 */
function contextMenuSlotsOf(slots: unknown): ContextMenuSlotsLike {
  return slots as ContextMenuSlotsLike
}

/** Client plugin body：字典注册 + 服务出口 + 自建打开菜单槽位 + 设置卡。 */
export function apply(ctx: ClientContext): void {
  // 字典必须先注册：槽注册的 locale: NS 依赖它；ctx.effect 卸载时回收注册。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, { zh, en })
    return NOOP
  }, 'dsh-open-in-editor: dictionaries')

  // ui-settings 可能被宿主裁剪：configForms 按可选读（fail-open）。
  const binder = (ctx as { configForms?: { get<S>(entryId: string): SettingsScopeOf<S> } }).configForms

  // 顶层 get 一次，禁止在渲染 / scan 内反复 get（会无界累积 effect）。
  const scope = binder?.get<ConfigValues>(NS)

  // 服务 provide 必须在早退之前，否则宿主裁剪 ui-settings 时服务消失。
  // 出口是包装层（自持 locale 坐席）：跨包消费方只传四 props 时编辑器名不会退化成 locale key 原文。
  ctx.effect(
    () =>
      ctx.provide(OPEN_IN_EDITOR_MENU_SERVICE, {
        OpenInAppMenu: createOpenInEditorMenuFace(ctx.locale),
      }),
    'dsh-open-in-editor: openInEditorMenu service',
  )

  // 解析依赖在早退前安装一次；闭包调用时才 ctx.get，对端缺席时降级到会话 cwd 注册表。
  ctx.effect(
    () =>
      setWorkspacePathDeps({
        lookupWorktreePath: (id) =>
          (
            ctx.get('worktreeSessionLookup') as { pathOf?: (sessionId: string) => Promise<string | null> } | undefined
          )?.pathOf?.(id) ?? null,
      }),
    'dsh-open-in-editor: session path deps',
  )

  // 设置卡在早退之前注册：缺 configForms 时仍按字段默认值成页，且不随菜单开关摘除。
  ctx.effect(() => registerSettingsCard(ctx), 'dsh-open-in-editor: settings card')

  // 早退只挡菜单注入；服务与设置卡已在上面完成。
  if (scope === undefined) return

  // 头部菜单：仅由覆盖会话菜单开关控制；设置快照变化只在开关值改变时摘挂槽位。
  ctx.effect(() => {
    let dispose: (() => void) | undefined
    let mounted: boolean | undefined
    const mount = (): void => {
      const next = readShowMenuItems(scope)
      if (mounted === next) return
      mounted = next
      dispose?.()
      dispose = undefined
      if (!next) return
      dispose = ctx.slots.inject(CONVERSATION_SESSION_HEADER_UTILITIES_SLOT, () =>
        ctx.slots.register(openInAppMenuSlotMeta(scope, NS), OpenInAppMenuSeat),
      )
    }
    mount()
    const stop = scope.subscribe(mount)
    return () => {
      stop()
      dispose?.()
    }
  }, 'dsh-open-in-editor: open menu')

  // 上下文菜单服务是可选依赖：本插件 apply 时它可能尚未就绪（上下文菜单插件的激活依赖
  // shortcuts 链，晚于本插件依赖的 locale/configForms）；就绪后由子 fiber 挂上菜单贡献，
  // 服务缺席或残缺时保持 fail-open。
  const mountContextMenuFeatures = (hostCtx: ClientContext, contextMenus: ContextMenusLike): void => {
    // 图标槽注册与双开关无关，随宿主 ctx.effect 生命周期回收。
    hostCtx.effect(
      () => registerContextMenuIcons(contextMenuSlotsOf(hostCtx.slots)),
      'dsh-open-in-editor: context menu icons',
    )

    // 工作区菜单整块贡献：仅由工作区菜单开关控制；开关值改变时摘挂，清理时停止订阅并幂等注销。
    hostCtx.effect(() => {
      let disposeContribution: (() => void) | undefined
      let mountedEnabled: boolean | undefined
      const mountContribution = (): void => {
        const next = readWorkspaceMenuConfig(scope).enabled
        if (mountedEnabled === next) return
        mountedEnabled = next
        disposeContribution?.()
        disposeContribution = undefined
        if (!next) return
        disposeContribution = registerWorkspaceMenuContribution({
          contextMenus,
          t: localeTranslateOf(hostCtx.locale, NS),
          localeSource: localeSourceOf(hostCtx.locale),
        })
      }
      mountContribution()
      const stop = scope.subscribe(mountContribution)
      return () => {
        stop()
        disposeContribution?.()
        disposeContribution = undefined
      }
    }, 'dsh-open-in-editor: workspace menu')
  }

  const contextMenus = contextMenusOf(ctx.get('contextMenus'))
  if (contextMenus !== undefined) {
    mountContextMenuFeatures(ctx, contextMenus)
  } else {
    ctx.inject(['contextMenus'], (menusCtx) => {
      const resolved = contextMenusOf(menusCtx.get('contextMenus'))
      if (resolved !== undefined) mountContextMenuFeatures(menusCtx, resolved)
    })
  }
}
