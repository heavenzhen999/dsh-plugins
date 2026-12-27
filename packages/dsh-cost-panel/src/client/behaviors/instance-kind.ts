/**
 * 实例投影的三个通道类别判定（损坏态 / 订阅窗口类 / 额度类型文案键），口径一律引真源。
 *
 * @module dsh-cost-panel/client/behaviors/instance-kind
 */
import { type PanelProviderId } from '../../shared/types/index.ts'
import { PROVIDER_KINDS } from '../../shared/constants.ts'
import type { InstanceStateView } from '../../shared/protocol.ts'
import { KEY, type CostPanelKey } from '../i18n/index.ts'

/** 实例是否处于损坏态：实例关联的通道是否仍在 DSH 的通道发现结果里。 */
export function isInstanceBroken(instance: InstanceStateView): boolean {
  return instance.broken === true
}

function kindProviderOf(instance: InstanceStateView): PanelProviderId {
  return instance.kind
}

/** 订阅窗口类（三列百分比）还是绝对余额类（单列金额）。 */
export function isPercentKind(instance: InstanceStateView): boolean {
  return PROVIDER_KINDS[kindProviderOf(instance)] === 'percent'
}

/** 额度类型标签的**文案键**：`订阅窗口` / `绝对余额`（按通道类别判定）。 */
export function kindLabelKeyOf(instance: InstanceStateView): CostPanelKey {
  return isPercentKind(instance) ? KEY.instanceKindSubscription : KEY.instanceKindBalance
}
