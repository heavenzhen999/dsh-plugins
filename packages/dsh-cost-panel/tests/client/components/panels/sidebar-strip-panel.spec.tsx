/**
 * 额度条挂到既有余额卡位：三条可机械复核的事实——同一槽位（id 不变、被挂载组件换位）、注入新状态后根节点仍是同一个 DOM 节点、轮播切换后容器也是同一个；另承接 `document.hidden` 暂停轮播与视觉隐藏文本进可访问名。
 *
 * @module dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel
 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { InstanceStateView } from '../../../../src/shared/protocol.ts'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import { KEY, NS, zh, en } from '../../../../src/client/i18n/index.ts'
import { EMPTY_STATE, type CostPanelState, type CostPanelStore } from '../../../../src/client/behaviors/store.ts'
import { CAROUSEL_MS } from '../../../../src/client/components/panels/view.ts'
import {
  registerSidebarPanel,
  SIDEBAR_PANEL_ID,
  SIDEBAR_PANEL_ORDER,
} from '../../../../src/client/components/panels/register.ts'
import {
  SidebarStripPanel,
  type SidebarStripPanelProps,
} from '../../../../src/client/components/panels/sidebar-strip-panel.tsx'
import type { StripQuotaReading } from '../../../../src/client/components/panels/instance-strip-card.tsx'
import css from '../../../../src/client/components/panels/instance-strip-card.module.css'
import { accessibleNameOf } from '../../../stubs/strip-env.ts'
import { DICT, makeInstance, okReading, t, translate } from '../../../stubs/strip-fixtures.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
/** 额度条样式表源码（尺寸约束的间接证据面；jsdom 拿不到 CSS Module 的级联结果）。 */
const STRIP_CSS_SOURCE = readFileSync(
  resolve(HERE, '../../../../src/client/components/panels/instance-strip-card.module.css'),
  'utf8',
)

