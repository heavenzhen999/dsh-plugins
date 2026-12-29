/**
 * 侧栏脚部槽 `sidebar.footer.action` 的挂载面（单行额度条 + 实例详情弹层）：只消费 store 快照，不取数。
 *
 * @module dsh-cost-panel/client/components/panels/sidebar-strip-panel
 */
import { useCallback, useState, useSyncExternalStore } from 'react'
import type { JSX } from 'react'
import { createPortal } from 'react-dom'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { SIDEBAR_FOOTER_ACTION_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'
import { EMPTY_STATE, type CostPanelState, type CostPanelStore } from '../../behaviors/store.ts'
import { NS } from '../../i18n/index.ts'
import { InstanceDialog } from './instance-dialog.tsx'
import { InstanceStripCard, type StripQuotaReading } from './instance-strip-card.tsx'
import { CAROUSEL_MS } from './view.ts'

/** 按实例 id 取额度读数投影；未命中 = 无数据态（由汇合点提供）。 */
export type StripQuotaOf = (instanceId: string) => StripQuotaReading | undefined

/** 挂载面的注入面：store 读取器 + 逐实例读数 + 设置面导航口。 */
export interface SidebarStripPanelFace {
  /** 读 store 单例；未装配（apply 前 / dispose 后）返回 undefined。 */
  getStore(): CostPanelStore | undefined
  /** 逐实例额度读数；缺省 = 全部按无数据态渲染（9.1 接线前的生产形态）。 */
  quotaOf?: StripQuotaOf
  /** 打开设置面（纯导航）。 */
  openSettings?: () => void
}

/** 槽组件完整 props：槽 owner 的 `wide` + 注入面 + locale `t` 座位（渲染器按槽下发的标准座位本组件不消费，故从 props 面剔除）。 */
export type SidebarStripPanelProps = Omit<
  PropsRuntime<typeof SIDEBAR_FOOTER_ACTION_SLOT>,
  'useSessions' | 'useWorkspaces' | 'useDocumentPortal' | 'useDocumentViewport'
> &
  InjectFace<SidebarStripPanelFace> &
  PropsLocale<typeof NS>

/** 面板快照订阅（手写 `useSyncExternalStore` 适配，不引状态库）。 */
function usePanelState(getStore: () => CostPanelStore | undefined): CostPanelState {
  const subscribe = useCallback(
    (onChange: () => void) => getStore()?.subscribe(onChange) ?? ((): void => {}),
    [getStore],
  )
  const getSnapshot = useCallback(() => getStore()?.getState() ?? EMPTY_STATE, [getStore])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/** 文档可见性（隐藏时暂停轮播；非浏览器环境视为可见）。判据只有 `document.hidden`：store 侧暂停轮询用的是同一判据，两处读同一个值，不会出现「轮询停了而轮播还在走」或反向的错位。 */
function useDocumentHidden(): boolean {
  const subscribe = useCallback((onChange: () => void) => {
    if (typeof document === 'undefined') return (): void => {}
    document.addEventListener('visibilitychange', onChange)
    return (): void => {
      document.removeEventListener('visibilitychange', onChange)
    }
  }, [])
  return useSyncExternalStore(
    subscribe,
    () => typeof document !== 'undefined' && document.hidden,
    () => false,
  )
}

/** 侧栏脚部的单行额度条挂载面（槽 `sidebar.footer.action`）。 */
export function SidebarStripPanel({
  wide,
  t,
  getStore,
  quotaOf,
  openSettings,
}: SidebarStripPanelProps): JSX.Element | null {
  const state = usePanelState(getStore)
  const hidden = useDocumentHidden()
  // 详情弹层是否打开。纯 UI 开关，进 store 会污染实例快照；弹层展示全部实例，故只存布尔。
  const [detailOpen, setDetailOpen] = useState(false)
  // 折叠态不出条（模块头「折叠态」一节的判据）；hooks 已在上面无条件调用完毕。
  if (!wide) return null
  const openSettingsProps = openSettings === undefined ? {} : { onOpenSettings: openSettings }
  return (
    <>
      <InstanceStripCard
        instances={state.instances}
        t={t}
        carouselMs={hidden ? 0 : CAROUSEL_MS}
        onOpenDetail={() => {
          setDetailOpen(true)
        }}
        {...openSettingsProps}
        {...(quotaOf === undefined ? {} : { quotaOf })}
      />
      {!detailOpen
        ? null
        : createPortal(
            <InstanceDialog
              instances={state.instances}
              t={t}
              onClose={() => {
                setDetailOpen(false)
              }}
              onRefresh={() => {
                void getStore()?.refreshNow()
              }}
              {...openSettingsProps}
              {...(quotaOf === undefined ? {} : { quotaOf })}
            />,
            document.body,
          )}
    </>
  )
}
