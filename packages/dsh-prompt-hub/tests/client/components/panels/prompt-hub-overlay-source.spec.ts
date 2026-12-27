/**
 * prompt-hub-overlay-source.spec.ts — 浮层槽条目的探针样式：宽度铺满、高度 0、不拦截指针且不隐藏。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const STYLE_SOURCE = readFileSync(
  new URL('../../../../src/client/components/panels/prompt-hub-overlay.module.css', import.meta.url),
  'utf8',
)

/** 取 `.probe` 这一条规则块：探针的布局取值只在这一块里生效。 */
function probeRule(): string {
  const start = STYLE_SOURCE.indexOf('.probe')
  expect(start).toBeGreaterThan(-1)
  return STYLE_SOURCE.slice(start, STYLE_SOURCE.indexOf('}', start))
}

describe('浮层槽条目 · 探针样式', () => {
  it('宽度铺满腔容器、零高，量得到又不占位', () => {
    const rule = probeRule()
    expect(rule).toContain('width: 100%')
    expect(rule).toContain('height: 0')
  })

  it('不拦截指针、不隐藏：既不挡输入区交互，也不脱离布局', () => {
    const rule = probeRule()
    expect(rule).toContain('pointer-events: none')
    expect(rule).not.toContain('display: none')
    expect(rule).not.toContain('visibility: hidden')
  })
})