/** 取样式表里一条规则的块文本，返回前**剔掉注释**——注释会复述声明，留着会让「声明被删」的断言在注释文本上恒真。 */
function cssRuleOf(selector: string): string {
  const at = STRIP_CSS_SOURCE.indexOf(`${selector} {`)
  if (at < 0) throw new Error(`额度条样式表缺少规则：${selector}`)
  const block = STRIP_CSS_SOURCE.slice(at, STRIP_CSS_SOURCE.indexOf('}', at) + 1)
  return block.replace(/\/\*[\s\S]*?\*\//g, '')
}

function reading(rolling = 80): StripQuotaReading {
  return okReading({
    windows: [
      { dimension: 'rolling', remainingPercent: rolling },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ],
  })
}

/** 假 store：`providerCandidates` 缺省按实例的 `sourceProviderId` 反推（= provider 都还在），否则损坏态判据会让每条实例都派生 broken。 */
function fakeStore(instances: readonly InstanceStateView[]): {
  store: CostPanelStore
  setInstances(next: readonly InstanceStateView[]): void
} {
  const candidates = [...new Set(instances.map((instance) => instance.sourceProviderId))].map((providerId) => ({
    providerId,
    label: providerId,
  }))
  let state: CostPanelState = { ...EMPTY_STATE, status: 'ready', instances, providerCandidates: candidates }
  const listeners = new Set<() => void>()
  const store: CostPanelStore = {
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getState: () => state,
    getVersion: () => 0,
    refreshNow: async () => {},
    refreshProvider: async () => {},
    reload: async () => {},
    dropInstance: () => {},
    start: () => {},
    stop: () => {},
  }
  return {
    store,
    setInstances(next) {
      state = { ...state, instances: next }
      for (const listener of [...listeners]) listener()
    },
  }
}

function renderPanel(
  holder: { store: CostPanelStore },
  props: Partial<SidebarStripPanelProps> = {},
): ReturnType<typeof render> {
  const base = { wide: true, t, getStore: () => holder.store } as const
  return render(<SidebarStripPanel {...base} {...props} />)
}

function stripOf(): HTMLElement {
  const node = document.querySelector('[data-strip="quota"]')
  if (node === null) throw new Error('槽位里没有额度条（data-strip="quota" 缺失）')
  return node as HTMLElement
}

function nameOf(): string | null | undefined {
  return document.querySelector('[data-strip-name]')?.textContent
}

/** jsdom 的 `document.hidden` 是原型 getter：用实例自有属性遮蔽，便于切换。 */
let hidden = false

beforeEach(() => {
  hidden = false
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function setHidden(value: boolean): void {
  hidden = value
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

describe('sidebar-strip-panel · 同一槽位（需求 5.3 挂载点）', () => {
  it('S1 注册形态逐字不变：槽名/id/order/组件的挂载面与新组件', () => {
    const injectCalls: string[] = []
    const registrations: { options: Record<string, unknown>; component: unknown }[] = []
    const ctx = {
      slots: {
        inject(slot: string, callback: () => unknown) {
          injectCalls.push(slot)
          callback()
          return () => {}
        },
        register(options: Record<string, unknown>, component: unknown) {
          registrations.push({ options, component })
          return () => {}
        },
      },
      locale: { bind: () => (key: string) => key },
    } as unknown as ClientContext
    const holder = fakeStore([])
    registerSidebarPanel(ctx, { getStore: () => holder.store })

    expect(injectCalls).toEqual(['sidebar.footer.action'])
    expect(registrations).toHaveLength(1)
    expect(registrations[0].options.name).toBe('sidebar.footer.action')
    expect(registrations[0].options.id).toBe(SIDEBAR_PANEL_ID)
    expect(registrations[0].options.id).toBe('cost-panel-balance')
    expect(registrations[0].options.order).toBe(SIDEBAR_PANEL_ORDER)
    expect(registrations[0].options.locale).toBe(NS)
    expect(typeof registrations[0].options.label).toBe('function')
    expect(registrations[0].component).toBe(SidebarStripPanel)
  })

  it('S1b 槽位 props → 渲染出单行额度条（不是空占位、不是旧卡）', () => {
    const holder = fakeStore([makeInstance()])
    renderPanel(holder, { quotaOf: () => reading() })
    const strip = stripOf()
    expect(strip.tagName).toBe('BUTTON')
    expect(strip.getAttribute('data-instance-id')).toBe('inst-a')
    expect(nameOf()).toBe('OpenCode Go')
    expect(document.querySelector('[data-strip-ring]')).toBeNull()
    expect(document.querySelector('[data-strip-pager]')).toBeNull()
  })

  it('S1c 空实例：槽位里出空态而不是什么都不渲染', () => {
    const holder = fakeStore([])
    renderPanel(holder)
    expect(document.querySelector('[data-strip="quota"]')).toBeNull()
    expect(document.querySelector('[data-strip="empty"]')).not.toBeNull()
  })

  it('S1d 折叠态（wide=false）：不渲染额度条，也不残留任何节点', () => {
    const holder = fakeStore([makeInstance()])
    const { container } = renderPanel(holder, { wide: false })
    expect(document.querySelector('[data-strip="quota"]')).toBeNull()
    expect(document.querySelector('[data-strip="empty"]')).toBeNull()
    expect(container.innerHTML).toBe('')
  })

  it('S1e quotaOf 未接线（9.1 之前的生产形态）：按无数据态渲染，绝不写 0', () => {
    const holder = fakeStore([makeInstance()])
    renderPanel(holder)
    const strip = stripOf()
    expect(strip.querySelector('[data-dot-state]')?.getAttribute('data-dot-state')).toBe('idle')
    expect(strip.querySelector('[data-strip-read]')?.getAttribute('data-strip-read')).toBe('reason')
    expect(strip.querySelector('[data-window]'), '无读数时不得凭空造出窗口数值').toBeNull()
    expect(strip.textContent).toContain(translate(DICT, KEY.panelUnavailable))
    expect(strip.textContent).not.toContain('0%')
  })

  it('S1f 注入面 = getStore + 可选 quotaOf / openSettings（8.2 接上设置导航口）', () => {
    const faceOf = (deps: Parameters<typeof registerSidebarPanel>[1]): Record<string, unknown> => {
      const registrations: { options: Record<string, unknown> }[] = []
      const ctx = {
        slots: {
          inject(_slot: string, callback: () => unknown) {
            callback()
            return () => {}
          },
          register(options: Record<string, unknown>) {
            registrations.push({ options })
            return () => {}
          },
        },
        locale: { bind: () => (key: string) => key },
      } as unknown as ClientContext
      registerSidebarPanel(ctx, deps)
      return (registrations[0].options.inject as () => Record<string, unknown>)()
    }
    const holder = fakeStore([])
    expect(
      Object.keys(faceOf({ getStore: () => holder.store, openSettings: (): void => {} })).sort(),
      '接线后注入面应含设置导航口',
    ).toEqual(['getStore', 'openSettings'])
    expect(Object.keys(faceOf({ getStore: () => holder.store }))).toEqual(['getStore'])
  })
})

describe('sidebar-strip-panel · 槽位宽度约束（跟随槽位）', () => {
  it('W1 `.quota` 宽度声明 100%（跟随槽位），不再写死像素、不再需要 max-width 护栏', () => {
    const rule = cssRuleOf('.quota').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(rule, '宽度必须跟随槽位（声明 100%）').toContain('width: 100%')
    expect(rule, '不得再写死像素宽（宽度跟随槽位）').not.toMatch(/width:\s*\d+px/)
    expect(rule, '定宽退场后不再需要 max-width 护栏').not.toContain('max-width')
    expect(rule, '缺少 box-sizing: border-box：100% + 边框会溢出槽位 2px').toContain('box-sizing: border-box')
    expect(rule).toContain('height: var(--dcp-card-h)')
  })
})

describe('sidebar-strip-panel · 不重建整条（需求 5.4）', () => {
  it('S2 注入新状态：读数变新，但额度条是同一个 DOM 节点', () => {
    const holder = fakeStore([makeInstance({ label: '实例甲' })])
    renderPanel(holder, { quotaOf: () => reading(80) })
    const before = stripOf()
    expect(before.querySelector('[data-window="rolling"] b')?.textContent).toBe('80%')

    act(() => {
      holder.setInstances([makeInstance({ label: '实例乙' })])
    })

    const after = stripOf()
    expect(nameOf(), '读数/实例名应已更新').toBe('实例乙')
    expect(document.contains(before), '旧节点被卸载了（整条被重建）').toBe(true)
    expect(before.isSameNode(after), '重建出了新节点（同一位置换了 DOM）').toBe(true)
    expect(before).toBe(after)
  })

  it('S2b 读数刷新（实例集合引用不变、只有读数变）：节点同样不变', () => {
    const instances = [makeInstance()]
    let value = 80
    const holder = fakeStore(instances)
    const { rerender } = renderPanel(holder, { quotaOf: () => reading(value) })
    const before = stripOf()
    value = 12
    rerender(<SidebarStripPanel wide t={t} getStore={() => holder.store} quotaOf={() => reading(value)} />)
    expect(stripOf().querySelector('[data-window="rolling"] b')?.textContent).toBe('12%')
    expect(before.isSameNode(stripOf())).toBe(true)
  })

  it('S2c 注入新状态（store 侧）后结论真的换档：文本从 A 变 B，节点仍是同一个', () => {
    const instances = [makeInstance({ id: 'inst-a', label: '实例甲' })]
    const holder = fakeStore(instances)
    const byId: Record<string, number> = { 'inst-a': 80, 'inst-b': 12 }
    renderPanel(holder, { quotaOf: (instanceId) => reading(byId[instanceId] ?? 80) })

    const before = stripOf()
    expect(before.querySelector('[data-window="rolling"] b')?.textContent, '起始读数').toBe('80%')
    expect(before.querySelector('[data-dot-state]')?.getAttribute('data-dot-state'), '起始档位').toBe('ok')

    act(() => {
      holder.setInstances([makeInstance({ id: 'inst-b', label: '实例乙' })])
    })

    const after = stripOf()
    expect(after.querySelector('[data-window="rolling"] b')?.textContent, '注入新状态后 rolling 读数没变').toBe('12%')
    expect(after.querySelector('[data-dot-state]')?.getAttribute('data-dot-state'), '注入新状态后档位没换').toBe('warn')
    expect(after.querySelector('[data-strip-name]')?.textContent).toBe('实例乙')
    expect(before.isSameNode(after), '换档时整条被重建了').toBe(true)
    expect(document.contains(before), '旧节点被卸载了').toBe(true)
  })

  it('S3 轮播推进：内容换位，但容器节点不变', () => {
    vi.useFakeTimers()
    const instances = Array.from({ length: 3 }, (_, index) =>
      makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
    )
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    const before = stripOf()
    expect(nameOf()).toBe('实例 0')

    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS)
    })

    expect(nameOf(), '轮播应换到第二个实例').toBe('实例 1')
    expect(stripOf().getAttribute('data-instance-id')).toBe('inst-1')
    expect(document.contains(before)).toBe(true)
    expect(before.isSameNode(stripOf())).toBe(true)
  })

  it('S3b 轮播一圈回到原位：全程只有一个节点、从不重建', () => {
    vi.useFakeTimers()
    const instances = Array.from({ length: 3 }, (_, index) => makeInstance({ id: `inst-${index}` }))
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    const before = stripOf()
    const seen: string[] = []
    for (let tick = 0; tick < 3; tick += 1) {
      act(() => {
        vi.advanceTimersByTime(CAROUSEL_MS)
      })
      seen.push(stripOf().getAttribute('data-instance-id') ?? '')
      expect(before.isSameNode(stripOf()), `第 ${tick + 1} 次推进后节点被重建`).toBe(true)
    }
    expect(seen).toEqual(['inst-1', 'inst-2', 'inst-0'])
  })
})

describe('sidebar-strip-panel · 隐藏时暂停轮播（承接既有余额卡行为）', () => {
  it('H1 文档隐藏 → 不再推进；恢复可见 → 重新开始推进', () => {
    vi.useFakeTimers()
    const instances = Array.from({ length: 3 }, (_, index) =>
      makeInstance({ id: `inst-${index}`, label: `实例 ${index}` }),
    )
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    expect(nameOf()).toBe('实例 0')

    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS)
    })
    expect(nameOf()).toBe('实例 1')

    // 隐藏：即使把时间推得很远也不得换位（隐藏时轮播停摆）。
    setHidden(true)
    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS * 10)
    })
    expect(nameOf(), '文档隐藏时仍在轮播').toBe('实例 1')

    setHidden(false)
    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS)
    })
    expect(nameOf(), '恢复可见后没有重新计时').toBe('实例 2')
  })

  it('H2 隐藏期间不改变内容：节点与文本都停住（不是重建出一个新位）', () => {
    vi.useFakeTimers()
    const instances = Array.from({ length: 3 }, (_, index) => makeInstance({ id: `inst-${index}` }))
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    const before = stripOf()
    const idBefore = before.getAttribute('data-instance-id')
    setHidden(true)
    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS * 5)
    })
    expect(stripOf().getAttribute('data-instance-id')).toBe(idBefore)
    expect(before.isSameNode(stripOf())).toBe(true)
  })

  it('H3 单实例无轮播：隐藏与恢复都不影响渲染面', () => {
    vi.useFakeTimers()
    const holder = fakeStore([makeInstance()])
    renderPanel(holder, { quotaOf: () => reading() })
    setHidden(true)
    setHidden(false)
    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS * 3)
    })
    expect(stripOf().getAttribute('data-instance-id')).toBe('inst-a')
  })
})

