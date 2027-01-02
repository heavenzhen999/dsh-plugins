// @vitest-environment jsdom
/** packages/dsh-ui-plus/src/client/behaviors/styles.ts 的开关接线用例：apply 期按初始值决定 + 命令式开关的组合。 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { ARMED_CLASS, installUiPlusStyles, setUiPlusStylesEnabled } from '../../../src/client/behaviors/styles.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'

const LOGO_ROW_SELECTOR = "[class*='logoRow']:not([class*='collapsed'] *)"
const NEW_SESSION_SELECTOR = "button[class*='newSession']:not([class*='collapsed'] *)"
/** 样式表里的脚部规则选择器（不含 `.armed ` 前缀）：文本断言按完整字符串比对。 */
const FOOTER_SLOT_SELECTOR = ":has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)"
/** 脚部规则的 jsdom 可解析等价形态：按后代含槽锚点命中容器，`>`（直接子元素）语义由探针单独断言。 */
const FOOTER_EQUIVALENT_SELECTOR = "div:has([data-slot='sidebar.footer.action'])"

function normalizeQuotes(source: string): string {
  return source.replace(/"([^"\n]*)"/g, (_match, inner: string) => `'${inner}'`)
}

const SHEET_SOURCE = readFileSync(
  // jsdom 环境下 `import.meta.url` 不是 file scheme，`readFileSync(URL)` 会抛
  // `The URL must be of scheme file`；测试恒以包根为 cwd（`pnpm -C packages/<pkg> test`）。
  resolve(process.cwd(), 'src/client/behaviors/ui-plus.module.css'),
  'utf8',
)

const SHEET_TEXT = normalizeQuotes(SHEET_SOURCE)

function createFakeContext(): { ctx: Context; disposers: Array<() => void> } {
  const disposers: Array<() => void> = []
  const ctx = {
    effect: (setup: () => unknown): (() => void) => {
      const result = setup()
      const disposer = typeof result === 'function' ? (result as () => void) : () => {}
      disposers.push(disposer)
      return disposer
    },
  } as unknown as Context
  return { ctx, disposers }
}

function armed(): boolean {
  return document.documentElement.classList.contains(ARMED_CLASS)
}

/** jsdom's selector engine may lack Selectors-L4 complex `:not()` support (degrades to text-level assertions). */
function supportsSelector(selector: string): boolean {
  try {
    document.querySelector(selector)
    return true
  } catch {
    return false
  }
}

const COMPLEX_NOT_SUPPORTED = !supportsSelector(LOGO_ROW_SELECTOR) || !supportsSelector(NEW_SESSION_SELECTOR)

/** 单独探测：`has(> …)` 原形不可解析，若并入 `COMPLEX_NOT_SUPPORTED` 会让既有探针被整体跳过。 */
const FOOTER_EQUIVALENT_SUPPORTED = supportsSelector(FOOTER_EQUIVALENT_SELECTOR)

beforeEach(() => {
  document.documentElement.classList.remove(ARMED_CLASS)
  document.body.innerHTML = ''
})

describe('激活类名契约', () => {
  it('是 CSS Module 编译出的非空局部类名（不是空对象回退值，也不是裸 `.armed`）', () => {
    expect(typeof ARMED_CLASS).toBe('string')
    expect(ARMED_CLASS.length).toBeGreaterThan(0)
    expect(ARMED_CLASS).not.toBe('armed')
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(false)
  })
})

