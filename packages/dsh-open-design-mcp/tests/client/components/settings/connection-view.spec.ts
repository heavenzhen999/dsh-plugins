/**
 * Open Design 连接测试描述行的唯一取句处：测试进行中 > 保存读取失败 > 测试读取失败 / 测试错误 / 测试结果 > 状态读数档位句；按钮在测试中为「测试中…」并禁用，其余为动作词。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/connection-view
 */
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { KEY, en, zh } from '../../../../src/client/i18n/index.ts'
import {
  failureSentenceOf,
  openDesignConnectionViewOf,
} from '../../../../src/client/components/settings/connection-view.ts'
import type { SaveFailure } from '../../../../src/client/components/settings/save-gate.ts'
import type { DetectFailure, ProbeOutcome, StatusView } from '../../../../src/shared/server.ts'

const translate = (key: string): string => (zh as Record<string, string>)[key] ?? key
const translateEn = (key: string): string => (en as Record<string, string>)[key] ?? key

function fill(template: string, vars: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => vars[name] ?? match)
}

const BANNED_COPY = ['粘贴', '配置原文', '配置 json', 'paste', 'configuration json', 'raw config'] as const

function expectNoBannedCopy(text: string): void {
  const lower = text.toLowerCase()
  for (const term of BANNED_COPY) {
    expect(lower, `出现禁用词「${term}」`).not.toContain(term)
  }
}

const IDLE_STATUS: StatusView = { enabled: false, hasConfig: false, state: { kind: 'idle' } }

const CONNECTED: StatusView = {
  enabled: true,
  hasConfig: true,
  state: { kind: 'connected', toolCount: 22 },
  command: '/usr/local/bin/od-helper',
}

const PROBE_OK: ProbeOutcome = {
  ok: true,
  toolCount: 6,
  toolNames: ['od_read'],
  endpoint: '/tmp/od-sidecar.sock',
  durationMs: 1200,
}

const PROBE_FAIL_CONNECT: ProbeOutcome = {
  ok: false,
  stage: 'connect',
  timedOut: false,
  message: 'daemon could not be discovered',
}

const PROBE_FAIL_LIST_TIMEOUT: ProbeOutcome = {
  ok: false,
  stage: 'list',
  timedOut: true,
  message: 'handshake timed out',
}

const DETECT_FAILURES: ReadonlyArray<{
  failure: DetectFailure
  key: (typeof KEY)[
    | 'detectFailedNoInstall'
    | 'detectFailedUnreadable'
    | 'detectFailedEndpointMissing'
    | 'detectFailedNotSocket']
}> = [
  { failure: { kind: 'no-install', detail: '未找到安装信息' }, key: KEY.detectFailedNoInstall },
  { failure: { kind: 'unreadable-install', detail: '字段缺失' }, key: KEY.detectFailedUnreadable },
  { failure: { kind: 'endpoint-missing', candidates: ['/tmp/od.sock'] }, key: KEY.detectFailedEndpointMissing },
  { failure: { kind: 'endpoint-not-socket', candidates: ['/tmp/od.sock'] }, key: KEY.detectFailedNotSocket },
]

const SAVE_READ_FAILURE: SaveFailure = { kind: 'detect', failure: { kind: 'no-install', detail: '未找到' } }
const TEST_READ_FAILURE: SaveFailure = { kind: 'detect', failure: { kind: 'unreadable-install', detail: '字段缺失' } }
const TRANSPORT_FAILURE: SaveFailure = { kind: 'transport', message: 'network down' }

function view(overrides: Partial<Parameters<typeof openDesignConnectionViewOf>[0]> = {}) {
  return openDesignConnectionViewOf({
    busy: 'idle',
    probe: null,
    probeError: null,
    readFailure: null,
    saveFailure: null,
    status: CONNECTED,
    t: translate,
    ...overrides,
  })
}

