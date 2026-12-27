/**
 * 三面以通道标识署名：标题取 `CHANNEL_LABELS[id] ?? id`、不拿读数方案的品牌名顶替、撞名时各自追加通道标识后缀（同一通道的多条实例标题逐字一致）；判据全落在真实渲染的 DOM 文本上。
 *
 * @module dsh-cost-panel/tests/client/channel-label-display
 */
// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_QUOTA_CONFIG } from '../src/shared/config-runtime.ts'
import { CHANNEL_LABELS, PROVIDER_LABELS } from '../src/shared/constants.ts'
import type { ChannelId } from '../src/shared/types/index.ts'
import type { InstanceStateView } from '../src/shared/protocol.ts'
import { channelLabel } from '../src/client/behaviors/channel-label.ts'
import { ConfigProviderCard } from '../src/client/components/settings/config-provider-card.tsx'
import { InstanceStripCard } from '../src/client/components/panels/instance-strip-card.tsx'
import { InstanceDialog } from '../src/client/components/panels/instance-dialog.tsx'
import { makeInstance, t } from './stubs/strip-fixtures.ts'

afterEach(() => {
  cleanup()
})

function unnamed(id: string, channel: ChannelId, kind: InstanceStateView['kind']): InstanceStateView {
  return makeInstance({ id, label: '', sourceProviderId: channel, kind })
}

function cardProviderText(instance: InstanceStateView, peers: readonly ChannelId[]): string {
  render(
    <ConfigProviderCard
      instance={instance}
      thresholds={{ ...DEFAULT_QUOTA_CONFIG }}
      t={t}
      disabled={false}
      statusOf={() => ({ status: 'idle', statusText: undefined })}
      onNameDraft={vi.fn()}
      onLimitModeDraft={vi.fn()}
      onThresholdDraft={vi.fn()}
      onResetDraft={vi.fn()}
      onDelete={vi.fn()}
      peers={peers}
    />,
  )
  return document.querySelector('[data-instance-provider]')?.textContent ?? ''
}

function stripNameText(instances: readonly InstanceStateView[]): string {
  render(<InstanceStripCard instances={instances} t={t} carouselMs={0} />)
  return document.querySelector('[data-strip-name]')?.textContent ?? ''
}

function dialogProviderTexts(instances: readonly InstanceStateView[]): string[] {
  render(<InstanceDialog instances={instances} t={t} quotaOf={() => undefined} />)
  return [...document.querySelectorAll('[data-dialog-provider]')].map((node) => node.textContent ?? '')
}

describe('channelLabel · 通道显示名与撞名后缀', () => {
  it('已登记通道取通道显示名，未登记回落通道原名', () => {
    expect(channelLabel('opencode-go', [])).toBe(CHANNEL_LABELS['opencode-go'])
    expect(channelLabel('my-gateway', [])).toBe('my-gateway')
  })

  it('不拿方案品牌名顶替通道名（需求 5.4）', () => {
    // `deepseek` 是读数方案键，不是已登记通道：标题必须是通道原名而不是 `DeepSeek`。
    expect(CHANNEL_LABELS.deepseek).toBeUndefined()
    expect(channelLabel('deepseek', [])).toBe('deepseek')
    expect(channelLabel('deepseek', [])).not.toBe(PROVIDER_LABELS.deepseek)
  })

  it('同一列表内两条通道显示名相同时，冲突项各自追加通道标识后缀', () => {
    const peers: readonly ChannelId[] = ['openrouter', 'OpenRouter']
    expect(channelLabel('openrouter', peers)).toBe('OpenRouter · openrouter')
    expect(channelLabel('OpenRouter', peers)).toBe('OpenRouter · OpenRouter')
    expect(CHANNEL_LABELS.openrouter).toBe('OpenRouter')
  })

  it('同一通道的多条实例标题逐字一致（后缀不按实例数追加）', () => {
    const peers: readonly ChannelId[] = ['opencode-go', 'opencode-go']
    expect(channelLabel('opencode-go', peers)).toBe('OpenCode Go')
  })
})

describe('三面标题 = 通道显示名', () => {
  it('实例卡：缺失显示名时回落通道原名，不出现方案品牌名', () => {
    expect(cardProviderText(unnamed('inst-a', 'my-gateway', 'deepseek'), ['my-gateway'])).toBe('my-gateway')
  })

  it('实例卡：同一方案的两条通道标题不同', () => {
    const peers: readonly ChannelId[] = ['opencode-go', 'opencode-go-2']
    const registered = cardProviderText(unnamed('inst-a', 'opencode-go', 'opencode-go'), peers)
    cleanup()
    const selfHosted = cardProviderText(unnamed('inst-b', 'opencode-go-2', 'opencode-go'), peers)
    expect(registered).toBe('OpenCode Go')
    expect(selfHosted).toBe('opencode-go-2')
    expect(selfHosted).not.toBe(registered)
  })

  it('实例卡：两条撞名的通道并列仍可区分', () => {
    const peers: readonly ChannelId[] = ['openrouter', 'OpenRouter']
    const first = cardProviderText(unnamed('inst-a', 'openrouter', 'openrouter'), peers)
    cleanup()
    const second = cardProviderText(unnamed('inst-b', 'OpenRouter', 'openrouter'), peers)
    expect(first).not.toBe(second)
    expect(first.endsWith(' · openrouter')).toBe(true)
    expect(second.endsWith(' · OpenRouter')).toBe(true)
  })

  it('Sidebar 条：未命名实例的名字是通道显示名，撞名时带通道标识后缀', () => {
    expect(stripNameText([unnamed('inst-a', 'my-gateway', 'openrouter')])).toBe('my-gateway')

    cleanup()
    expect(
      stripNameText([unnamed('inst-a', 'openrouter', 'openrouter'), unnamed('inst-b', 'OpenRouter', 'openrouter')]),
    ).toBe('OpenRouter · openrouter')
  })

  it('详情弹层：两段标题各取自己通道的显示名，撞名时逐段可区分', () => {
    expect(dialogProviderTexts([unnamed('inst-a', 'my-gateway', 'openrouter')])).toEqual(['my-gateway'])

    cleanup()
    const texts = dialogProviderTexts([
      unnamed('inst-a', 'openrouter', 'openrouter'),
      unnamed('inst-b', 'OpenRouter', 'openrouter'),
    ])
    expect(texts).toEqual(['OpenRouter · openrouter', 'OpenRouter · OpenRouter'])
    expect(new Set(texts).size).toBe(2)
  })
})
