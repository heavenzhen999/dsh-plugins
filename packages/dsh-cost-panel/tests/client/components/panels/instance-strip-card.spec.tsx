/**
 * Sidebar 常驻单行额度条：结构 / 文本 / 类名接线、状态点取宿主 `StateDot`；取色与宽度用「元素挂哪个类名 + 该类的规则块声明了哪个 token」两条间接证据链，因为 jsdom 里拿不到 CSS Module 的级联结果。
 *
 * @module dsh-cost-panel/tests/client/components/panels/instance-strip-card
 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_QUOTA_CONFIG } from '../../../../src/shared/config-runtime.ts'
import type { InstanceStateView } from '../../../../src/shared/protocol.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import { DOT_STATE_OF_TIER, TAG_TONE_OF_TIER, TIER_OF_READOUT } from '../../../../src/client/behaviors/status-tier.ts'
import {
  dotOfCells,
  InstanceStripCard,
  stripReadoutOf,
  toneOfWindow,
  type InstanceStripCardProps,
  type StripQuotaReading,
  type StripWindowCell,
} from '../../../../src/client/components/panels/instance-strip-card.tsx'
import css from '../../../../src/client/components/panels/instance-strip-card.module.css'

const HERE = dirname(fileURLToPath(import.meta.url))
const STRIP_CSS_SOURCE = readFileSync(
  resolve(HERE, '../../../../src/client/components/panels/instance-strip-card.module.css'),
  'utf8',
)
/** token 载体：`--dcp-*` 的取值真源之一。 */
const TOKEN_CSS_SOURCE = readFileSync(
  resolve(HERE, '../../../../src/client/components/settings/settings-card.module.css'),
  'utf8',
)

/** 取样式表里一条规则的块文本；缺规则即抛，避免断言在空串上恒真。 */
function cssRuleOf(selector: string): string {
  const at = STRIP_CSS_SOURCE.indexOf(`${selector} {`)
  if (at < 0) throw new Error(`额度条样式表缺少规则：${selector}`)
  return STRIP_CSS_SOURCE.slice(at, STRIP_CSS_SOURCE.indexOf('}', at) + 1)
}

function tokenValueOf(name: string): string {
  const at = TOKEN_CSS_SOURCE.indexOf(':root {')
  if (at < 0) throw new Error('token 载体缺少 :root 块')
  const block = TOKEN_CSS_SOURCE.slice(at, TOKEN_CSS_SOURCE.indexOf('}', at))
  const match = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(block)
  if (match === null) throw new Error(`token 载体缺少变量 ${name}`)
  return match[1].trim()
}

const DICT: Record<string, string> = { ...zh }
const t = (key: string): string => DICT[key] ?? key

function makeInstance(overrides: Partial<InstanceStateView> = {}): InstanceStateView {
  return {
    id: 'inst-a',
    label: 'OpenCode Go',
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...overrides,
  }
}

function okReading(overrides: Partial<StripQuotaReading> = {}): StripQuotaReading {
  return {
    status: 'ok',
    fetchedAt: Date.UTC(2026, 10, 16, 4, 41),
    windows: [
      { dimension: 'rolling', remainingPercent: 80 },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ],
    ...overrides,
  }
}

function renderStrip(props: Partial<InstanceStripCardProps> = {}): {
  rerender: (next: Partial<InstanceStripCardProps>) => void
} {
  const base: InstanceStripCardProps = {
    instances: [makeInstance()],
    quotaOf: () => okReading(),
    t,
  }
  const { rerender } = render(<InstanceStripCard {...base} {...props} />)
  return {
    rerender: (next) => {
      rerender(<InstanceStripCard {...base} {...props} {...next} />)
    },
  }
}

function stripOf(): HTMLElement {
  const node = document.querySelector('[data-strip="quota"]')
  if (node === null) throw new Error('额度条未渲染')
  return node as HTMLElement
}

function dotHostStateOf(): string {
  const node = document.querySelector('[data-dot-state] [data-state]')
  if (node === null) throw new Error('额度条没有宿主状态点（[data-dot-state] [data-state] 缺失）')
  return node.getAttribute('data-state') ?? ''
}

function valueOfWindow(dimension: string): HTMLElement {
  const node = document.querySelector(`[data-window="${dimension}"] b`)
  if (node === null) throw new Error(`窗口 ${dimension} 的数值未渲染`)
  return node as HTMLElement
}

