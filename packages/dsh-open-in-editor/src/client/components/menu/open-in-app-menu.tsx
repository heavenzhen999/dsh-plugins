/**
 * dsh-open-in-editor — 跨插件打开菜单组件。
 *
 * @module dsh-open-in-editor/client/components/menu/open-in-app-menu
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import {
  IconChevronDownOutlineRegular,
  IconCopyOutlineRegular,
  writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { MenuEntry, MenuItem } from '@deepseek-ai/dsh-client-ui-primitives'
import { Menu } from '@deepseek-ai/dsh-client-ui-primitives'
import type { BuiltinEditorStatus } from '../../../shared/protocol.ts'
import { appLabelKeyOf } from './app-labels.ts'
import { openEditorFailureText } from './editor-failure.ts'
import { listInstalledEditors, openEditor } from './editors-api.ts'
import { EditorIcon } from './editor-icon.tsx'
import { NS } from '../../i18n/index.ts'
import { resolveWorkspacePath } from '../../behaviors/session-path.ts'
import css from './open-in-app-menu.module.css'

/** 松 key 翻译座（刻意放宽的门面；槽 renderer 注入的 `Translate` 结构兼容）。 */
export type Translate = (key: string, params?: Record<string, string | number | undefined>) => string

/** 跨插件 props（冻结四字段，不得增删）。 */
export interface OpenInAppMenuProps {
  /** 行级场景：显式目标路径；与 `sessionId` 同给时优先。 */
  path?: string
  /** 会话场景：内部经 `session-path` 解析（worktree 命中优先 → 会话 cwd）。 */
  sessionId?: string
  /** 是否渲染「复制目录」行；默认 `true`。 */
  showCopyPath?: boolean
  /** 打开失败回调（宿主可转 toast）；缺省时失败仅体现在组件内错误态。 */
  onError?: (message: string) => void
  /** 包内：locale 坐席（槽注入）。 */
  t?: Translate
}

/** 具名守卫：槽 renderer 注入的翻译函数与本包 `Translate` 之间的**唯一**收窄点。 */
export function isTranslate(value: unknown): value is Translate {
  return typeof value === 'function'
}

/** 菜单卡片**垂直**定位的常量（水平对齐与视口钳制交给平台 Menu 的 portal 模式）。 */
const MENU_CARD_PADDING_Y = 8
const MENU_ITEM_HEIGHT = 34
const MENU_SEPARATOR_HEIGHT = 9
/** 卡片与锚点之间的间距（平台固定从锚点 rect 外扩 4px 起排）。 */
const MENU_ANCHOR_GAP = 4
/** 平台 portal 模式留给视口边缘的安全边距（其内部 `MARGIN = 12`）。 */
const MENU_VIEWPORT_MARGIN = 12

function estimateMenuHeight(entries: readonly MenuEntry[]): number {
  let content = 0
  for (const entry of entries) {
    content += 'type' in entry && entry.type === 'separator' ? MENU_SEPARATOR_HEIGHT : MENU_ITEM_HEIGHT
  }
  return MENU_CARD_PADDING_Y + content
}

/** 选菜单开合方向：下方放得下 → 'bottom'；否则上方放得下 → 'top'；两者都不够 → 仍 'bottom'（交给平台按视口钳制坐标，保证至少可见）。 */
function pickMenuSide(trigger: HTMLElement | null, entries: readonly MenuEntry[]): 'bottom' | 'top' {
  if (trigger === null) return 'bottom'
  if (typeof window === 'undefined') return 'bottom' // SSR / 无 window 环境
  const rect = trigger.getBoundingClientRect()
  const viewportHeight = window.innerHeight
  const estimated = estimateMenuHeight(entries)
  const spaceBelow = viewportHeight - rect.bottom - MENU_ANCHOR_GAP - MENU_VIEWPORT_MARGIN
  if (estimated <= spaceBelow) return 'bottom'
  const spaceAbove = rect.top - MENU_ANCHOR_GAP - MENU_VIEWPORT_MARGIN
  return estimated <= spaceAbove ? 'top' : 'bottom'
}
const COPY_PATH_ID = 'copy-path'
const MENU_SEPARATOR_ID = 'open-in-editor-separator'

/** 行错误 label：失败 → 行内文案 + `data-error="true"`（点击动作归组件，见 `onSelect`）。 */
function RowErrorLabel({ name, error }: { name: string; error: string | undefined }): JSX.Element {
  const text = error ?? name
  return (
    <span data-error={error === undefined ? undefined : 'true'} aria-label={text} title={error}>
      {text}
    </span>
  )
}

/** 复制路径行 label：失败 → 行内文案 + `data-error="true"`（点击动作归组件，见 `onSelect`）。 */
function CopyPathLabel({ t, error }: { t: Translate; error: string | undefined }): JSX.Element {
  const text = error ?? t('menu.item.copyPath')
  return (
    <span data-error={error === undefined ? undefined : 'true'} aria-label={text} title={error}>
      {text}
    </span>
  )
}

