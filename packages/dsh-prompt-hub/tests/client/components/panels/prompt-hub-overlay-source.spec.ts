/**
 * prompt-hub-overlay-source.spec.ts — 浮层源码守卫：槽条目直接渲染面板、面板就地定位，
 * 探针 / portal / 自建锚点测量与「无几何不渲染」的旧路径不得回潮。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const OVERLAY_SOURCE = readFileSync(
  new URL('../../../../src/client/components/panels/prompt-hub-overlay.tsx', import.meta.url),
  'utf8',
)
const PANEL_SOURCE = readFileSync(
  new URL('../../../../src/client/components/panels/prompt-hub-panel.tsx', import.meta.url),
  'utf8',
)
const PANEL_STYLE = readFileSync(
  new URL('../../../../src/client/components/panels/prompt-hub-panel.module.css', import.meta.url),
  'utf8',
)

/** 取某条选择器的规则块：只在块内断言取值，避免命中别的选择器。 */
function ruleOf(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`)
  expect(start).toBeGreaterThan(-1)
  return source.slice(start, source.indexOf('}', start))
}

describe('浮层槽条目 · 源码', () => {
  it('直接渲染面板：没有探针 div、没有自建锚点实例', () => {
    expect(OVERLAY_SOURCE).toContain('<PromptHubPanel')
    expect(OVERLAY_SOURCE).not.toContain('prompt-hub-overlay-probe')
    expect(OVERLAY_SOURCE).not.toContain('createPanelAnchor')
    expect(OVERLAY_SOURCE).not.toMatch(/from\s+['"][^'"]*panel-anchor/)
  })

  it('不再有探针样式表与 portal 出口', () => {
    expect(OVERLAY_SOURCE).not.toContain('prompt-hub-overlay.module.css')
    expect(OVERLAY_SOURCE).not.toContain('createPortal')
  })
})

describe('面板 · 源码', () => {
  it('就地定位：没有 portal 出口', () => {
    expect(PANEL_SOURCE).not.toContain('createPortal')
    expect(PANEL_SOURCE).not.toMatch(/from\s+['"]react-dom['"]/)
  })

  it('删除旧锚点测量与「无几何不渲染」分支', () => {
    expect(PANEL_SOURCE).not.toMatch(/from\s+['"][^'"]*panel-anchor/)
    expect(PANEL_SOURCE).not.toContain('panelPlacement')
    expect(PANEL_SOURCE).not.toContain('VIEWPORT_EDGE')
    expect(PANEL_SOURCE).not.toContain('PANEL_MIN_HEIGHT')
  })

  it('高度上限交给宿主 hook，并写到根节点行内样式', () => {
    expect(PANEL_SOURCE).toContain('useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)')
    expect(PANEL_SOURCE).toContain('snapshot.open ? (heightSignal ?? true) : false')
    expect(PANEL_SOURCE).toContain('style={{ maxHeight }}')
    expect(PANEL_SOURCE).toMatch(/PANEL_MAX_HEIGHT\s*=\s*10000/)
  })

  it('浮层把宿主输入快照作为高度重算信号传给面板', () => {
    expect(OVERLAY_SOURCE).toContain('heightSignal={input}')
    expect(OVERLAY_SOURCE).toContain('readInput(INPUT_SIGNAL_SELECTOR)')
    expect(OVERLAY_SOURCE).not.toContain('DRAFT_SELECTOR')
  })

  it('不再写定位形态与表面标记', () => {
    expect(PANEL_SOURCE).not.toContain('data-panel-placement')
    expect(PANEL_SOURCE).not.toContain('data-prompt-hub-surface')
  })
})

describe('面板 · 槽内绝对定位', () => {
  it('底边贴卡片上方 8px、左右铺满槽宽', () => {
    const rule = ruleOf(PANEL_STYLE, '.panel')
    expect(rule).toContain('position: absolute')
    expect(rule).toContain('bottom: calc(100% + 8px)')
    expect(rule).toContain('left: 0')
    expect(rule).toContain('right: 0')
  })

  it('层级低于宿主同槽 slash 菜单（100），且不再是全屏 fixed 浮层', () => {
    const rule = ruleOf(PANEL_STYLE, '.panel')
    expect(rule).toContain('z-index: 90')
    expect(rule).not.toContain('position: fixed')
    expect(rule).not.toContain('z-index: 990')
  })
})
