/**
 * 双侧共享的开关字段表：五开关键、缺省值与文案键的唯一真源。
 *
 * @module dsh-git-worktree/shared/worktree-switches
 */

/** 字段表行：键 + 缺省值 + 文案键（label / hint 取词键）。 */
interface WorktreeSwitchFieldShape {
  readonly key: string
  readonly defaultValue: boolean
  readonly labelKey: string
  readonly hintKey: string
}

/** 五开关字段表（声明序 = 设置卡渲染序；`as const` 保字面量供类型派生）。 */
export const WORKTREE_SWITCH_FIELDS = [
  {
    key: 'showSessionBadge',
    defaultValue: true,
    labelKey: 'settings.showSessionBadge.label',
    hintKey: 'settings.showSessionBadge.description',
  },
  {
    key: 'showForkEntries',
    defaultValue: true,
    labelKey: 'settings.showForkEntries.label',
    hintKey: 'settings.showForkEntries.description',
  },
  {
    key: 'forkInherit',
    defaultValue: true,
    labelKey: 'settings.forkInherit.label',
    hintKey: 'settings.forkInherit.description',
  },
  {
    key: 'showArmingPanel',
    defaultValue: true,
    labelKey: 'settings.showArmingPanel.label',
    hintKey: 'settings.showArmingPanel.description',
  },
  {
    key: 'showWorkspaceMenuRow',
    defaultValue: true,
    labelKey: 'settings.showWorkspaceMenuRow.label',
    hintKey: 'settings.showWorkspaceMenuRow.description',
  },
] as const satisfies readonly WorktreeSwitchFieldShape[]

type WorktreeSwitchField = (typeof WORKTREE_SWITCH_FIELDS)[number]

/** 五开关的键名取值面，取自字段表的键列。 */
export type WorktreeSwitchKey = WorktreeSwitchField['key']

/** 五开关键序列（表序 = 设置卡渲染序）。 */
export const WORKTREE_SWITCH_KEYS: readonly WorktreeSwitchKey[] = WORKTREE_SWITCH_FIELDS.map((field) => field.key)

/** 五开关的值面，取自字段表的键集（契约：缺省 `true`）。 */
export type WorktreeSwitches = { readonly [K in WorktreeSwitchKey]: boolean }

function defaultsOf(fields: readonly WorktreeSwitchField[]): WorktreeSwitches {
  const out = {} as Record<WorktreeSwitchKey, boolean>
  for (const field of fields) out[field.key] = field.defaultValue
  return out
}

/** 缺省值面（只从字段表取，不写第二份字面量）。 */
export const WORKTREE_SWITCH_DEFAULTS: WorktreeSwitches = defaultsOf(WORKTREE_SWITCH_FIELDS)
