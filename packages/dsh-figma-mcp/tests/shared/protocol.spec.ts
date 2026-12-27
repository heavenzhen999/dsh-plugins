import { describe, expect, it } from 'vitest'
import { BRIDGE_ERROR_CODES, FIGMA_MCP_ROUTES } from '../../src/shared/protocol.ts'
import type {
  BridgeErrorCode,
  BridgeState,
  BridgeStatusSnapshot,
  FigmaMcpErrorCode,
  ProbeOutcome,
} from '../../src/shared/protocol.ts'

const STATES = ['unmounted', 'dependency-missing', 'plugin-disconnected', 'ready'] as const

describe('wire 契约 · 桥档状态四态', () => {
  it('BridgeState 恰为四态闭集，旧档的 mounted 不在其中', () => {
    expect([...STATES]).toEqual(['unmounted', 'dependency-missing', 'plugin-disconnected', 'ready'])
    expect(STATES).toHaveLength(4)
    expect(STATES as readonly string[]).not.toContain('mounted')
    const typed: BridgeState[] = [...STATES]
    expect(typed).toEqual([...STATES])
  })

  it('类型负例：旧档字面量 mounted 不是 BridgeState', () => {
    // @ts-expect-error 'mounted' 不在 `BridgeState` 四态闭集内
    const legacy: BridgeState = 'mounted'
    expect(legacy).toBe('mounted')
  })
})

describe('wire 契约 · 工具面错误码闭集', () => {
  it('BRIDGE_ERROR_CODES 恰为四码', () => {
    expect([...BRIDGE_ERROR_CODES]).toEqual([
      'bridge-down',
      'plugin-not-connected',
      'multi-file-unbound',
      'upstream-error',
    ])
    expect(BRIDGE_ERROR_CODES).toHaveLength(4)
  })

  it('类型负例：审批被拒与 PAT 语义码都不属工具面闭集', () => {
    // @ts-expect-error 审批被拒由 DSH 侧产生，不属于本包工具面闭集
    const rejected: BridgeErrorCode = 'approval-rejected'
    // @ts-expect-error PAT 档的 auth 从不是工具面错误码
    const auth: BridgeErrorCode = 'auth'
    expect([rejected, auth]).toHaveLength(2)
  })
})

describe('wire 契约 · HTTP 信封错误码（PAT 码清零）', () => {
  it('FigmaMcpErrorCode 恰为三码（一码一状态），PAT 档旧四码都不在闭集内', () => {
    const enumerable: FigmaMcpErrorCode[] = ['loopback-denied', 'method-not-allowed', 'body-too-large']
    expect(enumerable).toHaveLength(3)
    // @ts-expect-error 'bad-request' 已按状态拆成 method-not-allowed / body-too-large
    const merged: FigmaMcpErrorCode = 'bad-request'
    // @ts-expect-error 'unknown' 无发射点（网络层失败只在客户端结果视图里出现）
    const unknown: FigmaMcpErrorCode = 'unknown'
    expect([merged, unknown]).toHaveLength(2)
    // @ts-expect-error 'spawn' 不在 `FigmaMcpErrorCode` 闭集内
    const spawn: FigmaMcpErrorCode = 'spawn'
    // @ts-expect-error 'auth' 不在 `FigmaMcpErrorCode` 闭集内
    const auth: FigmaMcpErrorCode = 'auth'
    // @ts-expect-error 'network' 不在 `FigmaMcpErrorCode` 闭集内
    const network: FigmaMcpErrorCode = 'network'
    // @ts-expect-error 'timeout' 不在 `FigmaMcpErrorCode` 闭集内
    const timeout: FigmaMcpErrorCode = 'timeout'
    expect([spawn, auth, network, timeout]).toHaveLength(4)
  })
})

describe('wire 契约 · 两条端点路径不变', () => {
  it('FIGMA_MCP_ROUTES 仍为 /figma-mcp/status 与 /figma-mcp/test', () => {
    expect(FIGMA_MCP_ROUTES).toEqual({ status: '/figma-mcp/status', test: '/figma-mcp/test' })
    expect(Object.keys(FIGMA_MCP_ROUTES).join(',')).toBe('status,test')
  })
})

