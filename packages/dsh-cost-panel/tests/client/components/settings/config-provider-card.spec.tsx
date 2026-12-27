/**
 * 单张实例卡：首行 = 状态点 → 通道前缀段（只读）→ 额度类型标签 → 删除，读数行按各窗口口径成列，字段区全部经共享字段行渲染且每行同级一枚常驻「恢复默认」；无覆盖徽章的判据取「字段行内零 `[data-tone]`」，不取替身私有标识。
 *
 * @module dsh-cost-panel/tests/client/components/settings/config-provider-card
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { SHELL_TEXT_ZH, type FieldStatus } from '@heavenzhen999/dsh-plugin-shared/client'
import { DEFAULT_QUOTA_CONFIG } from '../../../../src/shared/config-runtime.ts'
import { DEFAULT_LIMIT_MODE } from '../../../../src/shared/route.ts'
import type { InstanceQuotaView, InstanceStateView } from '../../../../src/shared/protocol.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  ConfigProviderCard,
  type CardFieldStatus,
  type ConfigProviderCardProps,
} from '../../../../src/client/components/settings/config-provider-card.tsx'
import * as readoutModule from '../../../../src/client/components/settings/readout.ts'
import { readoutText } from '../../../../src/client/components/settings/readout.ts'

afterEach(() => {
  cleanup()
})

type Equal<A, B> = (<K>() => K extends A ? 1 : 2) extends <K>() => K extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

type CallbackKeyOf<P> = {
  [K in keyof P]-?: NonNullable<P[K]> extends (...args: never[]) => unknown ? K : never
}[keyof P]

type AllowedCardCallbacks =
  | 't'
  | 'statusOf'
  | 'onNameDraft'
  | 'onLimitModeDraft'
  | 'onThresholdDraft'
  | 'onResetDraft'
  | 'onDelete'
type NoUnknownCallback = Assert<Equal<Exclude<CallbackKeyOf<ConfigProviderCardProps>, AllowedCardCallbacks>, never>>
type NoProviderCallback = Assert<Equal<'onProvider' extends keyof ConfigProviderCardProps ? true : false, false>>

const TYPE_CONTRACTS: [NoUnknownCallback, NoProviderCallback] = [true, true]

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

function makeInstance(overrides: Partial<InstanceStateView> = {}): InstanceStateView {
  return {
    id: 'inst-a',
    label: '个人',
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...overrides,
  }
}

function makeWindowQuota(overrides: Partial<InstanceQuotaView> = {}): InstanceQuotaView {
  return {
    status: 'ok',
    fetchedAt: 1_700_000_000_000,
    windows: [
      { dimension: 'rolling', remainingPercent: 42 },
      { dimension: 'weekly', remainingPercent: 30 },
      { dimension: 'monthly', remainingPercent: 12 },
    ],
    ...overrides,
  }
}

function makeAmountQuota(): InstanceQuotaView {
  return { status: 'ok', fetchedAt: 1_700_000_000_000, remaining: 82.4, currency: 'CNY' }
}

function windowQuotaAt(rollings: Partial<Record<'rolling' | 'weekly' | 'monthly', number>>): InstanceQuotaView {
  return makeWindowQuota({
    windows: [
      { dimension: 'rolling', remainingPercent: rollings.rolling ?? 42 },
      { dimension: 'weekly', remainingPercent: rollings.weekly ?? 30 },
      { dimension: 'monthly', remainingPercent: rollings.monthly ?? 12 },
    ],
  })
}

function headDotStateOf(id = 'inst-a'): string {
  return cardOf(id).querySelector('[data-head-part="dot"] [data-state]')?.getAttribute('data-state') ?? ''
}

/** 首行额度类型徽章的宿主色调（承载 `span` 里那枚宿主 `Tag` 的 `data-tone`）。 */
function headBadgeToneOf(id = 'inst-a'): string {
  return cardOf(id).querySelector('[data-head-part="kind"] [data-tone]')?.getAttribute('data-tone') ?? ''
}