/** 三窗口的渲染顺序（组件按投影顺序渲染；这里作为断言用的固定序列）。 */
const WINDOW_ORDER = ['rolling', 'weekly', 'monthly'] as const

const TINT_CLASS = { hot: css.hot, out: css.out } as const satisfies Record<'hot' | 'out', string>

/** 「低阈值 / 耗尽只染对应窗口的数值，不整条染色」的**可点态**共用断言：静态态容器带 `.quotaStatic`，在那里写否定式断言恒真，故由本 helper 自己渲染一次可点态再重断。 */
function expectClickableTintOnlyOn(
  quota: StripQuotaReading,
  tinted?: { dimension: string; tone: 'hot' | 'out' },
): void {
  // 先清掉调用方那次的静态态渲染：否则 document 里会有两个额度条，`stripOf()` 取到旧的。
  cleanup()
  renderStrip({ quotaOf: () => quota, onOpenDetail: vi.fn() })
  const strip = stripOf()
  expect(strip.getAttribute('data-static'), '本断言必须跑在可点态（唯一生产分支）').toBe('false')
  expect(strip.classList.contains(css.hot), '容器不得整条染低额色').toBe(false)
  expect(strip.classList.contains(css.out), '容器不得整条染危险色').toBe(false)
  expect(strip.className, '可点态的容器类名只能是基类').toBe(css.quota)
  const expectedClassOf = (dimension: string): string =>
    tinted?.dimension === dimension ? `${css.quotaValue} ${TINT_CLASS[tinted.tone]}` : css.quotaValue
  for (const dimension of WINDOW_ORDER) {
    expect(valueOfWindow(dimension).className, `${dimension} 的染色落点`).toBe(expectedClassOf(dimension))
  }
  const tintedElements = [...strip.querySelectorAll('[class]')].filter(
    (node) => node.classList.contains(css.hot) || node.classList.contains(css.out),
  )
  expect(tintedElements, '带档位类的元素只能是被染色的那个数值').toHaveLength(tinted === undefined ? 0 : 1)
  if (tinted !== undefined) expect(tintedElements[0]).toBe(valueOfWindow(tinted.dimension))
  cleanup()
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

type Equal<A, B> = (<K>() => K extends A ? 1 : 2) extends <K>() => K extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

type CallbackKeyOf<P> = {
  [K in keyof P]-?: NonNullable<P[K]> extends (...args: never[]) => unknown ? K : never
}[keyof P]

type AllowedStripCallbacks = 't' | 'quotaOf' | 'onOpenDetail' | 'onOpenSettings'

type NoWriteCallback = Assert<Equal<Exclude<CallbackKeyOf<InstanceStripCardProps>, AllowedStripCallbacks>, never>>

describe('instance-strip-card · 契约', () => {
  it('props 的函数型键闭集：无写回调，只有取数投影 / 两个导航口 / 翻译', () => {
    renderStrip()
    expect(document.querySelectorAll('input, textarea, [contenteditable="true"]')).toHaveLength(0)
  })
})

describe('instance-strip-card · 高度恒定（需求 5.1）', () => {
  it('H1 构造 0 / 1 / 2 / 5 个实例：条始终只有一个根节点，且高度声明取常量而非内容', () => {
    for (const count of [0, 1, 2, 5]) {
      const instances = Array.from({ length: count }, (_, index) =>
        makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
      )
      renderStrip({ instances })
      const roots = document.querySelectorAll('[data-strip="quota"], [data-strip="empty"]')
      expect(roots, `实例数 ${count} 时应恰好一个额度条根节点`).toHaveLength(1)
      cleanup()
    }
  })

  it('H2 5 个实例时仍只渲染一个实例的内容：高度取 `--dcp-card-h` 而非随实例数增长', () => {
    const instances = Array.from({ length: 5 }, (_, index) =>
      makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
    )
    renderStrip({ instances })
    const strip = stripOf()
    const names = [...document.querySelectorAll('[data-strip-name]')].map((node) => node.textContent)
    expect(names).toHaveLength(1)
    expect(names[0]).toBe('实例 0')
    expect(cssRuleOf('.quota')).toContain('height: var(--dcp-card-h)')
    expect(tokenValueOf('--dcp-card-h')).toBe('48px')
    expect(strip.getAttribute('style')).toBeNull()
  })

  it('H3 实例数从 5 减到 1 时索引收敛：不会指向已删掉的位置', () => {
    vi.useFakeTimers()
    const five = Array.from({ length: 5 }, (_, index) => makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }))
    const { rerender } = renderStrip({ instances: five, carouselMs: 1000 })
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(stripOf().getAttribute('data-instance-id')).toBe('inst-3')
    rerender({ instances: [makeInstance({ id: 'inst-x', label: '唯一' })] })
    expect(stripOf().getAttribute('data-instance-id')).toBe('inst-x')
  })
})

