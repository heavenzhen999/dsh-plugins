/**
 * 状态读数纯函数面：五支命名并四档（归并表穷尽 `Record`，新增命名不归类即编译失败）、四档各指到状态点的 state（包内不写色值）、说明句给出下一步动作；旧状态徽章不再渲染。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/status-tone
 */
import { describe, expect, it } from 'vitest'
import { KEY, en, zh } from '../../../../src/client/i18n/index.ts'
import {
  DOT_STATE_OF_TIER,
  TIER_OF_TONE,
  statusToneOf,
  statusTierOf,
  summaryOf,
  tierOf,
  type StatusTone,
  type StatusTier,
} from '../../../../src/client/components/settings/card-model.ts'
import type { ParseFailure } from '../../../../src/shared/paste.ts'
import type { StatusView } from '../../../../src/shared/server.ts'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key
const translateEn = (key: string): string => (en as Record<string, string>)[key] ?? key

function fill(template: string, vars: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => vars[name] ?? match)
}

const BANNED_COPY = ['粘贴', '配置原文', '配置 json', 'paste', 'configuration json', 'raw config'] as const

const TIERS: readonly StatusTier[] = ['gray', 'green', 'yellow', 'red']

const TONES: readonly StatusTone[] = ['idle', 'off', 'warn', 'ok', 'fail']

interface StatusBranch {
  branch: string
  status: StatusView
  tier: StatusTier
  summary: string
  action: string
}

const UNPARSED_FAILURES: readonly ParseFailure[] = [
  { kind: 'invalid-json', detail: 'Unexpected token }' },
  { kind: 'missing-servers', detail: 'missing servers' },
  { kind: 'missing-entry', expected: 'open-design' },
  { kind: 'invalid-field', field: 'servers.open-design.args', expected: 'array', actual: 'string' },
]

function unparsedBranch(failure: ParseFailure): StatusBranch {
  return {
    branch: `unparsed · ${failure.kind}`,
    status: { enabled: true, hasConfig: true, state: { kind: 'unparsed', failure } },
    tier: 'yellow',
    summary: zh[KEY.statusUnparsedHint],
    action: '测试',
  }
}

const BRANCHES: readonly StatusBranch[] = [
  {
    branch: 'idle · 从未配置',
    status: { enabled: false, hasConfig: false, state: { kind: 'idle' } },
    tier: 'gray',
    summary: zh[KEY.statusIdleHint],
    action: '测试',
  },
  {
    branch: 'idle · 已配置但停用',
    status: { enabled: false, hasConfig: true, state: { kind: 'idle' } },
    tier: 'gray',
    summary: zh[KEY.statusDisabledHint],
    action: '启用',
  },
  ...UNPARSED_FAILURES.map(unparsedBranch),
  {
    branch: 'connecting · 带命令（命令分支）',
    status: {
      enabled: true,
      hasConfig: true,
      state: { kind: 'connecting' },
      command: '/usr/local/bin/od-helper',
    },
    tier: 'gray',
    summary: '/usr/local/bin/od-helper',
    action: 'od-helper',
  },
  {
    branch: 'connecting · 无命令回退',
    status: { enabled: true, hasConfig: true, state: { kind: 'connecting' } },
    tier: 'gray',
    summary: zh[KEY.statusConnectingHint],
    action: '重试',
  },
  {
    branch: 'connected · 带命令（命令分支）',
    status: {
      enabled: true,
      hasConfig: true,
      state: { kind: 'connected', toolCount: 22 },
      command: '/usr/local/bin/od-helper',
    },
    tier: 'green',
    summary: '/usr/local/bin/od-helper',
    action: 'od-helper',
  },
  {
    branch: 'connected · 无命令回退',
    status: { enabled: true, hasConfig: true, state: { kind: 'connected', toolCount: 22 } },
    tier: 'green',
    summary: zh[KEY.statusConnectedHint],
    action: '调用',
  },
  {
    branch: 'failed',
    status: {
      enabled: true,
      hasConfig: true,
      state: { kind: 'failed', reason: 'daemon could not be discovered' },
      command: '/usr/local/bin/od-helper',
    },
    tier: 'red',
    summary: fill(zh[KEY.statusFailedHint], { reason: 'daemon could not be discovered' }),
    action: '启动',
  },
]

