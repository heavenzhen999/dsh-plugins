/**
 * dsh-open-in-editor — 三个菜单目标共用的动作构造器：父项、编辑器子项、顶层复制行与分隔线。
 *
 * @module dsh-open-in-editor/client/components/menu/editor-actions
 */
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import type { ContextMenuAction, ContextMenusLike } from '@heavenzhen999/dsh-plugin-shared/client'
import { resolveEditorPreferences } from '../../../shared/editor-preferences.ts'
import type { BuiltinEditorStatus, EditorId } from '../../../shared/protocol.ts'
import type { EditorPreference } from '../../../shared/types/editor-preference.ts'
import { COPY_PATH_MENU_ICON_KEY, editorMenuIconKey, OPEN_WITH_MENU_ICON_KEY } from './context-menu-register.ts'
import { openEditorFailureText } from './editor-failure.ts'
import { openEditor } from './editors-api.ts'

/** 菜单动作的文案翻译座：与菜单贡献层同一形状，参数缺省表示无插值。 */
export type MenuTranslate = (key: string, params?: Record<string, string | number | undefined>) => string

/** 分隔线选项：`parent` 落在插件条目的首行，`copy` 落在复制行自身。 */
export interface EditorMenuSeparatorOptions {
  /** 插件条目首行前是否带分隔线（父项在场落父项，缺席落复制行）。 */
  readonly parent: boolean
  /** 复制行前是否带分隔线。 */
  readonly copy: boolean
}

/** 单次构造所需的上下文值：三个目标的差异全部收敛到这里。 */
export interface EditorMenuActionOptions {
  /** 本次探测到的已装编辑器条目。 */
  readonly installed: readonly BuiltinEditorStatus[]
  /** 已安装软件的显隐与顺序偏好。 */
  readonly preferences: readonly EditorPreference[]
  /** 打开与复制共用的目标目录。 */
  readonly directory: string
  /** 打开入口开关（会话取 `showMenuItems`、工作区取 `showWorkspaceMenu`）。 */
  readonly openEntry: boolean
  /** 复制目录行开关。 */
  readonly copyEntry: boolean
  /** 编辑器子项标签：会话目标给应用名，工作区目标给「在 {name} 中打开」。 */
  readonly labelOf: (entry: BuiltinEditorStatus) => string
  /** 分隔线规则。 */
  readonly separator: EditorMenuSeparatorOptions
}

/** 构造所需的宿主与生命周期依赖。 */
export interface EditorMenuActionDeps {
  /** 已判空的宿主上下文菜单服务（失败提示出口）。 */
  readonly contextMenus: ContextMenusLike
  /** 当前语言的翻译函数。 */
  readonly t: MenuTranslate
  /** 同一编辑器的在飞集合；由调用方按贡献生命周期持有。 */
  readonly inFlight: Set<string>
  /** 注销判定；注销后不再产出动作、不再执行在飞动作。 */
  readonly isDisposed: () => boolean
}

/** 分隔线字段补丁：`true` 才落 `separatorBefore`，否则不产出该键。 */
function separatorPatch(on: boolean): { readonly separatorBefore?: true } {
  return on ? { separatorBefore: true } : {}
}

/** 已装条目按生效顺序取可见项：偏好顺序优先，未列项按名册顺序追加，重复 id 取首个。 */
function visibleEntriesOf(options: EditorMenuActionOptions): readonly BuiltinEditorStatus[] {
  const byId = new Map<EditorId, BuiltinEditorStatus>()
  for (const entry of options.installed) {
    if (!byId.has(entry.id)) byId.set(entry.id, entry)
  }
  const visible: BuiltinEditorStatus[] = []
  for (const resolved of resolveEditorPreferences([...byId.keys()], options.preferences)) {
    if (!resolved.visible) continue
    const entry = byId.get(resolved.id)
    if (entry !== undefined) visible.push(entry)
  }
  return visible
}

/** 编辑器子项：默认态变体与内联图标沿用探测结果，打开沿用失败提示与在飞去重。 */
function editorActionOf(
  deps: EditorMenuActionDeps,
  options: EditorMenuActionOptions,
  entry: BuiltinEditorStatus,
): ContextMenuAction {
  const editorId = entry.id
  return {
    id: `editor:${editorId}`,
    label: options.labelOf(entry),
    icon: {
      key: editorMenuIconKey(editorId, entry.default ? 'default' : 'regular'),
      ...(entry.icon === null ? {} : { src: entry.icon }),
    },
    run: async (): Promise<void> => {
      if (deps.isDisposed() || deps.inFlight.has(editorId)) return
      deps.inFlight.add(editorId)
      try {
        await openEditor(editorId, options.directory)
      } catch (cause: unknown) {
        if (!deps.isDisposed()) deps.contextMenus.notify(openEditorFailureText(cause, deps.t))
      } finally {
        deps.inFlight.delete(editorId)
      }
    },
  }
}

/** 父项：打开入口启用且存在可见编辑器时才产出，`children` 只含编辑器子项。 */
function parentActionOf(
  deps: EditorMenuActionDeps,
  options: EditorMenuActionOptions,
  separatorOn: boolean,
): ContextMenuAction | null {
  if (!options.openEntry) return null
  const entries = visibleEntriesOf(options)
  if (entries.length === 0) return null
  return {
    id: 'openWith',
    label: deps.t('menu.toggle'),
    icon: { key: OPEN_WITH_MENU_ICON_KEY },
    ...separatorPatch(separatorOn),
    children: entries.map((entry) => editorActionOf(deps, options, entry)),
  }
}

/** 顶层复制行：不进子菜单，失败抛出当前语言的失败文案供宿主呈现。 */
function copyActionOf(
  deps: EditorMenuActionDeps,
  options: EditorMenuActionOptions,
  separatorOn: boolean,
): ContextMenuAction {
  const failureLabel = deps.t('copyPath.failed')
  return {
    id: 'copy-path',
    label: deps.t('menu.item.copyPath'),
    icon: { key: COPY_PATH_MENU_ICON_KEY },
    ...separatorPatch(separatorOn),
    failureLabel,
    run: async (): Promise<void> => {
      if (deps.isDisposed()) return
      const ok = await writeClipboard(options.directory)
      if (deps.isDisposed()) return
      if (!ok) throw new Error(failureLabel)
    },
  }
}

/**
 * 构造三个菜单目标共用的动作序列：父项（可选）→ 顶层复制行（可选）。
 *
 * 两开关互不影响；父项只在打开入口启用且存在可见编辑器时出现；首行分隔标记只施加一次，
 * 父项缺席时由首项复制行承接。
 */
export function buildEditorMenuActions(
  deps: EditorMenuActionDeps,
  options: EditorMenuActionOptions,
): readonly ContextMenuAction[] {
  if (deps.isDisposed()) return []

  const parent = parentActionOf(deps, options, options.separator.parent)
  const actions: ContextMenuAction[] = []
  if (parent !== null) actions.push(parent)
  if (options.copyEntry) {
    const leadsBlock = parent === null && options.separator.parent
    actions.push(copyActionOf(deps, options, leadsBlock || options.separator.copy))
  }
  return actions
}