describe('取句优先级与按钮态', () => {
  it('测试进行中优先于保存读取失败、测试读取失败与测试结果：按钮「测试中…」禁用、灰点', () => {
    const result = view({
      busy: 'testing',
      probe: PROBE_OK,
      probeError: KEY.testDraftInvalid,
      readFailure: TEST_READ_FAILURE,
      saveFailure: SAVE_READ_FAILURE,
      status: CONNECTED,
    })
    expect(result).toEqual({
      description: zh[KEY.testRunningTitle],
      statusTier: 'gray',
      buttonLabel: zh[KEY.buttonTesting],
      buttonDisabled: true,
    })
    expect(result.buttonLabel).toBe('测试中…')
  })

  it('非测试态按钮只含动作词「测试」，不因已有结果改成状态词或「重新测试」', () => {
    for (const probe of [null, PROBE_OK, PROBE_FAIL_CONNECT] as const) {
      const result = view({ probe })
      expect(result.buttonLabel).toBe(zh[KEY.buttonTest])
      expect(result.buttonLabel).toBe('测试')
      expect(result.buttonDisabled).toBe(false)
    }
  })

  it('busy 非 idle 且非测试中时按钮仍为动作词但禁用', () => {
    const result = view({ busy: 'saving' })
    expect(result.buttonLabel).toBe(zh[KEY.buttonTest])
    expect(result.buttonDisabled).toBe(true)
  })

  it('保存读取失败优先级高于测试读取失败、测试错误、测试结果与状态读数', () => {
    const result = view({
      saveFailure: SAVE_READ_FAILURE,
      readFailure: TEST_READ_FAILURE,
      probeError: KEY.testDraftInvalid,
      probe: PROBE_OK,
      status: CONNECTED,
    })
    expect(result.description).toBe(zh[KEY.detectFailedNoInstall])
    expect(result.statusTier).toBe('red')
    expect(result.buttonLabel).toBe(zh[KEY.buttonTest])
  })

  it('测试读取失败优先级高于测试错误、测试结果与状态读数', () => {
    const result = view({
      readFailure: TEST_READ_FAILURE,
      probeError: KEY.testDraftInvalid,
      probe: PROBE_OK,
      status: CONNECTED,
    })
    expect(result.description).toBe(zh[KEY.detectFailedUnreadable])
    expect(result.statusTier).toBe('red')
  })

  it('测试错误（probeError）优先于测试结果与状态读数', () => {
    const result = view({ probeError: KEY.testDraftInvalid, probe: PROBE_OK, status: CONNECTED })
    expect(result.description).toBe(zh[KEY.testDraftInvalid])
    expect(result.statusTier).toBe('red')
  })

  it('测试成功：结果句带工具数与耗时、绿点；测试失败：阶段 / 超时 / 原因与下一步、红点', () => {
    const success = view({ probe: PROBE_OK })
    expect(success.description).toBe(fill(zh[KEY.testSuccessTitle], { count: '6', duration: '1.2' }))
    expect(success.statusTier).toBe('green')

    const failed = view({ probe: PROBE_FAIL_CONNECT })
    expect(failed.description).toBe(
      fill(zh[KEY.testFailedSentence], { stage: zh[KEY.testStageConnect], message: PROBE_FAIL_CONNECT.message }),
    )
    expect(failed.description).toContain(zh[KEY.testStageConnect])
    expect(failed.description).toContain(PROBE_FAIL_CONNECT.message)
    expect(failed.description).not.toContain('等待超时')
    expect(failed.statusTier).toBe('red')

    const timeout = view({ probe: PROBE_FAIL_LIST_TIMEOUT })
    expect(timeout.description).toBe(
      fill(zh[KEY.testFailedTimeoutSentence], {
        stage: zh[KEY.testStageList],
        message: PROBE_FAIL_LIST_TIMEOUT.message,
      }),
    )
    expect(timeout.description).toContain(zh[KEY.testStageList])
    expect(timeout.description).toContain('等待超时')
    expect(timeout.description).toContain(PROBE_FAIL_LIST_TIMEOUT.message)
    expect(timeout.statusTier).toBe('red')
  })

  it('无结果时取状态读数档位句与档位（含未测试说明与命令分支）', () => {
    expect(view({ status: IDLE_STATUS })).toMatchObject({
      description: zh[KEY.statusIdleHint],
      statusTier: 'gray',
    })
    expect(view({ status: CONNECTED })).toMatchObject({
      description: '/usr/local/bin/od-helper',
      statusTier: 'green',
    })
  })
})

