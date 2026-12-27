/**
 * 额度条的五条覆盖点落到**计算样式与文本**上：读注入样式后 `getComputedStyle` 给出的声明值（`var()` 由 helper 再求值一次），只补既有用例拿不到判别力的两类——同特异性后置覆盖、按解析后色值做统计。
 *
 * @module dsh-cost-panel/tests/client/components/panels/strip-cover
 */
// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KEY } from '../../../../src/client/i18n/index.ts'
import { DOT_STATE_OF_TIER, TIER_OF_READOUT } from '../../../../src/client/behaviors/status-tier.ts'
import {
  InstanceStripCard,
  type InstanceStripCardProps,
  type StripQuotaStatus,
} from '../../../../src/client/components/panels/instance-strip-card.tsx'
import {
  clearStripStyles,
  declaredOrEmpty,
  installStripStyles,
  stripStylesInstalled,
  tintedBy,
  tokenOf,
} from '../../../stubs/strip-env.ts'
import { makeInstance, okReading, t } from '../../../stubs/strip-fixtures.ts'

function renderStrip(props: Partial<InstanceStripCardProps> = {}): void {
  render(
    <InstanceStripCard
      instances={[makeInstance()]}
      quotaOf={() => okReading()}
      t={t}
      onOpenDetail={() => {}}
      {...props}
    />,
  )
}

function stripOf(): HTMLElement {
  const node = document.querySelector('[data-strip="quota"]')
  if (node === null) throw new Error('额度条未渲染')
  return node as HTMLElement
}

function valueOfWindow(dimension: string): HTMLElement {
  const node = document.querySelector(`[data-window="${dimension}"] b`)
  if (node === null) throw new Error(`窗口 ${dimension} 的数值未渲染`)
  return node as HTMLElement
}

function dotOf(): HTMLElement {
  const node = document.querySelector('[data-dot-state]')
  if (node === null) throw new Error('状态点未渲染')
  return node as HTMLElement
}

/** 四档着色用例的驱动表：读数 → 期望的状态点档与宿主状态位；`status` 用 `StripQuotaStatus` 收口，避免拼错字符串让用例静默走错分支。 */
const DOT_CASES: readonly {
  readonly name: string
  readonly status: StripQuotaStatus
  readonly windows: readonly { dimension: 'rolling' | 'weekly' | 'monthly'; remainingPercent: number }[]
  readonly dotState: 'ok' | 'warn' | 'danger' | 'idle'
}[] = [
  {
    name: '可用',
    status: 'ok',
    windows: [
      { dimension: 'rolling', remainingPercent: 80 },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ],
    dotState: 'ok',
  },
  {
    name: '低于阈值',
    status: 'ok',
    windows: [
      { dimension: 'rolling', remainingPercent: 15 },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ],
    dotState: 'warn',
  },
  {
    name: '已耗尽',
    status: 'ok',
    windows: [
      { dimension: 'rolling', remainingPercent: 0 },
      { dimension: 'weekly', remainingPercent: 41 },
      { dimension: 'monthly', remainingPercent: 22 },
    ],
    dotState: 'danger',
  },
  {
    name: '无数据',
    status: 'error',
    windows: [],
    dotState: 'idle',
  },
]

beforeEach(() => {
  installStripStyles()
})

afterEach(() => {
  cleanup()
  clearStripStyles()
  vi.useRealTimers()
})

