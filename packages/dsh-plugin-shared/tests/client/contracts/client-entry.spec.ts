import { describe, expect, it } from 'vitest'
import {
  CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT,
  CONTEXT_MENU_ICON_SLOT,
  CONVERSATION_HERO_OPTIONS_SLOT,
  SHELL_OVERLAY_SLOT,
  type ContextMenuAction,
  type ContextMenuContribution,
  type ContextMenuIcon,
  type ContextMenuObservableSnapshot,
  type ContextMenuTargetKind,
  type ContextMenuTargetMapLike,
  type ContextMenusLike,
  type SessionMenuTarget,
  type WorkspaceMenuTarget,
} from '../../../src/client/index.ts'

describe('client 入口上下文菜单导出', () => {
  it('经 client 入口导出 CONTEXT_MENU_ICON_SLOT', () => {
    expect(CONTEXT_MENU_ICON_SLOT).toBe('contextMenu.icon')
  })

  it('经 client 入口导出引用选区动作槽名', () => {
    expect(CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT).toBe('conversation.chat.selection-actions')
  })

  it('经 client 入口导出 hero 选项与根级浮层两槽名', () => {
    expect(CONVERSATION_HERO_OPTIONS_SLOT).toBe('conversation.hero.options')
    expect(SHELL_OVERLAY_SLOT).toBe('shell.overlay')
  })

  it('经 client 入口导出的窄契约类型可承载贡献注册与解析', () => {
    const target: WorkspaceMenuTarget = { workspaceId: 'w1', path: '/repo', displayTitle: 'repo' }
    const sessionTarget: SessionMenuTarget = { sessionId: 's2', displayTitle: '会话' }
    const action: ContextMenuAction = { id: 'copy', label: '复制目录' }
    const contribution: ContextMenuContribution<'workspace'> = {
      id: 'test.workspace',
      target: 'workspace',
      order: 400,
      resolve: (resolvedTarget, signal) => {
        signal.throwIfAborted()
        return resolvedTarget.workspaceId === 'w1' ? [action] : []
      },
    }
    const menus: ContextMenusLike = {
      register: (registered) => {
        void registered
        return () => {}
      },
      notify: (text, success) => {
        void text
        void success
      },
    }
    const map: ContextMenuTargetMapLike = {
      workspace: target,
      session: sessionTarget,
      sessionHeader: { sessionId: 's1' },
    }
    const kind: ContextMenuTargetKind = 'session'
    const icon: ContextMenuIcon = { key: CONTEXT_MENU_ICON_SLOT }
    const snapshot: ContextMenuObservableSnapshot<string> = {
      getSnapshot: () => 'x',
      subscribe: () => () => {},
    }
    expect(menus.register(contribution)).toBeTypeOf('function')
    expect(map[kind]).toBe(sessionTarget)
    expect(map.workspace).toBe(target)
    expect(map.sessionHeader).toEqual({ sessionId: 's1' })
    expect(icon.key).toBe('contextMenu.icon')
    expect(snapshot.getSnapshot()).toBe('x')
  })

  it('经 client 入口导出的动作可携带递归子动作列表', () => {
    const leaf: ContextMenuAction = { id: 'copy-path', label: '复制目录' }
    const nested: ContextMenuAction = {
      id: 'nested',
      label: '嵌套',
      children: [leaf],
    }
    const parent: ContextMenuAction = {
      id: 'open-with',
      label: '打开方式',
      children: [leaf, nested],
    }
    expect(parent.children?.map((child) => child.id)).toEqual(['copy-path', 'nested'])
    expect(parent.children?.[1]?.children).toEqual([leaf])
  })

  it('client 入口只导出当前 13 条槽名常量', async () => {
    const entry = await import('../../../src/client/index.ts')
    expect(
      Object.keys(entry)
        .filter((key) => key.endsWith('_SLOT'))
        .sort(),
    ).toEqual(
      [
        'PLUGINS_BUNDLE_CONFIG_SLOT',
        'CONVERSATION_SESSION_HEADER_UTILITIES_SLOT',
        'CONVERSATION_SESSION_HEADER_ACTIONS_SLOT',
        'CONVERSATION_VIEW_SLOT',
        'CONVERSATION_CHAT_NODE_SLOT',
        'CONVERSATION_INPUT_LEFT_SLOT',
        'CONVERSATION_CHAT_TEXT_INTERACTION_SLOT',
        'CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT',
        'SIDEBAR_FOOTER_ACTION_SLOT',
        'CONTEXT_MENU_ICON_SLOT',
        'CONVERSATION_INPUT_OVERLAY_SLOT',
        'CONVERSATION_HERO_OPTIONS_SLOT',
        'SHELL_OVERLAY_SLOT',
      ].sort(),
    )
  })

  it('client 入口不再导出宿主菜单 cell 类名借用工具', async () => {
    const entry = await import('../../../src/client/index.ts')
    expect(Object.keys(entry).filter((key) => /cell|borrow|token/i.test(key))).toEqual([])
  })
})