function cardOf(id = 'inst-a'): HTMLElement {
  const card = document.querySelector(`[data-instance="${id}"]`)
  if (card === null) throw new Error(`实例卡 ${id} 未渲染`)
  return card as HTMLElement
}

function renderCard(
  overrides: Partial<Omit<ConfigProviderCardProps, 'thresholds' | 't' | 'statusOf'>> = {},
  options: { status?: FieldStatus; statusText?: string; thresholds?: Partial<typeof DEFAULT_QUOTA_CONFIG> } = {},
): {
  onNameDraft: ReturnType<typeof vi.fn>
  onLimitModeDraft: ReturnType<typeof vi.fn>
  onThresholdDraft: ReturnType<typeof vi.fn>
  onResetDraft: ReturnType<typeof vi.fn>
  onDelete: ReturnType<typeof vi.fn>
} {
  const instance = overrides.instance ?? makeInstance()
  const onNameDraft = vi.fn()
  const onLimitModeDraft = vi.fn()
  const onThresholdDraft = vi.fn()
  const onResetDraft = vi.fn()
  const onDelete = vi.fn()
  render(
    <ConfigProviderCard
      instance={instance}
      thresholds={{ ...DEFAULT_QUOTA_CONFIG, ...instance.thresholds, ...options.thresholds }}
      t={t}
      disabled={false}
      statusOf={() => ({ status: options.status ?? 'idle', statusText: options.statusText }) as CardFieldStatus}
      onNameDraft={onNameDraft}
      onLimitModeDraft={onLimitModeDraft}
      onThresholdDraft={onThresholdDraft}
      onResetDraft={onResetDraft}
      onDelete={onDelete}
      {...overrides}
    />,
  )
  return { onNameDraft, onLimitModeDraft, onThresholdDraft, onResetDraft, onDelete }
}

function inputOf(label: string, id = 'inst-a'): HTMLInputElement {
  return within(cardOf(id)).getByLabelText(label) as HTMLInputElement
}

function nameInputOf(id = 'inst-a'): HTMLInputElement {
  return inputOf(zh[KEY.instanceName], id)
}

function limitSelectOf(id = 'inst-a'): HTMLSelectElement {
  return within(cardOf(id)).getByLabelText(zh[KEY.limitModeLabel]) as HTMLSelectElement
}

function thresholdInputOf(labelKey: (typeof KEY)[keyof typeof KEY], id = 'inst-a'): HTMLInputElement {
  return inputOf(zh[labelKey], id)
}

function fieldRowsOf(id = 'inst-a'): HTMLElement[] {
  return [...cardOf(id).querySelectorAll<HTMLElement>('[data-settings-field-row]')]
}

function resetButtonsOf(id = 'inst-a'): HTMLButtonElement[] {
  return [...cardOf(id).querySelectorAll<HTMLButtonElement>('[data-settings-reset]')]
}

/** 某卡里全部字段标签（真机可观察面）：宿主字段渲染 `label[for]`，本包自绘的段控件 / 下拉标签带 `data-settings-field-label`。 */
function fieldLabelNodesOf(id = 'inst-a'): HTMLElement[] {
  return fieldRowsOf(id).flatMap((row) => [
    ...row.querySelectorAll<HTMLElement>('label[for], [data-settings-field-label]'),
  ])
}

