/**
 * `conversation.hero.options` 条目适配组件：把槽标准 `sessionId`/`t` 经注入面转成 `WorktreePanel` props，
 * 并保留原注入块的根布局与竖线分隔。
 *
 * @module dsh-git-worktree/client/components/panels/hero-arming-slot
 */
import type { ReactNode } from 'react'
import { WorktreePanel } from './worktree-panel.tsx'
import type { WorktreePanelProps } from './worktree-panel.tsx'
import css from './hero-arming-slot.module.css'

/** 槽注册项注入面：按会话与文案合成面板 props。 */
export interface HeroArmingSlotInjected {
  panelPropsOf(sessionId: string, t: (key: string) => string): WorktreePanelProps
}

/** hero 槽条目入参：槽标准 `sessionId`/`t` 加注入面。 */
export interface HeroArmingSlotProps extends HeroArmingSlotInjected {
  sessionId: string
  t: (key: string) => string
}

/** hero 行右侧选项区的 worktree 武装面板条目。 */
export function HeroArmingSlot(props: HeroArmingSlotProps): ReactNode {
  return (
    <div className={css.root}>
      <span className={css.divider} aria-hidden="true" />
      <WorktreePanel {...props.panelPropsOf(props.sessionId, props.t)} />
    </div>
  )
}
