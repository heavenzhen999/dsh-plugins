/**
 * 成本面板实例字段的卡片级草稿状态：按 `instanceId + field` 索引草稿与脏标记，并桥接宿主表单保存。
 *
 * @module dsh-cost-panel/client/components/settings/instance-draft
 */
import type { WindowDimension } from '../../../shared/types/index.ts'
import type { LimitMode } from '../../../shared/route.ts'
import type { ThresholdKey } from './settings-model.ts'
import { parseQuotaThreshold } from './settings-model.ts'

/** 单张实例卡的草稿值；缺省字段 = 未编辑。 */
export interface InstanceDraftEntry {
  name?: string
  limitMode?: LimitMode
  thresholds?: Partial<Record<WindowDimension, string>>
}

/** 卡片级草稿状态：草稿值 + 脏字段键集合（`instanceId:field`）。 */
export interface InstanceDraftState {
  readonly values: ReadonlyMap<string, InstanceDraftEntry>
  readonly dirty: ReadonlySet<string>
}

/** 可编辑草稿字段（阈值按窗口维度寻址）。 */
export type InstanceDraftField = 'name' | 'limitMode' | WindowDimension

/** 空草稿状态。 */
export const EMPTY_INSTANCE_DRAFT_STATE: InstanceDraftState = {
  values: new Map(),
  dirty: new Set(),
}

/** 阈值键 ↔ 窗口维度（草稿以维度为键，写宽带用字段键）。 */
export const THRESHOLD_FIELD_BY_DIMENSION: Readonly<Record<WindowDimension, ThresholdKey>> = {
  rolling: 'rollingMinAvailablePercent',
  weekly: 'weeklyMinAvailablePercent',
  monthly: 'monthlyMinAvailablePercent',
}

/** 草稿脏标记键。 */
export function draftKeyOf(instanceId: string, field: InstanceDraftField): string {
  return `${instanceId}:${field}`
}

/** 阈值草稿文本 → 数值；空串、非数字与越界一律判非法。 */
export function parseThresholdDraft(text: string): number | undefined {
  if (text.trim() === '') return undefined
  const parsed = parseQuotaThreshold(text)
  return parsed.ok ? parsed.value : undefined
}

/** 阈值草稿文本是否合法。 */
export function isThresholdDraftValid(text: string): boolean {
  return parseThresholdDraft(text) !== undefined
}

/** 注册期写路径与包内卡片之间的保存桥。 */
export interface InstanceDraftControl {
  setSave(save: (() => Promise<boolean>) | null): void
  save(): Promise<boolean>
}

/** 建一个草稿保存桥。 */
export function createInstanceDraftControl(): InstanceDraftControl {
  let saveHandler: (() => Promise<boolean>) | null = null
  return {
    setSave: (save) => {
      saveHandler = save
    },
    save: () => (saveHandler === null ? Promise.resolve(false) : saveHandler()),
  }
}