describe('sidebar-strip-panel · 点列可访问名（承接 7.1 遗留）', () => {
  it('A1 多实例：可访问名里带「第 n / 总 m」，且它就在按钮内（进按钮名）', () => {
    const instances = Array.from({ length: 3 }, (_, index) => makeInstance({ id: `inst-${index}` }))
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    const strip = stripOf()
    const label = strip.querySelector('[data-strip-pager-label]')
    expect(label, '缺可访问名节点：辅助技术读不到当前位').not.toBeNull()
    expect(label?.textContent).toBe(translate(DICT, KEY.instancePager, { index: 1, total: 3 }))
    expect(label?.textContent).toBe('第 1 / 3 个实例')
    const pager = strip.querySelector('[data-strip-pager]')
    expect(pager?.getAttribute('aria-hidden')).toBe('true')

    // 判别力：上面几条只断「节点存在 + 文本等于译文」，给该 span 加 `aria-hidden`（AT 实际读不到）它们全绿。判据必须落在**按钮的可访问名**上，且要钉住「位置信息是追加的、没顶掉原有读数」。
    const name = accessibleNameOf(strip)
    expect(name, '位置信息没有进入按钮的可访问名').toContain(translate(DICT, KEY.instancePager, { index: 1, total: 3 }))
    expect(name).toContain('OpenCode Go')
    for (const percent of ['80%', '57%', '33%']) {
      expect(name, `可访问名丢掉了读数 ${percent}`).toContain(percent)
    }
    expect(name.indexOf('第 1 / 3 个实例')).toBeGreaterThan(name.indexOf('33%'))
  })

  it('A2 轮播换位后可访问名跟着变，且仍是同一个节点', () => {
    vi.useFakeTimers()
    const instances = Array.from({ length: 3 }, (_, index) => makeInstance({ id: `inst-${index}` }))
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    const labelBefore = document.querySelector('[data-strip-pager-label]')
    act(() => {
      vi.advanceTimersByTime(CAROUSEL_MS)
    })
    const labelAfter = document.querySelector('[data-strip-pager-label]')
    expect(labelAfter?.textContent).toBe(translate(DICT, KEY.instancePager, { index: 2, total: 3 }))
    expect(labelBefore?.isSameNode(labelAfter)).toBe(true)
  })

  it('A3 单实例：没有「第几位」可言，不出可访问名节点', () => {
    const holder = fakeStore([makeInstance()])
    renderPanel(holder, { quotaOf: () => reading() })
    expect(document.querySelector('[data-strip-pager-label]')).toBeNull()
  })

  it('A4 可访问名文案是视觉隐藏的（不占布局，条高恒为 48）', () => {
    const instances = Array.from({ length: 3 }, (_, index) => makeInstance({ id: `inst-${index}` }))
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })
    const label = document.querySelector('[data-strip-pager-label]') as HTMLElement
    // 类名落点必须存在（样式表里是绝对定位 1×1 + clip-path 的视觉隐藏块）。
    expect(label.className).toBe(css.pagerLabel)
    // 段落不得把内容挤到次行：它是绝对定位的，不参与网格。
    expect(label.parentElement?.getAttribute('data-strip')).toBe('quota')
  })

  it('A5 中英双向都有这条键，且占位符集合一致（en 是真翻译）', () => {
    expect(zh[KEY.instancePager]).toBe('第 {index} / {total} 个实例')
    expect(en[KEY.instancePager]).toBe('Instance {index} of {total}')
    expect(zh[KEY.instancePager]).not.toBe(en[KEY.instancePager])
    expect(en[KEY.instancePager]).not.toMatch(/[\u4e00-\u9fff]/)
    const placeholders = (text: string): string[] => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
    expect(placeholders(en[KEY.instancePager])).toEqual(placeholders(zh[KEY.instancePager]))
  })
})