describe('installUiPlusStyles', () => {
  it('enabled: true 时在 <html> 上挂激活类名', () => {
    installUiPlusStyles(createFakeContext().ctx, { ...CONFIG_DEFAULTS, enabled: true })

    expect(armed()).toBe(true)
    expect(document.documentElement.classList.contains(ARMED_CLASS)).toBe(true)
  })

  it('is idempotent: repeated installs leave exactly one activation', () => {
    const { ctx } = createFakeContext()
    installUiPlusStyles(ctx, { ...CONFIG_DEFAULTS, enabled: true })
    installUiPlusStyles(ctx, { ...CONFIG_DEFAULTS, enabled: true })
    installUiPlusStyles(ctx, { ...CONFIG_DEFAULTS, enabled: true })

    expect(armed()).toBe(true)
    expect(document.querySelectorAll('style').length).toBe(0)
  })

  it('不创建任何运行期 <style> 标签（静态 .module.css 形态）', () => {
    installUiPlusStyles(createFakeContext().ctx, { ...CONFIG_DEFAULTS, enabled: true })

    expect(document.querySelectorAll('style').length).toBe(0)
    expect(document.head.innerHTML).not.toContain('<style')
  })

  it('removes the activation when the latest disposer runs', () => {
    const { ctx, disposers } = createFakeContext()
    installUiPlusStyles(ctx, { ...CONFIG_DEFAULTS, enabled: true })
    installUiPlusStyles(ctx, { ...CONFIG_DEFAULTS, enabled: true })
    expect(armed()).toBe(true)

    disposers[disposers.length - 1]?.()

    expect(armed()).toBe(false)
  })
})

describe('style switch wiring', () => {
  it('关闭态：enabled: false 不挂激活类名', () => {
    installUiPlusStyles(createFakeContext().ctx, { ...CONFIG_DEFAULTS, enabled: false })

    expect(armed()).toBe(false)
    expect(document.querySelectorAll('style').length).toBe(0)
  })

  it('关闭 → 开启：类名回来（幂等，不重复）', () => {
    installUiPlusStyles(createFakeContext().ctx, { ...CONFIG_DEFAULTS, enabled: false })
    expect(armed()).toBe(false)

    setUiPlusStylesEnabled(true)

    expect(armed()).toBe(true)

    setUiPlusStylesEnabled(true)
    expect(armed()).toBe(true)
  })

  it('开启 → 关闭：类名被摘掉', () => {
    installUiPlusStyles(createFakeContext().ctx, { ...CONFIG_DEFAULTS, enabled: true })
    expect(armed()).toBe(true)

    setUiPlusStylesEnabled(false)

    expect(armed()).toBe(false)
  })

  it('关闭态：命令式移除与 disposer 叠用幂等（不抛错、不复活）', () => {
    const { ctx, disposers } = createFakeContext()
    installUiPlusStyles(ctx, { ...CONFIG_DEFAULTS, enabled: true })
    expect(armed()).toBe(true)

    setUiPlusStylesEnabled(false)
    expect(armed()).toBe(false)
    expect(() => {
      setUiPlusStylesEnabled(false)
    }).not.toThrow()

    expect(() => {
      disposers[disposers.length - 1]?.()
    }).not.toThrow()
    expect(armed()).toBe(false)
  })
})

describe('静态样式表文本契约（源文件直读）', () => {
  it('carries the five declarations and the logo row / New Session selectors', () => {
    expect(SHEET_TEXT).toContain('height: auto')
    expect(SHEET_TEXT).toContain('margin-bottom: 0')
    expect(SHEET_TEXT).toContain('height: 30px')
    expect(SHEET_TEXT).toContain('margin: 0 2px 0px')
    expect(SHEET_TEXT).toContain('padding: 4px 16px')
    expect(SHEET_TEXT).toContain(LOGO_ROW_SELECTOR)
    expect(SHEET_TEXT).toContain(NEW_SESSION_SELECTOR)
    expect(SHEET_TEXT).toContain("button[class*='newSession']")
  })

  it('forbids !important and hardcoded upstream hashes', () => {
    expect(SHEET_TEXT).not.toContain('!important')
    expect(SHEET_TEXT).not.toContain('_5_sDFG_')
  })

  it('carries the footer-action stacking rule on the host slot anchor (07 · 一插件一排 · 行距 4px)', () => {
    expect(SHEET_TEXT).toContain(`.armed ${FOOTER_SLOT_SELECTOR}`)
    expect(SHEET_TEXT).toContain('flex-direction: column')
    expect(SHEET_TEXT).toContain('gap: 4px')
  })

  it('carries no footer region or action-row class name', () => {
    expect(SHEET_TEXT).not.toContain('footArea')
    expect(SHEET_TEXT).not.toContain("[class*='footerActions']")
  })

  it('每条规则都以激活类名为作用域（关掉 = 整体失效，不是带开关的裸规则）', () => {
    const scoped = SHEET_TEXT.match(/^\.armed /gm) ?? []
    expect(scoped).toHaveLength(3)
  })
})

