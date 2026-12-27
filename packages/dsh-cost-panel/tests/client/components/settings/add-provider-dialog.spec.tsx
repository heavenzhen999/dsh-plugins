/**
 * 新增实例弹窗的两级选择：关态不靠「有 disabled 属性」自证（同时断言点了回调计数仍为 0）、齐备后逐字核对载荷恰两项、不预填不推断、不按 provider 收窄候选、缺项点名到具体哪一级。
 *
 * @module dsh-cost-panel/tests/client/components/settings/add-provider-dialog
 */
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'
import { type ConfigProviderKind } from '../../../../src/shared/types/index.ts'
import { CONFIG_PROVIDER_KINDS, PROVIDER_LABELS } from '../../../../src/shared/constants.ts'
import type { ProviderCandidate, ProviderUnavailableView } from '../../../../src/shared/protocol.ts'
import { KEY, zh } from '../../../../src/client/i18n/index.ts'
import {
  AddProviderDialog,
  type AddProviderChoice,
  type AddProviderDialogProps,
} from '../../../../src/client/components/settings/add-provider-dialog.tsx'
import { fill } from '../../../../src/client/components/settings/settings-model.ts'

afterEach(() => {
  cleanup()
})

const DICT: Record<string, string> = { ...SHELL_TEXT_ZH, ...zh }
const t = (key: string): string => DICT[key] ?? key

const PROVIDERS: readonly ProviderCandidate[] = [
  { providerId: 'deepseek', label: PROVIDER_LABELS.deepseek ?? 'deepseek' },
  { providerId: 'open-design', label: PROVIDER_LABELS['open-design'] ?? 'open-design' },
]
const KINDS: readonly ConfigProviderKind[] = CONFIG_PROVIDER_KINDS

interface Rendered {
  onConfirm: ReturnType<typeof vi.fn>
  onCancel: ReturnType<typeof vi.fn>
}

function renderDialog(over: Partial<AddProviderDialogProps> = {}): Rendered {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  render(
    <AddProviderDialog providers={PROVIDERS} kinds={KINDS} t={t} onConfirm={onConfirm} onCancel={onCancel} {...over} />,
  )
  return { onConfirm, onCancel }
}

/** 弹窗根节点 = **宿主弹窗的 dialog 面**：新增实例由宿主 `Modal` 承载，包内自绘的 `data-add-dialog` 根已退场。 */
function dialog(): HTMLElement {
  const node = document.querySelector('[role="dialog"][aria-modal="true"]')
  if (node === null) throw new Error('弹窗未渲染（宿主弹窗节点缺失）')
  return node as HTMLElement
}

/** 宿主弹窗的遮罩层：portal 根里与 dialog 同级、`aria-hidden` 的那一个（点它 = 点遮罩）。 */
function maskOf(): HTMLElement {
  const siblings = [...(dialog().parentElement?.children ?? [])]
  const mask = siblings.find((node) => node !== dialog() && node.getAttribute('aria-hidden') === 'true')
  if (mask === undefined) throw new Error('宿主弹窗缺遮罩层（与 dialog 同级的 aria-hidden 节点）')
  return mask as HTMLElement
}

function confirm(): HTMLButtonElement {
  const node = dialog().querySelector('[data-add-dialog-action="confirm"]')
  if (node === null) throw new Error('确认按钮未渲染')
  return node as HTMLButtonElement
}

function triggerOf(level: 'provider' | 'kind'): HTMLElement {
  return screen.getByTestId(`add-dialog-${level}`)
}

function missingOf(level: 'providers' | 'kinds'): HTMLElement | null {
  return dialog().querySelector(`[data-add-dialog-missing="${level}"]`)
}

function choose(level: 'provider' | 'kind', option: string): void {
  fireEvent.click(triggerOf(level))
  fireEvent.click(screen.getByRole('menuitem', { name: option }))
}

function optionsOf(level: 'provider' | 'kind'): string[] {
  fireEvent.click(triggerOf(level))
  const names = screen.queryAllByRole('menuitem').map((item) => item.textContent ?? '')
  fireEvent.click(triggerOf(level))
  return names
}