describe('实例卡首行 — 状态点 / 通道前缀 / 额度类型 / 删除（需求 1.7、2.3）', () => {
  it('C1 首行元素顺序 = 状态点 → 通道前缀段 → 额度类型 → 删除；实例名在字段区不在首行', () => {
    renderCard()

    const head = cardOf().querySelector('[data-instance-head]') as HTMLElement
    const parts = [...head.children].map((node) => node.getAttribute('data-head-part'))
    expect(parts).toEqual(['dot', 'provider', 'kind', 'delete'])
    expect(head.querySelector('input')).toBeNull()
    expect(head.querySelector('[data-settings-field-row]')).toBeNull()
    expect(nameInputOf()).toBeTruthy()
  })

  it('C2 通道前缀段只读：不是按钮也不是输入框，段内零控件', () => {
    renderCard()
    const provider = cardOf().querySelector('[data-instance-provider]') as HTMLElement
    expect(provider.tagName).toBe('SPAN')
    expect(provider.querySelector('button, input, select, textarea')).toBeNull()
    expect(provider.textContent).toBe('OpenCode Go')
  })

  it('C3 额度类型按 kind 取文案；删除取 `instanceDelete` 且在首行末位', () => {
    renderCard()
    const kind = cardOf().querySelector('[data-instance-kind]') as HTMLElement
    expect(kind.textContent).toBe(zh[KEY.instanceKindSubscription])
    const head = cardOf().querySelector('[data-instance-head]') as HTMLElement
    const del = cardOf().querySelector('[data-head-part="delete"]') as HTMLButtonElement
    expect(del.textContent).toBe(zh[KEY.instanceDelete])
    expect(head.lastElementChild).toBe(del)
  })

  it('C4 状态点按有无可用读数呈现：有读数 = done；无读数 = idle', () => {
    renderCard({ instance: makeInstance({ quota: makeWindowQuota() }) })
    const dot = cardOf().querySelector('[data-head-part="dot"]') as HTMLElement
    expect(dot.getAttribute('data-dot-state')).toBe('ok')
    expect(dot.querySelector('[data-state]')?.getAttribute('data-state')).toBe('done')
    cleanup()

    renderCard()
    const idle = cardOf().querySelector('[data-head-part="dot"]') as HTMLElement
    expect(idle.getAttribute('data-dot-state')).toBe('idle')
    expect(idle.querySelector('[data-state]')?.getAttribute('data-state')).toBe('idle')
  })

  it('C4b 状态点不由凭据派生：`no-credentials` 读数转 idle；金额类可用读数仍是 done', () => {
    renderCard({ instance: makeInstance({ quota: { status: 'no-credentials', fetchedAt: 1 } }) })
    expect(cardOf().querySelector('[data-head-part="dot"]')?.getAttribute('data-dot-state')).toBe('idle')
    cleanup()

    renderCard({ instance: makeInstance({ kind: 'deepseek', sourceProviderId: 'deepseek', quota: makeAmountQuota() }) })
    expect(cardOf().querySelector('[data-head-part="dot"]')?.getAttribute('data-dot-state')).toBe('ok')
  })

  it('C4c 同一实例行状态点与徽章同档：宿主 StateDot 的状态位与宿主 Tag 的色调四档一一对应', () => {
    // 四档 → 两个宿主载体的档位（渲染色由宿主组件决定；此处钉的是「两条载体不各走一档」）。
    const cases = [
      { name: '可用', quota: makeWindowQuota(), dot: 'done', tone: 'success' },
      { name: '低于阈值', quota: windowQuotaAt({ rolling: 8 }), dot: 'warning', tone: 'warning' },
      { name: '已耗尽', quota: windowQuotaAt({ rolling: 0 }), dot: 'error', tone: 'danger' },
      { name: '无数据', quota: undefined, dot: 'idle', tone: 'neutral' },
    ] as const

    for (const entry of cases) {
      renderCard({ instance: makeInstance({ quota: entry.quota }) })
      expect(headDotStateOf(), `${entry.name}：状态点档`).toBe(entry.dot)
      expect(headBadgeToneOf(), `${entry.name}：徽章档`).toBe(entry.tone)
      cleanup()
    }
  })

  it('C4d 宿主 `Tag` 只承载色调：首行标识属性全落在包内 `span` 上，不在 Tag 节点上', () => {
    renderCard({ instance: makeInstance({ quota: makeWindowQuota() }) })
    const head = cardOf().querySelector('[data-instance-head]') as HTMLElement

    const slot = head.querySelector('[data-head-part="kind"]') as HTMLElement
    expect(slot.hasAttribute('data-tone')).toBe(false)
    expect(slot.querySelector('[data-tone]')?.getAttribute('data-tone')).toBe('success')
    // 通则：首行里任何宿主 Tag 节点都不承载本包的首行钩子。
    expect(head.querySelector('[data-tone][data-head-part]')).toBeNull()
    expect(head.querySelector('[data-tone][data-instance-kind]')).toBeNull()
  })
})

