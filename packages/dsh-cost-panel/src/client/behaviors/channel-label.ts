/**
 * 通道展示名（实例卡 / Sidebar 条 / 详情弹层共用）：缺失时回落通道原名，不取方案品牌名。
 *
 * @module dsh-cost-panel/client/behaviors/channel-label
 */
import { CHANNEL_LABELS } from '../../shared/constants.ts'
import type { ChannelId } from '../../shared/types/index.ts'

/** 通道显示名的原值（不带撞名后缀）。 */
function channelNameOf(id: ChannelId): string {
  return CHANNEL_LABELS[id] ?? id
}

/** 通道的展示名。 */
export function channelLabel(id: ChannelId, peers: readonly ChannelId[] = []): string {
  const name = channelNameOf(id)
  const collides = peers.some((peer) => peer !== id && channelNameOf(peer) === name)
  return collides ? `${name} · ${id}` : name
}