describe('6.1 两级选择 · 确认关态（需求 1.2 / 1.4）', () => {
  it('C1 三项未齐的每一档：确认钮 `disabled` 为真且点击不交回任何选择', () => {
    const { onConfirm } = renderDialog()

    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(0)

    choose('provider', PROVIDERS[0].label)
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(0)

    cleanup()
    const second = renderDialog()
    choose('kind', PROVIDER_LABELS['opencode-go'] ?? 'opencode-go')
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(second.onConfirm).toHaveBeenCalledTimes(0)
  })

  it('C2 两项齐备后：确认钮转开态，点击恰交回 1 次且载荷逐字等于两项选择', () => {
    const { onConfirm } = renderDialog()

    // host 按提交的两项直接建实例、不做配对校验——本用例纯渲染、不发任何请求，
    choose('provider', PROVIDERS[1].label)
    choose('kind', PROVIDER_LABELS.deepseek ?? 'deepseek')
    // 开态是「能点」的前提，也是 C1 的反向自证（否则 C1 可能恒真）。
    expect(confirm().disabled).toBe(false)

    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(1)
    const expected: AddProviderChoice = { sourceProviderId: 'open-design', kind: 'deepseek' }
    // 逐字核对：多带任何键（label / credentialRef / thresholds）在此转红。
    expect(onConfirm.mock.calls[0]).toEqual([expected])
    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(2)
  })
})

describe('6.1 两级选择 · 额度类型不预填、不推断（需求 1.2）', () => {
  it('C3 未选 → 选定 provider 后第二级仍为空、确认仍关态（不预填、不推断）', () => {
    renderDialog()

    const placeholder = t(KEY.instancePickerPlaceholder)
    /**
     * 第二级「未选」的可见证据 = trigger 文案仍是占位。
     * 不用「弹窗全文不含额度类型名」这类扫描：品牌名与额度类型名同域（`deepseek` 两边都叫 DeepSeek），全文扫描会被它污染而误红。
     */
    const kindText = (): string => triggerOf('kind').textContent ?? ''

    expect(kindText()).toBe(placeholder)

    choose('provider', PROVIDERS[0].label)
    expect(triggerOf('provider').textContent).toBe(PROVIDERS[0].label)

    expect(kindText()).toBe(placeholder)
    expect(confirm().disabled).toBe(true)

    choose('provider', PROVIDERS[1].label)
    expect(kindText()).toBe(placeholder)
    expect(confirm().disabled).toBe(true)

    // ⑤ 反向自证：同一个探测手段在「真的选了」时必须变化——否则 ①③④ 可能恒真。
    const chosen = PROVIDER_LABELS.deepseek ?? 'deepseek'
    choose('kind', chosen)
    expect(kindText()).toBe(chosen)
    expect(confirm().disabled).toBe(false)
  })

  it('C4 第一级按候选表直传逐项落成菜单项、第二级不按 provider 收窄', () => {
    // host 都照收（不校验配对），本用例不经 host、也不发请求。
    renderDialog()

    //    弹窗若自行按可读性二次过滤，只会有 1 项，在此转红。
    expect(optionsOf('provider')).toEqual(PROVIDERS.map((candidate) => candidate.label))
    expect(optionsOf('provider')).toHaveLength(2)

    const before = optionsOf('kind')
    expect(before).toHaveLength(KINDS.length)

    // ② 选定一家后：选项数不变（按 provider 过滤会给 1 项，在此转红）。
    choose('provider', PROVIDERS[0].label)
    const after = optionsOf('kind')
    expect(after).toHaveLength(KINDS.length)

    // ③ 且选项集合本身不变（不是「数量对但内容被换」）：与①的实测列表逐项比对。
    expect(after).toEqual(before)
  })
})