/**
 * 旧单卡与 provider 浮层留在文档里的节点标记（8.2 之前那一套 DOM 身份，共 16 个）。
 *
 * 「不再渲染」在这一票里是**结构断言**（命中 0 个），不是「隐藏」：隐藏与卸载在
 * `querySelectorAll` 上的差别正是本判据要区分的东西。取值逐个抄自被删除的三个文件的
 * `HEAD` 版（`git show HEAD:.../balance-footer-card.tsx` 等，`grep -oE 'data-testid="[^"]+"'`）：
 * 旧卡外壳 5 个（`cost-panel-balance`、`-count`、`carousel`、`slide-in`、`slide-out`）、
 * 单卡行 9 个（`base-card`、`card-content`、`card-corner`、`card-header`、`progress`、
 * `refresh`、`state-icon`、`value-row`、`window-row`）、浮层 2 个（`balance-list`、`balance-overlay`）。
 * 现役额度条与详情弹层一个 `data-testid` 都不用（走 `data-strip` / `data-dialog-*`），故不会误伤。

/**
 * 详情弹层的**宿主弹窗节点**（`role="dialog"` + `aria-modal="true"`；未渲染即抛）。
 *
 * 任务 2.3 起详情由宿主 `Modal` 承载，故这里按宿主弹窗的可观察面取节点；包内自绘的
 * 遮罩 / sheet 标记（`data-instance-dialog`）已随自绘实现退场，不再作为取节点的依据。
 */
