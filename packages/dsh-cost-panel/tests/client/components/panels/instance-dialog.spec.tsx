/**
 * 实例详情弹层：五条判据都落在**可机械复核的 DOM 事实**上（逐字段取自传入投影、两种口径不同构、损坏段零写操作、打开期间复用同一节点、关闭不改配置），另附形态常量取自样式表源文本。
 *
 * @module dsh-cost-panel/tests/client/components/panels/instance-dialog
 */
// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { InstanceStateView } from '../../../../src/shared/protocol.ts'
import { DEFAULT_QUOTA_CONFIG } from '../../../../src/shared/config-runtime.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  InstanceDialog,
  thresholdTextOf,
  type InstanceDialogProps,
} from '../../../../src/client/components/panels/instance-dialog.tsx'
import type { StripQuotaReading } from '../../../../src/client/components/panels/instance-strip-card.tsx'
import stripCss from '../../../../src/client/components/panels/instance-strip-card.module.css'
import dialogCss from '../../../../src/client/components/panels/instance-dialog.module.css'
import { makeInstance, okReading } from '../../../stubs/strip-fixtures.ts'
import { t } from '../../../stubs/strip-fixtures.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
/** 详情弹层样式表源文本（形态常量的间接证据面：jsdom 拿不到 CSS Module 的级联结果）。 */
const DIALOG_CSS = readFileSync(
  resolve(HERE, '../../../../src/client/components/panels/instance-dialog.module.css'),
  'utf8',
)

