/**
 * 卡片状态容器：测试先读一次最新安装信息，再以最新配置格式化体发测试；读取失败不发测试、不写配置；回拉状态不覆盖测试结果或读取失败。
 *
 * @module dsh-open-design-mcp/tests/client/components/settings/card-model
 */
import { describe, expect, it } from 'vitest'
import { CardApiError } from '../../../../src/client/components/settings/card-api.ts'
import { KEY } from '../../../../src/client/i18n/index.ts'
import {
  IDLE_STATUS,
  createCardStore,
  formatPastedConfig,
  parsePastedConfig,
  type CardApi,
  type CardStore,
  type CardModel,
} from '../../../../src/client/components/settings/card-model.ts'
import { formatPastedConfig as sharedFormat, parsePastedConfig as sharedParse } from '../../../../src/shared/paste.ts'
import type { DetectOutcome, ProbeOutcome, StatusView } from '../../../../src/shared/server.ts'

const CONNECTED: StatusView = {
  enabled: true,
  hasConfig: true,
  state: { kind: 'connected', toolCount: 22 },
  command: '/usr/local/bin/od-helper',
}

const DETECT_OK: DetectOutcome = {
  ok: true,
  server: {
    name: 'open-design',
    command: '/latest/Open Design.app/Contents/MacOS/Open Design',
    args: ['/latest/daemon-cli.mjs', 'mcp'],
    env: { OD_DATA_DIR: '/latest/od-data' },
    scriptPath: '/latest/daemon-cli.mjs',
    dataDir: '/latest/od-data',
  },
  endpoint: '/tmp/latest.sock',
  notes: [],
}

const LATEST_BODY = formatPastedConfig(DETECT_OK.server)

const DETECT_FAILURE = { kind: 'no-install' as const, detail: '未找到安装信息' }

const DETECT_FAILED: DetectOutcome = {
  ok: false,
  failure: DETECT_FAILURE,
}

const OK_PROBE: ProbeOutcome = {
  ok: true,
  toolCount: 22,
  toolNames: ['od_read'],
  endpoint: '/tmp/od-sidecar.sock',
  durationMs: 90,
}

function makeApi(): {
  api: CardApi
  statusCalls: () => number
  detectCalls: () => number
  testCalls: () => number
  testBodies: () => (string | undefined)[]
  nextStatus: (view: StatusView) => void
  failStatus: (error: Error) => void
  nextDetect: (outcome: DetectOutcome | Error) => void
  nextProbe: (outcome: ProbeOutcome) => void
  failProbe: (error: Error) => void
} {
  let statusCalls = 0
  let detectCalls = 0
  let testCalls = 0
  const bodies: (string | undefined)[] = []
  let status: StatusView | Error = IDLE_STATUS
  let detect: DetectOutcome | Error = DETECT_OK
  let probe: ProbeOutcome | Error = OK_PROBE
  return {
    api: {
      getStatus: () => {
        statusCalls += 1
        return status instanceof Error ? Promise.reject(status) : Promise.resolve(status)
      },
      postDetect: () => {
        detectCalls += 1
        return detect instanceof Error ? Promise.reject(detect) : Promise.resolve(detect)
      },
      postTest: (body?: string) => {
        testCalls += 1
        bodies.push(body)
        return probe instanceof Error ? Promise.reject(probe) : Promise.resolve(probe)
      },
    },
    statusCalls: () => statusCalls,
    detectCalls: () => detectCalls,
    testCalls: () => testCalls,
    testBodies: () => bodies,
    nextStatus: (view) => {
      status = view
    },
    failStatus: (error) => {
      status = error
    },
    nextDetect: (outcome) => {
      detect = outcome
    },
    nextProbe: (outcome) => {
      probe = outcome
    },
    failProbe: (error) => {
      probe = error
    },
  }
}

function snapshotOf(store: CardStore): CardModel {
  return store.getSnapshot()
}