describe('6.1 两级选择 · 缺项点名（需求 1.4）', () => {
  it('C5 三档缺项各自点名：provider 空 / 额度类型空 / 两者都空', () => {
    renderDialog({ providers: [] })
    expect(missingOf('providers')?.textContent).toBe(t(KEY.instanceNoProviders))
    expect(missingOf('kinds')).toBeNull()
    expect(confirm().disabled).toBe(true)
    cleanup()

    const kindsEmpty = renderDialog({ kinds: [] })
    expect(missingOf('kinds')?.textContent).toBe(t(KEY.instanceNoKinds))
    expect(missingOf('providers')).toBeNull()
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(kindsEmpty.onConfirm).toHaveBeenCalledTimes(0)
    cleanup()

    renderDialog({ providers: [], kinds: [] })
    const providerNote = missingOf('providers')?.textContent
    const kindNote = missingOf('kinds')?.textContent
    expect(providerNote).toBe(t(KEY.instanceNoProviders))
    expect(kindNote).toBe(t(KEY.instanceNoKinds))
    expect(providerNote).not.toBe(kindNote)
    expect(confirm().disabled).toBe(true)
  })

  it('C6 缺项与「已选一项」组合仍保持关态：provider 空时选不了、额度类型选了也不开确认', () => {
    const { onConfirm } = renderDialog({ providers: [] })
    expect(optionsOf('provider')).toHaveLength(0)
    choose('kind', PROVIDER_LABELS.deepseek ?? 'deepseek')
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(0)
  })

  it('C9 两处缺项说明也经 `t()` 取（哨兵替身）：硬编码中文在此必然转红', () => {
    /** 真字典比对对「说明块被硬编码」恒真（`toBe(t(KEY.x))` 与写死同值），故换哨兵 `t`：只要不走 `t()`，拿到的就不是 `⟦key⟧`。 */
    const sentinel = (key: string): string => `⟦${key}⟧`

    renderDialog({ t: sentinel, providers: [] })
    expect(missingOf('providers')?.textContent).toBe(`⟦${KEY.instanceNoProviders}⟧`)
    cleanup()

    // ② 额度类型缺：同上，且用的是**另一个**键（两档不得复用同一句说明）。
    renderDialog({ t: sentinel, kinds: [] })
    expect(missingOf('kinds')?.textContent).toBe(`⟦${KEY.instanceNoKinds}⟧`)
    cleanup()

    renderDialog({ t: sentinel, providers: [], kinds: [] })
    const providerNote = missingOf('providers')?.textContent
    const kindNote = missingOf('kinds')?.textContent
    expect(providerNote).toBe(`⟦${KEY.instanceNoProviders}⟧`)
    expect(kindNote).toBe(`⟦${KEY.instanceNoKinds}⟧`)
    expect(providerNote).not.toBe(kindNote)
  })
})

/**
 * 取某节点内**自由文本可编辑控件**：`input` / `textarea` / `select` / 任意 `[contenteditable]` / `[role=textbox]`，这五类之外没有别的「能改一个值」。
 */
function editableControlsIn(root: ParentNode): Element[] {
  return Array.from(root.querySelectorAll('input, textarea, select, [contenteditable], [role="textbox"]'))
}

function interactiveControlsIn(root: ParentNode): Element[] {
  return Array.from(root.querySelectorAll('button, [role="menuitem"], [role="option"], [role="checkbox"], a[href]'))
}

/** 宿主弹窗 chrome 的控件（关闭钮）：既不带本包的选择器 testid，也不带本包的动作用途位。 */
function hostChromeControls(): Element[] {
  return interactiveControlsIn(dialog()).filter(
    (node) => node.getAttribute('data-testid') === null && node.getAttribute('data-add-dialog-action') === null,
  )
}

