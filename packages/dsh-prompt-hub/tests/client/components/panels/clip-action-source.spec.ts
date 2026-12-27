/** clip-action-source.spec.ts — 剪藏排除选择器由本模块自持：源码里不得再从锚点模块转手。 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SOURCE = readFileSync(new URL('../../../../src/client/components/panels/clip-action.ts', import.meta.url), 'utf8')

describe('剪藏模块 · 排除选择器归属', () => {
  it('不从锚点模块导入选择器（锚点模块重构不牵连剪藏）', () => {
    expect(SOURCE).not.toMatch(/from\s+['"][^'"]*panel-anchor/)
  })

  it('两个 composer 排除选择器在模块内就地声明', () => {
    expect(SOURCE).toMatch(/export const COMPOSER_SEAT_SELECTOR = /)
    expect(SOURCE).toMatch(/export const COMPOSER_CARD_EXCLUSION_SELECTOR = /)
  })
})