describe('实例名字段 — 单行文本、草稿回调、通道前缀解耦（需求 1.6、8.6）', () => {
  it('C5 名字是字段行（标签「实例名」）；编辑只回调 drafts `onNameDraft(id, 新名)`', () => {
    const { onNameDraft } = renderCard({ instance: makeInstance({ label: '个人' }) })
    expect(nameInputOf().value).toBe('个人')

    fireEvent.change(nameInputOf(), { target: { value: '工作账号' } })
    expect(onNameDraft).toHaveBeenCalledTimes(1)
    expect(onNameDraft).toHaveBeenCalledWith('inst-a', '工作账号')
    fireEvent.focusOut(nameInputOf())
    expect(onNameDraft).toHaveBeenCalledTimes(1)
  })

  it('C6 改名只改名字段：通道前缀段逐字不变', () => {
    renderCard({ instance: makeInstance({ label: '个人' }) })
    const before = (cardOf().querySelector('[data-instance-provider]') as HTMLElement).textContent
    fireEvent.change(nameInputOf(), { target: { value: '工作账号' } })
    fireEvent.focusOut(nameInputOf())
    expect((cardOf().querySelector('[data-instance-provider]') as HTMLElement).textContent).toBe(before)
  })

  it('C7 恢复默认只回调 `onResetDraft(id, name)`，不直接写', () => {
    const { onResetDraft } = renderCard({ instance: makeInstance({ label: '个人' }) })
    fireEvent.click(resetButtonsOf()[0] as HTMLButtonElement)
    expect(onResetDraft).toHaveBeenCalledWith('inst-a', 'name')
  })
})

describe('字段区 — 实例名 / 限制模式下拉 / 三窗口阈值（需求 2.3、8.1、8.2、8.4）', () => {
  it('C8 订阅窗口实例：字段行 = 名 + 限制模式 + 三阈值，各带一枚复位按钮', () => {
    renderCard()
    expect(fieldRowsOf()).toHaveLength(5)
    expect(limitSelectOf().tagName).toBe('SELECT')
    expect(cardOf().querySelector('[data-instance-limit-mode] [role="group"]')).toBeNull()
    expect([...limitSelectOf().options].map((option) => option.textContent)).toEqual([
      zh[KEY.limitModeThreshold],
      zh[KEY.limitModeUnavailable],
    ])
    expect(thresholdInputOf(KEY.settingsQuotaRolling).value).toBe('20')
    expect(thresholdInputOf(KEY.settingsQuotaWeekly).value).toBe('10')
    expect(thresholdInputOf(KEY.settingsQuotaMonthly).value).toBe('10')
    expect(thresholdInputOf(KEY.settingsQuotaRolling).inputMode).toBe('numeric')
    expect(fieldLabelNodesOf()).toHaveLength(fieldRowsOf().length)
    expect(resetButtonsOf()).toHaveLength(fieldRowsOf().length)
    // 无覆盖徽章：真机上该分支会渲染宿主 `Tag`（`span[data-tone]`），故判据取「字段行内零 `[data-tone]`」。
    expect(cardOf().querySelectorAll('[data-settings-field-row] [data-tone]')).toHaveLength(0)
  })

  it('C9 绝对余额实例：只出名字与限制模式两行，不出阈值行', () => {
    renderCard({ instance: makeInstance({ kind: 'deepseek', sourceProviderId: 'deepseek' }) })
    expect(fieldRowsOf()).toHaveLength(2)
    expect(within(cardOf()).queryByLabelText(zh[KEY.settingsQuotaRolling])).toBeNull()
    expect(cardOf().querySelectorAll('[data-thr-value]')).toHaveLength(1)
  })

  it('C10 读数行：无读数写 `—`（不是 0 / 空串）；有读数取该实例自己的窗口值', () => {
    renderCard()
    const values = [...cardOf().querySelectorAll('[data-thr-value]')].map((node) => node.textContent)
    expect(values).toEqual(['—', '—', '—'])
    cleanup()

    renderCard({ instance: makeInstance({ quota: makeWindowQuota() }) })
    expect([...cardOf().querySelectorAll('[data-thr-value]')].map((node) => node.textContent)).toEqual([
      '42%',
      '30%',
      '12%',
    ])
  })

  it('C10b 读数渲染真的走 `readoutText`（spy 返回值参与输出）', () => {
    const spy = vi.spyOn(readoutModule, 'readoutText').mockReturnValue('SPY')
    try {
      renderCard({ instance: makeInstance({ quota: makeWindowQuota() }) })
      expect([...cardOf().querySelectorAll('[data-thr-value]')].map((node) => node.textContent)).toEqual([
        'SPY',
        'SPY',
        'SPY',
      ])
    } finally {
      spy.mockRestore()
    }
    expect(typeof readoutText).toBe('function')
  })
})

