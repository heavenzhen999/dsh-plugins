/**
 * 状态点 / 徽章 / 按档着色取值的四档渲染色表：先归一到四档，再由穷尽映射落到宿主取值域。
 *
 * @module dsh-cost-panel/client/behaviors/status-tier
 */
import type { StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'

/** 读数档位（与 `panels/instance-strip-card.tsx` 的 `StripDot` 同域，此处不 import 那个 组件模块：类型同形即可赋值，避免 `behaviors/` 反向依赖 `panels/`）。 */
export type ReadoutTier = 'ok' | 'warn' | 'danger' | 'idle'

/** 渲染色四档：灰（非判定态）、绿（能用）、黄（低于下限）、红（已耗尽 / 失败）。
 * 四档 → 状态点 / 徽章两张表收在共享包，本包只保留「读数档 → 四档」这层归并：内部命名按色族，读数档的 `idle` / `danger` 分别落在灰与红上。 */
export { DOT_STATE_OF_TIER, TAG_TONE_OF_TIER, type StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'

/** 读数档 → 渲染色档（穷尽 `Record`：新增读数档不归类即编译失败，运行期不会有无档分支）。`warn` 取黄（低于下限、尚能用）、`danger` 取红（已耗尽或取数失败）、`idle` 取灰 （没有可判定读数）。 */
export const TIER_OF_READOUT: Record<ReadoutTier, StatusTier> = {
  ok: 'green',
  warn: 'yellow',
  danger: 'red',
  idle: 'gray',
}

/** 读数格自身的着色档（额度条 / 详情弹层数值 `<b>` 的 `normal` / `hot` / `out` 同域）。 */
export type ValueTone = 'normal' | 'hot' | 'out'

/** 读数格着色档 → 渲染色档（同一档的另一种载体）。 */
export const TIER_OF_VALUE_TONE: Record<ValueTone, StatusTier> = {
  normal: 'green',
  hot: 'yellow',
  out: 'red',
}