describe('selector semantics (DOM probe)', () => {
  it('always-on probe: element-qualified fallback selectors hit the same targets', () => {
    document.body.innerHTML =
      '<div class="_y_logoRow"></div>' +
      '<button class="_a_newSession"><span class="_z_newSessionLabel"></span></button>'

    expect(document.querySelectorAll('div[class*="logoRow"]').length).toBe(1)
    expect(document.querySelectorAll('button[class*="newSession"]').length).toBe(1)
    expect(document.querySelectorAll('span[class*="newSession"]').length).toBe(1)
  })

  it.skipIf(COMPLEX_NOT_SUPPORTED)('expanded logo row is hit, collapsed-rail logo row is not', () => {
    document.body.innerHTML = '<div class="_y_logoRow"></div>'
    expect(document.querySelector(LOGO_ROW_SELECTOR)).not.toBeNull()

    document.body.innerHTML = '<div class="_x_collapsed"><div class="_y_logoRow"></div></div>'
    expect(document.querySelector(LOGO_ROW_SELECTOR)).toBeNull()
    expect(document.querySelector('[class*="collapsed"] [class*="logoRow"]')).not.toBeNull()
  })

  it.skipIf(COMPLEX_NOT_SUPPORTED)('expanded New Session button is hit, label span is not', () => {
    document.body.innerHTML = '<button class="_a_newSession"><span class="_z_newSessionLabel"></span></button>'
    const hit = document.querySelector(NEW_SESSION_SELECTOR)
    expect(hit?.tagName).toBe('BUTTON')
    expect(hit?.className).toBe('_a_newSession')

    document.body.innerHTML = '<span class="_z_newSessionLabel"></span>'
    expect(document.querySelector(NEW_SESSION_SELECTOR)).toBeNull()
  })

  it.skipIf(COMPLEX_NOT_SUPPORTED)('collapsed-rail New Session button is not hit', () => {
    document.body.innerHTML = '<div class="_x_collapsed"><button class="_a_newSession"></button></div>'
    expect(document.querySelector(NEW_SESSION_SELECTOR)).toBeNull()
  })

  it.skipIf(!FOOTER_EQUIVALENT_SUPPORTED)(
    'expanded footer action container is hit and the slot anchor is its direct child',
    () => {
      document.body.innerHTML =
        '<div class="_r_side"><div class="_b_footerActions">' +
        '<div data-slot="sidebar.footer.action"><button class="_c_balance">余额</button></div>' +
        '</div><div class="_d_settingsArea"></div></div>'

      // 等价形态没有 `>`，祖先也会命中；取最深的命中节点当容器，再用 firstElementChild 补回直接子元素语义。
      const hits = document.querySelectorAll(FOOTER_EQUIVALENT_SELECTOR)
      const container = hits[hits.length - 1]
      expect(container?.className).toBe('_b_footerActions')
      expect(container?.firstElementChild?.getAttribute('data-slot')).toBe('sidebar.footer.action')
    },
  )

  it.skipIf(!FOOTER_EQUIVALENT_SUPPORTED)('question composer action row without the slot anchor is untouched', () => {
    document.body.innerHTML = '<div class="_q_composer"><div class="_z_footerActions"><button>发送</button></div></div>'
    expect(document.querySelector(FOOTER_EQUIVALENT_SELECTOR)).toBeNull()
    expect(document.querySelector('[class*="footerActions"]')).not.toBeNull()
  })
})