describe('阈值字段 — 草稿回调、非法草稿提示、复位只回调', () => {
  it('C11 改阈值 → `onThresholdDraft(id, 字段, 文本)`；只作用本实例', () => {
    const { onThresholdDraft } = renderCard()
    fireEvent.change(thresholdInputOf(KEY.settingsQuotaRolling), { target: { value: '9' } })
    expect(onThresholdDraft).toHaveBeenCalledTimes(1)
    expect(onThresholdDraft).toHaveBeenCalledWith('inst-a', 'rollingMinAvailablePercent', '9')

    cleanup()
    const two = renderCard({ instance: makeInstance({ id: 'inst-b', label: '团队' }) })
    fireEvent.change(thresholdInputOf(KEY.settingsQuotaWeekly, 'inst-b'), { target: { value: '7' } })
    expect(two.onThresholdDraft).toHaveBeenCalledWith('inst-b', 'weeklyMinAvailablePercent', '7')
  })

  it('C12 越界 / 空草稿由字段行显示非法提示；disabled 透传且编辑不发回调', () => {
    renderCard({ draft: { thresholds: { rolling: '101' } } })
    expect(within(cardOf()).getByText(zh[KEY.settingsInvalidValue])).toBeTruthy()
    expect(thresholdInputOf(KEY.settingsQuotaRolling).value).toBe('101')
    cleanup()

    renderCard({ draft: { thresholds: { weekly: '' } } })
    expect(within(cardOf()).getByText(zh[KEY.settingsInvalidValue])).toBeTruthy()
    cleanup()

    const disabled = renderCard({ disabled: true })
    expect(thresholdInputOf(KEY.settingsQuotaRolling).disabled).toBe(true)
    fireEvent.change(thresholdInputOf(KEY.settingsQuotaRolling), { target: { value: '9' } })
    expect(disabled.onThresholdDraft).not.toHaveBeenCalled()
  })

  it('C12b 复位常驻：默认态禁用、偏离态可点，点击只回调 onResetDraft', () => {
    renderCard()
    const resets = resetButtonsOf()
    expect(resets.map((button) => button.disabled)).toEqual([false, true, true, true, true])

    cleanup()
    const deviated = renderCard({
      instance: makeInstance({ thresholds: { ...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent: 33 } }),
    })
    const resets2 = resetButtonsOf()
    expect(resets2.map((button) => button.disabled)).toEqual([false, true, false, true, true])
    fireEvent.click(resets2[2] as HTMLButtonElement)
    expect(deviated.onResetDraft).toHaveBeenCalledWith('inst-a', 'rolling')
  })
})