describe('6.2 provider 只读约束（需求 1.7「不得允许编辑实例关联的 provider 本身」）', () => {
  it('D5 弹窗内零自由文本可编辑控件：provider 与额度类型的取值域只能来自候选表', () => {
    renderDialog()

    expect(editableControlsIn(dialog())).toHaveLength(0)

    const providerField = dialog().querySelector('[data-add-dialog-field="provider"]')
    if (providerField === null) throw new Error('弹窗缺少 provider 字段容器')
    const interactive = interactiveControlsIn(providerField)
    expect(interactive).toHaveLength(1)
    expect(interactive[0]).toBe(triggerOf('provider'))
    expect(interactive[0]?.getAttribute('aria-label')).toBe(t(KEY.instancePickProvider))

    // ③ 全弹窗的可交互控件集合穷举：两 trigger + 取消 + 确认，外加宿主弹窗 chrome 的关闭钮
    //    （宿主 Modal 自带 head 行，不属于包内控件），再无第六个。多出一个「编辑 provider」的
    const controls = interactiveControlsIn(dialog())
    expect(controls).toHaveLength(5)
    expect(controls.every((node) => node.tagName === 'BUTTON')).toBe(true)
    const testIds = controls.flatMap((node) => {
      const id = node.getAttribute('data-testid')
      return id === null ? [] : [id]
    })
    expect(testIds).toEqual(['add-dialog-provider', 'add-dialog-kind'])
    const actions = controls.flatMap((node) => {
      const action = node.getAttribute('data-add-dialog-action')
      return action === null ? [] : [action]
    })
    expect(actions).toEqual(['cancel', 'confirm'])
    expect(hostChromeControls()).toHaveLength(1)
    expect(hostChromeControls()[0]?.getAttribute('aria-label')).toBe(t(KEY.instanceClose))
  })

  it('D6 逐个点遍弹窗内全部可交互控件（每轮独立渲染）：provider 取值始终不出候选表，载荷仍是选中那家', () => {
    const chosen = PROVIDERS[1]
    const allowed = new Set([chosen.label, t(KEY.instancePickProvider)])

    // 宿主的关闭钮不带 `data-testid`，故不计入（它属于弹窗 chrome，不是包内交互面）。
    renderDialog()
    const count = interactiveControlsIn(dialog()).filter((node) => node.getAttribute('data-testid') !== null).length
    expect(count).toBeGreaterThanOrEqual(2)
    cleanup()

    for (let index = 0; index < count; index += 1) {
      const round = renderDialog()
      choose('provider', chosen.label)

      // ① 每轮独立点一个控件（不共享状态，故点击顺序不会互相污染）。
      const target = interactiveControlsIn(dialog()).filter((node) => node.getAttribute('data-testid') !== null)[index]
      if (target === undefined) throw new Error(`第 ${index} 个可交互控件不存在`)
      fireEvent.click(target)

      expect(allowed.has(triggerOf('provider').textContent ?? '')).toBe(true)

      for (const level of ['provider', 'kind'] as const) {
        if (triggerOf(level).getAttribute('aria-expanded') === 'true') fireEvent.click(triggerOf(level))
      }
      expect(screen.queryAllByRole('menuitem')).toHaveLength(0)
      choose('kind', PROVIDER_LABELS.deepseek ?? 'deepseek')
      fireEvent.click(confirm())

      expect(round.onConfirm).toHaveBeenCalledTimes(1)
      expect(round.onConfirm.mock.calls[0]?.[0]).toEqual({ sourceProviderId: chosen.providerId, kind: 'deepseek' })
      cleanup()
    }
  })

  it('D10 反向自证：探测手段有效——人为塞一个 `input` 后同一函数必须探到它', () => {
    // D5 的「长度为 0」就会恒真。这里在同一个弹窗里注入一个 input，断言探测会变红。
    renderDialog()
    expect(editableControlsIn(dialog())).toHaveLength(0)

    const injected = document.createElement('input')
    injected.setAttribute('aria-label', 'provider')
    dialog().appendChild(injected)

    expect(editableControlsIn(dialog())).toHaveLength(1)
    expect(editableControlsIn(dialog())[0]).toBe(injected)
  })
})

describe('6.1 两级选择 · 取消与文案来源', () => {
  it('C7 取消只交回 onCancel 一次，不触发 onConfirm（已选两项也不创建）', () => {
    const { onConfirm, onCancel } = renderDialog()
    choose('provider', PROVIDERS[0].label)
    choose('kind', PROVIDER_LABELS.deepseek ?? 'deepseek')

    const cancel = dialog().querySelector('[data-add-dialog-action="cancel"]')
    if (cancel === null) throw new Error('取消按钮未渲染')
    fireEvent.click(cancel)

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledTimes(0)
  })

  it('C8 全部文案经 `t()` 取（哨兵替身）：标题 / 两级标签 / 说明行 / 两钮都是哨兵串', () => {
    const sentinel = (key: string): string => `⟦${key}⟧`
    renderDialog({ t: sentinel })

    const html = dialog().textContent ?? ''
    for (const key of [
      KEY.instanceAddTitle,
      KEY.instancePickProvider,
      KEY.instancePickKind,
      KEY.instancePickerHint,
      KEY.instanceCancel,
      KEY.instanceConfirm,
    ]) {
      expect(html, `缺少哨兵文案 ${key}`).toContain(`⟦${key}⟧`)
    }
    expect(triggerOf('provider').textContent).toBe(`⟦${KEY.instancePickProvider}⟧`)
    expect(triggerOf('kind').textContent).toBe(`⟦${KEY.instancePickerPlaceholder}⟧`)
  })
})

