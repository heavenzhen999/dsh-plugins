/**
 * 共用面契约（`packages/dsh-open-design-mcp/src/shared/server.ts` 与 `packages/dsh-open-design-mcp/src/shared/paste.ts` 互为类型导入，拆两份 spec 会重复夹具）：类型层每条夹具都带形状注解、五态与两类失败的穷尽性由 `assertNever` 兜住；值层只判唯一常量与判别联合的判别字段。
 *
 * @module dsh-open-design-mcp/tests/shared/contracts
 */
import { describe, expect, it } from 'vitest'
import { SERVER_NAME } from '../../src/shared/server.ts'
import type {
  DetectFailure,
  DetectOutcome,
  ManagedServerView,
  ParsedServer,
  ProbeOutcome,
  RegistrationState,
  ResolvedConfigView,
  StatusReaders,
  StatusView,
} from '../../src/shared/server.ts'
import type { ParseFailure, ParseResult } from '../../src/shared/paste.ts'

function assertNever(value: never): never {
  throw new Error(`未处理的变体：${String(value)}`)
}

function failureKey(failure: ParseFailure): string {
  switch (failure.kind) {
    case 'invalid-json':
      return `invalid-json:${failure.detail}`
    case 'missing-servers':
      return `missing-servers:${failure.detail}`
    case 'missing-entry':
      return `missing-entry:${failure.expected}`
    case 'invalid-field':
      return `invalid-field:${failure.field}`
    default:
      return assertNever(failure)
  }
}

function stateKey(state: RegistrationState): string {
  switch (state.kind) {
    case 'idle':
      return 'idle'
    case 'unparsed':
      return `unparsed:${failureKey(state.failure)}`
    case 'connecting':
      return 'connecting'
    case 'connected':
      return `connected:${state.toolCount}`
    case 'failed':
      return `failed:${state.reason}`
    default:
      return assertNever(state)
  }
}

function detectKey(failure: DetectFailure): string {
  switch (failure.kind) {
    case 'no-install':
      return `no-install:${failure.detail}`
    case 'unreadable-install':
      return `unreadable-install:${failure.detail}`
    case 'endpoint-missing':
      return `endpoint-missing:${failure.candidates.join('|')}`
    case 'endpoint-not-socket':
      return `endpoint-not-socket:${failure.candidates.join('|')}`
    default:
      return assertNever(failure)
  }
}

function probeKey(outcome: ProbeOutcome): string {
  return outcome.ok
    ? `ok:${outcome.toolCount}:${outcome.endpoint}`
    : `fail:${outcome.stage}:${String(outcome.timedOut)}`
}

const SERVER: ParsedServer = {
  name: SERVER_NAME,
  command: '/Applications/Open Design.app/Contents/MacOS/Open Design',
  args: ['/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs', 'mcp'],
  env: {
    OD_DATA_DIR: '/Users/someone/Library/Application Support/Open Design',
    ELECTRON_RUN_AS_NODE: '1',
  },
  scriptPath: '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs',
  dataDir: '/Users/someone/Library/Application Support/Open Design',
}

const RESOLVED_ENABLED: ResolvedConfigView = {
  enabled: true,
  parsed: { ok: true, server: SERVER, ignored: ['other-server'] },
}

const RESOLVED_EMPTY: ResolvedConfigView = { enabled: false, parsed: null }

const READERS: StatusReaders = {
  getResolved: (): ResolvedConfigView => RESOLVED_ENABLED,
  getViews: (): ManagedServerView[] => [
    { name: SERVER_NAME, state: 'connected', toolCount: 7 },
    { name: SERVER_NAME, state: 'failed', reason: 'connect timeout' },
  ],
  getMountError: (): string | null => null,
}

describe('SERVER_NAME 常量', () => {
  it('取值为 open-design（条目键、注册名与工具前缀的共同来源）', () => {
    expect(SERVER_NAME).toBe('open-design')
  })

  it('字面量类型与 ParsedServer.name 同型（两侧任一处漂移即编译失败）', () => {
    const pinned: 'open-design' = SERVER_NAME
    const fromField: typeof SERVER_NAME = SERVER.name
    expect(pinned).toBe('open-design')
    expect(fromField).toBe('open-design')
  })

  it('同时是 missing-entry 的 expected 取值', () => {
    const missingEntry: ParseFailure = { kind: 'missing-entry', expected: SERVER_NAME }
    expect(failureKey(missingEntry)).toBe('missing-entry:open-design')
  })
})

describe('ParsedServer 形状', () => {
  it('四个必填字段与四个可缺省字段（cwd 与两处派生展示字段可缺）', () => {
    expect(SERVER.name).toBe('open-design')
    expect(SERVER.command).toContain('Open Design')
    expect(SERVER.args[1]).toBe('mcp')
    expect(SERVER.env.ELECTRON_RUN_AS_NODE).toBe('1')

    const minimal: ParsedServer = { name: SERVER_NAME, command: 'od', args: [], env: {} }
    expect(minimal.cwd).toBeUndefined()
    expect(minimal.scriptPath).toBeUndefined()
    expect(minimal.dataDir).toBeUndefined()
  })
})