describe('限制模式下拉 — 取值只来自 props、切换只回调（需求 3.1）', () => {
  it('L1 未设置（映射里没有该实例的键）→ 阈值档', () => {
    renderCard()
    expect(limitSelectOf().value).toBe(DEFAULT_LIMIT_MODE)
  })

  it('L2 映射给出不可用档 → 选中它（不硬编码阈值档）', () => {
    renderCard({ limitMode: 'unavailable' })
    expect(limitSelectOf().value).toBe('unavailable')
  })

  it('L3 切换只回调 `onLimitModeDraft(实例 id, 目标档)`，卡面受控不本地翻转；同档不发回调', () => {
    const { onLimitModeDraft } = renderCard()
    fireEvent.change(limitSelectOf(), { target: { value: 'unavailable' } })
    expect(onLimitModeDraft).toHaveBeenCalledTimes(1)
    expect(onLimitModeDraft).toHaveBeenCalledWith('inst-a', 'unavailable')
    expect(limitSelectOf().value).toBe('threshold')

    fireEvent.change(limitSelectOf(), { target: { value: 'threshold' } })
    expect(onLimitModeDraft).toHaveBeenCalledTimes(1)
  })

  it('L4 损坏卡不出字段区（自然也没有限制模式控件）；可编辑态关闭时禁用', () => {
    renderCard({ instance: makeInstance({ broken: true }) })
    expect(cardOf().querySelector('[data-instance-fields]')).toBeNull()
    cleanup()

    const disabled = renderCard({ disabled: true })
    expect(limitSelectOf().disabled).toBe(true)
    fireEvent.change(limitSelectOf(), { target: { value: 'unavailable' } })
    expect(disabled.onLimitModeDraft).not.toHaveBeenCalled()
  })

  it('L5 限制模式是实例级：绝对余额类实例同样有该下拉，但不出阈值行', () => {
    renderCard({ instance: makeInstance({ kind: 'deepseek', sourceProviderId: 'deepseek' }) })
    expect(limitSelectOf().value).toBe('threshold')
    expect(within(cardOf()).queryByLabelText(zh[KEY.settingsQuotaRolling])).toBeNull()
  })
})