describe('strip-cover · 高度恒定（需求 5.1）', () => {
  it('G1 0 / 1 / 2 / 5 个实例：计算高度恒为 `--dcp-card-h`，且条内结构只有一份', () => {
    expect(stripStylesInstalled(), '样例里必须有注入的样式表').toBe(true)
    const heightToken = tokenOf('--dcp-card-h')
    expect(heightToken, '高度真源是 48px（设计稿 .quota 的 --card-h）').toBe('48px')

    const heights: string[] = []
    for (const count of [0, 1, 2, 5]) {
      const instances = Array.from({ length: count }, (_, index) =>
        makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
      )
      renderStrip({ instances })
      const roots = document.querySelectorAll('[data-strip="quota"], [data-strip="empty"]')
      expect(roots, `实例数 ${count} 时应恰好一个根节点`).toHaveLength(1)
      const root = roots[0] as HTMLElement
      const height = declaredOrEmpty(root, 'height')
      expect(height, `实例数 ${count} 时高度偏离了设计变量`).toBe(heightToken)
      heights.push(height)

      if (count > 0) {
        expect(root.querySelectorAll('[data-strip-name]'), '实例名只能有一份').toHaveLength(1)
        expect(root.querySelectorAll('[data-strip-when]'), '刷新时间位只能有一份').toHaveLength(1)
        expect(root.querySelectorAll('[data-strip-read]'), '读数容器只能有一份').toHaveLength(1)
        expect(root.querySelectorAll('[data-window]'), '窗口位恒为三个').toHaveLength(3)
        expect(declaredOrEmpty(root, 'grid-template-rows'), '两行网格声明被删或改').toBe('auto auto')
        expect(declaredOrEmpty(root, 'grid-template-columns'), '两列网格声明被删或改').toBe('1fr auto')
        expect(declaredOrEmpty(root, 'box-sizing'), '定高需 border-box 才不会被边框撑开').toBe('border-box')
      }
      cleanup()
    }
    // 五档高度逐字相同（不是「都非空」这种恒真比较）。
    expect(new Set(heights).size, `各实例数下的高度不一致：${heights.join(' / ')}`).toBe(1)
  })
})

describe('strip-cover · 四档着色（需求 5.2 / 5.7）', () => {
  it('G2 四档状态点的宿主状态位分别取 status-tier 的四个档，且四值互异', () => {
    const seen: { readonly state: string; readonly dot: string }[] = []
    for (const item of DOT_CASES) {
      renderStrip({
        quotaOf: () =>
          item.windows.length === 0
            ? { status: item.status, reason: t(KEY.panelError), fetchedAt: 0 }
            : { status: item.status, fetchedAt: Date.UTC(2026, 10, 16, 4, 41), windows: item.windows },
      })
      const dot = dotOf()
      expect(dot.getAttribute('data-dot-state'), `${item.name} 档的包内档位`).toBe(item.dotState)
      // 渲染色载体是宿主 `StateDot`：档位经 status-tier 的唯一映射落到 `data-state`。
      const host = dot.querySelector('[data-state]')
      expect(host, `${item.name} 档缺少宿主状态点`).not.toBeNull()
      expect(host?.getAttribute('data-state'), `${item.name} 档的宿主状态位`).toBe(
        DOT_STATE_OF_TIER[TIER_OF_READOUT[item.dotState]],
      )
      seen.push({ state: host?.getAttribute('data-state') ?? '', dot: item.dotState })
      cleanup()
    }
    expect(new Set(seen.map((item) => item.state)).size, `宿主状态位必须四档互异：${JSON.stringify(seen)}`).toBe(4)
  })

  it('G3 低额与耗尽只染那一个数值：容器与其余窗口的计算颜色不变', () => {
    const warn = tokenOf('--dcp-warn')
    const danger = tokenOf('--dcp-danger')
    const text = tokenOf('--dcp-text')
    renderStrip({
      quotaOf: () =>
        okReading({
          windows: [
            { dimension: 'rolling', remainingPercent: 15 },
            { dimension: 'weekly', remainingPercent: 0 },
            { dimension: 'monthly', remainingPercent: 33 },
          ],
        }),
    })
    const strip = stripOf()
    expect(declaredOrEmpty(valueOfWindow('rolling'), 'color'), 'rolling 应取暖色').toBe(warn)
    expect(declaredOrEmpty(valueOfWindow('weekly'), 'color'), 'weekly 应取危险色').toBe(danger)
    expect(declaredOrEmpty(valueOfWindow('monthly'), 'color'), 'monthly 应保持正文色').toBe(text)
    expect(tintedBy(strip, '--dcp-warn'), '暖色的落点只能是 rolling 的那个数值').toEqual([valueOfWindow('rolling')])
    expect(tintedBy(strip, '--dcp-danger'), '危险色的落点只能是 weekly 的那个数值').toEqual([valueOfWindow('weekly')])
  })
})