describe('wire 契约 · 响应体真源', () => {
  it('BridgeStatusSnapshot 的键集合与键序逐字一致（6 字段、无多余键）', () => {
    const snapshot: BridgeStatusSnapshot = {
      state: 'ready',
      pluginVersion: '0.6.0',
      fileCount: 2,
      boundFile: 'A.fig',
      entryPath: '/tmp/@figwright/mcp/dist/index.mjs',
      lastError: null,
    }
    expect(Object.keys(snapshot)).toHaveLength(6)
    expect(Object.keys(snapshot).join(',')).toBe('state,pluginVersion,fileCount,boundFile,entryPath,lastError')
    expect(Object.keys(snapshot)).not.toContain('enabled')
  })

  it('类型负例：快照不接受已退场的 enabled', () => {
    const snapshot = {
      state: 'unmounted',
      pluginVersion: null,
      fileCount: 0,
      boundFile: null,
      entryPath: null,
      lastError: null,
      // @ts-expect-error enabled 已退场（7 → 6 字段），多余键必须编译失败
      enabled: false,
    } satisfies BridgeStatusSnapshot
    expect(Object.keys(snapshot)).toHaveLength(7)
  })

  it('类型负例：快照不接受 v0.1.0 的 PAT 档字段', () => {
    const snapshot = {
      state: 'unmounted',
      pluginVersion: null,
      fileCount: 0,
      boundFile: null,
      entryPath: null,
      lastError: null,
      // @ts-expect-error PAT 档的 mounted 不在响应体内（多余键必须编译失败）
      mounted: false,
    } satisfies BridgeStatusSnapshot
    expect(Object.keys(snapshot)).toHaveLength(7)
  })

  it('ProbeOutcome 的键集合与键序逐字一致（7 字段、无多余键）', () => {
    const outcome: ProbeOutcome = {
      ok: true,
      elapsedMs: 12,
      state: 'ready',
      pluginVersion: '0.6.0',
      fileCount: 1,
      currentPage: 'Page 1',
      error: null,
    }
    expect(Object.keys(outcome).join(',')).toBe('ok,elapsedMs,state,pluginVersion,fileCount,currentPage,error')
  })

  it('ProbeOutcome.error.code 取工具面闭集', () => {
    const failed: ProbeOutcome = {
      ok: false,
      elapsedMs: 3000,
      state: 'plugin-disconnected',
      pluginVersion: null,
      fileCount: 0,
      currentPage: null,
      error: { code: 'plugin-not-connected', message: 'no plugin connected' },
    }
    expect(failed.error?.code).toBe('plugin-not-connected')
  })

  it('负例：三个 v0.1.0 PAT 档报文类型不再从本模块导出', async () => {
    const mod: Record<string, unknown> = await import('../../src/shared/protocol.ts')
    const exported = Object.keys(mod)
    const legacyNames = ['FigmaMcpStatusResponse', 'FigmaMcpTestRequest', 'FigmaMcpTestResponse']
    expect(exported.filter((name) => legacyNames.includes(name))).toEqual([])
    expect(exported).toContain('FIGMA_MCP_ROUTES')
    expect(legacyNames.map((name) => mod[name])).toEqual([undefined, undefined, undefined])
  })
})

describe('wire 契约 · 配置值面', () => {
  it('shared/config 只保留 ENTRY_ID 与配置值面，标识与上游桥常量分文件承载', async () => {
    const mod: Record<string, unknown> = await import('../../src/shared/config.ts')
    expect(mod.CONFIG_DEFAULTS).toEqual({ enabled: true })
    expect(mod.ENTRY_ID).toBe('heavenzhen999-dsh-figma-mcp')
    expect(mod.PACKAGE_NAME).toBeUndefined()
    const identity: Record<string, unknown> = await import('../../src/shared/identity.ts')
    expect(identity.PACKAGE_NAME).toBe('@heavenzhen999/dsh-figma-mcp')
    expect(identity.PLUGIN_SHORT).toBe('figma-mcp')
    const bridge: Record<string, unknown> = await import('../../src/shared/bridge.ts')
    expect(bridge.BRIDGE_PACKAGE).toBe('@figwright/mcp')
  })
})