describe('读取失败映射', () => {
  it('DetectFailure 四支各自映射到原因与下一步的描述句，且 zh / en 不含禁用词', () => {
    for (const item of DETECT_FAILURES) {
      const sentence = failureSentenceOf({ kind: 'detect', failure: item.failure }, translate)
      expect(sentence).toBe(zh[item.key])
      expect(sentence).toContain('重试')
      expectNoBannedCopy(sentence)
      const sentenceEn = failureSentenceOf({ kind: 'detect', failure: item.failure }, translateEn)
      expect(sentenceEn).toBe(en[item.key])
      expect(sentenceEn.toLowerCase()).toContain('retry')
      expectNoBannedCopy(sentenceEn)
    }
  })

  it('网络层 / 传输失败把原因带进描述句并给出下一步；字典键原因按当前语言译出', () => {
    const raw = failureSentenceOf(TRANSPORT_FAILURE, translate)
    expect(raw).toBe(fill(zh[KEY.readFailedTransport], { message: 'network down' }))
    expect(raw).toContain('network down')
    expect(raw).toContain('重试')
    expectNoBannedCopy(raw)

    const keyed = failureSentenceOf({ kind: 'transport', message: KEY.fetchUnavailable }, translate)
    expect(keyed).toBe(fill(zh[KEY.readFailedTransport], { message: zh[KEY.fetchUnavailable] }))
    expect(keyed).not.toContain(KEY.fetchUnavailable)

    const keyedEn = failureSentenceOf({ kind: 'transport', message: KEY.fetchUnavailable }, translateEn)
    expect(keyedEn).toBe(fill(en[KEY.readFailedTransport], { message: en[KEY.fetchUnavailable] }))
    expectNoBannedCopy(keyedEn)
  })

  it('保存读取失败与测试读取失败都显示同一失败句（按失败对象取词）', () => {
    expect(view({ saveFailure: SAVE_READ_FAILURE }).description).toBe(zh[KEY.detectFailedNoInstall])
    expect(view({ readFailure: TEST_READ_FAILURE }).description).toBe(zh[KEY.detectFailedUnreadable])
  })
})

describe('旧结果详情与旧文案键清理', () => {
  const settingsPath = (file: string): string =>
    fileURLToPath(new URL(`../../../../src/client/components/settings/${file}`, import.meta.url))

  it('旧结果详情组件 probe-result.tsx 与结果详情样式已删除', () => {
    expect(existsSync(settingsPath('probe-result.tsx'))).toBe(false)
    const css = readFileSync(settingsPath('settings-card.module.css'), 'utf8')
    expect(css).not.toMatch(/\.result\b|\.resultText|\.resultHead|\.mono\b|\.chips\b|\.chip\b|\.chipMore\b/)
  })

  it('旧结果详情句键与旧错误句键已从 KEY 移除，结果句键由连接视图保留', () => {
    const keys = KEY as Record<string, string>
    for (const removed of [
      'testRunningHint',
      'testMore',
      'testEndpointSuccess',
      'errorNoConfig',
      'errorUnparsed',
      'testFailedTitle',
      'testFailedBody',
      'testTimedOut',
    ]) {
      expect(Object.hasOwn(keys, removed), `KEY 仍含旧键 ${removed}`).toBe(false)
    }
    for (const kept of [
      'testRunningTitle',
      'testSuccessTitle',
      'testFailedSentence',
      'testFailedTimeoutSentence',
      'testStageConnect',
      'testStageList',
      'testDraftInvalid',
    ]) {
      expect(Object.hasOwn(keys, kept), `KEY 缺少结果句键 ${kept}`).toBe(true)
    }
  })
})