describe('2.6 · CardModel 状态容器', () => {
  it('初始快照只含状态 / 忙闲 / 测试结果 / 测试错误 / 读取失败；无同步与自动填充字段', () => {
    const { api } = makeApi()
    const state = snapshotOf(createCardStore(api))
    expect(state.status).toEqual(IDLE_STATUS)
    expect(state.busy).toBe('idle')
    expect('detect' in state).toBe(false)
    expect(state.probe).toBeNull()
    expect(state.probeError).toBeNull()
    expect(state.readFailure).toBeNull()
    expect(Object.keys(state).sort()).toEqual(['busy', 'probe', 'probeError', 'readFailure', 'status'])
  })

  it('快照里没有本地草稿副本，容器也不再暴露自动填充用的 update 入口', () => {
    const { api } = makeApi()
    const store = createCardStore(api)
    expect(Object.keys(snapshotOf(store)).sort()).toEqual(['busy', 'probe', 'probeError', 'readFailure', 'status'])
    expect('update' in store).toBe(false)
  })

  it('refreshStatus 把 GET /status 的结果落进 model.status 并通知订阅者', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.nextStatus(CONNECTED)

    let notified = 0
    store.subscribe(() => {
      notified += 1
    })

    await store.refreshStatus()

    expect(harness.statusCalls()).toBe(1)
    expect(snapshotOf(store).status).toEqual(CONNECTED)
    expect(notified).toBeGreaterThan(0)
  })

  it('GET /status 失败时保留上一份快照（卡不清空成空态）', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.nextStatus(CONNECTED)
    await store.refreshStatus()

    harness.failStatus(new Error('boom'))
    await store.refreshStatus()

    expect(snapshotOf(store).status).toEqual(CONNECTED)
  })

  it('状态刷新只更新 status，不覆盖测试结果或读取失败', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    await store.runTest()
    expect(snapshotOf(store).probe).toEqual(OK_PROBE)

    harness.nextStatus(CONNECTED)
    await store.refreshStatus()
    expect(snapshotOf(store).probe).toEqual(OK_PROBE)

    harness.nextDetect(DETECT_FAILED)
    await store.runTest()
    const failure = snapshotOf(store).readFailure
    await store.refreshStatus()
    expect(snapshotOf(store).readFailure).toBe(failure)
  })
})

