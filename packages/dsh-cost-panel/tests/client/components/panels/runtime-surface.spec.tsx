/**
 * 运行期界面收口（SC-13）：只钉屏上可观察的四件事——命中区下限、三档原因各自可见、状态点与按档着色的取值同档、不带「恢复默认」；不重抄额度条自身的结构判据。
 *
 * @module dsh-cost-panel/tests/client/components/panels/runtime-surface
 */
// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { InstanceQuotaView } from '../../../../src/shared/protocol.ts'
import type { StateDotState, TagTone } from '@deepseek-ai/dsh-client-ui-primitives'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  DOT_STATE_OF_TIER,
  TAG_TONE_OF_TIER,
  TIER_OF_READOUT,
  type StatusTier,
} from '../../../../src/client/behaviors/status-tier.ts'
import { stripReadingOf } from '../../../../src/client/behaviors/instance-quota.ts'
import {
  InstanceStripCard,
  type InstanceStripCardProps,
  type StripQuotaReading,
} from '../../../../src/client/components/panels/instance-strip-card.tsx'
import { InstanceDialog } from '../../../../src/client/components/panels/instance-dialog.tsx'
import { clearStripStyles, declaredOrEmpty, installStripStyles, tokenOf } from '../../../stubs/strip-env.ts'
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

function hitAreaOf(node: HTMLElement): { width: string; height: string } {
  return { width: declaredOrEmpty(node, 'width'), height: declaredOrEmpty(node, 'height') }
}

function dotStateOf(): string {
  const dot = stripOf().querySelector('[data-dot-state] [data-state]')
  if (dot === null) throw new Error('额度条没有宿主状态点（[data-dot-state] [data-state] 缺失）')
  return dot.getAttribute('data-state') ?? ''
}

function tintedTonesOf(): TagTone[] {
  return [...stripOf().querySelectorAll('b[data-tone]')].map((node) => node.getAttribute('data-tone') as TagTone)
}

/** 反查表：宿主状态位 → 渲染色档（从 status-tier 的唯一映射反推，不另立一份表）。 */
function tierOfDotState(state: string): StatusTier | undefined {
  return (Object.keys(DOT_STATE_OF_TIER) as StatusTier[]).find((tier) => DOT_STATE_OF_TIER[tier] === state)
}

function tierOfTagTone(tone: TagTone): StatusTier | undefined {
  return (Object.keys(TAG_TONE_OF_TIER) as StatusTier[]).find((tier) => TAG_TONE_OF_TIER[tier] === tone)
}

const REASON_CASES: readonly { readonly name: string; readonly view: InstanceQuotaView; readonly key: string }[] = [
  {
    name: '无可用读法（no-endpoint）',
    view: { status: 'error', reason: 'no-endpoint', fetchedAt: 0 },
    key: KEY.panelNoReadout,
  },
  {
    name: '凭据不可解析（no-credentials）',
    view: { status: 'no-credentials', fetchedAt: 0 },
    key: KEY.panelNoCredentials,
  },
  {
    name: '读取失败（error + timeout）',
    view: { status: 'error', reason: 'timeout', fetchedAt: 0 },
    key: KEY.panelError,
  },
]

beforeEach(() => {
  installStripStyles()
})

afterEach(() => {
  cleanup()
  clearStripStyles()
})

describe('runtime-surface · 命中区（需求 10.4）', () => {
  it('H1 侧栏条与空态按钮的命中区：宽跟随槽位、高取设计变量 48，且两轴都不小于 24', () => {
    // 前置：样式真的注入了，否则下面读到的空串只会变成「读不到」而不是「不达标」。
    expect(tokenOf('--dcp-rail-w')).toBe('264px')
    expect(tokenOf('--dcp-card-h')).toBe('48px')
    // 宽度下限由槽位最窄时的内容宽决定（`SIDEBAR_MIN` 264 − 左右内边距各 8），不再是设计稿的定宽 250：条本身声明 100%，宽度由槽位给。
    const slotMinWidth = Number.parseFloat(tokenOf('--dcp-rail-w')) - 16

    const check = (root: HTMLElement, label: string): void => {
      expect(root.tagName, `${label} 必须是承载点击的 button 节点`).toBe('BUTTON')
      const { width, height } = hitAreaOf(root)
      expect(width, `${label} 的宽度应跟随槽位（声明 100%）`).toBe('100%')
      expect(height, `${label} 的高度读数`).toBe(tokenOf('--dcp-card-h'))
      expect(slotMinWidth, `${label} 的槽位最小内容宽小于 24`).toBeGreaterThanOrEqual(24)
      expect(Number.parseFloat(height), `${label} 高度小于 24`).toBeGreaterThanOrEqual(24)
      for (const inner of root.querySelectorAll<HTMLElement>('button, [role="button"]')) {
        const innerSize = hitAreaOf(inner)
        expect(Number.parseFloat(innerSize.width), `${label} 内控件宽度小于 24`).toBeGreaterThanOrEqual(24)
        expect(Number.parseFloat(innerSize.height), `${label} 内控件高度小于 24`).toBeGreaterThanOrEqual(24)
      }
    }

    renderStrip()
    check(stripOf(), '侧栏条')
    cleanup()

    renderStrip({ instances: [], onOpenSettings: () => undefined })
    const empty = document.querySelector('[data-strip="empty"]')
    expect(empty, '空态节点缺失').not.toBeNull()
    check(empty as HTMLElement, '空态')
  })
})