/**
 * 不可选说明行（需求 1.5）四条判据各针对一种「沉默失败」：两条成对（只断言两段文案各自出现过，写成「第一条原因配第二条 label」也全绿）、逐条挂在带 `data-add-dialog-unavail` 的节点上。
 */
describe('15.1 / 15.2 不可选说明行（需求 1.5）', () => {
  const UNAVAILABLE: readonly ProviderUnavailableView[] = [
    { providerId: 'kimi', label: 'Kimi', reason: 'account-credential' },
    { providerId: 'zhipu', label: '智谱', reason: 'no-credentials' },
  ]

  function noteOf(): Element {
    const node = dialog().querySelector('[data-add-dialog-unavailable]')
    if (node === null) throw new Error('不可选说明行未渲染')
    return node
  }

  function noteOrNull(): Element | null {
    return dialog().querySelector('[data-add-dialog-unavailable]')
  }

  function reasonKeyOf(reason: ProviderUnavailableView['reason']): string {
    return reason === 'account-credential'
      ? KEY.instanceUnavailableReasonAccountCredential
      : KEY.instanceUnavailableReasonNoCredentials
  }

  it('U1 两条不可选条目：说明行逐条含 label 与各自原因，且位于两级选择之下', () => {
    renderDialog({ unavailable: UNAVAILABLE })
    const note = noteOf()

    const text = note.textContent ?? ''
    expect(text).toContain(t(KEY.instanceUnavailableReasonAccountCredential))
    expect(text).toContain(t(KEY.instanceUnavailableReasonNoCredentials))

    // ② 逐条成对：第 i 条目文本 = 该条 label + 该条自己的原因（写反或串台在此转红）。
    const items = Array.from(note.querySelectorAll('[data-add-dialog-unavailable-item]'))
    expect(items).toHaveLength(UNAVAILABLE.length)
    for (const [index, entry] of UNAVAILABLE.entries()) {
      const itemText = items[index]?.textContent ?? ''
      expect(itemText, `第 ${index + 1} 条缺 label「${entry.label}」`).toContain(entry.label)
      expect(itemText, `第 ${index + 1} 条原因错档`).toContain(t(reasonKeyOf(entry.reason)))
      const wrong =
        entry.reason === 'account-credential'
          ? t(KEY.instanceUnavailableReasonNoCredentials)
          : t(KEY.instanceUnavailableReasonAccountCredential)
      expect(itemText, `第 ${index + 1} 条混入了另一档原因`).not.toContain(wrong)
    }

    const kindField = dialog().querySelector('[data-add-dialog-field="kind"]')
    if (kindField === null) throw new Error('弹窗缺少额度类型字段容器')
    expect(kindField.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  it('U2 零条不可选条目（空数组 / 键缺席）→ 该行不渲染，不是渲染空行', () => {
    renderDialog({ unavailable: [] })
    expect(noteOrNull()).toBeNull()
    cleanup()

    // ② 键缺席：旧 host 不认这个字段，`props.unavailable` 为 `undefined`。
    renderDialog()
    expect(noteOrNull()).toBeNull()
  })

  it('U3 有内容时行内可交互控件数量为零：不可点击、不可展开为选项、不可聚焦', () => {
    renderDialog({ unavailable: UNAVAILABLE })
    const note = noteOf()

    expect(interactiveControlsIn(note)).toHaveLength(0)
    expect(editableControlsIn(note)).toHaveLength(0)

    expect(note.querySelectorAll('button, a, input, select, [role="button"], [tabindex]')).toHaveLength(0)

    expect(
      note.querySelectorAll('[role="button"], [tabindex], [role="listbox"], [role="option"], [role="menu"]'),
    ).toHaveLength(0)

    // ④ 反向自证：整窗可交互控件仍恰 5 个（两 trigger + 取消 + 确认 + 宿主 chrome 的关闭钮）
    expect(interactiveControlsIn(dialog())).toHaveLength(5)
  })

  it('U4 两档原因各自映射到不同文案：同一 label 下逐档核对，且互不串台', () => {
    // 两条条目共用同一个 label，唯一差别是原因码 —— 两档映射写反、或都落到同一文案时，
    // 「两条文本相同」与「某条混入另一档原因」都会转红（只断言「有原因文本」抓不住）。
    const accountCredentialEntry: ProviderUnavailableView = {
      providerId: 'kimi',
      label: 'Kimi',
      reason: 'account-credential',
    }
    const noCredentialsEntry: ProviderUnavailableView = {
      providerId: 'zhipu',
      label: 'Kimi',
      reason: 'no-credentials',
    }
    renderDialog({ unavailable: [accountCredentialEntry, noCredentialsEntry] })

    const items = Array.from(noteOf().querySelectorAll('[data-add-dialog-unavailable-item]'))
    expect(items).toHaveLength(2)

    expect(items[0]?.textContent ?? '').toBe(
      fill(t(KEY.instanceUnavailableItem), {
        label: accountCredentialEntry.label,
        reason: t(KEY.instanceUnavailableReasonAccountCredential),
      }),
    )
    expect(items[1]?.textContent ?? '').toBe(
      fill(t(KEY.instanceUnavailableItem), {
        label: noCredentialsEntry.label,
        reason: t(KEY.instanceUnavailableReasonNoCredentials),
      }),
    )

    expect(t(KEY.instanceUnavailableReasonAccountCredential)).not.toBe(t(KEY.instanceUnavailableReasonNoCredentials))
    expect(items[0]?.textContent).not.toBe(items[1]?.textContent)

    expect(items[0]?.textContent ?? '').not.toContain(t(KEY.instanceUnavailableReasonNoCredentials))
    expect(items[1]?.textContent ?? '').not.toContain(t(KEY.instanceUnavailableReasonAccountCredential))
  })
})

/**
 * 5.2 通道 × 读数方案（需求 2.2 / 2.3 / 2.6 / 5.3）。
 *
 * 与 6.1 / 15.1 的分工：那两节证明「两级选择能跑、不可选行能读」；本节钉通道成员口径落地
 * 后的三件事——第一级是**通道**（任意 id，不限于面板固有五家）、第二级文案改称**读数方案**、
 * 候选与不可选两表直接取自接口（原因不按 id / 名字复算）。
 */
describe('5.2 通道 × 读数方案（需求 2.2 / 2.3 / 2.6 / 5.3）', () => {
  const CHANNELS: readonly ProviderCandidate[] = [
    { providerId: 'opencode-go-2', label: 'OpenCode Go 2' },
    { providerId: 'deepseek', label: 'DeepSeek' },
  ]

  it('S1 只选其一时确认钮禁用：只选通道、只选读数方案两档都不交回', () => {
    const channelOnly = renderDialog({ providers: CHANNELS })
    choose('provider', CHANNELS[0].label)
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(channelOnly.onConfirm).toHaveBeenCalledTimes(0)
    cleanup()

    const kindOnly = renderDialog({ providers: CHANNELS })
    choose('kind', PROVIDER_LABELS['opencode-go'] ?? 'opencode-go')
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(kindOnly.onConfirm).toHaveBeenCalledTimes(0)
  })

  it('S2 选 `opencode-go-2` 与读数方案 `opencode-go` 后可提交，载荷逐字为这两项', () => {
    const { onConfirm } = renderDialog({ providers: CHANNELS })

    choose('provider', CHANNELS[0].label)
    choose('kind', PROVIDER_LABELS['opencode-go'] ?? 'opencode-go')
    expect(confirm().disabled).toBe(false)

    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(1)
    const expected: AddProviderChoice = { sourceProviderId: 'opencode-go-2', kind: 'opencode-go' }
    expect(onConfirm.mock.calls[0]).toEqual([expected])
  })

  it('S3 第二级改称「读数方案」：字典四处与渲染面都不再有「额度类型」', () => {
    expect(zh[KEY.instancePickKind]).not.toContain('额度类型')
    expect(zh[KEY.instancePickerPlaceholder]).not.toContain('额度类型')
    expect(zh[KEY.instanceNoKinds]).not.toContain('额度类型')
    expect(zh[KEY.instancePickerHint]).not.toContain('额度类型')
    expect(zh[KEY.instancePickKind]).toContain('读数方案')
    expect(zh[KEY.instancePickerPlaceholder]).toContain('读数方案')
    expect(zh[KEY.instanceNoKinds]).toContain('读数方案')

    renderDialog({ providers: CHANNELS })
    expect(dialog().textContent ?? '').toContain(t(KEY.instancePickKind))
    expect(triggerOf('kind').textContent).toBe(t(KEY.instancePickerPlaceholder))
    expect(dialog().textContent ?? '').not.toContain('额度类型')
  })

  it('S4 通道候选为空：说明该级缺项、下拉零项、确认禁用，不可选条目照常逐条列出', () => {
    const blocked: readonly ProviderUnavailableView[] = [
      { providerId: 'kimi', label: 'Kimi', reason: 'account-credential' },
    ]
    const { onConfirm } = renderDialog({ providers: [], unavailable: blocked })

    expect(missingOf('providers')?.textContent).toBe(t(KEY.instanceNoProviders))
    expect(optionsOf('provider')).toHaveLength(0)
    expect(confirm().disabled).toBe(true)
    fireEvent.click(confirm())
    expect(onConfirm).toHaveBeenCalledTimes(0)

    const items = Array.from(dialog().querySelectorAll('[data-add-dialog-unavailable-item]'))
    expect(items).toHaveLength(blocked.length)
    expect(items[0]?.textContent ?? '').toContain(blocked[0]?.label ?? '')
  })

  it('S5 不可选原因逐条取自接口下发，不按通道 id / 名字复算', () => {
    const unavailableList: readonly ProviderUnavailableView[] = [
      { providerId: 'opencode-go-2', label: 'OpenCode Go 2', reason: 'no-credentials' },
      { providerId: 'deepseek', label: 'DeepSeek', reason: 'account-credential' },
    ]
    renderDialog({ providers: CHANNELS, unavailable: unavailableList })

    const items = Array.from(dialog().querySelectorAll('[data-add-dialog-unavailable-item]'))
    expect(items).toHaveLength(unavailableList.length)
    expect(items[0]?.textContent ?? '').toBe(
      fill(t(KEY.instanceUnavailableItem), {
        label: 'OpenCode Go 2',
        reason: t(KEY.instanceUnavailableReasonNoCredentials),
      }),
    )
    expect(items[1]?.textContent ?? '').toBe(
      fill(t(KEY.instanceUnavailableItem), {
        label: 'DeepSeek',
        reason: t(KEY.instanceUnavailableReasonAccountCredential),
      }),
    )
  })
})

describe('2.3 宿主弹窗承载（需求 10.2）', () => {
  it('M1 渲染树里是宿主弹窗节点（aria-modal + portal 到 body），不是包内自绘弹层', () => {
    renderDialog()

    const modal = dialog()
    expect(modal.getAttribute('aria-modal')).toBe('true')
    expect(modal.parentElement?.parentElement).toBe(document.body)
    expect(document.querySelector('[data-add-dialog]')).toBeNull()
  })

  it('M2 不落在配置条目子树内：挂在 [data-plugin-config] 里渲染，弹窗仍门户到配置条目之外', () => {
    render(
      <section data-plugin-config="">
        <AddProviderDialog providers={PROVIDERS} kinds={KINDS} t={t} onCancel={vi.fn()} />
      </section>,
    )

    const entry = document.querySelector('[data-plugin-config]')
    if (entry === null) throw new Error('配置条目容器没有渲染')
    expect(entry.querySelector('[role="dialog"]')).toBeNull()
    expect(entry.contains(dialog())).toBe(false)
    expect(dialog().closest('[data-plugin-config]')).toBeNull()
  })

  it('M3 Esc 关闭一次（宿主弹窗的键盘出口）', () => {
    const onCancel = vi.fn()
    renderDialog({ onCancel })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('M4 遮罩点击关闭一次；点卡片内部不关（遮罩是宿主的 mask 层）', () => {
    const onCancel = vi.fn()
    renderDialog({ onCancel })

    fireEvent.click(dialog())
    expect(onCancel).not.toHaveBeenCalled()

    fireEvent.click(maskOf())
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
