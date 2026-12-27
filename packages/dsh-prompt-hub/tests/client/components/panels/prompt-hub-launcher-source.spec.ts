/**
 * prompt-hub-launcher-source.spec.ts — 入口按钮模块只表达开放状态：草稿、锚点与回焦能力随面板迁走，不得残留。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SOURCE = readFileSync(
  new URL('../../../../src/client/components/panels/prompt-hub-launcher.tsx', import.meta.url),
  'utf8',
)

/** 随面板迁走的能力：按钮组件不得再持有或读取它们。 */
const PANEL_OWNED_MARKERS = [
  'createPanelAnchor',
  'PromptHubPanel',
  'readDraft',
  'inputActions',
  'onReturnFocus',
  'resolveReturnFocus',
  'data-composer-card',
  'querySelector',
  'useInput',
]

describe('入口按钮模块 · 面板能力残留', () => {
  it('不持有草稿、表单、保存删除、锚点与回焦能力', () => {
    for (const marker of PANEL_OWNED_MARKERS) {
      expect(SOURCE).not.toContain(marker)
    }
  })

  it('不渲染面板节点：无 dialog 语义与插件面标记', () => {
    expect(SOURCE).not.toContain('role="dialog"')
    expect(SOURCE).not.toContain('data-prompt-hub-surface')
  })
})