const NO_UNSUBSCRIBE = (): void => {}

/** `t` 的最终兜底：locale 服务缺席/形状不全时回落 key 原文（fail-open，旧行为）。 */
export const identityKey: Translate = (key) => key

/** 本包 locale 服务的**结构面**（只写用得到的方法；真实实现是 `LocaleRuntime`，方法可缺席 → 全部按可选读、fail-open）。 */
export interface MenuLocaleService {
  bind?(ns: string): Translate
  getLocale?(): { active: string; revision: number } | undefined
  subscribe?(fn: () => void): () => void
}

/** 服务出口面的包装层：`ctx.provide(openInEditorMenu, …)` 交给跨包消费方的组件由它产出。 */
export function createOpenInEditorMenuFace(
  locale: MenuLocaleService | undefined,
): (props: OpenInAppMenuProps) => JSX.Element | null {
  /** 语言切换版本：`LocaleRuntime` 的快照携带单调 `revision`（uSES 要求的稳定 primitive）。 */
  const localeRevision = (): number => {
    try {
      const snapshot = locale?.getLocale?.()
      return typeof snapshot?.revision === 'number' ? snapshot.revision : 0
    } catch {
      return 0
    }
  }
  const subscribeLocale = (fn: () => void): (() => void) => {
    try {
      return locale?.subscribe?.(fn) ?? NO_UNSUBSCRIBE
    } catch {
      return NO_UNSUBSCRIBE
    }
  }

  function WrappedOpenInAppMenu(props: OpenInAppMenuProps): JSX.Element | null {
    // 语言切换 → 重渲染后重算文案（渲染期读，天然懒读）。
    useSyncExternalStore(subscribeLocale, localeRevision, localeRevision)
    const t: Translate = props.t ?? (typeof locale?.bind === 'function' ? locale.bind(NS) : identityKey)
    return <OpenInAppMenu {...props} t={t} />
  }
  return WrappedOpenInAppMenu
}