describe('strip-cover · 轮播指示（需求 5.3）', () => {
  it('G4 多实例：点列数等于实例数，当前点取正文色、其余取灰；单实例时不出点列与竖条', () => {
    const instances = Array.from({ length: 3 }, (_, index) =>
      makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
    )
    renderStrip({ instances })
    const strip = stripOf()
    const dots = [...document.querySelectorAll('[data-pager-index]')]
    expect(dots, '三实例应有三个点').toHaveLength(instances.length)
    const on = dots.filter((node) => node.getAttribute('data-pager-on') === 'true')
    expect(on, '当前点只能有一个').toHaveLength(1)
    expect(declaredOrEmpty(on[0], 'background'), '当前点取正文色').toBe(tokenOf('--dcp-text'))
    for (const off of dots.filter((node) => node.getAttribute('data-pager-on') === 'false')) {
      expect(declaredOrEmpty(off, 'background'), '非当前点取无数据档灰').toBe(tokenOf('--dcp-idle'))
    }
    const ring = strip.querySelector('[data-strip-ring]')
    expect(ring, '多实例应有左缘竖条').not.toBeNull()
    expect(declaredOrEmpty(ring as HTMLElement, 'width')).toBe('2px')
    expect(declaredOrEmpty(ring as HTMLElement, 'background')).toBe(tokenOf('--dcp-text'))
    cleanup()

    // 轮播推进一格后当前点必须跟着换位：只断初始态等于没断言（初始位恰好就是第一位，`position === 0` 的变异也全绿）。
    vi.useFakeTimers()
    renderStrip({ instances, carouselMs: 1000 })
    expect(stripOf().getAttribute('data-instance-id'), '起始位').toBe('inst-0')
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(stripOf().getAttribute('data-instance-id'), '轮播没有推进').toBe('inst-1')
    const after = [...document.querySelectorAll('[data-pager-index]')]
    expect(
      after.map((node) => node.getAttribute('data-pager-on')),
      '当前点没跟着换位',
    ).toEqual(['false', 'true', 'false'])
    expect(declaredOrEmpty(after[1], 'background'), '换位后的当前点应取正文色').toBe(tokenOf('--dcp-text'))
    expect(declaredOrEmpty(after[0], 'background'), '换位后的旧点应转灰').toBe(tokenOf('--dcp-idle'))
    cleanup()
    vi.useRealTimers()

    renderStrip()
    expect(document.querySelector('[data-strip-pager]'), '单实例不出点列').toBeNull()
    expect(document.querySelector('[data-strip-ring]'), '单实例不出竖条').toBeNull()
  })
})

describe('strip-cover · 空态（需求 5.6）', () => {
  it('G5 0 个实例：空态文案可见，虚线框 / 透明底 / 无阴影取自计算样式', () => {
    renderStrip({ instances: [], onOpenSettings: () => undefined })
    expect(document.querySelector('[data-strip="quota"]'), '空态不应还挂着额度条').toBeNull()
    const empty = document.querySelector('[data-strip="empty"]')
    expect(empty, '空态节点缺失').not.toBeNull()
    const root = empty as HTMLElement
    expect(root.textContent).toContain(t(KEY.instanceEmpty))
    expect(root.textContent).toContain(t(KEY.instanceToSettings))
    expect(declaredOrEmpty(root, 'border-style'), '空态是虚线框').toBe('dashed')
    expect(declaredOrEmpty(root, 'box-shadow'), '空态无阴影').toBe('none')
    expect(declaredOrEmpty(root, 'background'), '空态底必须全透明（none = 无背景填充）').toBe('none')
    expect(declaredOrEmpty(root, 'height'), '空态与常态同高').toBe(tokenOf('--dcp-card-h'))
    expect(root.querySelectorAll('[data-dot-state]')).toHaveLength(0)
    expect(root.querySelectorAll('[data-window]')).toHaveLength(0)
    expect(root.textContent).not.toContain('0%')
  })
})