describe('instance-strip-card · 空态（需求 5.6）', () => {
  it('E1 0 个实例：渲染空态文案与「前往设置」入口，不渲染任何实例内容', () => {
    renderStrip({ instances: [], onOpenSettings: () => undefined })
    expect(document.querySelector('[data-strip="quota"]')).toBeNull()
    const empty = document.querySelector('[data-strip="empty"]')
    expect(empty).not.toBeNull()
    expect(empty?.textContent).toContain(t(KEY.instanceEmpty))
    expect(empty?.textContent).toContain(t(KEY.instanceToSettings))
    expect(document.querySelectorAll('[data-dot-state]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-window]')).toHaveLength(0)
    const rule = cssRuleOf('.quota.quotaEmpty')
    expect(rule).toContain('border-style: dashed')
    expect(rule).toContain('background: transparent')
    expect(rule).toContain('box-shadow: none')
  })

  it('E2 空态点击调用 `onOpenSettings`；未接入口时静态化且不报错', () => {
    const onOpenSettings = vi.fn()
    renderStrip({ instances: [], onOpenSettings })
    fireEvent.click(screen.getByRole('button'))
    expect(onOpenSettings).toHaveBeenCalledTimes(1)

    cleanup()
    renderStrip({ instances: [] })
    const empty = screen.getByRole('button')
    expect(empty.getAttribute('data-static')).toBe('true')
    expect(empty.className).toContain(css.quotaStatic)
    fireEvent.click(empty)
    expect(onOpenSettings).toHaveBeenCalledTimes(1)
  })
})

