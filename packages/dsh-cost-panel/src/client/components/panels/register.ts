/**
 * 左侧余额面板槽注册（汇合点接线面）：槽位声明在官方 sidebar 包，此处按真实形状镜像。
 *
 * @module dsh-cost-panel/client/components/panels/register
 */
import type { Context } from '@deepseek-ai/cordis'
import { SIDEBAR_FOOTER_ACTION_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
// type-only：拉取 cordis Context 的 locale 服务合并（ctx.locale.bind 的类型来源）。
import type {} from '@deepseek-ai/dsh-client-locale/client'
// type-only：SlotMap / LocaleNamespaceMap 的声明合并基座；`ctx.slots` 服务类型由 ui-renderer 增强。
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { NS } from '../../i18n/index.ts'
import type { CostPanelStore } from '../../behaviors/store.ts'
import { SidebarStripPanel, type StripQuotaOf } from './sidebar-strip-panel.tsx'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface SlotMap {
    /** Settings 旁的脚部动作座（照抄 `@deepseek-ai/dsh-client-ui-sidebar` `UP packages/client/ui-sidebar/src/client/contract/slots.ts`）：list/root，owner share = 侧栏折叠态。 */
    'sidebar.footer.action': { kind: 'list'; scope: 'root'; owner: { wide: boolean } }
  }
}

/** 宿主下发面：读 store 单例、逐实例读数投影、打开设置面（导航，组件不自持导航实现）；旧的逐家阈值 / 计费档 / 刷新钮下发表已随新条摘除。 */
export interface SidebarPanelDeps {
  /** 读 store 单例；未装配时 undefined（组件回落空快照）。 */
  getStore(): CostPanelStore | undefined
  /** 逐实例额度读数投影（额度条的数据面）；缺省 = 条上每个实例都按无数据态渲染。 */
  quotaOf?: StripQuotaOf
  /** 打开设置面（导航，不改任何实例配置）；缺省 = 空态「前往设置」与详情脚钮回落关态。 */
  openSettings?: () => void
}

/** 脚部动作座内的排序：与 ui-cordis `cordis-panel`（缺省 0）错开，紧随其后。 */
export const SIDEBAR_PANEL_ORDER = 100

/** 注册后槽内的稳定 id（验收红线：注册表含 `sidebar.footer.action` / id `cost-panel-balance`）。 */
export const SIDEBAR_PANEL_ID = 'cost-panel-balance'

/** 把侧栏单行额度条注册进 `sidebar.footer.action`。 */
export function registerSidebarPanel(ctx: Context, deps: SidebarPanelDeps): void {
  ctx.slots.inject(SIDEBAR_FOOTER_ACTION_SLOT, () =>
    ctx.slots.register(
      {
        name: SIDEBAR_FOOTER_ACTION_SLOT,
        id: SIDEBAR_PANEL_ID,
        order: SIDEBAR_PANEL_ORDER,
        locale: NS,
        label: () => ctx.locale.bind(NS)('panelLabel'),
        inject: () => ({
          getStore: deps.getStore,
          ...(deps.quotaOf === undefined ? {} : { quotaOf: deps.quotaOf }),
          ...(deps.openSettings === undefined ? {} : { openSettings: deps.openSettings }),
        }),
      },
      SidebarStripPanel,
    ),
  )
}
