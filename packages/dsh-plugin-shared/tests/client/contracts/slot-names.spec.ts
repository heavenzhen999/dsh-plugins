import { describe, expect, it } from 'vitest'
import {
  CONTEXT_MENU_ICON_SLOT,
  CONVERSATION_CHAT_NODE_SLOT,
  CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT,
  CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
  CONVERSATION_HERO_OPTIONS_SLOT,
  CONVERSATION_INPUT_LEFT_SLOT,
  CONVERSATION_INPUT_OVERLAY_SLOT,
  CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
  CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
  CONVERSATION_VIEW_SLOT,
  PLUGINS_BUNDLE_CONFIG_SLOT,
  SHELL_OVERLAY_SLOT,
  SIDEBAR_FOOTER_ACTION_SLOT,
} from '../../../src/client/contracts/slot-names.ts'

describe('slot-names 常量取值', () => {
  it('PLUGINS_BUNDLE_CONFIG_SLOT = plugins.bundle.config', () => {
    expect(PLUGINS_BUNDLE_CONFIG_SLOT).toBe('plugins.bundle.config')
  })

  it('CONVERSATION_SESSION_HEADER_UTILITIES_SLOT = conversation.session.header.utilities', () => {
    expect(CONVERSATION_SESSION_HEADER_UTILITIES_SLOT).toBe('conversation.session.header.utilities')
  })

  it('CONVERSATION_SESSION_HEADER_ACTIONS_SLOT = conversation.session.header.actions', () => {
    expect(CONVERSATION_SESSION_HEADER_ACTIONS_SLOT).toBe('conversation.session.header.actions')
  })

  it('CONVERSATION_VIEW_SLOT = conversation.view', () => {
    expect(CONVERSATION_VIEW_SLOT).toBe('conversation.view')
  })

  it('CONVERSATION_CHAT_NODE_SLOT = conversation.chat.node', () => {
    expect(CONVERSATION_CHAT_NODE_SLOT).toBe('conversation.chat.node')
  })

  it('CONVERSATION_INPUT_LEFT_SLOT = conversation.input.left', () => {
    expect(CONVERSATION_INPUT_LEFT_SLOT).toBe('conversation.input.left')
  })

  it('CONVERSATION_CHAT_TEXT_INTERACTION_SLOT = conversation.chat.text-interaction', () => {
    expect(CONVERSATION_CHAT_TEXT_INTERACTION_SLOT).toBe('conversation.chat.text-interaction')
  })

  it('CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT = conversation.chat.selection-actions', () => {
    expect(CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT).toBe('conversation.chat.selection-actions')
  })

  it('SIDEBAR_FOOTER_ACTION_SLOT = sidebar.footer.action', () => {
    expect(SIDEBAR_FOOTER_ACTION_SLOT).toBe('sidebar.footer.action')
  })

  it('CONTEXT_MENU_ICON_SLOT = contextMenu.icon', () => {
    expect(CONTEXT_MENU_ICON_SLOT).toBe('contextMenu.icon')
  })

  it('CONVERSATION_INPUT_OVERLAY_SLOT = conversation.input.overlay', () => {
    expect(CONVERSATION_INPUT_OVERLAY_SLOT).toBe('conversation.input.overlay')
  })

  it('CONVERSATION_HERO_OPTIONS_SLOT = conversation.hero.options', () => {
    expect(CONVERSATION_HERO_OPTIONS_SLOT).toBe('conversation.hero.options')
  })

  it('SHELL_OVERLAY_SLOT = shell.overlay', () => {
    expect(SHELL_OVERLAY_SLOT).toBe('shell.overlay')
  })

  it('13 个槽名两两不同', () => {
    expect(
      new Set([
        PLUGINS_BUNDLE_CONFIG_SLOT,
        CONVERSATION_SESSION_HEADER_UTILITIES_SLOT,
        CONVERSATION_SESSION_HEADER_ACTIONS_SLOT,
        CONVERSATION_VIEW_SLOT,
        CONVERSATION_CHAT_NODE_SLOT,
        CONVERSATION_INPUT_LEFT_SLOT,
        CONVERSATION_CHAT_TEXT_INTERACTION_SLOT,
        CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT,
        SIDEBAR_FOOTER_ACTION_SLOT,
        CONTEXT_MENU_ICON_SLOT,
        CONVERSATION_INPUT_OVERLAY_SLOT,
        CONVERSATION_HERO_OPTIONS_SLOT,
        SHELL_OVERLAY_SLOT,
      ]).size,
    ).toBe(13)
  })

  it('槽名模块只导出这 13 条常量', async () => {
    const slotNames = await import('../../../src/client/contracts/slot-names.ts')
    expect(Object.keys(slotNames).sort()).toEqual(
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
})
