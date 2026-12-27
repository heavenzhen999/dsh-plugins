/**
 * 管理弹窗浮层条目（`shell.overlay`）：订阅打开态状态源，无目标返回 `null`；提示由宿主上下文菜单 notify 呈现。
 *
 * @module dsh-git-worktree/client/components/panels/manager-modal-holder
 */
import { createElement, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { WorktreeManagerModal } from '../base/worktree-manager-modal.tsx'
import type { OpenInAppMenuLike } from '../base/worktree-manager-modal.tsx'
import type { ManagerModalState } from './manager-modal-state.ts'

/** 浮层条目入参：打开态状态源、对端「打开方式」组件的惰性解析与文案函数。 */
export interface ManagerModalHolderProps {
  /** 打开态状态源；快照 `null` = 关闭。 */
  state: ManagerModalState
  /** 每次渲染现取（禁缓存）：对端缺席返回 `undefined` → 行内槽 fail-open。 */
  resolveOpenInAppMenu(): OpenInAppMenuLike | undefined
  t(key: string): string
}

/** 条件渲染的浮层条目：关闭态不留节点（保持 `shell.overlay` 点击穿透），打开态交给宿主 Modal 的 portal。 */
export function ManagerModalHolder(props: ManagerModalHolderProps): ReactNode {
  const target = useSyncExternalStore(props.state.subscribe, props.state.getSnapshot)
  if (target === null) return null
  return createElement(WorktreeManagerModal, {
    cwd: target.path,
    onClose: props.state.close,
    t: props.t,
    OpenInAppMenu: props.resolveOpenInAppMenu(),
  })
}