describe('runtime-surface · 三档原因（需求 10.5）', () => {
  it('R1 三档各渲染自己的文案，互不相同、互不顶替（合并成一个标记即红）', () => {
    const seen: string[] = []
    for (const item of REASON_CASES) {
      renderStrip({ quotaOf: () => stripReadingOf(t, item.view) as StripQuotaReading })
      const reason = stripOf().querySelector('[data-strip-reason]')
      expect(reason, `${item.name}：次行没有原因位`).not.toBeNull()
      const text = reason?.textContent ?? ''
      // 本档文案逐字等于字典值（不是破折号兜底、不是别档文案）。
      expect(text, `${item.name}：原因文案不是本档`).toBe(zh[item.key as keyof typeof zh])
      // 另两档的文案不得同屏出现（合并成一个标记的最常见形态）。
      for (const other of REASON_CASES) {
        if (other.key === item.key) continue
        expect(text, `${item.name}：混入了 ${other.name} 的文案`).not.toBe(zh[other.key as keyof typeof zh])
      }
      seen.push(text)
      cleanup()
    }
    expect(new Set(seen).size, `三档原因文案有重复：${seen.join(' / ')}`).toBe(3)
  })
})

describe('runtime-surface · 状态点与取值同档（需求 10.6）', () => {
  it('T1 可用 / 低于阈值 / 已耗尽 / 无数据四档：状态位与着色值的色调落在同一档', () => {
    const cases: readonly {
      readonly name: string
      readonly reading: StripQuotaReading
      readonly dot: 'ok' | 'warn' | 'danger' | 'idle'
      readonly tones: readonly TagTone[]
    }[] = [
      { name: '可用', reading: okReading(), dot: 'ok', tones: [] },
      {
        name: '低于阈值',
        reading: okReading({
          windows: [
            { dimension: 'rolling', remainingPercent: 15 },
            { dimension: 'weekly', remainingPercent: 57 },
            { dimension: 'monthly', remainingPercent: 33 },
          ],
        }),
        dot: 'warn',
        tones: [TAG_TONE_OF_TIER[TIER_OF_READOUT.warn]],
      },
      {
        name: '已耗尽',
        reading: okReading({
          windows: [
            { dimension: 'rolling', remainingPercent: 0 },
            { dimension: 'weekly', remainingPercent: 41 },
            { dimension: 'monthly', remainingPercent: 22 },
          ],
        }),
        dot: 'danger',
        tones: [TAG_TONE_OF_TIER[TIER_OF_READOUT.danger]],
      },
      {
        name: '无数据',
        reading: { status: 'error', reason: t(KEY.panelError), fetchedAt: 0 },
        dot: 'idle',
        tones: [],
      },
    ]

    for (const item of cases) {
      renderStrip({ quotaOf: () => item.reading })
      // ① 状态点档位（包内钩子）与宿主状态位（真机契约）都换成同一档。
      expect(stripOf().querySelector('[data-dot-state]')?.getAttribute('data-dot-state'), `${item.name} 档位`).toBe(
        item.dot,
      )
      const expectedState: StateDotState = DOT_STATE_OF_TIER[TIER_OF_READOUT[item.dot]]
      expect(dotStateOf(), `${item.name} 的宿主状态位`).toBe(expectedState)
      expect(tintedTonesOf(), `${item.name} 的着色取值`).toEqual([...item.tones])
      const dotTier = tierOfDotState(dotStateOf())
      expect(dotTier, `${item.name} 的状态位不在四档内`).toBe(TIER_OF_READOUT[item.dot])
      for (const tone of tintedTonesOf()) {
        expect(tierOfTagTone(tone), `${item.name} 的着色值不在四档内`).toBe(dotTier)
      }
      cleanup()
    }
  })

  it('T2 多窗口混合（一格耗尽、一格低于阈值）：状态点取危险档，着色值只有危险与暖色两档', () => {
    renderStrip({
      quotaOf: () =>
        okReading({
          windows: [
            { dimension: 'rolling', remainingPercent: 0 },
            { dimension: 'weekly', remainingPercent: 5 },
            { dimension: 'monthly', remainingPercent: 33 },
          ],
        }),
    })
    expect(stripOf().querySelector('[data-dot-state]')?.getAttribute('data-dot-state')).toBe('danger')
    expect(dotStateOf()).toBe(DOT_STATE_OF_TIER[TIER_OF_READOUT.danger])
    expect(new Set(tintedTonesOf())).toEqual(
      new Set([TAG_TONE_OF_TIER[TIER_OF_READOUT.danger], TAG_TONE_OF_TIER[TIER_OF_READOUT.warn]]),
    )
    // 危险档必须压过暖色档：状态点不能停在暖色（那正是「取值红、点黄」的一类分叉）。
    expect(tierOfDotState(dotStateOf())).toBe('red')
  })
})

describe('runtime-surface · 不带复位（需求 10.3）', () => {
  it('N1 额度条上既没有「恢复默认」文案，也没有同名按钮', () => {
    renderStrip()
    const root = stripOf()
    expect(root.textContent, '运行期界面出现了「恢复默认」文案').not.toContain(zh[KEY.settingsResetDefault])
    for (const button of root.querySelectorAll('button')) {
      expect(button.textContent ?? '').not.toContain(zh[KEY.settingsResetDefault])
    }
  })

  it('N1b 实例详情弹层同样不带「恢复默认」：复位是配置字段的规则，不是运行期界面的', () => {
    render(<InstanceDialog instances={[makeInstance()]} quotaOf={() => okReading()} t={t} onClose={() => {}} />)
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog, '详情弹层未渲染').not.toBeNull()
    expect(dialog?.textContent, '运行期界面出现了「恢复默认」文案').not.toContain(zh[KEY.settingsResetDefault])
    for (const button of document.querySelectorAll('button')) {
      expect(button.textContent ?? '').not.toContain(zh[KEY.settingsResetDefault])
    }
  })
})
