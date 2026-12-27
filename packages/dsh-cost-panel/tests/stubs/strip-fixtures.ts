/**
 * 额度条两份 spec 共用的渲染替身：只承载**替身数据**（翻译函数、实例投影、读数投影），不含任何判据；环境面在 `packages/dsh-cost-panel/tests/stubs/strip-env.ts`，`instance-strip-card.spec.tsx` 保留自己那份。
 *
 * @module dsh-cost-panel/tests/stubs/strip-fixtures
 */
import { DEFAULT_QUOTA_CONFIG } from '../../src/shared/config-runtime.ts'
import type { InstanceStateView } from '../../src/shared/protocol.ts'
import { zh } from '../../src/client/i18n/index.ts'
import type { StripQuotaReading } from '../../src/client/components/panels/instance-strip-card.tsx'

/** 本包中文字典（替身只查这一份，缺键回原文便于定位漏键）。 */
export const DICT: Record<string, string> = { ...zh }

/** 插值版查表翻译替身（与 `ctx.locale.bind(NS)` 同语义：`{name}` 逐项替换）。 */
export function translate(dict: Record<string, string>, key: string, params?: Record<string, unknown>): string {
  const raw = dict[key] ?? key
  if (params === undefined) return raw
  return raw.replace(/\{(\w+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`))
}

/** 组件 `t` 席位的替身（中文字典 + 插值）。 */
export const t = (key: string, params?: Record<string, unknown>): string => translate(DICT, key, params)

/** 实例替身：默认 = 订阅窗口类、已配凭据、默认阈值（5h 20 / 周 10 / 月 10）。 */
export function makeInstance(overrides: Partial<InstanceStateView> = {}): InstanceStateView {
  return {
    id: 'inst-a',
    label: 'OpenCode Go',
    sourceProviderId: 'opencode-go',
    kind: 'opencode-go',
    thresholds: { ...DEFAULT_QUOTA_CONFIG },
    ...overrides,
  }
}

/** 三窗口都远高于阈值的读数（全绿；改一个 `remainingPercent` 就能看出读数换了）。 */
export function okReading(overrides: Partial<StripQuotaReading> = {}): StripQuotaReading {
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