function dialogModalOf(): HTMLElement {
  const node = document.querySelector('[role="dialog"][aria-modal="true"]')
  if (node === null) throw new Error('详情弹层没有渲染（宿主弹窗节点缺失）')
  return node as HTMLElement
}

/** 宿主弹窗的遮罩层：portal 根里与 dialog 同级、`aria-hidden` 的那一个（点它 = 点遮罩）。 */
function dialogMaskOf(): HTMLElement {
  const dialog = dialogModalOf()
  const mask = [...(dialog.parentElement?.children ?? [])].find(
    (node) => node !== dialog && node.getAttribute('aria-hidden') === 'true',
  )
  if (mask === undefined) throw new Error('详情弹层缺遮罩层（与 dialog 同级的 aria-hidden 节点）')
  return mask as HTMLElement
}

/** 派发一次 `Esc`（宿主 `Modal` 在 document 上监听 keydown，与真实宿主一致）。 */
function pressEscape(): void {
  act(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })
}

describe('sidebar-strip-panel · 详情是唯一入口（需求 5.5 / 8.2）', () => {
  it('D1 点额度条打开详情：弹层出现，且逐条列出全部实例（按配置顺序）', () => {
    const instances = [makeInstance({ id: 'inst-a', label: '实例甲' }), makeInstance({ id: 'inst-b', label: '实例乙' })]
    const holder = fakeStore(instances)
    renderPanel(holder, { quotaOf: () => reading() })

    fireEvent.click(stripOf())

    const modal = dialogModalOf()
    expect(modal.isConnected, '弹层节点没进文档').toBe(true)
    // 需求 6.1 的可观察事实：一次给出**全部**实例，顺序 = 配置顺序（不是只给点中的那一条）。
    const items = [...document.querySelectorAll('[data-dialog-item]')]
    expect(items.map((item) => item.getAttribute('data-dialog-item'))).toEqual(['inst-a', 'inst-b'])
    expect(items[0].textContent).toContain('实例甲')
    expect(items[1].textContent).toContain('实例乙')
  })

  it('D2 关闭后弹层消失、额度条仍在，且实例配置零改动（无任何写请求）', () => {
    const fetchSpy = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchSpy)
    const holder = fakeStore([makeInstance({ id: 'inst-a', label: '实例甲' })])
    const refreshNow = vi.fn(async () => {})
    const store = { ...holder.store, refreshNow }
    renderPanel({ store }, { quotaOf: () => reading() })

    fireEvent.click(stripOf())
    expect(dialogModalOf()).toBeTruthy()
    pressEscape()

    expect(document.querySelector('[role="dialog"][aria-modal="true"]'), '关闭后弹层仍在文档里').toBeNull()
    expect(stripOf().isConnected, '关闭后额度条被一并卸载了').toBe(true)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(refreshNow).not.toHaveBeenCalled()
    expect(store.getState().instances).toEqual(holder.store.getState().instances)
    vi.unstubAllGlobals()
  })

  it('D3 遮罩点击关闭、弹层内部点击不关闭（既有约束照搬）', () => {
    const holder = fakeStore([makeInstance()])
    renderPanel(holder, { quotaOf: () => reading() })
    fireEvent.click(stripOf())

    // 弹层主体 = 宿主弹窗的卡片（dialog 节点本身）；点它内部不关。
    fireEvent.click(dialogModalOf())
    expect(document.querySelector('[role="dialog"][aria-modal="true"]'), '点弹层内部被误关').not.toBeNull()

    fireEvent.click(dialogMaskOf())
    expect(document.querySelector('[role="dialog"][aria-modal="true"]'), '点遮罩没有关闭').toBeNull()
  })

  it('D4 层级：两处弹窗的层级交给宿主 `Modal`，本包样式表不再自造遮罩层', () => {
    // 任务 2.3：自绘遮罩退场，层叠顺序由宿主弹窗根（`--dsh-frame-*` 口径的固定层）决定。
    // 本包再声明一份 z-index 就会与宿主抢层，故两处弹窗样式表都必须没有 `.overlay` 与 `z-index`。
    for (const file of [
      'components/panels/instance-dialog.module.css',
      'components/settings/add-provider-dialog.module.css',
    ]) {
      const source = readFileSync(resolve(HERE, '../../../../src/client', file), 'utf8')
      expect(source, `${file} 仍自造遮罩层`).not.toContain('.overlay {')
      expect(source, `${file} 仍声明 z-index`).not.toMatch(/z-index:/)
    }
    // 宿主弹窗根在文档里（portal 根是 body 的直接子节点），弹层不在任何配置条目子树内。
    renderPanel(fakeStore([makeInstance()]), { quotaOf: () => reading() })
    fireEvent.click(stripOf())
    expect(dialogModalOf().parentElement?.parentElement).toBe(document.body)
  })

  it('D5 详情脚「打开设置」走同一条导航口（不改任何实例配置）', () => {
    const openSettings = vi.fn()
    const holder = fakeStore([makeInstance()])
    renderPanel(holder, { quotaOf: () => reading(), openSettings })
    fireEvent.click(stripOf())

    const button = document.querySelector('[data-dialog-action="settings"]')
    if (button === null) throw new Error('详情脚没有「打开设置」按钮')
    expect(button.hasAttribute('disabled'), '接线后该钮不应是关态').toBe(false)
    fireEvent.click(button)
    expect(openSettings).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="dialog"][aria-modal="true"]'), '导航不应顺手关掉弹层').not.toBeNull()
  })

  it('D9 详情脚「刷新余额」只调 refreshNow 一次，且不写任何实例配置', async () => {
    const fetchSpy = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchSpy)
    const holder = fakeStore([makeInstance({ id: 'inst-a', label: '实例甲' })])
    const before = holder.store.getState().instances
    const refreshNow = vi.fn(async () => {})
    const refreshProvider = vi.fn(async () => {})
    const reload = vi.fn(async () => {})
    renderPanel({ store: { ...holder.store, refreshNow, refreshProvider, reload } }, { quotaOf: () => reading() })
    fireEvent.click(stripOf())

    const button = document.querySelector('[data-dialog-action="refresh"]')
    if (button === null) throw new Error('详情脚没有「刷新余额」按钮')
    expect(button.hasAttribute('disabled'), '接线后该钮不应是关态').toBe(false)

    await act(async () => {
      fireEvent.click(button)
    })

    expect(refreshNow).toHaveBeenCalledTimes(1)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(refreshProvider).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
    expect(holder.store.getState().instances, '刷新顺手改了实例快照').toBe(before)
    vi.unstubAllGlobals()
  })

  it('D11 打开期间更新走跨层路径：store 写入与宿主换读数都反映到弹层，且节点不重建', () => {
    // 实例集合来自 store 快照（跨层），读数来自宿主下发的 `quotaOf`，两条通道各改一次。
    let rolling = 80
    const holder = fakeStore([makeInstance({ id: 'inst-a', label: '实例甲' })])
    const { rerender } = renderPanel(holder, { quotaOf: () => reading(rolling) })

    fireEvent.click(stripOf())
    const itemBefore = document.querySelector('[data-dialog-item="inst-a"]')
    const valueBefore = document.querySelector('[data-dialog-item="inst-a"] [data-window="rolling"] b')
    if (itemBefore === null || valueBefore === null) throw new Error('详情段没有渲染（打开失败）')
    expect(document.querySelector('[data-dialog-item="inst-a"] [data-dialog-name]')?.textContent).toBe('实例甲')
    expect(valueBefore.textContent).toBe('80%')

    act(() => {
      holder.setInstances([
        makeInstance({
          id: 'inst-a',
          label: '实例乙',
          thresholds: { rollingMinAvailablePercent: 45, weeklyMinAvailablePercent: 35, monthlyMinAvailablePercent: 25 },
        }),
      ])
    })
    expect(
      document.querySelector('[data-dialog-item="inst-a"] [data-dialog-name]')?.textContent,
      '打开期间 store 写入没有反映到弹层',
    ).toBe('实例乙')
    const limitAfter = document.querySelector('[data-dialog-item="inst-a"] [data-dialog-limit]')?.textContent ?? ''
    expect(limitAfter, '打开期间阈值没有随 store 写入刷新').toContain('45%')
    expect(limitAfter).not.toContain('20%')
    expect(
      itemBefore.isSameNode(document.querySelector('[data-dialog-item="inst-a"]')),
      '打开期间 store 写入把整段重建了',
    ).toBe(true)

    // ② 宿主换读数（同一投影换值）→ 数值与档位都变，数值节点仍是同一个。
    rolling = 12
    rerender(<SidebarStripPanel wide t={t} getStore={() => holder.store} quotaOf={() => reading(rolling)} />)
    const valueAfter = document.querySelector<HTMLElement>('[data-dialog-item="inst-a"] [data-window="rolling"] b')
    if (valueAfter === null) throw new Error('读数节点消失了')
    expect(valueAfter.textContent, '打开期间读数换值没有反映到弹层').toBe('12%')
    expect(valueBefore.isSameNode(valueAfter), '读数更新时数值节点被重建了').toBe(true)
    expect(valueAfter.className).toBe(`${css.quotaValue} ${css.hot}`)
  })
})