/** 取样式表里一条规则的块文本；缺规则即抛（避免断言在空串上恒真）。 */
function cssRuleOf(selector: string): string {
  const at = DIALOG_CSS.indexOf(`${selector} {`)
  if (at < 0) throw new Error(`详情样式表缺少规则：${selector}`)
  return DIALOG_CSS.slice(at, DIALOG_CSS.indexOf('}', at) + 1).replace(/\/\*[\s\S]*?\*\//g, '')
}

function windowsReading(rolling = 80, fetchedAt = Date.UTC(2026, 10, 16, 4, 41)): StripQuotaReading {
  return okReading({
    fetchedAt,
    windows: [
      { dimension: 'rolling', remainingPercent: rolling },
      { dimension: 'weekly', remainingPercent: 57 },
      { dimension: 'monthly', remainingPercent: 33 },
    ],
  })
}

function amountReading(amountText: string): StripQuotaReading {
  return okReading({ amountText, windows: undefined })
}

const SUBSCRIPTION = makeInstance({ id: 'inst-sub', label: 'OpenCode Go · 个人' })

const BALANCE = makeInstance({
  id: 'inst-bal',
  label: 'DeepSeek 官方',
  sourceProviderId: 'deepseek',
  kind: 'deepseek',
})

function renderDialog(props: Partial<InstanceDialogProps> = {}): ReturnType<typeof render> {
  const base: InstanceDialogProps = {
    instances: [SUBSCRIPTION, BALANCE],
    quotaOf: (id) => (id === 'inst-sub' ? windowsReading() : amountReading('¥82.40')),
    t,
  }
  return render(<InstanceDialog {...base} {...props} />)
}

function itemOf(id: string): HTMLElement {
  const node = document.querySelector(`[data-dialog-item="${id}"]`)
  if (node === null) throw new Error(`详情里没有实例段：${id}`)
  return node as HTMLElement
}

function valuesOf(id: string): HTMLElement[] {
  return [...itemOf(id).querySelectorAll<HTMLElement>('b')]
}

/** 段内状态点的宿主档位（`data-state`）：取的是宿主状态位，不是包内自绘类名。 */
function dotStateOf(id: string): string {
  return itemOf(id).querySelector('[data-dialog-dot] [data-state]')?.getAttribute('data-state') ?? ''
}

/** 段内额度类型徽章的宿主色调（承载 `span` 里那枚宿主 `Tag` 的 `data-tone`）。 */
function badgeToneOf(id: string): string {
  return itemOf(id).querySelector('[data-dialog-kind-pill] [data-tone]')?.getAttribute('data-tone') ?? ''
}

/** 弹层根节点 = **宿主弹窗的 dialog 面**（`role="dialog"` + `aria-modal="true"`），不用已随自绘层退场的包内标记。 */
function sheetOf(): HTMLElement {
  const node = document.querySelector('[role="dialog"][aria-modal="true"]')
  if (node === null) throw new Error('没有宿主弹窗节点（role="dialog" + aria-modal 缺失）')
  return node as HTMLElement
}

/** 宿主弹窗的遮罩层：portal 根里与 dialog 同级、`aria-hidden` 的那一个（点它 = 点遮罩）。 */
function maskOf(): HTMLElement {
  const dialog = sheetOf()
  const siblings = [...(dialog.parentElement?.children ?? [])]
  const mask = siblings.find((node) => node !== dialog && node.getAttribute('aria-hidden') === 'true')
  if (mask === undefined) throw new Error('宿主弹窗缺遮罩层（与 dialog 同级的 aria-hidden 节点）')
  return mask as HTMLElement
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('instance-dialog · D0 形态对设计稿 detail.html', () => {
  it('宽 360、一列到底、头段脚三处内边距、末段无边线、双钮各占一半高 32', () => {
    const sheet = cssRuleOf('.sheet')
    expect(sheet).toContain('width: 360px')
    // 一列到底：纵向 flex + 弹性收纳（设计稿 `.sheet` 是块级单列，这里用 flex 承载头/列表/脚三段）。
    expect(sheet).toContain('flex-direction: column')

    const head = cssRuleOf('.head')
    expect(head).toContain('align-items: baseline')
    expect(head).toContain('justify-content: space-between')
    expect(head).toContain('padding: 14px var(--dcp-sp-16) 12px')
    expect(head).toContain('border-bottom: 1px solid var(--dcp-line)')

    const item = cssRuleOf('.item')
    expect(item).toContain('padding: var(--dcp-sp-12) var(--dcp-sp-16)')
    expect(item).toContain('border-bottom: 1px solid var(--dcp-line-soft)')
    // 末段无边线（设计稿的 `:last-of-type` 在浏览器里恒不命中，见样式表差异 3）。
    expect(cssRuleOf('.item:last-child')).toContain('border-bottom: 0')

    // 宿主 dialog 骨架自带 `gap:20px` / `padding: 0 0 24px`，稿件是三段贴合的 360 宽卡片，故用属性复合选择器覆盖宿主默认值（className 透传 + 不依赖加载顺序）。
    const sheetOverride = cssRuleOf(".sheet[role='dialog']")
    expect(sheetOverride).toContain('gap: 0')
    expect(sheetOverride).toContain('padding: 0')

    // 自绘控件皮肤已退场：额度类型胶囊与脚上两钮改由宿主 `Tag` / `Button` 承载，本文件不再声明画框、底色与描边。
    for (const selector of ['.kind', '.btn', '.btn.primary', '.badgeBroken', '.overlay']) {
      expect(DIALOG_CSS, `自绘控件皮肤 ${selector} 仍在样式表里`).not.toContain(`${selector} {`)
    }
    // 只剩布局：脚上两钮各占一半（设计稿 `.btn{flex:1}` 的排布位，皮肤归宿主 `Button`）。
    expect(cssRuleOf('.footButton')).toContain('flex: 1')

    // 字号统一：只有标题是 13，其余全 12（设计稿「字号统一 12px，只有标题 13px」）。
    expect(cssRuleOf('.title')).toContain('font-size: var(--dsw-font-xs-13-font-size)')
    for (const selector of ['.itemRead', '.limit', '.note', '.when']) {
      expect(cssRuleOf(selector), `${selector} 的字号应为 12`).toContain('font-size: var(--dsw-font-xxs-12-font-size)')
    }
  })

  it('段内间距与边距钉住设计取值：UA 的标题/段落边距必须显式清掉（本包无全局 reset）', () => {
    const itemTop = cssRuleOf('.itemTop')
    expect(itemTop).toContain('gap: 7px')
    expect(itemTop).toContain('margin-bottom: 5px')
    expect(cssRuleOf('.itemRead')).toContain('gap: 9px')
    // 名字与阈值行：设计稿这两个文本位是 `span` / `div`（无外边距），落成 `<h3>` / `<p>` 会白拿
    // 浏览器 UA 的 `margin-block:1em`（12px）——本包与其构建产物都没有全局 reset，故必须显式清零。
    const name = cssRuleOf('.name')
    expect(name, '`.name` 未清 UA 边距（`margin-block:1em`）时段首行会比设计稿高 19px').toContain('margin: 0')
    const limit = cssRuleOf('.limit')
    expect(limit, '`.limit` 未清 UA 的 margin-bottom 时段高会比设计稿多 12px').toContain('margin: var(--dcp-sp-4) 0 0')
    expect(limit).not.toContain('margin-block')
    // 基准行高：设计系统的 `body{line-height:1.6}`（真源 tokens.css:80-88）在本包里没有对等
    // 的全局声明，组件不得依赖宿主 body，故容器自己声明。删掉它则每行文本 17px（设计稿 19.2px）。
    expect(cssRuleOf('.sheet'), '`.sheet` 缺 line-height:1.6 时正文行高退回 normal（17px vs 19.2px）').toContain(
      'line-height: 1.6',
    )
  })

  it('着色不再自造：读数取额度条样式表的哈希类名，状态点取宿主 `StateDot` 的状态位', () => {
    renderDialog()
    expect(valuesOf('inst-sub')[0].className).toBe(stripCss.quotaValue)
    // 状态点改宿主 `StateDot`：可观察面是它自己的 `data-state`，不是包内自绘的 `.dot` 类。
    expect(dotStateOf('inst-sub')).toBe('done')
    cleanup()
    renderDialog({ quotaOf: (id) => (id === 'inst-sub' ? windowsReading(8) : amountReading('¥82.40')) })
    expect(valuesOf('inst-sub')[0].className).toBe(`${stripCss.quotaValue} ${stripCss.hot}`)
    expect(valuesOf('inst-sub')[1].className).toBe(stripCss.quotaValue)
    expect(dotStateOf('inst-sub')).toBe('warning')
  })
})

describe('instance-dialog · D1 读数与阈值都取自传入投影', () => {
  it('换一份投影（读数 + 阈值同时换）后，段内读数与阈值行逐字段跟着变', () => {
    renderDialog()
    expect(valuesOf('inst-sub').map((node) => node.textContent)).toEqual(['80%', '57%', '33%'])
    const limitBefore = itemOf('inst-sub').querySelector('[data-dialog-limit]')?.textContent ?? ''
    expect(limitBefore).toContain('20%')
    expect(limitBefore).toContain('10%')

    cleanup()
    const retuned = makeInstance({
      id: 'inst-sub',
      label: 'OpenCode Go · 个人',
      thresholds: { rollingMinAvailablePercent: 45, weeklyMinAvailablePercent: 35, monthlyMinAvailablePercent: 25 },
    })
    renderDialog({
      instances: [retuned, BALANCE],
      quotaOf: (id) => (id === 'inst-sub' ? windowsReading(62) : amountReading('¥82.40')),
    })
    expect(valuesOf('inst-sub').map((node) => node.textContent)).toEqual(['62%', '57%', '33%'])
    const limitAfter = itemOf('inst-sub').querySelector('[data-dialog-limit]')?.textContent ?? ''
    expect(limitAfter).toContain('45%')
    expect(limitAfter).toContain('35%')
    expect(limitAfter).toContain('25%')
    // 两份阈值行必须不同，且旧值不再残留（否则「写死一份常量」也能过）。
    expect(limitAfter).not.toBe(limitBefore)
    expect(limitAfter).not.toContain('20%')
  })

  it('provider 名、实例名与额度类型胶囊都取自投影：两家各出各的名字与类型标签', () => {
    renderDialog()
    expect(itemOf('inst-sub').querySelector('[data-dialog-provider]')?.textContent).toBe('OpenCode Go')
    expect(itemOf('inst-bal').querySelector('[data-dialog-provider]')?.textContent).toBe('deepseek')
    expect(itemOf('inst-sub').querySelector('[data-dialog-name]')?.textContent).toBe('OpenCode Go · 个人')
    expect(itemOf('inst-bal').querySelector('[data-dialog-name]')?.textContent).toBe('DeepSeek 官方')
    expect(itemOf('inst-sub').querySelector('[data-dialog-kind-pill]')?.textContent).toBe(
      zh[KEY.instanceKindSubscription],
    )
    expect(itemOf('inst-bal').querySelector('[data-dialog-kind-pill]')?.textContent).toBe(zh[KEY.instanceKindBalance])

    cleanup()
    renderDialog({ instances: [makeInstance({ id: 'inst-sub', label: '' }), BALANCE] })
    const seg = itemOf('inst-sub')
    expect(seg.querySelector('[data-dialog-provider]')?.textContent).toBe('OpenCode Go')
    expect(seg.querySelector('[data-dialog-name]')).toBeNull()
    expect(seg.querySelector('[data-dialog-provider]')?.parentElement?.textContent).toBe('OpenCode Go')
  })

  it('9.1 逐段刷新时间：各段时间等于**各自**实例的取数时刻（不是最大值），无数据写破折号', () => {
    const older = new Date(2026, 10, 16, 3, 5).getTime()
    const middle = new Date(2026, 10, 16, 8, 30).getTime()
    const newest = new Date(2026, 10, 16, 12, 41).getTime()
    // 第三家（OpenRouter）只为凑出「三个互不相同的时刻」；三段都是 host 下发的非损坏实例。
    const OPENROUTER = makeInstance({
      id: 'inst-or',
      label: 'OpenRouter',
      sourceProviderId: 'openrouter',
      kind: 'openrouter',
    })
    renderDialog({
      instances: [SUBSCRIPTION, BALANCE, OPENROUTER],
      quotaOf: (id) => {
        if (id === 'inst-sub') return windowsReading(80, older)
        if (id === 'inst-bal') return { ...amountReading('¥82.40'), fetchedAt: middle }
        if (id === 'inst-or') return { ...amountReading('$12.00'), fetchedAt: newest }
        return undefined
      },
    })
    const whenOf = (id: string): string | null | undefined =>
      itemOf(id).querySelector(`[data-dialog-when="${id}"]`)?.textContent
    expect(whenOf('inst-sub')).toBe('03:05')
    expect(whenOf('inst-bal')).toBe('08:30')
    expect(whenOf('inst-or')).toBe('12:41')
    // 头部不再承载任何时间位（同步口径的旧形态）：宿主弹窗卡片的直接子节点里没有时间位。
    expect([...sheetOf().children].some((child) => child.hasAttribute('data-dialog-when'))).toBe(false)

    cleanup()
    renderDialog({ instances: [SUBSCRIPTION], quotaOf: () => undefined })
    expect(whenOf('inst-sub')).toBe(zh[KEY.panelUnavailable])
  })

  it('阈值行文本由该实例自己的三窗口下限拼出（纯函数口径与渲染一致）', () => {
    const thresholds = { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 5 }
    expect(thresholdTextOf(thresholds, SUBSCRIPTION.kind, t)).toBe(
      `${zh[KEY.instanceThreshold]} 5h ≥ 20% · 周 ≥ 10% · 月 ≥ 5%`,
    )
    // 与渲染面同源：段里的阈值行就是这条文本。
    renderDialog({ instances: [{ ...SUBSCRIPTION, thresholds }, BALANCE] })
    expect(itemOf('inst-sub').querySelector('[data-dialog-limit]')?.textContent).toBe(
      thresholdTextOf(thresholds, SUBSCRIPTION.kind, t),
    )
  })

  it('两个订阅窗口类实例各带各的阈值与读数：逐段只取自己那一条，互不串值', () => {
    const TEAM = makeInstance({
      id: 'inst-cc',
      label: 'Command Code · 团队',
      sourceProviderId: 'command-code',
      kind: 'command-code',
      thresholds: { rollingMinAvailablePercent: 50, weeklyMinAvailablePercent: 40, monthlyMinAvailablePercent: 30 },
    })
    const MINE = makeInstance({
      id: 'inst-sub',
      label: 'OpenCode Go · 个人',
      thresholds: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 5 },
    })
    renderDialog({
      instances: [MINE, TEAM],
      quotaOf: (id) => (id === 'inst-cc' ? windowsReading(9) : windowsReading(80)),
    })

    expect(itemOf('inst-sub').querySelector('[data-dialog-provider]')?.textContent).toBe('OpenCode Go')
    expect(itemOf('inst-cc').querySelector('[data-dialog-provider]')?.textContent).toBe('Command Code')
    expect(valuesOf('inst-sub').map((node) => node.textContent)).toEqual(['80%', '57%', '33%'])
    expect(valuesOf('inst-cc').map((node) => node.textContent)).toEqual(['9%', '57%', '33%'])
    const ownLimit = itemOf('inst-sub').querySelector('[data-dialog-limit]')?.textContent ?? ''
    const teamLimit = itemOf('inst-cc').querySelector('[data-dialog-limit]')?.textContent ?? ''
    expect(ownLimit).toBe(thresholdTextOf(MINE.thresholds, MINE.kind, t))
    expect(teamLimit).toBe(thresholdTextOf(TEAM.thresholds, TEAM.kind, t))
    expect(teamLimit).not.toBe(ownLimit)
    expect(teamLimit).toContain('50%')
    expect(teamLimit).not.toContain('20%')
    expect(itemOf('inst-cc').querySelector('[data-dialog-kind-pill]')?.textContent).toBe(
      zh[KEY.instanceKindSubscription],
    )
    expect(valuesOf('inst-cc')[0].className).toBe(`${stripCss.quotaValue} ${stripCss.hot}`)
    expect(valuesOf('inst-sub')[0].className).toBe(stripCss.quotaValue)
  })
})

it('Command Code 读数行尾部追加月度剩余 credits，阈值行不出现月', () => {
  const CC = makeInstance({
    id: 'inst-cc',
    label: 'Command Code · 团队',
    sourceProviderId: 'command-code',
    kind: 'command-code',
  })
  renderDialog({
    instances: [CC],
    quotaOf: () => ({ ...windowsReading(9), monthlyRemaining: 41.7510387952 }),
  })

  const extra = itemOf('inst-cc').querySelector('[data-dialog-extra]')?.textContent ?? ''
  expect(extra).toBe(`${zh[KEY.cardWindowMonthly]} 41.75 ${zh[KEY.unitCredits]}`)
  const limit = itemOf('inst-cc').querySelector('[data-dialog-limit]')?.textContent ?? ''
  expect(limit).not.toContain(zh[KEY.cardWindowMonthly])
})

describe('instance-dialog · D2 两种口径不同构', () => {
  it('订阅窗口段出 3 个数值与 2 个分隔点，绝对余额段只出 1 个数值且无分隔点', () => {
    renderDialog()
    expect(itemOf('inst-sub').getAttribute('data-dialog-kind')).toBe('windows')
    expect(valuesOf('inst-sub')).toHaveLength(3)
    expect(itemOf('inst-sub').querySelectorAll('[data-dialog-sep]')).toHaveLength(2)
    expect(itemOf('inst-sub').querySelector('[data-dialog-read]')?.getAttribute('data-dialog-read')).toBe('windows')

    expect(itemOf('inst-bal').getAttribute('data-dialog-kind')).toBe('amount')
    expect(valuesOf('inst-bal')).toHaveLength(1)
    expect(valuesOf('inst-bal')[0].textContent).toBe('¥82.40')
    expect(itemOf('inst-bal').querySelectorAll('[data-dialog-sep]')).toHaveLength(0)
    expect(itemOf('inst-bal').querySelector('[data-dialog-read]')?.getAttribute('data-dialog-read')).toBe('amount')
  })

  it('绝对余额口径不出百分比阈值行（没有窗口下限可比，硬套会逼出空格子）', () => {
    renderDialog()
    expect(itemOf('inst-bal').querySelector('[data-dialog-limit]')).toBeNull()
    expect(itemOf('inst-sub').querySelector('[data-dialog-limit]')).not.toBeNull()
  })

  it('无数据写原因而不是 0：读数行不出现、原因句逐字来自投影', () => {
    renderDialog({
      quotaOf: (id) =>
        id === 'inst-sub' ? { status: 'error', reason: '读取失败', fetchedAt: 0 } : amountReading('¥82.40'),
    })
    const seg = itemOf('inst-sub')
    expect(seg.querySelector('[data-dialog-read]')).toBeNull()
    expect(seg.querySelector('[data-dialog-note]')?.textContent).toBe('读取失败')
    // 状态点转无数据档（宿主 `StateDot` 的 `idle`）；读数里不出现任何数值（更不出现 0）。
    expect(dotStateOf('inst-sub')).toBe('idle')
    expect(seg.querySelectorAll('b')).toHaveLength(0)
    // 逐节点判「没有一格写着 0%」：整段文本里含阈值行的 `20%`，不能用子串判（会假红）。
    expect([...seg.querySelectorAll('*')].map((node) => node.textContent)).not.toContain('0%')
  })

  it('本轮在飞时窗口位照旧保留、读数写破折号（位置不跳动，也不把「还没有数」读成 0）', () => {
    renderDialog({
      quotaOf: (id) =>
        id === 'inst-sub'
          ? { status: 'loading', fetchedAt: 0, windows: windowsReading().windows }
          : amountReading('¥1'),
    })
    const seg = itemOf('inst-sub')
    expect(seg.querySelectorAll('[data-window]')).toHaveLength(3)
    expect(valuesOf('inst-sub').map((node) => node.textContent)).toEqual([
      zh[KEY.panelUnavailable],
      zh[KEY.panelUnavailable],
      zh[KEY.panelUnavailable],
    ])
    for (const node of valuesOf('inst-sub')) expect(node.className).toBe(stripCss.quotaValue)
  })
})

describe('instance-dialog · D3 损坏段只出说明、写操作数为 0', () => {
  const CONTROLS = 'button, input, select, textarea, a[href]'

  it('损坏段内控件数为 0，且读数列、阈值行、额度类型胶囊都不出现', () => {
    // host 下发 `broken: true`：该实例关联的 provider 已从 DSH 配置消失。
    renderDialog({ instances: [{ ...SUBSCRIPTION, broken: true }, BALANCE] })
    const seg = itemOf('inst-sub')
    expect(seg.getAttribute('data-dialog-broken')).toBe('true')
    expect(seg.querySelectorAll(CONTROLS)).toHaveLength(0)
    expect(seg.querySelector('[data-dialog-read]')).toBeNull()
    expect(seg.querySelector('[data-dialog-limit]')).toBeNull()
    expect(seg.querySelector('[data-dialog-kind-pill]')).toBeNull()
    // 只剩「已损坏」徽标 + 一句恢复说明（文案真源是字典）。
    expect(seg.querySelector('[data-dialog-broken-badge]')?.textContent).toBe(zh[KEY.instanceBroken])
    expect(seg.querySelector('[data-dialog-note]')?.textContent).toBe(zh[KEY.instanceBrokenNote])
  })

  it('详情是纯只读面：**每个**实例段（好段与坏段）控件数都是 0，写操作只可能来自脚上两钮', () => {
    renderDialog({ instances: [{ ...SUBSCRIPTION, broken: true }, BALANCE] })
    const segments = [...document.querySelectorAll<HTMLElement>('[data-dialog-item]')]
    expect(segments, '用例要求好段与坏段同时在场').toHaveLength(2)
    for (const seg of segments) {
      expect(seg.querySelectorAll(CONTROLS), `段 ${seg.dataset['dialogItem'] ?? ''} 里出现了控件`).toHaveLength(0)
    }
  })

  it('一段损坏 + 两段正常共存：三段边界各归各，好段不被邻段拖成损坏', () => {
    // host 只对 `deepseek` 那家下发 `broken: true`（该 provider 已从配置消失），另两家是好的。
    const OPENROUTER = makeInstance({
      id: 'inst-or',
      label: 'OpenRouter',
      sourceProviderId: 'openrouter',
      kind: 'openrouter',
    })
    const BROKEN = makeInstance({
      id: 'inst-broken',
      label: 'DeepSeek 官方',
      sourceProviderId: 'deepseek',
      kind: 'deepseek',
    })
    renderDialog({
      instances: [SUBSCRIPTION, OPENROUTER, { ...BROKEN, broken: true }],
      quotaOf: (id) => (id === 'inst-or' ? amountReading('$12.00') : windowsReading()),
    })
    // 段边界：三段按传入序各占一段，损坏判定不串段。
    const segments = [...document.querySelectorAll<HTMLElement>('[data-dialog-item]')]
    expect(segments.map((seg) => seg.dataset['dialogItem'])).toEqual(['inst-sub', 'inst-or', 'inst-broken'])
    expect(segments.map((seg) => seg.getAttribute('data-dialog-broken'))).toEqual(['false', 'false', 'true'])
    expect(valuesOf('inst-sub')).toHaveLength(3)
    expect(itemOf('inst-sub').querySelector('[data-dialog-limit]')).not.toBeNull()
    expect(valuesOf('inst-or')).toHaveLength(1)
    expect(valuesOf('inst-or')[0].textContent).toBe('$12.00')
    expect(itemOf('inst-or').getAttribute('data-dialog-kind')).toBe('amount')
    expect(itemOf('inst-or').querySelector('[data-dialog-limit]'), '金额段不出阈值行').toBeNull()
    expect(itemOf('inst-broken').querySelector('[data-dialog-read]')).toBeNull()
    expect(itemOf('inst-broken').querySelector('[data-dialog-limit]')).toBeNull()
    expect(itemOf('inst-broken').querySelector('[data-dialog-broken-badge]')?.textContent).toBe(zh[KEY.instanceBroken])
    expect(itemOf('inst-broken').querySelector('[data-dialog-note]')?.textContent).toBe(zh[KEY.instanceBrokenNote])
    expect(document.querySelectorAll('[data-dialog-note]')).toHaveLength(1)
    for (const seg of segments) {
      expect(seg.querySelectorAll(CONTROLS), `段 ${seg.dataset['dialogItem'] ?? ''} 里出现了控件`).toHaveLength(0)
    }
  })

  it('反向自证：同一计数口径在弹层根上能数到脚上两个按钮（计数器非空转）', () => {
    renderDialog({ instances: [{ ...SUBSCRIPTION, broken: true }, BALANCE] })
    expect(sheetOf().querySelectorAll(CONTROLS)).toHaveLength(2)
    expect(
      [...(sheetOf().querySelectorAll(CONTROLS) as unknown as HTMLElement[])].map((node) =>
        node.getAttribute('data-dialog-action'),
      ),
    ).toEqual(['refresh', 'settings'])
  })

  it('同一套实例投影下好段照常出读数与阈值行（判定读的是 host 下发的 broken，不是「全判坏」）', () => {
    renderDialog({ instances: [{ ...SUBSCRIPTION, broken: true }, BALANCE] })
    const good = itemOf('inst-bal')
    expect(good.getAttribute('data-dialog-broken')).toBe('false')
    expect(good.querySelector('[data-dialog-read]')).not.toBeNull()
    // `broken` 缺席（旧 host 未下发该键）= 不知道，不判损坏。
    cleanup()
    const legacy: InstanceStateView = { ...SUBSCRIPTION, quota: undefined }
    renderDialog({ instances: [legacy, BALANCE] })
    expect(itemOf('inst-sub').getAttribute('data-dialog-broken')).toBe('false')
    cleanup()
    renderDialog({
      instances: [{ ...SUBSCRIPTION, broken: false, quota: { status: 'no-credentials', fetchedAt: 0 } }, BALANCE],
    })
    expect(itemOf('inst-sub').getAttribute('data-dialog-broken')).toBe('false')
  })
})

describe('instance-dialog · D4 打开期间随状态更新刷新、节点不重建', () => {
  it('注入新读数：文本从 A 变 B，段节点与读数节点都是同一个 DOM 节点', () => {
    const { rerender } = renderDialog()
    const segBefore = itemOf('inst-sub')
    const valueBefore = valuesOf('inst-sub')[0]
    expect(valueBefore.textContent).toBe('80%')

    const base: InstanceDialogProps = {
      instances: [SUBSCRIPTION, BALANCE],
      quotaOf: (id) => (id === 'inst-sub' ? windowsReading(12) : amountReading('¥82.40')),
      t,
    }
    act(() => {
      rerender(<InstanceDialog {...base} />)
    })

    const segAfter = itemOf('inst-sub')
    expect(segBefore.isSameNode(segAfter), '读数更新时整段被重建了').toBe(true)
    expect(valueBefore.isSameNode(valuesOf('inst-sub')[0]), '刷新读数时数值节点被重建了').toBe(true)
    expect(valuesOf('inst-sub')[0].textContent).toBe('12%')
    expect(valuesOf('inst-sub')[0].className).toBe(`${stripCss.quotaValue} ${stripCss.hot}`)
  })

  it('实例集合变化（新增一家）时已有段仍是同一个节点', () => {
    const { rerender } = renderDialog()
    const before = itemOf('inst-bal')
    act(() => {
      rerender(
        <InstanceDialog
          instances={[SUBSCRIPTION, BALANCE, makeInstance({ id: 'inst-third', label: '第三份' })]}
          quotaOf={(id) => (id === 'inst-bal' ? amountReading('¥82.40') : windowsReading())}
          t={t}
        />,
      )
    })
    expect(before.isSameNode(itemOf('inst-bal'))).toBe(true)
    expect(document.querySelectorAll('[data-dialog-item]')).toHaveLength(3)
  })
})

describe('instance-dialog · D5 关闭不改变任何实例配置', () => {
  it('打开后关闭：实例投影逐字段不变、无任何写请求、不抛（句子冻结故任何就地改写都会炸）', () => {
    const instances = Object.freeze([
      Object.freeze({ ...SUBSCRIPTION, thresholds: Object.freeze({ ...DEFAULT_QUOTA_CONFIG }) }),
      Object.freeze({ ...BALANCE, thresholds: Object.freeze({ ...DEFAULT_QUOTA_CONFIG }) }),
    ]) as readonly InstanceStateView[]
    const snapshot = JSON.stringify(instances)
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const onClose = vi.fn()
    const onRefresh = vi.fn()
    const onOpenSettings = vi.fn()

    const { rerender } = renderDialog({
      instances,
      onClose,
      onRefresh,
      onOpenSettings,
    })
    expect(document.querySelector('[role="dialog"][aria-modal="true"]')).not.toBeNull()
    // 关闭路径：遮罩点击（宿主 Modal 的 mask 层，与 dialog 同级）。
    act(() => {
      maskOf().click()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onRefresh).not.toHaveBeenCalled()
    expect(onOpenSettings).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(JSON.stringify(instances)).toBe(snapshot)

    act(() => {
      rerender(<InstanceDialog instances={[]} t={t} />)
    })
    expect(JSON.stringify(instances)).toBe(snapshot)
    vi.unstubAllGlobals()
  })

  it('Esc 同样只关闭，不发请求、不改配置', () => {
    const configBefore = JSON.stringify([SUBSCRIPTION, BALANCE])
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const onClose = vi.fn()
    renderDialog({ onClose })
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(JSON.stringify([SUBSCRIPTION, BALANCE])).toBe(configBefore)
    vi.unstubAllGlobals()
  })

  it('脚上两钮是「刷新（读）」与「打开设置（导航）」：回调各自只被点一次，都不改实例配置', () => {
    const onRefresh = vi.fn()
    const onOpenSettings = vi.fn()
    renderDialog({ onRefresh, onOpenSettings })
    const buttons = [...sheetOf().querySelectorAll<HTMLButtonElement>('[data-dialog-action]')]
    act(() => {
      buttons[0].click()
      buttons[1].click()
    })
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(onOpenSettings).toHaveBeenCalledTimes(1)
    cleanup()
    renderDialog({ onRefresh: undefined, onOpenSettings: undefined })
    for (const button of sheetOf().querySelectorAll<HTMLButtonElement>('[data-dialog-action]')) {
      expect(button.disabled).toBe(true)
    }
  })
})

// 任务 2.3：详情由宿主 `Modal` 承载（需求 10.2 / 10.6、SC-14 核对要点 ①④）

/**
 * 宿主弹窗的四个可观察面（本段全部断言都从这四处取，不看包内自绘标记）：
 * `role="dialog"` + `aria-modal="true"`、`className` 透传的 `sheet`、portal 根挂在 body、
 * 遮罩是与 dialog 同级的 `aria-hidden` 层。
 */
describe('instance-dialog · M 宿主弹窗承载（任务 2.3 / 需求 10.2）', () => {
  it('M1 渲染树里是宿主弹窗节点（aria-modal + portal 到 body + className 透传），不是包内自绘弹层', () => {
    renderDialog()

    const dialog = sheetOf()
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    // className 透传：宿主 Modal 把调用方的 `sheet` 类挂在它的卡片上（稿件版式由这一类承载）。
    expect(dialog.classList.contains(dialogCss.sheet)).toBe(true)
    expect(dialog.parentElement?.parentElement).toBe(document.body)
    expect(document.querySelector('[data-instance-dialog]')).toBeNull()
  })

  it('M2 不落在配置条目子树内：挂在 [data-plugin-config] 里渲染，弹窗仍门户到配置条目之外', () => {
    const base: InstanceDialogProps = {
      instances: [SUBSCRIPTION, BALANCE],
      quotaOf: (id) => (id === 'inst-sub' ? windowsReading() : amountReading('¥82.40')),
      t,
    }
    render(
      <section data-plugin-config="">
        <InstanceDialog {...base} />
      </section>,
    )

    const entry = document.querySelector('[data-plugin-config]')
    if (entry === null) throw new Error('配置条目容器没有渲染')
    expect(entry.querySelector('[role="dialog"]')).toBeNull()
    expect(entry.contains(sheetOf())).toBe(false)
    expect(sheetOf().closest('[data-plugin-config]')).toBeNull()
  })

  it('M3 Esc 关闭一次（宿主弹窗的键盘出口，关掉后不再重复计）', () => {
    const onClose = vi.fn()
    renderDialog({ onClose })
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    // Esc 只走宿主弹窗这一条出口：包内不再挂第二份 document 键盘监听（否则会记两次）。
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('M4 遮罩点击关闭一次；点卡片内部不关（遮罩是宿主的 mask 层）', () => {
    const onClose = vi.fn()
    renderDialog({ onClose })

    act(() => {
      sheetOf().click()
    })
    expect(onClose).not.toHaveBeenCalled()

    act(() => {
      maskOf().click()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it.each([
    { name: '可用', quota: windowsReading(80), dot: 'done', tone: 'success' },
    { name: '低于阈值', quota: windowsReading(8), dot: 'warning', tone: 'warning' },
    { name: '已耗尽', quota: windowsReading(0), dot: 'error', tone: 'danger' },
    { name: '无数据', quota: undefined, dot: 'idle', tone: 'neutral' },
  ] as const)('M5 同一实例行状态点与徽章同档（$name）：$dot / $tone', ({ quota, dot, tone }) => {
    renderDialog({ instances: [SUBSCRIPTION], quotaOf: () => quota })

    // 两个渲染色载体都取宿主组件（StateDot 的 data-state / Tag 的 data-tone），且同一档。
    expect(dotStateOf('inst-sub')).toBe(dot)
    expect(badgeToneOf('inst-sub')).toBe(tone)
  })

  it('M6 宿主 `Tag` 只承载色调：段内标识属性全落在包内 `span` 上，不在 Tag 节点上', () => {
    renderDialog({ instances: [SUBSCRIPTION], quotaOf: () => windowsReading(80) })

    const pill = itemOf('inst-sub').querySelector('[data-dialog-kind-pill]') as HTMLElement
    expect(pill.hasAttribute('data-tone')).toBe(false)
    expect(pill.querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('success')
    // 通则：渲染树里任何宿主 Tag 节点都不承载本包的标识属性。
    expect(document.querySelector('[data-tone][data-dialog-kind-pill]')).toBeNull()
    expect(document.querySelector('[data-tone][data-dialog-broken-badge]')).toBeNull()
  })
})
