// @vitest-environment jsdom
/** packages/dsh-ui-plus/src/client/behaviors/styles.ts 的开关接线用例：apply 期按初始值决定 + 命令式开关的组合。 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import { ARMED_CLASS, installUiPlusStyles, setUiPlusStylesEnabled } from '../../../src/client/behaviors/styles.ts'
import { CONFIG_DEFAULTS } from '../../../src/shared/config.ts'

const LOGO_ROW_SELECTOR = "[class*='logoRow']:not([class*='collapsed'] *)"
const NEW_SESSION_SELECTOR = "button[class*='newSession']:not([class*='collapsed'] *)"
const FOOTER_ACTIONS_SELECTOR = "[class*='footArea']:not([class*='collapsed'] *) > [class*='footerActions']"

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

function createFakeContext(): { ctx: ClientContext; disposers: Array<() => void> } {
  const disposers: Array<() => void> = []
  const ctx = {
    effect: (setup: () => unknown): (() => void) => {
      const result = setup()
      const disposer = typeof result === 'function' ? (result as () => void) : () => {}
      disposers.push(disposer)
      return disposer
    },
  } as unknown as ClientContext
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

const COMPLEX_NOT_SUPPORTED =
  !supportsSelector(LOGO_ROW_SELECTOR) ||
  !supportsSelector(NEW_SESSION_SELECTOR) ||
  !supportsSelector(FOOTER_ACTIONS_SELECTOR)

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
  it('carries the four declarations and the frozen selectors', () => {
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

  it('carries the footer-action stacking rule (07 · 一插件一排 · 行距 4px)', () => {
    expect(SHEET_TEXT).toContain(FOOTER_ACTIONS_SELECTOR)
    expect(SHEET_TEXT).toContain('flex-direction: column')
    expect(SHEET_TEXT).toContain('gap: 4px')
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

  it.skipIf(COMPLEX_NOT_SUPPORTED)('expanded footer action slot is hit; collapsed rail slot is not', () => {
    document.body.innerHTML =
      '<div class="_r_side"><div class="_a_footArea">' +
      '<div class="_b_footerActions"><button class="_c_balance">余额</button></div>' +
      '<div class="_d_settingsArea"></div></div></div>'
    expect(document.querySelector(FOOTER_ACTIONS_SELECTOR)?.className).toBe('_b_footerActions')

    document.body.innerHTML =
      '<div class="_r_collapsed"><div class="_a_footArea"><div class="_b_footerActions"></div></div></div>'
    expect(document.querySelector(FOOTER_ACTIONS_SELECTOR)).toBeNull()
    expect(document.querySelector('[class*="collapsed"] [class*="footerActions"]')).not.toBeNull()
  })

  it.skipIf(COMPLEX_NOT_SUPPORTED)('question composer footer row is untouched (no footArea ancestor)', () => {
    document.body.innerHTML = '<div class="_q_composer"><div class="_z_footerActions"><button>发送</button></div></div>'
    expect(document.querySelector(FOOTER_ACTIONS_SELECTOR)).toBeNull()
    expect(document.querySelector('[class*="footerActions"]')).not.toBeNull()
  })
})
