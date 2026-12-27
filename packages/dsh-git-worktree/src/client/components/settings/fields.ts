/**
 * 包内字段表：五行全部派生自共享字段表（字段名 / 顺序 / 默认值 / 文案键同源），本文件不并列任何键名。
 *
 * @module dsh-git-worktree/client/components/settings/fields
 */
import type { ConfigFieldSpec } from '@heavenzhen999/dsh-plugin-shared/client'
import { WORKTREE_SWITCH_FIELDS } from '../../../shared/worktree-switches.ts'

/** 五开关字段表：逐行投影共享字段表，键序、默认值与文案键同源（键名只在共享表写一遍）。 */
export const FIELDS: readonly ConfigFieldSpec[] = WORKTREE_SWITCH_FIELDS.map((field) => ({
  kind: 'boolean',
  field: field.key,
  labelKey: field.labelKey,
  hintKey: field.hintKey,
  defaultValue: field.defaultValue,
}))