describe('3.3 / 3.5 · 测试先读最新安装信息，再以最新配置格式化体发测试', () => {
  it('runTest 期间 busy=testing，结束后 ProbeOutcome 落进 model.probe 并回 idle', async () => {
    const harness = makeApi()
    const outcome: ProbeOutcome = { ...OK_PROBE, toolCount: 22 }
    let resolveProbe: (value: ProbeOutcome) => void = () => undefined
    const gatedApi: CardApi = {
      getStatus: harness.api.getStatus,
      postDetect: harness.api.postDetect,
      postTest: () =>
        new Promise<ProbeOutcome>((resolve) => {
          resolveProbe = resolve
        }),
    }
    const gatedStore = createCardStore(gatedApi)

    const pending = gatedStore.runTest()
    expect(snapshotOf(gatedStore).busy).toBe('testing')
    expect(snapshotOf(gatedStore).probe).toBeNull()
    await Promise.resolve()

    resolveProbe(outcome)
    await pending

    expect(snapshotOf(gatedStore).busy).toBe('idle')
    expect(snapshotOf(gatedStore).probe).toEqual(outcome)
  })

  it('测试成功路径：postDetect 一次 → postTest 一次，请求体为最新配置格式化体，不是已保存草稿', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)

    await store.runTest()

    expect(harness.detectCalls()).toBe(1)
    expect(harness.testCalls()).toBe(1)
    expect(harness.testBodies()).toEqual([LATEST_BODY])
    expect(harness.testBodies()[0]).not.toBe('{"servers":{}}')
    expect(LATEST_BODY).toContain('/latest/Open Design.app')
    expect(snapshotOf(store).probe).toEqual(OK_PROBE)
    expect(snapshotOf(store).probeError).toBeNull()
    expect(snapshotOf(store).readFailure).toBeNull()
    expect(snapshotOf(store).busy).toBe('idle')
  })

  it('测试读取失败（DetectOutcome 失败）：不发测试、不落探测结果，读取失败落 readFailure', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.nextDetect(DETECT_FAILED)

    await store.runTest()

    expect(harness.detectCalls()).toBe(1)
    expect(harness.testCalls()).toBe(0)
    const state = snapshotOf(store)
    expect(state.probe).toBeNull()
    expect(state.probeError).toBeNull()
    expect(state.readFailure).toEqual({ kind: 'detect', failure: DETECT_FAILURE })
    expect(state.busy).toBe('idle')
  })

  it('测试读取网络层失败：不发测试，掉成 transport 形式的 readFailure', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.nextDetect(new Error('network down'))

    await store.runTest()

    expect(harness.detectCalls()).toBe(1)
    expect(harness.testCalls()).toBe(0)
    expect(snapshotOf(store).readFailure).toEqual({ kind: 'transport', message: 'network down' })
    expect(snapshotOf(store).busy).toBe('idle')
    expect(snapshotOf(store).probe).toBeNull()
  })

  it('busy 非 idle 时连点不发第二次读取或测试请求', async () => {
    const harness = makeApi()
    let postCalls = 0
    let resolveProbe: (value: ProbeOutcome) => void = () => undefined
    const gatedApi: CardApi = {
      getStatus: harness.api.getStatus,
      postDetect: harness.api.postDetect,
      postTest: () => {
        postCalls += 1
        return new Promise<ProbeOutcome>((resolve) => {
          resolveProbe = resolve
        })
      },
    }
    const store = createCardStore(gatedApi)

    const first = store.runTest()
    const second = store.runTest()
    expect(snapshotOf(store).busy).toBe('testing')
    expect(harness.detectCalls()).toBe(1)
    await Promise.resolve()
    expect(postCalls).toBe(1)

    resolveProbe(OK_PROBE)
    await Promise.all([first, second])

    expect(postCalls).toBe(1)
    expect(harness.detectCalls()).toBe(1)
    expect(snapshotOf(store).probe).toEqual(OK_PROBE)
  })

  it('POST /test 的网络失败落成 connect 阶段的失败支（状态不变）', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.failProbe(new Error('fetch failed'))

    await store.runTest()

    const probe = snapshotOf(store).probe
    expect(probe?.ok).toBe(false)
    if (probe !== null && probe.ok === false) {
      expect(probe.stage).toBe('connect')
      expect(probe.timedOut).toBe(false)
      expect(probe.message).toContain('fetch failed')
    }
    expect(snapshotOf(store).busy).toBe('idle')
    expect(snapshotOf(store).probeError).toBeNull()
    expect(snapshotOf(store).status).toEqual(IDLE_STATUS)
  })

  it('400 draft-invalid 落成字典键（probeError），不把原始报文当结果塞进描述行', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.failProbe(new CardApiError(KEY.testDraftInvalid))

    await store.runTest()

    const state = snapshotOf(store)
    expect(state.probe).toBeNull()
    expect(state.probeError).toBe(KEY.testDraftInvalid)
    expect(state.busy).toBe('idle')
    expect(state.status).toEqual(IDLE_STATUS)
  })

  it('下一次测试开始即清掉上一次的读取失败与拒绝键，成功后续落位', async () => {
    const harness = makeApi()
    const store = createCardStore(harness.api)
    harness.nextDetect(DETECT_FAILED)
    await store.runTest()
    expect(snapshotOf(store).readFailure).not.toBeNull()

    harness.nextDetect(DETECT_OK)
    harness.failProbe(new CardApiError(KEY.testDraftInvalid))
    await store.runTest()
    expect(snapshotOf(store).readFailure).toBeNull()
    expect(snapshotOf(store).probeError).toBe(KEY.testDraftInvalid)

    harness.nextProbe(OK_PROBE)
    await store.runTest()
    expect(snapshotOf(store).probeError).toBeNull()
    expect(snapshotOf(store).probe).toEqual(OK_PROBE)
  })

  it('测试开始时旧读取失败立即清空（在途期间只显示测试进行中）', async () => {
    const harness = makeApi()
    harness.nextDetect(DETECT_FAILED)
    await createCardStore(harness.api).runTest()

    let resolveDetect: (value: DetectOutcome) => void = () => undefined
    const gatedApi: CardApi = {
      getStatus: harness.api.getStatus,
      postDetect: () =>
        new Promise<DetectOutcome>((resolve) => {
          resolveDetect = resolve
        }),
      postTest: harness.api.postTest,
    }
    const store = createCardStore(gatedApi)
    const pending = store.runTest()
    expect(snapshotOf(store).busy).toBe('testing')
    expect(snapshotOf(store).readFailure).toBeNull()
    expect(snapshotOf(store).probe).toBeNull()
    expect(snapshotOf(store).probeError).toBeNull()

    resolveDetect(DETECT_OK)
    await pending
    expect(snapshotOf(store).probe).toEqual(OK_PROBE)
  })
})

describe('client 侧解析能力声明', () => {
  it('直接复用 shared/paste 的纯函数（同一引用，不另写一份）', () => {
    expect(parsePastedConfig).toBe(sharedParse)
    expect(formatPastedConfig).toBe(sharedFormat)
    expect(parsePastedConfig('{"servers":{}}').ok).toBe(false)
  })
})
