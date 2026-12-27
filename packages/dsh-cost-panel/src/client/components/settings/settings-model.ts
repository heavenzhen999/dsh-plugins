/**
 * 设置卡数据模型（无 React / 无 DOM）：窄镜像类型、输入文本 ↔ 数值解析与阈值行枚举。
 *
 * @module dsh-cost-panel/client/components/settings/settings-model
 */
import { fmt } from '@heavenzhen999/dsh-plugin-shared'
import type {
  SettingsFieldRowLabels,
  SettingsPathOp as ShellSettingsPathOp,
} from '@heavenzhen999/dsh-plugin-shared/client'
import {
  DEFAULT_LOW_THRESHOLD_PERCENT,
  DEFAULT_PROGRESS,
  DEFAULT_QUOTA_CONFIG,
  DEFAULT_WARN_THRESHOLD,
  PROVIDER_IDS,
} from '../../../shared/config-runtime.ts'
import { MAX_REFRESH_MS, MIN_REFRESH_MS } from '../../../shared/constants.ts'
import type { Currency, PanelProviderId, ProviderQuotaConfig, WindowDimension } from '../../../shared/types/index.ts'
import { KEY, type CostPanelKey } from '../../i18n/index.ts'

export type { SettingsScopeFace } from '@heavenzhen999/dsh-plugin-shared/client'
/** 默认值唯一真源在 `shared/config.ts`；本模块只转出同一组常量，不另立名字。 */
export { DEFAULT_LOW_THRESHOLD_PERCENT, DEFAULT_PROGRESS, DEFAULT_QUOTA_CONFIG, DEFAULT_WARN_THRESHOLD, PROVIDER_IDS }

/** 进度维度选项顺序（= `WindowDimension` 全枚举 + 余额卡窗口文案 key）。 */
export const PROGRESS_DIMENSIONS: readonly { value: WindowDimension; key: CostPanelKey }[] = [
  { value: 'rolling', key: KEY.cardWindowRolling },
  { value: 'weekly', key: KEY.cardWindowWeekly },
  { value: 'monthly', key: KEY.cardWindowMonthly },
] as const

/** 刷新频率下拉枚举与文案 key（钳制区间 [30000, 3600000] 内的六档）。 */
export const REFRESH_MS_OPTIONS: readonly { value: number; key: CostPanelKey }[] = [
  { value: MIN_REFRESH_MS, key: KEY.settingsRefresh30s },
  { value: 60_000, key: KEY.settingsRefresh1m },
  { value: 300_000, key: KEY.settingsRefresh5m },
  { value: 900_000, key: KEY.settingsRefresh15m },
  { value: 1_800_000, key: KEY.settingsRefresh30m },
  { value: MAX_REFRESH_MS, key: KEY.settingsRefresh1h },
] as const

/** 币种选项（`Currency`）。 */
export const CURRENCIES: readonly Currency[] = ['CNY', 'USD'] as const

// 类型（host Config 的 client 侧窄镜像）

/** 单 provider 行配置（对齐 `shared/types/index.ts` 的 `ConfigProviderRow`）。 */
export interface ProviderRowValue {
  /** 凭据（host schema 以 secret 声明：快照/响应里永不出现明文；卡面只写不读）。 */
  apiKey?: string
  /** 自定义网关地址（透传字段）。 */
  baseUrl?: string
  /** 余额警告阈值（可用余额 ≤ 阈值 → 转橙）。 */
  warnThreshold?: number
  /** 低额阈值（**剩余**百分比，钳制 [0,100]）。 */
  lowThresholdPercent?: number
  /** 卡片进度条维度（单字段）。 */
  progress?: { dimension: WindowDimension }
  /** 剩余额度下限（**剩余**百分比，钳制 [0,100]）。 */
  quota?: ProviderQuotaConfig
}

/** 一条路径级变更（= 共享包 `SettingsPathOp`）：`set` 建中间对象、`unset` 删除；本类型仅供卡体与壳的写入口签名对齐。 */
export type SettingsPathOp = ShellSettingsPathOp

/** 设置命名空间值形状（对齐 `shared/types/index.ts` 的 `Config`；字段可缺省 = 尚未写入）。 */
export interface CostPanelSettings {
  providers?: Partial<Record<PanelProviderId, ProviderRowValue>>
  refreshMs?: number
}

/** 旧 provider 行上的单值阈值字段名（历史形状；5.1 起不再是写入目标）。 */
export type ThresholdField = 'warnThreshold' | 'lowThresholdPercent'

/** 实例阈值三窗口字段名（实例卡一卡三行，行序 = 本联合的成员顺序）。 */
export type ThresholdKey = keyof ProviderQuotaConfig

/** `{name}` 模板插值：唯一实现是共享包的 `fmt`（缺参原样保留占位符）。 */
export const fill = fmt

/** 数字输入解析：'' → undefined（缺省字段），非法/负数 → 校验失败。 */
export type NumberField = { ok: true; value: number | undefined } | { ok: false }

/** 把数字输入框的文本解析成字段读数：空串视为未填，非法与负数判校验失败。 */
export function numberField(text: string): NumberField {
  const trimmed = text.trim()
  if (trimmed === '') return { ok: true, value: undefined }
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0) return { ok: false }
  return { ok: true, value: parsed }
}

/** `warnThreshold` 文本 → 数值（`''` = 缺省；负数/非法 → 拒绝）。 */
export function parseWarnThreshold(text: string): NumberField {
  return numberField(text)
}

/** `lowThresholdPercent` 文本 → 数值（`''` = 缺省；越界 [0,100] → 拒绝）。 */
export function parseLowThreshold(text: string): NumberField {
  const trimmed = text.trim()
  if (trimmed === '') return { ok: true, value: undefined }
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return { ok: false }
  return { ok: true, value: parsed }
}

/** `thresholds.*MinAvailablePercent` 文本 → 数值（同 {@link parseLowThreshold}：`''` = 缺省、越界拒绝）。 */
export function parseQuotaThreshold(text: string): NumberField {
  return parseLowThreshold(text)
}

/** 字段行控件文案（复位 / 非法 / 凭据状态）：本包所有配置卡共用同一份六键映射。取值全部来自本包字典；`t` 只按 key 取文案，故调用方传自己的翻译函数即可。 */
export function fieldRowLabels(t: (key: CostPanelKey) => string): SettingsFieldRowLabels {
  return {
    reset: t(KEY.settingsResetDefault),
    invalid: t(KEY.settingsInvalidValue),
    secretConfigured: t(KEY.settingsSecretConfigured),
    secretUnconfigured: t(KEY.settingsSecretUnconfigured),
    secretShow: t(KEY.settingsSecretShow),
    secretHide: t(KEY.settingsSecretHide),
  }
}