describe('动作面 — 卡内无第二枚保存键；删除只交回实例 id', () => {
  it('C13 卡内按钮闭集 = 删除 + 各行复位（不含保存 / 放弃 / 确认 / 取消）', () => {
    renderCard()
    const names = [...cardOf().querySelectorAll('button')].map((button) => button.textContent)
    expect(new Set(names)).toEqual(new Set([zh[KEY.instanceDelete], zh[KEY.settingsResetDefault]]))
    for (const forbidden of ['保存', '放弃修改', '确认', '取消']) {
      expect(within(cardOf()).queryByRole('button', { name: forbidden })).toBeNull()
    }
  })

  it('C16 删除把实例 id 交回调用方；卡面没有弹层触发点', () => {
    const { onDelete } = renderCard()
    fireEvent.click(cardOf().querySelector('[data-head-part="delete"]') as HTMLButtonElement)
    expect(onDelete).toHaveBeenCalledWith('inst-a')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('卡面无凭据面（19.2 / 需求 2.6）', () => {
  const CREDENTIAL_FACE_SELECTOR = [
    '[data-credential-missing]',
    '[data-credential-state]',
    '[data-head-part="credential-missing"]',
    '[aria-haspopup="dialog"]',
    '[class*="cred"]',
  ].join(', ')

  it('C14 有可用读数的卡：查不到凭据入口、弹层触发点与凭据状态标记', () => {
    renderCard({ instance: makeInstance({ quota: makeWindowQuota() }) })
    for (const selector of CREDENTIAL_FACE_SELECTOR.split(', ')) {
      expect(document.querySelectorAll(selector), `卡面不该有凭据面落点：${selector}`).toHaveLength(0)
    }
    const probe = document.createElement('div')
    probe.innerHTML = '<button data-credential-missing="true" aria-haspopup="dialog" class="credButton">凭据</button>'
    expect(probe.querySelectorAll(CREDENTIAL_FACE_SELECTOR).length).toBeGreaterThan(0)
  })

  it('C15 无读数卡同样没有凭据面；点击删除不产生草稿回调', () => {
    const { onThresholdDraft, onNameDraft, onLimitModeDraft, onResetDraft } = renderCard()
    for (const selector of CREDENTIAL_FACE_SELECTOR.split(', ')) {
      expect(document.querySelectorAll(selector), `卡面不该有凭据面落点：${selector}`).toHaveLength(0)
    }
    for (const button of [...cardOf().querySelectorAll<HTMLButtonElement>('[data-head-part="delete"]')]) {
      fireEvent.click(button)
    }
    expect(onThresholdDraft).not.toHaveBeenCalled()
    expect(onNameDraft).not.toHaveBeenCalled()
    expect(onLimitModeDraft).not.toHaveBeenCalled()
    expect(onResetDraft).not.toHaveBeenCalled()
  })
})

describe('损坏态 — 关联 provider 不在发现结果中（需求 4.1、4.2、4.6）', () => {
  it('C18 判定唯一依据 = host 下发的 broken：好卡零徽标、坏卡有徽标与红边', () => {
    renderCard({ instance: makeInstance({ broken: false }) })
    expect(cardOf().querySelector('[data-head-part="broken"]')).toBeNull()
    expect(cardOf().getAttribute('data-broken')).toBe('false')
    cleanup()

    renderCard({ instance: makeInstance({ broken: true }) })
    expect(cardOf().querySelector('[data-head-part="broken"]')?.textContent).toBe(zh[KEY.instanceBroken])
    expect(cardOf().getAttribute('data-broken')).toBe('true')
  })

  it('C19 损坏卡内可用操作恰好 1 个，且就是删除；字段区不渲染', () => {
    renderCard({ instance: makeInstance({ broken: true }) })
    expect(cardOf().querySelector('[data-instance-fields]')).toBeNull()
    expect(cardOf().querySelectorAll('input, select, textarea')).toHaveLength(0)
    const buttons = [...cardOf().querySelectorAll('button')]
    expect(buttons).toHaveLength(1)
    expect(buttons[0]?.textContent).toBe(zh[KEY.instanceDelete])
  })

  it('C22 损坏态不落库：渲染与逐个尝试内部交互都不产生写回调', () => {
    const { onThresholdDraft, onNameDraft, onLimitModeDraft, onDelete } = renderCard({
      instance: makeInstance({ broken: true }),
    })
    for (const button of [...cardOf().querySelectorAll<HTMLButtonElement>('button')]) fireEvent.click(button)
    expect(onThresholdDraft).not.toHaveBeenCalled()
    expect(onNameDraft).not.toHaveBeenCalled()
    expect(onLimitModeDraft).not.toHaveBeenCalled()
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('C23 恢复说明逐字等于 `KEY.instanceBrokenNote`，落在卡末', () => {
    renderCard({ instance: makeInstance({ broken: true }) })
    const note = cardOf().querySelector('[data-instance-broken-note]')
    expect(note?.textContent).toBe(zh[KEY.instanceBrokenNote])
    expect(cardOf().lastElementChild).toBe(note)
  })

  it('C25 损坏卡首行：只有徽标 / 通道名 / 删除，没有状态点 / 额度类型', () => {
    renderCard({ instance: makeInstance({ broken: true }) })
    const head = cardOf().querySelector('[data-instance-head]') as HTMLElement
    expect([...head.children].map((node) => node.getAttribute('data-head-part'))).toEqual([
      'broken',
      'provider',
      'delete',
    ])
    expect(head.querySelector('[data-head-part="dot"]')).toBeNull()
    expect(head.querySelector('[data-instance-kind]')).toBeNull()
  })
})

describe('类型级契约（编译期断言）', () => {
  it('全部成立', () => {
    expect(TYPE_CONTRACTS.every(Boolean)).toBe(true)
  })
})