describe('ParseResult 判别联合', () => {
  it('成功支带 server 与 ignored（被忽略的其它条目）', () => {
    const result: ParseResult = { ok: true, server: SERVER, ignored: ['other-server'] }
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('夹具应为成功支')
    expect(result.server.name).toBe(SERVER_NAME)
    expect(result.ignored).toEqual(['other-server'])
  })

  it('失败支四类各自可判别，invalid-field 用点路径字段名', () => {
    const failures: ParseFailure[] = [
      { kind: 'invalid-json', detail: 'Unexpected token }' },
      { kind: 'missing-servers', detail: 'Unexpected token }' },
      { kind: 'missing-entry', expected: SERVER_NAME },
      { kind: 'invalid-field', field: 'servers.open-design.args', expected: 'string[]', actual: 'string' },
    ]
    const keys = failures.map((failure) => failureKey(failure))
    expect(keys).toEqual([
      'invalid-json:Unexpected token }',
      'missing-servers:Unexpected token }',
      'missing-entry:open-design',
      'invalid-field:servers.open-design.args',
    ])

    const result: ParseResult = { ok: false, failure: failures[3]! }
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('夹具应为失败支')
    expect(result.failure.kind).toBe('invalid-field')
  })
})

describe('RegistrationState 五态', () => {
  it('五态各自可判别：idle / unparsed / connecting / connected / failed', () => {
    const states: RegistrationState[] = [
      { kind: 'idle' },
      { kind: 'unparsed', failure: { kind: 'missing-entry', expected: SERVER_NAME } },
      { kind: 'connecting' },
      { kind: 'connected', toolCount: 7 },
      { kind: 'failed', reason: 'manager unavailable' },
    ]
    expect(states.map((state) => stateKey(state))).toEqual([
      'idle',
      'unparsed:missing-entry:open-design',
      'connecting',
      'connected:7',
      'failed:manager unavailable',
    ])
  })
})

describe('StatusView 的两个可缺省字段', () => {
  it('从未配置：hasConfig 为假且 command 缺省', () => {
    const view: StatusView = { enabled: false, hasConfig: false, state: { kind: 'idle' } }
    expect(view.hasConfig).toBe(false)
    expect(view.command).toBeUndefined()
  })

  it('已配置但停用：hasConfig 为真、enabled 为假、command 仍缺省', () => {
    const view: StatusView = {
      enabled: false,
      hasConfig: true,
      state: { kind: 'idle' },
      command: undefined,
    }
    expect(view.hasConfig).toBe(true)
    expect(view.enabled).toBe(false)
  })

  it('解析成功且启用：command 取条目的命令', () => {
    const view: StatusView = {
      enabled: true,
      hasConfig: true,
      state: { kind: 'connected', toolCount: 7 },
      command: SERVER.command,
    }
    expect(view.command).toBe(SERVER.command)
    expect(stateKey(view.state)).toBe('connected:7')
  })
})

describe('StatusReaders 三层方法', () => {
  it('三个方法都在（getResolved / getViews / getMountError）', () => {
    expect([READERS.getResolved, READERS.getViews, READERS.getMountError].map((fn) => typeof fn)).toEqual([
      'function',
      'function',
      'function',
    ])
  })

  it('getResolved 返回启用开关与解析结果', () => {
    expect(READERS.getResolved().enabled).toBe(true)
    expect(READERS.getResolved().parsed?.ok).toBe(true)
    expect(RESOLVED_EMPTY.parsed).toBeNull()
  })

  it('getViews 条目为扁平的管理器视图（state / toolCount / reason 可缺）', () => {
    const views = READERS.getViews()
    expect(views).toHaveLength(2)
    expect(views[0]?.state).toBe('connected')
    expect(views[0]?.toolCount).toBe(7)
    expect(views[0]?.reason).toBeUndefined()
    expect(views[1]?.reason).toBe('connect timeout')
  })

  it('getMountError 可为空串以外两种形态（null 与非空错误文本）', () => {
    expect(READERS.getMountError()).toBeNull()
    const mounted: StatusReaders = { ...READERS, getMountError: () => 'mcpManager 不可用' }
    expect(mounted.getMountError()).toBe('mcpManager 不可用')
  })
})

describe('ProbeOutcome 判别联合', () => {
  it('成功支带工具数与端点，失败支带阶段与超时标记', () => {
    const success: ProbeOutcome = {
      ok: true,
      toolCount: 2,
      toolNames: ['design_file', 'design_screenshot'],
      endpoint: '/var/folders/xx/T/od-sidecar-501/daemon.sock',
      durationMs: 812,
    }
    const failure: ProbeOutcome = { ok: false, stage: 'connect', timedOut: true, message: 'probe timed out' }
    expect(probeKey(success)).toBe('ok:2:/var/folders/xx/T/od-sidecar-501/daemon.sock')
    expect(probeKey(failure)).toBe('fail:connect:true')
    expect(success.toolNames).toContain('design_file')
  })
})

describe('DetectOutcome 判别联合', () => {
  it('成功支给出条目与端点，失败支四类可判别且带候选路径', () => {
    const success: DetectOutcome = {
      ok: true,
      server: SERVER,
      endpoint: '/var/folders/xx/T/od-sidecar-501/daemon.sock',
      notes: ['channel=stable'],
    }
    expect(success.ok).toBe(true)
    expect(success.server.dataDir).toBe(SERVER.dataDir)

    const failures: DetectFailure[] = [
      { kind: 'no-install', detail: 'install.json 不存在' },
      { kind: 'unreadable-install', detail: 'install.json 结构不可识别' },
      { kind: 'endpoint-missing', candidates: ['/tmp/a.sock', '/tmp/b.sock'] },
      { kind: 'endpoint-not-socket', candidates: ['/tmp/c.sock'] },
    ]
    expect(failures.map((failure) => detectKey(failure))).toEqual([
      'no-install:install.json 不存在',
      'unreadable-install:install.json 结构不可识别',
      'endpoint-missing:/tmp/a.sock|/tmp/b.sock',
      'endpoint-not-socket:/tmp/c.sock',
    ])
  })
})
