/**
 * dsh-open-in-editor — browser half 最终接线。
 *
 * @module dsh-open-in-editor/client
 */
import type { Context } from '@deepseek-ai/cordis'
// type-only：`ctx.configForms` / `ctx.sessions` / `ctx.locale` / `ctx.slots` 的服务增强与槽表、命名空间表合并基座（值 import 会被 tsdown 纯度门拒绝）。
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'
import {
  registerPluginLocale,
  type ContextMenuObservableSnapshot,
  type ContextMenusLike,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { en, NS, zh, type OpenInEditorKey } from './i18n/index.ts'
import { createOpenInEditorMenuFace } from './components/menu/open-in-app-menu.tsx'
import { OPEN_IN_EDITOR_MENU_SERVICE } from './components/menu/service.ts'
import { setWorkspacePathDeps } from './behaviors/session-path.ts'
import {
  readEditorPreferences,
  readShowCopyDirectory,
  readShowMenuItems,
  readWorkspaceMenuConfig,
  settingsObservableSource,
} from './components/menu/register.ts'
import { registerContextMenuIcons, type ContextMenuSlotsLike } from './components/menu/context-menu-register.ts'
import {
  registerSessionMenuContribution,
  type SessionListSourceLike,
  type SessionMenuSettings,
} from './components/menu/session-menu-contribution.ts'
import {
  registerWorkspaceMenuContribution,
  type WorkspaceMenuSettings,
} from './components/menu/workspace-menu-contribution.ts'
import { registerSettingsCard } from './components/settings/register.ts'
import type { ConfigValues } from '../shared/types/index.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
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

// 声明两处必须同步：本数组（服务名）+ package.json 的 dsh.client.inject（运行期模块 id）；漏声明会在真实 fiber 链上抛。
/**
 * 必选服务：slots（图标槽与设置卡槽注册）、locale（字典注册/绑定）、workspaces。
 * `configForms`（设置命名空间读取）与 `sessions`（会话列表快照）是可选依赖：经 `ctx.get` 惰性读取并 fail-open，不写进本数组。
 */
export const inject = ['slots', 'locale', 'workspaces']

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

interface SessionListCandidate {
  getSnapshot?: unknown
  subscribe?: unknown
}

/** 适配注入的 `sessions` 服务为会话贡献使用的列表可观察源；形状不全时返回 `undefined`（fail-open）。 */
function sessionListOf(sessions: unknown): SessionListSourceLike | undefined {
  if (typeof sessions !== 'object' || sessions === null) return undefined
  const list = (sessions as { list?: unknown }).list
  if (typeof list !== 'object' || list === null) return undefined
  const candidate = list as SessionListCandidate
  if (typeof candidate.getSnapshot !== 'function' || typeof candidate.subscribe !== 'function') return undefined
  return list as SessionListSourceLike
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

/** Client plugin body：字典注册 + 服务出口 + 会话/工作区菜单贡献 + 设置卡。 */
export function apply(ctx: Context): void {
  // 字典必须先注册：槽注册与菜单文案的 locale: NS 依赖它；ctx.effect 卸载时回收注册。
  ctx.effect(() => {
    void registerPluginLocale(ctx.locale, NS, { zh, en })
    return NOOP
  }, 'dsh-open-in-editor: dictionaries')

  // ui-settings 可能被宿主裁剪：configForms 经 `ctx.get` 按可选读（fail-open；增强后的读面为 `ConfigForm<T> | undefined`）。
  const binder = ctx.get('configForms')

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

  // 会话列表 snapshot：既作为 sessionCwd 读取面，也作为会话菜单贡献的观察源（形状不全时 fail-open）。
  const sessionList = sessionListOf(ctx.get('sessions'))

  // 解析依赖在早退前安装一次；闭包调用时才 ctx.get，对端缺席时降级到会话 cwd 注册表。
  ctx.effect(
    () =>
      setWorkspacePathDeps({
        lookupWorktreePath: (id) =>
          (
            ctx.get('worktreeSessionLookup') as { pathOf?: (sessionId: string) => Promise<string | null> } | undefined
          )?.pathOf?.(id) ?? null,
        sessionCwd: (id) => sessionList?.getSnapshot()?.byId?.[id]?.cwd,
      }),
    'dsh-open-in-editor: session path deps',
  )

  // 设置卡在早退之前注册：缺 configForms 时仍按字段默认值成页，且不随菜单开关摘除。
  // 共享注册器按结构面读服务；`configForms` 是可选依赖（属性读要求它进 inject），故把 `ctx.get` 的取值显式放进面里。
  ctx.effect(
    () => registerSettingsCard({ slots: ctx.slots, configForms: binder, locale: ctx.locale }),
    'dsh-open-in-editor: settings card',
  )

  // 早退只挡菜单注入；服务与设置卡已在上面完成。
  if (scope === undefined) return

  // 上下文菜单服务是可选依赖：本插件 apply 时它可能尚未就绪（上下文菜单插件的激活依赖
  // shortcuts 链，晚于本插件依赖的 locale/configForms）；就绪后由子 fiber 挂上菜单贡献，
  // 服务缺席或残缺时保持 fail-open。
  const mountContextMenuFeatures = (hostCtx: Context, contextMenus: ContextMenusLike): void => {
    // 门与 resolve 读同一份设置快照：门只决定挂/摘，开关内的细粒度变化由 observe + resolve 承接。
    const readSessionSettings = (): SessionMenuSettings => ({
      openEntry: readShowMenuItems(scope),
      copyEntry: readShowCopyDirectory(scope),
      preferences: readEditorPreferences(scope),
    })
    const readWorkspaceSettings = (): WorkspaceMenuSettings => ({
      showWorkspaceMenu: readWorkspaceMenuConfig(scope).enabled,
      showCopyDirectory: readShowCopyDirectory(scope),
      editorPreferences: readEditorPreferences(scope),
    })
    const settingsSource = settingsObservableSource(scope)

    // 图标槽注册与双开关无关，随宿主 ctx.effect 生命周期回收。
    hostCtx.effect(
      () => registerContextMenuIcons(contextMenuSlotsOf(hostCtx.slots)),
      'dsh-open-in-editor: context menu icons',
    )

    // 会话菜单：打开入口与复制行任一开启即挂载（OR 门）；两者都关才注销，重开按当前状态重挂。
    hostCtx.effect(() => {
      let disposeContribution: (() => void) | undefined
      let mountedEnabled: boolean | undefined
      const mountContribution = (): void => {
        const next = readSessionSettings()
        const enabled = next.openEntry || next.copyEntry
        if (mountedEnabled === enabled) return
        mountedEnabled = enabled
        disposeContribution?.()
        disposeContribution = undefined
        if (!enabled) return
        disposeContribution = registerSessionMenuContribution({
          contextMenus,
          t: localeTranslateOf(hostCtx.locale, NS),
          localeSource: localeSourceOf(hostCtx.locale),
          sessionsSource: sessionList,
          readSettings: readSessionSettings,
          settingsSource,
        })
      }
      mountContribution()
      const stop = scope.subscribe(mountContribution)
      return () => {
        stop()
        disposeContribution?.()
        disposeContribution = undefined
      }
    }, 'dsh-open-in-editor: session menu')

    // 工作区菜单整块贡献：打开入口与复制行任一开启即挂载（OR 门）；两者都关才注销。
    hostCtx.effect(() => {
      let disposeContribution: (() => void) | undefined
      let mountedEnabled: boolean | undefined
      const mountContribution = (): void => {
        const next = readWorkspaceSettings()
        const enabled = next.showWorkspaceMenu || next.showCopyDirectory
        if (mountedEnabled === enabled) return
        mountedEnabled = enabled
        disposeContribution?.()
        disposeContribution = undefined
        if (!enabled) return
        disposeContribution = registerWorkspaceMenuContribution({
          contextMenus,
          t: localeTranslateOf(hostCtx.locale, NS),
          localeSource: localeSourceOf(hostCtx.locale),
          readSettings: readWorkspaceSettings,
          settingsSource,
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