/** 跨插件打开菜单组件：外观与官方一致的 split button + 平台 `Menu` dense 卡片。 */
export function OpenInAppMenu(props: OpenInAppMenuProps): JSX.Element | null {
  const { path, sessionId, showCopyPath, onError } = props
  const t: Translate = props.t ?? ((key) => key)

  /** null = 探测中；[] = 探测完成但无可用项。 */
  const [installed, setInstalled] = useState<readonly BuiltinEditorStatus[] | null>(null)
  /** undefined = 解析中；null = 解析完成但无路径（空态）。 */
  const [resolvedPath, setResolvedPath] = useState<string | null | undefined>(undefined)
  const [open, setOpen] = useState(false)
  const [triggerError, setTriggerError] = useState<string | undefined>(undefined)
  const [copyError, setCopyError] = useState<string | undefined>(undefined)
  /** 编辑器行打开失败：`id` = 失败行，`text` = 已本地化的行内文案（菜单保持打开，可重试）。 */
  const [editorError, setEditorError] = useState<{ id: string; text: string } | undefined>(undefined)
  const inFlight = useRef(false)
  const launchAbort = useRef<AbortController | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  /** 本次开合的开面板方向；**仅在打开那一刻重算**（限制见 `toggleOpen`）。 */
  const [side, setSide] = useState<'bottom' | 'top'>('bottom')
  const mounted = useRef(true)

  // 挂载探测一次（探测结果与 path 无关，path 变化不重探；文案变化在渲染期重算，不重探）。
  useEffect(() => {
    const controller = new AbortController()
    void listInstalledEditors(controller.signal).then((editors) => {
      if (!controller.signal.aborted) setInstalled(editors)
    })
    return () => {
      controller.abort()
      launchAbort.current?.abort()
      inFlight.current = false
      mounted.current = false
    }
  }, [])

  // 路径解析：行级 path → worktree 命中 → 会话 cwd → null；恒 resolve。
  useEffect(() => {
    let live = true
    void resolveWorkspacePath({ path, sessionId }).then((next) => {
      if (live && mounted.current) setResolvedPath(next)
    })
    return () => {
      live = false
    }
  }, [path, sessionId])

  /** 最终列表原样消费：行序与默认标记都来自服务端响应（不做分组/去重/本地记忆结算）。 */
  const list = installed ?? []
  const currentEntry = list.find((entry) => entry.default)
  const currentApp = currentEntry?.id

  // 空态：无解析路径 → 不渲染；探测完成且既无列表条目、也无需复制行 → 不渲染。
  // 探测中（installed === null）不算空态，避免闪断。
  if (resolvedPath === undefined || resolvedPath === null) return null
  if (installed !== null && list.length === 0 && showCopyPath === false) return null
  const labelOf = (id: string): string => {
    const key = appLabelKeyOf(id)
    return key === null ? id : t(key)
  }

  const launch = (editorId: string, target: string): void => {
    if (inFlight.current) return // 双击/并发点击整次忽略
    inFlight.current = true
    setTriggerError(undefined)
    setEditorError(undefined)
    const controller = new AbortController()
    launchAbort.current = controller
    openEditor(editorId, target, controller.signal).then(
      (updated) => {
        inFlight.current = false
        if (updated !== null) setInstalled(updated) // 成功 → 用同步后的默认标记刷新列表
        setOpen(false) // 成功 → 关闭菜单
      },
      (error: unknown) => {
        inFlight.current = false
        if (controller.signal.aborted) return // 卸载/中止后不回调
        const message = openEditorFailureText(error, t)
        setEditorError({ id: editorId, text: message })
        setTriggerError(message)
        onError?.(message)
        // 失败不关菜单、不改列表状态：保持可重试
      },
    )
  }

  const copyPath = (target: string): void => {
    if (inFlight.current) return
    inFlight.current = true
    setCopyError(undefined)
    void writeClipboard(target).then(
      (ok) => {
        inFlight.current = false
        if (ok) {
          setOpen(false)
          return
        } // 成功 → 关菜单
        setCopyError(t('copyPath.failed')) // 失败 → 行内文案，保持打开
      },
      () => {
        inFlight.current = false
        setCopyError(t('copyPath.failed'))
      },
    )
  }

  const editorItems: MenuItem[] = list.map((entry) => {
    // 失败行：label 换成行内错误节点 + 条目级 danger
    const error = editorError?.id === entry.id ? editorError.text : undefined
    return {
      id: entry.id,
      label: <RowErrorLabel name={labelOf(entry.id)} error={error} />, // 纯文本 label（名册文案，本包自持）
      icon: <EditorIcon id={entry.id} icon={entry.icon} size={18} />, // 条目内联图标优先、失败回落线稿
      ...(error === undefined ? {} : { danger: true }),
    }
  })
  const copyItems: MenuItem[] =
    showCopyPath === false
      ? []
      : [
          {
            id: COPY_PATH_ID,
            label: <CopyPathLabel t={t} error={copyError} />,
            icon: <IconCopyOutlineRegular size={18} />,
            ...(copyError === undefined ? {} : { danger: true }),
          },
        ]

  // 条目顺序：编辑器行 → 分隔线（仅两来源都非空）→ 复制目录行。
  const entries: MenuEntry[] = [
    ...editorItems,
    ...(editorItems.length > 0 && copyItems.length > 0 ? [{ type: 'separator' as const, id: MENU_SEPARATOR_ID }] : []),
    ...copyItems,
  ]

  /** 开合触发器：**打开那一刻**测量触发框并定 flip 方向（关→开才重算）。 */
  const toggleOpen = (): void => {
    if (open) {
      setOpen(false)
      return
    }
    setSide(pickMenuSide(triggerRef.current, entries))
    setOpen(true)
  }

  const title =
    triggerError !== undefined
      ? t('open.error')
      : t('open.title', { app: currentEntry === undefined ? '' : labelOf(currentEntry.id) })
  const trigger = (
    <div className={css.split} data-menu-side={side}>
      <button
        type="button"
        ref={triggerRef}
        className={css.main}
        data-state={triggerError === undefined ? 'idle' : 'error'}
        disabled={currentApp === undefined}
        aria-haspopup="menu"
        title={triggerError}
        aria-label={title}
        onClick={() => {
          if (currentApp === undefined || inFlight.current) return
          launch(currentApp, resolvedPath)
        }}
      >
        <span className={css.icon}>
          {/* 图标盒恒有内容：无默认项时 EditorIcon 回兜底图形，不出现空框 */}
          <EditorIcon id={currentApp ?? ''} icon={currentEntry?.icon ?? null} size={15} />
        </span>
      </button>
      <button
        type="button"
        className={css.chevron}
        aria-haspopup="menu"
        aria-expanded={open}
        title={t('menu.toggle')}
        aria-label={t('menu.toggle')}
        onClick={toggleOpen}
      >
        <IconChevronDownOutlineRegular size={11} />
      </button>
    </div>
  )

  return (
    <Menu
      open={open}
      portal
      align="end"
      side={side}
      dense
      selection="fill"
      selectedId={currentApp}
      items={entries}
      onSelect={(id) => {
        // 复制行单独分流：不写记忆、不改默认项（默认态只由编辑器行承担）
        if (id === COPY_PATH_ID) {
          copyPath(resolvedPath)
          return
        }
        launch(id, resolvedPath)
      }}
      onClose={() => {
        setOpen(false)
      }}
      anchor={trigger}
    />
  )
}
