/**
 * 状态四档与两枚渲染色载体的映射；一屏里同时出现状态点（宿主 `StateDot`）与徽章（宿主 `Tag`）时，两者必须落在同一档——不允许「徽章绿、点灰」。
 *
 * @module dsh-plugin-shared/client/components/settings/status-tier
 */
import type { StateDotState, TagTone } from '@deepseek-ai/dsh-client-ui-primitives'

/** 状态四档：灰（非判定态）、绿（能用）、黄（低于下限 / 可自修）、红（已耗尽 / 需先动环境）。 */
export type StatusTier = 'gray' | 'green' | 'yellow' | 'red'

/** 四档 → 宿主 `Tag` 的色调（徽章载体）。 */
export const TAG_TONE_OF_TIER: Record<StatusTier, TagTone> = {
  gray: 'neutral',
  green: 'success',
  yellow: 'warning',
  red: 'danger',
}

/** 四档 → 宿主 `StateDot` 的状态（状态点载体）。 */
export const DOT_STATE_OF_TIER: Record<StatusTier, StateDotState> = {
  gray: 'idle',
  green: 'done',
  yellow: 'warning',
  red: 'error',
}