describe('sidebar-strip-panel · 空态「前往设置」可点（需求 5.6，7.2 起未接线的退化）', () => {
  it('D6 空态点击真的调起设置面（打开信号发生），且不是静态态', () => {
    const openSettings = vi.fn()
    const holder = fakeStore([])
    renderPanel(holder, { openSettings })

    const empty = document.querySelector('[data-strip="empty"]')
    if (empty === null) throw new Error('空态没有渲染（data-strip="empty" 缺失）')
    expect(empty.getAttribute('data-static'), '空态仍是静态态（点了不动）').toBe('false')

    fireEvent.click(empty)
    expect(openSettings).toHaveBeenCalledTimes(1)
  })

  it('D7 未接 openSettings 时回落静态态（不抛错、也不假装可点）', () => {
    const holder = fakeStore([])
    renderPanel(holder)
    const empty = document.querySelector('[data-strip="empty"]')
    if (empty === null) throw new Error('空态没有渲染（data-strip="empty" 缺失）')
    expect(empty.getAttribute('data-static')).toBe('true')
  })

  it('D10 openSettings 缺席时点空态入口不抛错、无副作用（对应登记里的「点击无反应」）', () => {
    const fetchSpy = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetchSpy)
    const holder = fakeStore([])
    renderPanel(holder)
    const empty = document.querySelector('[data-strip="empty"]')
    if (empty === null) throw new Error('空态没有渲染（data-strip="empty" 缺失）')

    // 宿主没有设置导航服务时，入口不承接任何行为：不抛错、不开弹层、不发请求、不改快照。
    expect(() => fireEvent.click(empty)).not.toThrow()
    expect(empty.getAttribute('data-static'), '缺席时应回落静态态（点了不动）').toBe('true')
    expect(document.querySelector('[role="dialog"][aria-modal="true"]')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(holder.store.getState().instances).toEqual([])
    vi.unstubAllGlobals()
  })
})