describe('instance-strip-card · 两行布局（需求 5.2）', () => {
  it('R1 首行 = 状态点 + 实例名 + 刷新时间；次行横跨两列 = 各窗口「短名 + 值」', () => {
    renderStrip()
    const name = document.querySelector('[data-strip-name]')
    expect(name?.textContent).toBe('OpenCode Go')
    expect(document.querySelector('[data-dot-state]')?.parentElement).toBe(name?.parentElement)
    const when = document.querySelector('[data-strip-when]')
    expect(when?.textContent).toMatch(/^\d{2}:\d{2}$/)
    const read = document.querySelector('[data-strip-read="windows"]')
    expect(read).not.toBeNull()
    expect([...document.querySelectorAll('[data-window]')].map((node) => node.getAttribute('data-window'))).toEqual([
      'rolling',
      'weekly',
      'monthly',
    ])
    expect(document.querySelector('[data-window="rolling"]')?.textContent).toBe(`${t(KEY.cardWindowRolling)} 80%`)
    expect(document.querySelector('[data-window="weekly"]')?.textContent).toBe(`${t(KEY.cardWindowWeekly)} 57%`)
    expect(document.querySelectorAll('[data-strip-sep]')).toHaveLength(2)
    const rule = cssRuleOf('.quota')
    expect(rule).toContain('grid-template-columns: 1fr auto')
    expect(rule).toContain('grid-template-rows: auto auto')
    expect(rule).toContain('align-content: center')
    expect(cssRuleOf('.quotaRead')).toContain('grid-column: 1 / -1')
  })

  it('R2 实例名超长不换行：省略规则写在 `.label` 上（`--dsw-font-xxs-12-font-size`、单行省略）', () => {
    renderStrip({ instances: [makeInstance({ label: '一个非常非常长的实例名称用于验证单行省略行为' })] })
    expect(document.querySelector('[data-strip-name]')?.className).toBe(css.label)
    const rule = cssRuleOf('.label')
    expect(rule).toContain('overflow: hidden')
    expect(rule).toContain('text-overflow: ellipsis')
    expect(rule).toContain('white-space: nowrap')
  })

  it('R3 宽度跟随槽位（不写死），高度 / 圆角 / 字号 / 时间位字体逐项对齐设计稿取值', () => {
    const rule = cssRuleOf('.quota').replace(/\/\*[\s\S]*?\*\//g, '')
    // 宽度口径 = 跟随槽位：声明取 100%，不放设计稿像素宽。
    expect(rule, '宽度必须跟随槽位（声明 100%）').toContain('width: 100%')
    expect(rule, '不得再写死像素宽（跟随槽位由 100% 承担）').not.toMatch(/width:\s*\d+px/)
    expect(rule).toContain('height: var(--dcp-card-h)')
    expect(rule).toContain('border-radius: var(--dsw-radius-md)')
    expect(rule).toContain('font-size: var(--dsw-font-xxs-12-font-size)')
    expect(rule).toContain('column-gap: var(--dcp-sp-8)')
    expect(rule).toContain('row-gap: var(--dcp-sp-2)')
    expect(rule).toContain('padding: 0 9px 0 10px')
    expect(tokenValueOf('--dcp-card-h')).toBe('48px')
    expect(tokenValueOf('--dcp-card-w')).toBe('250px')
    // 私有刻度清零（任务 9.1）：字号与圆角改引宿主档位，token 载体不再声明这两族。
    expect(TOKEN_CSS_SOURCE, 'token 载体不应再有私有圆角 / 字号刻度').not.toMatch(/--dcp-(?:radius|fs-)/)
    const whenRule = cssRuleOf('.quotaWhen')
    expect(whenRule).toContain('font-family: var(--dcp-mono)')
    expect(whenRule).toContain('font-variant-numeric: tabular-nums')
    expect(whenRule).toContain('color: var(--dcp-muted)')
  })
})

describe('instance-strip-card · 四档着色（触发值与取色判据）', () => {
  it('D1 可用：状态点挂 ok 档（宿主状态位 done），数值全是正文色档', () => {
    renderStrip()
    const dot = document.querySelector('[data-dot-state]')
    expect(dot?.getAttribute('data-dot-state')).toBe('ok')
    expect(dotHostStateOf()).toBe(DOT_STATE_OF_TIER[TIER_OF_READOUT.ok])
    for (const dimension of ['rolling', 'weekly', 'monthly']) {
      const value = valueOfWindow(dimension)
      expect(value.className, `${dimension} 应为正文色档`).toBe(css.quotaValue)
      expect(value.getAttribute('data-window-tone')).toBe('normal')
      expect(value.hasAttribute('data-tone'), `${dimension} 不应挂色调`).toBe(false)
    }
    expect(cssRuleOf('.quotaValue')).toContain('color: var(--dcp-text)')
  })

  it('D2 低于阈值：状态点掉 warn 档；**只有**那一格数值挂 hot，容器与其他窗口不染色', () => {
    const warnQuota = okReading({
      windows: [
        { dimension: 'rolling', remainingPercent: 15 },
        { dimension: 'weekly', remainingPercent: 57 },
        { dimension: 'monthly', remainingPercent: 33 },
      ],
    })
    renderStrip({ quotaOf: () => warnQuota })
    const dot = document.querySelector('[data-dot-state]')
    expect(dot?.getAttribute('data-dot-state')).toBe('warn')
    expect(dotHostStateOf()).toBe(DOT_STATE_OF_TIER[TIER_OF_READOUT.warn])
    expect(valueOfWindow('rolling').className).toBe(`${css.quotaValue} ${css.hot}`)
    expect(valueOfWindow('rolling').getAttribute('data-tone')).toBe(TAG_TONE_OF_TIER[TIER_OF_READOUT.warn])
    expect(valueOfWindow('weekly').className).toBe(css.quotaValue)
    expect(valueOfWindow('monthly').className).toBe(css.quotaValue)
    expect(valueOfWindow('weekly').className).not.toContain(css.hot)
    expect(valueOfWindow('monthly').className).not.toContain(css.out)
    expect(cssRuleOf('.quota')).not.toContain('--dcp-warn')
    expect(cssRuleOf('.quota')).not.toContain('--dcp-danger')
    const hotRule = cssRuleOf('.quotaValue.hot')
    expect(hotRule).toContain('color: var(--dcp-warn)')
    expect(hotRule).not.toContain('--dcp-danger')
    expect(tokenValueOf('--dcp-warn')).toBe('#b45309')
    expectClickableTintOnlyOn(warnQuota, { dimension: 'rolling', tone: 'hot' })
  })

  it('D3 已耗尽：状态点掉 danger 档；只有归零那格挂 out，其余保持正文色', () => {
    const outQuota = okReading({
      windows: [
        { dimension: 'rolling', remainingPercent: 0 },
        { dimension: 'weekly', remainingPercent: 41 },
        { dimension: 'monthly', remainingPercent: 22 },
      ],
    })
    renderStrip({ quotaOf: () => outQuota })
    const dot = document.querySelector('[data-dot-state]')
    expect(dot?.getAttribute('data-dot-state')).toBe('danger')
    expect(dotHostStateOf()).toBe(DOT_STATE_OF_TIER[TIER_OF_READOUT.danger])
    expect(valueOfWindow('rolling').className).toBe(`${css.quotaValue} ${css.out}`)
    expect(valueOfWindow('rolling').getAttribute('data-tone')).toBe(TAG_TONE_OF_TIER[TIER_OF_READOUT.danger])
    expect(valueOfWindow('rolling').textContent).toBe('0%')
    expect(valueOfWindow('weekly').className).toBe(css.quotaValue)
    expect(valueOfWindow('monthly').className).toBe(css.quotaValue)
    const outRule = cssRuleOf('.quotaValue.out')
    expect(outRule).toContain('color: var(--dcp-danger)')
    expect(tokenValueOf('--dcp-danger')).toBe('#dc2626')
    expectClickableTintOnlyOn(outQuota, { dimension: 'rolling', tone: 'out' })
  })

  it('D4 无数据：状态点掉 idle 档，次行写原因而不是 0，且不给危险色', () => {
    renderStrip({
      quotaOf: () => ({ status: 'error', reason: t(KEY.panelError), fetchedAt: 0 }),
    })
    const dot = document.querySelector('[data-dot-state]')
    expect(dot?.getAttribute('data-dot-state')).toBe('idle')
    expect(dotHostStateOf()).toBe(DOT_STATE_OF_TIER[TIER_OF_READOUT.idle])
    const read = document.querySelector('[data-strip-read="reason"]')
    expect(read?.textContent).toBe(t(KEY.panelError))
    // 红线：无数据不等于零额度。
    expect(read?.textContent).not.toBe('0')
    expect(read?.textContent).not.toContain('0%')
    expect(stripOf().textContent).not.toContain('0%')
    expect(stripOf().className).not.toContain(css.out)
    expect(document.querySelectorAll('[data-window-tone="out"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-window-tone="hot"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-tone]')).toHaveLength(0)
    // 右上角时间位与设计稿一致：从未成功 → 破折号。
    expect(document.querySelector('[data-strip-when]')?.textContent).toBe(t(KEY.panelUnavailable))
    // 状态点的外壳只剩布局类（取色交宿主 `StateDot`，本包不再写点的色值）。
    expect(cssRuleOf('.dotSlot')).toContain('display: inline-flex')
  })

  it('D5 无读数投影（取数面未接线）：按无数据态渲染，位置保留为破折号而非 0', () => {
    renderStrip({ instances: [makeInstance()], quotaOf: () => undefined })
    expect(document.querySelector('[data-dot-state]')?.getAttribute('data-dot-state')).toBe('idle')
    expect(document.querySelector('[data-strip-read="reason"]')?.textContent).toBe(t(KEY.panelUnavailable))
    expect(document.querySelector('[data-strip-when]')?.textContent).toBe(t(KEY.panelUnavailable))
  })

  it('D6 四档读数经同一份映射落到四个互异的宿主状态位（不存在第五档或无档分支）', () => {
    const readouts = ['ok', 'warn', 'danger', 'idle'] as const
    const states = readouts.map((readout) => DOT_STATE_OF_TIER[TIER_OF_READOUT[readout]])
    expect(new Set(states).size, `四档必须有四个宿主状态位：${states.join(' / ')}`).toBe(4)
    // 渲染面同样四档各一：逐档渲染后读宿主状态位，不看类名。
    const seen: string[] = []
    const readings: readonly StripQuotaReading[] = [
      okReading(),
      okReading({
        windows: [
          { dimension: 'rolling', remainingPercent: 15 },
          { dimension: 'weekly', remainingPercent: 57 },
          { dimension: 'monthly', remainingPercent: 33 },
        ],
      }),
      okReading({
        windows: [
          { dimension: 'rolling', remainingPercent: 0 },
          { dimension: 'weekly', remainingPercent: 41 },
          { dimension: 'monthly', remainingPercent: 22 },
        ],
      }),
      { status: 'error', reason: t(KEY.panelError), fetchedAt: 0 },
    ]
    for (const [index, reading] of readings.entries()) {
      renderStrip({ quotaOf: () => reading })
      expect(dotHostStateOf(), `${readouts[index]} 档的宿主状态位`).toBe(states[index])
      seen.push(dotHostStateOf())
      cleanup()
    }
    expect(new Set(seen).size, `四档渲染后必须互异：${seen.join(' / ')}`).toBe(4)
  })

  it('D7 阈值 = 0 的窗口不判低额（沿用「0 = 不开启」口径），余额为 0 仍判耗尽', () => {
    const zeroFloor = makeInstance({
      thresholds: { rollingMinAvailablePercent: 0, weeklyMinAvailablePercent: 0, monthlyMinAvailablePercent: 0 },
    })
    expect(toneOfWindow(zeroFloor.thresholds, { dimension: 'rolling', remainingPercent: 0.5 })).toBe('normal')
    expect(toneOfWindow(zeroFloor.thresholds, { dimension: 'rolling', remainingPercent: 0 })).toBe('out')
    // 反向自证：阈值 > 0 时同一读数判低额——证明上面那条不是恒真。
    expect(toneOfWindow(DEFAULT_QUOTA_CONFIG, { dimension: 'rolling', remainingPercent: 0.5 })).toBe('hot')
  })

  it('D8 纯函数层：四档汇总的优先级 = 耗尽 > 低于阈值 > 可用；全无值 = 无数据', () => {
    const cell = (tone: StripWindowCell['tone'], hasValue = true): StripWindowCell => ({
      dimension: 'rolling',
      label: '5h',
      text: '1%',
      hasValue,
      tone,
    })
    expect(dotOfCells([cell('normal'), cell('hot')])).toBe('warn')
    expect(dotOfCells([cell('hot'), cell('out')])).toBe('danger')
    expect(dotOfCells([cell('normal'), cell('normal')])).toBe('ok')
    expect(dotOfCells([cell('normal', false)])).toBe('idle')
    expect(dotOfCells([])).toBe('idle')
  })
})

describe('instance-strip-card · 取不到数的写法（需求 5.7）', () => {
  it('S1 失败态：窗口位置保留但读数一律破折号，旧数值不得继续染色', () => {
    const failedQuota = okReading({
      status: 'error',
      reason: t(KEY.panelError),
      windows: [
        { dimension: 'rolling', remainingPercent: 0 },
        { dimension: 'weekly', remainingPercent: 5 },
        { dimension: 'monthly', remainingPercent: 12 },
      ],
    })
    renderStrip({ quotaOf: () => failedQuota })
    expect(document.querySelector('[data-dot-state]')?.getAttribute('data-dot-state')).toBe('idle')
    expect([...document.querySelectorAll('[data-window]')].map((node) => node.textContent)).toEqual([
      `${t(KEY.cardWindowRolling)} ${t(KEY.panelUnavailable)}`,
      `${t(KEY.cardWindowWeekly)} ${t(KEY.panelUnavailable)}`,
      `${t(KEY.cardWindowMonthly)} ${t(KEY.panelUnavailable)}`,
    ])
    // 旧数值（含 0）不得进入 DOM，也不得落任何着色档。
    expect(stripOf().textContent).not.toContain('0%')
    expect(document.querySelectorAll('[data-window-tone="out"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-window-tone="hot"]')).toHaveLength(0)
    // 唯一生产分支（可点态）：失败态下任何位置都不得出现档位类（含容器与整格 `<span>`）。
    expectClickableTintOnlyOn(failedQuota)
  })

  it('S2 刷新中：时间位写「刷新中」、窗口占位破折号（保留位置不跳动）', () => {
    renderStrip({
      quotaOf: () =>
        okReading({
          status: 'loading',
          windows: [{ dimension: 'rolling' }, { dimension: 'weekly' }, { dimension: 'monthly' }],
        }),
    })
    expect(document.querySelector('[data-strip-when]')?.textContent).toBe(t(KEY.instanceRefreshing))
    expect(document.querySelector('[data-dot-state]')?.getAttribute('data-dot-state')).toBe('idle')
    expect(document.querySelectorAll('[data-window]')).toHaveLength(3)
    expect(document.querySelector('[data-window="rolling"]')?.textContent).toBe(
      `${t(KEY.cardWindowRolling)} ${t(KEY.panelUnavailable)}`,
    )
    expect(stripOf().textContent).not.toContain('0%')
  })

  it('S3 绝对余额通道：只出一项「余额 + 金额」，不出窗口也没有百分比着色', () => {
    renderStrip({
      instances: [makeInstance({ sourceProviderId: 'deepseek', kind: 'deepseek', label: 'DeepSeek' })],
      quotaOf: () => ({ status: 'ok', fetchedAt: Date.UTC(2026, 10, 16, 4, 40), amountText: '¥82.40' }),
    })
    const read = document.querySelector('[data-strip-read="amount"]')
    expect(read?.textContent).toBe(`${t(KEY.panelBalance)} ¥82.40`)
    expect(document.querySelectorAll('[data-window]')).toHaveLength(1)
    expect(valueOfWindow('balance').className).toBe(css.quotaValue)
    expect(document.querySelectorAll('[data-window-tone="hot"], [data-window-tone="out"]')).toHaveLength(0)
    expect(document.querySelector('[data-dot-state]')?.getAttribute('data-dot-state')).toBe('ok')
  })

  it('S4 无数据时次行文本里不出现 `0`（不是 `0`、不是 `0%`，也不是空串）', () => {
    renderStrip({ quotaOf: () => undefined })
    const read = document.querySelector('[data-strip-read="reason"]')
    const text = read?.textContent ?? ''
    expect(text.length).toBeGreaterThan(0)
    expect(text).not.toMatch(/(^|[^\d])0(%|\s|$)/)
    expect(text).toBe(t(KEY.panelUnavailable))
  })

  it('S5 纯函数层：非 ok 状态即使带着读数，窗口也一律按无值渲染（不借旧值着色）', () => {
    const readout = stripReadoutOf(
      makeInstance(),
      {
        status: 'error',
        fetchedAt: Date.UTC(2026, 10, 16, 4, 41),
        windows: [{ dimension: 'rolling', remainingPercent: 0 }],
      },
      t,
    )
    expect(readout.dot).toBe('idle')
    expect(readout.cells.map((cell) => cell.hasValue)).toEqual([false])
    expect(readout.cells.map((cell) => cell.tone)).toEqual(['normal'])
    expect(readout.cells[0].text).toBe(t(KEY.panelUnavailable))
    // 右上角时间仍是上一次成功的时间（设计稿：无数据屏的「12:41」位保留历史时间）。
    expect(readout.when).toMatch(/^\d{2}:\d{2}$/)
  })

  it('S6 纯函数层：非 ok 但带旧窗口位时，原因并入读数（不被窗口位顶掉，需求 10.5）', () => {
    const readout = stripReadoutOf(
      makeInstance(),
      {
        status: 'error',
        reason: t(KEY.instanceUnavailableReasonNoCredentials),
        fetchedAt: Date.UTC(2026, 10, 16, 4, 41),
        windows: [{ dimension: 'rolling', remainingPercent: 0 }],
      },
      t,
    )
    // 读数不落地：窗口仍按无值渲染（不借旧值着色）。
    expect(readout.cells.map((cell) => cell.hasValue)).toEqual([false])
    expect(readout.reason).toBe(t(KEY.instanceUnavailableReasonNoCredentials))
  })

  it('S7 次行：失败态同时有旧窗口位与原因时，窗口位保留且原因仍可见（需求 10.5）', () => {
    renderStrip({
      quotaOf: () => ({
        status: 'error',
        reason: t(KEY.panelError),
        fetchedAt: Date.UTC(2026, 10, 16, 4, 41),
        windows: [
          { dimension: 'rolling', remainingPercent: 0 },
          { dimension: 'weekly', remainingPercent: 0 },
          { dimension: 'monthly', remainingPercent: 0 },
        ],
      }),
    })
    // 窗口位照旧三个（设计台的三窗口形态），数值不落地。
    expect(document.querySelectorAll('[data-window]')).toHaveLength(3)
    // 原因不得被窗口位顶掉：原因位在，且文案就是这一档。
    expect(document.querySelector('[data-strip-reason]')?.textContent).toBe(t(KEY.panelError))
  })

  it('S8 三档原因各自可见、互不合并：三种失败形态在次行给出三句不同文案（需求 10.5）', () => {
    const kinds = [KEY.panelUnavailable, KEY.instanceUnavailableReasonNoCredentials, KEY.panelError] as const
    const texts = kinds.map((key) => {
      cleanup()
      renderStrip({ quotaOf: () => ({ status: 'error', reason: t(key), fetchedAt: 0 }) })
      return document.querySelector('[data-strip-reason]')?.textContent
    })
    expect(texts).toEqual(kinds.map((key) => t(key)))
    expect(new Set(texts).size).toBe(kinds.length)
  })
})

describe('instance-strip-card · 多实例轮播指示（需求 5.3）', () => {
  it('C1 单实例：不出左缘竖条、不出点列（只在多实例时出现）', () => {
    renderStrip()
    expect(document.querySelector('[data-strip-ring]')).toBeNull()
    expect(document.querySelector('[data-strip-pager]')).toBeNull()
  })

  it('C2 三实例：出竖条与 3 点，当前点是第 1 个（索引 0）', () => {
    const instances = Array.from({ length: 3 }, (_, index) =>
      makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
    )
    renderStrip({ instances })
    expect(document.querySelector('[data-strip-ring]')).not.toBeNull()
    const dots = [...document.querySelectorAll('[data-pager-index]')]
    expect(dots).toHaveLength(3)
    expect(dots.map((node) => node.getAttribute('data-pager-on'))).toEqual(['true', 'false', 'false'])
    expect(dots[0].className).toBe(`${css.pagerDot} ${css.pagerOn}`)
    expect(dots[1].className).toBe(css.pagerDot)
    expect(stripOf().getAttribute('data-instance-id')).toBe('inst-0')
    expect(cssRuleOf('.pagerDot')).toContain('background: var(--dcp-idle)')
    expect(cssRuleOf('.pagerDot.pagerOn')).toContain('background: var(--dcp-text)')
    // 位置与尺寸对齐设计稿（`right:9 / bottom:8`，点 3×3）。
    expect(cssRuleOf('.pager')).toContain('right: 9px')
    expect(cssRuleOf('.pager')).toContain('bottom: 8px')
    expect(cssRuleOf('.pagerDot')).toContain('width: 3px')
  })

  it('C3 轮播推进后当前点跟着换位，且内容换成那一个实例', () => {
    vi.useFakeTimers()
    const instances = Array.from({ length: 3 }, (_, index) =>
      makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
    )
    renderStrip({ instances, carouselMs: 1000 })
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(stripOf().getAttribute('data-instance-id')).toBe('inst-1')
    expect(
      [...document.querySelectorAll('[data-pager-index]')].map((node) => node.getAttribute('data-pager-on')),
    ).toEqual(['false', 'true', 'false'])
    expect(document.querySelector('[data-strip-name]')?.textContent).toBe('实例 1')
  })

  it('C4 竖条尺寸与位置对齐设计稿（左缘 2px、上下各 12、胶囊圆角）', () => {
    const rule = cssRuleOf('.ring')
    expect(rule).toContain('left: 0')
    expect(rule).toContain('top: 12px')
    expect(rule).toContain('bottom: 12px')
    expect(rule).toContain('width: 2px')
    expect(rule).toContain('border-radius: var(--dsw-radius-panel)')
    expect(rule).toContain('background: var(--dcp-text)')
  })

  it('C5 上一页/下一页：点列长度等于实例数，逐实例一个点', () => {
    for (const count of [2, 5]) {
      const instances = Array.from({ length: count }, (_, index) => makeInstance({ id: `inst-${index}` }))
      renderStrip({ instances })
      expect(document.querySelectorAll('[data-pager-index]')).toHaveLength(count)
      cleanup()
    }
  })
})

describe('instance-strip-card · 点击与静态态（需求 5.5）', () => {
  it('N1 接了 `onOpenDetail` 时可点：点击带当前实例 id；无静态态类', () => {
    const onOpenDetail = vi.fn()
    renderStrip({ onOpenDetail })
    const strip = stripOf()
    expect(strip.getAttribute('data-static')).toBe('false')
    expect(strip.className).toBe(css.quota)
    fireEvent.click(strip)
    expect(onOpenDetail).toHaveBeenCalledTimes(1)
    expect(onOpenDetail).toHaveBeenCalledWith('inst-a')
  })

  it('N2 未接 `onOpenDetail` 时静态化：带静态态类、不触发任何回调', () => {
    renderStrip()
    const strip = stripOf()
    expect(strip.getAttribute('data-static')).toBe('true')
    expect(strip.className).toBe(`${css.quota} ${css.quotaStatic}`)
    expect(cssRuleOf('.quota.quotaStatic:hover')).toContain('border-color: var(--dcp-line)')
    fireEvent.click(strip)
    expect(strip.getAttribute('data-static')).toBe('true')
  })
})

// 类型级契约的值面落点：任一条断言为假，`tsc` 在下面这条元组标注处报错（`true` 不可赋给 `false`）。
const TYPE_CONTRACTS: [NoWriteCallback] = [true]

describe('类型级契约（编译期断言）', () => {
  it('全部成立', () => {
    expect(TYPE_CONTRACTS.every(Boolean)).toBe(true)
  })
})
