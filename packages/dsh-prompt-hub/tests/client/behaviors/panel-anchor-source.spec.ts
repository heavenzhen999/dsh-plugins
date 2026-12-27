/** panel-anchor-source.spec.ts — 锚点模块的测量来源只有探针元素：不得残留私有选择器、CSS 变量与降级标记。 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SOURCE = readFileSync(new URL('../../../src/client/behaviors/panel-anchor.ts', import.meta.url), 'utf8')

/** 宿主输入卡片的私有标记：锚点模块不得再查询它。 */
const PRIVATE_CARD_MARKER = 'data-composer-card'

/** 宿主内部 CSS 变量：锚点模块不得读取其中任何一个。 */
const HOST_CSS_VARIABLES = ['--dsh-composer-card-max-width', '--dsh-chat-content-width']

/** 降级来源标记：面板按它分支贴视口底兜底，已随兜底链一并移除。 */
const DEGRADE_MARKERS = ["'measured'", "'css-var'"]

describe('锚点模块 · 私有依赖残留', () => {
  it('不查询宿主输入卡片的私有选择器', () => {
    expect(SOURCE).not.toContain(PRIVATE_CARD_MARKER)
    expect(SOURCE).not.toMatch(/querySelector/)
  })

  it('不读取宿主内部 CSS 变量', () => {
    for (const name of HOST_CSS_VARIABLES) {
      expect(SOURCE).not.toContain(name)
    }
    expect(SOURCE).not.toMatch(/getComputedStyle/)
  })

  it('不保留降级来源标记与兜底链', () => {
    for (const marker of DEGRADE_MARKERS) {
      expect(SOURCE).not.toContain(marker)
    }
    expect(SOURCE).not.toMatch(/PanelAnchorSource/)
    expect(SOURCE).not.toMatch(/degrade|fallback/i)
  })
})
