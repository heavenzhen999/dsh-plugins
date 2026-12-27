/**
 * 实例卡（设置卡）「当前值」列的取值表达式 —— **设置卡这一个渲染面的接入点**。
 *
 * @module dsh-cost-panel/client/components/settings/readout
 */
import type { InstanceQuotaView } from '../../../shared/protocol.ts'
import { readoutCellText, type QuotaT, type ReadoutColumn } from '../../behaviors/instance-quota.ts'

/** 当前值单元格的文本。 */
export function readoutText(t: QuotaT, quota: InstanceQuotaView | undefined, column: ReadoutColumn): string {
  return readoutCellText(t, quota, column)
}
