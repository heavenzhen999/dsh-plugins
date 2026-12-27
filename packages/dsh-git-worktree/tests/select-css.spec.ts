/**
 * select-css.spec.ts —— SearchableSelect pointer-events 纪律（node 环境，读 CSS 源码文本）。
 * trigger 必须带 `css.select` opt-in（pointer-events:auto），否则面板 `.root` 的 none 继承下来点击穿透。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const CSS_SOURCE = fileURLToPath(new URL('../src/client/components/panels/worktree-panel.module.css', import.meta.url))
const css = readFileSync(CSS_SOURCE, 'utf8')

describe('worktree-panel.module.css — SearchableSelect pointer-events 纪律（源码正则）', () => {
  it('.select 块含 pointer-events: auto（trigger opt-in）', () => {
    expect(css).toMatch(/\.select\s*\{[^}]*pointer-events:\s*auto/s)
  })

  it('.comboPanel 面板类含 pointer-events: auto（portal 出 .root 子树仍显式声明）', () => {
    expect(css).toMatch(/\.comboPanel\s*\{[^}]*pointer-events:\s*auto/s)
  })

  it('.root 保持 pointer-events: none（父层禁指针，子控件 opt-in 纪律根基）', () => {
    expect(css).toMatch(/\.root\s*\{[^}]*pointer-events:\s*none/s)
  })
})