describe('2.7 · 五支命名并四档', () => {
  it('内部五名各自归入四档之一：idle / off 取灰，warn 取黄，ok 取绿，fail 取红', () => {
    expect(Object.keys(TIER_OF_TONE).sort()).toEqual([...TONES].sort())
    for (const tone of TONES) {
      expect(TIERS, `${tone} 归到了四档之外`).toContain(TIER_OF_TONE[tone])
    }
    expect(TIER_OF_TONE.idle).toBe('gray')
    expect(TIER_OF_TONE.off).toBe('gray')
    expect(TIER_OF_TONE.warn).toBe('yellow')
    expect(TIER_OF_TONE.ok).toBe('green')
    expect(TIER_OF_TONE.fail).toBe('red')
  })

  it('五个内部命名只归出四个档位（不做第五档，也不把命名个数当档位数）', () => {
    const used = new Set(TONES.map((tone) => TIER_OF_TONE[tone]))
    expect(used.size).toBe(4)
    expect([...used].sort()).toEqual([...TIERS].sort())
  })

  it('四档各指到宿主状态点的 state（灰 idle、绿 done、黄 warning、红 error）', () => {
    expect(Object.keys(DOT_STATE_OF_TIER).sort()).toEqual([...TIERS].sort())
    expect(DOT_STATE_OF_TIER).toEqual({
      gray: 'idle',
      green: 'done',
      yellow: 'warning',
      red: 'error',
    })
  })

  it('每个状态分支都归入四档之一，没有第五档、也没有无档可归的分支', () => {
    const seen = new Set<StatusTier>()
    for (const candidate of BRANCHES) {
      const tier = statusTierOf(candidate.status)
      expect(TIERS, `${candidate.branch} 落到了四档之外`).toContain(tier)
      expect(tier, `${candidate.branch} 的档位不符`).toBe(candidate.tier)
      expect(tierOf(statusToneOf(candidate.status)), `${candidate.branch} 的 tone 与 tier 不一致`).toBe(tier)
      expect(DOT_STATE_OF_TIER[tier], `${candidate.branch} 的状态点不符`).toBeDefined()
      seen.add(tier)
    }
    expect([...seen].sort()).toEqual([...TIERS].sort())
  })
})

describe('2.7 · 说明句给出下一步动作', () => {
  it('每个状态分支的说明句都带一个可执行动作，且与字典 / 命令取值逐字一致', () => {
    for (const candidate of BRANCHES) {
      const summary = summaryOf(candidate.status, translate)
      expect(summary.trim().length, `${candidate.branch} 没有说明句`).toBeGreaterThan(0)
      expect(summary, `${candidate.branch} 的说明句不是期望的取词`).toBe(candidate.summary)
      expect(summary, `${candidate.branch} 的说明句缺动作「${candidate.action}」`).toContain(candidate.action)
    }
  })

  it('状态兜底句不含粘贴 / 配置原文 / 配置 JSON 及英文对应词（zh / en）', () => {
    for (const [locale, t] of [
      ['zh', translate],
      ['en', translateEn],
    ] as const) {
      for (const candidate of BRANCHES) {
        const lower = summaryOf(candidate.status, t).toLowerCase()
        for (const term of BANNED_COPY) {
          expect(lower, `${locale}:${candidate.branch} 出现禁用词「${term}」`).not.toContain(term)
        }
      }
    }
  })

  it('命令分支缺命令时回退到带动作的说明键，而不是落到未配置句', () => {
    for (const state of [{ kind: 'connecting' }, { kind: 'connected', toolCount: 1 }] as const) {
      const summary = summaryOf({ enabled: true, hasConfig: true, state }, translate)
      expect(summary).not.toBe(zh[KEY.statusIdleHint])
      expect([zh[KEY.statusConnectingHint], zh[KEY.statusConnectedHint]]).toContain(summary)
    }
  })
})
