/**
 * figma 连接视图纯函数用例：取句优先级（测试进行中 > 最近测试结果 > 状态读数档位句）、四档映射、未测试说明与按钮态。
 *
 * @module dsh-figma-mcp/tests/client/components/settings/connection-view
 */
import { describe, expect, it } from 'vitest'
import type { ConfigPageTranslate, StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'
import { KEY, zh, type FigmaMcpKey } from '../../../../src/client/i18n/index.ts'
import type { FigmaMcpProbeResult } from '../../../../src/client/components/settings/card-api.ts'
import { figmaConnectionViewOf } from '../../../../src/client/components/settings/connection-view.ts'
import type { BridgeState, BridgeStatusSnapshot } from '../../../../src/shared/protocol.ts'

const DICT_ZH: Readonly<Record<string, string>> = { ...zh }
const T_ZH: ConfigPageTranslate = (key) => DICT_ZH[key] ?? key

function snapshot(state: BridgeState): BridgeStatusSnapshot {
  return {
    state,
    pluginVersion: '0.6.0',
    fileCount: 1,
    boundFile: null,
    entryPath: '/x/index.mjs',
    lastError: null,
  }
}

const PROBE_OK: FigmaMcpProbeResult = { ok: true, fileCount: 3, elapsedMs: 1240, error: null }
const PROBE_FAIL: FigmaMcpProbeResult = {
  ok: false,
  fileCount: 0,
  elapsedMs: 0,
  error: { code: 'bridge-down', message: 'bridge not started' },
}

function fill(template: string, vars: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole))
}

describe('取句优先级：测试进行中 > 最近测试结果 > 状态读数档位句', () => {
  it('测试进行中覆盖旧结果与状态读数，按钮禁用且文案取「测试中…」', () => {
    const view = figmaConnectionViewOf({
      bridgeStatus: snapshot('ready'),
      loading: false,
      testing: true,
      result: PROBE_OK,
      controlsDisabled: false,
      t: T_ZH,
    })

    expect(view).toEqual({
      description: DICT_ZH[KEY.statusTesting],
      statusTier: 'gray',
      buttonLabel: DICT_ZH[KEY.testRunning],
      buttonDisabled: true,
    })
  })

  it('测试结果覆盖状态读数与在飞读数，成功绿档 / 失败红档，失败句自带下一步，按钮恢复动作词', () => {
    const ok = figmaConnectionViewOf({
      bridgeStatus: snapshot('plugin-disconnected'),
      loading: true,
      testing: false,
      result: PROBE_OK,
      controlsDisabled: false,
      t: T_ZH,
    })
    expect(ok).toEqual({
      description: fill(DICT_ZH[KEY.testOk]!, { files: PROBE_OK.fileCount, ms: PROBE_OK.elapsedMs }),
      statusTier: 'green',
      buttonLabel: DICT_ZH[KEY.testButton],
      buttonDisabled: false,
    })

    const fail = figmaConnectionViewOf({
      bridgeStatus: snapshot('ready'),
      loading: false,
      testing: false,
      result: PROBE_FAIL,
      controlsDisabled: false,
      t: T_ZH,
    })
    expect(fail).toEqual({
      description: fill(DICT_ZH[KEY.testFail]!, {
        code: PROBE_FAIL.error!.code,
        reason: PROBE_FAIL.error!.message,
      }),
      statusTier: 'red',
      buttonLabel: DICT_ZH[KEY.testButton],
      buttonDisabled: false,
    })
    expect(fail.description).toContain('再点一次「测试」')
    expect(fail.description).not.toContain('使用前置')
  })

  it('控件不可用且已有结果时只禁用按钮，按钮文案仍取动作词', () => {
    const view = figmaConnectionViewOf({
      bridgeStatus: snapshot('ready'),
      loading: false,
      testing: false,
      result: PROBE_OK,
      controlsDisabled: true,
      t: T_ZH,
    })

    expect(view.buttonLabel).toBe(DICT_ZH[KEY.testButton])
    expect(view.buttonDisabled).toBe(true)
  })
})

describe('状态读数分支：四档档位句与未测试说明', () => {
  it('无测试结果且首读在飞：状态读数未给出档位句，取未测试说明，灰档按钮可用', () => {
    const view = figmaConnectionViewOf({
      bridgeStatus: null,
      loading: true,
      testing: false,
      result: null,
      controlsDisabled: false,
      t: T_ZH,
    })

    expect(view).toEqual({
      description: DICT_ZH[KEY.statusUntested],
      statusTier: 'gray',
      buttonLabel: DICT_ZH[KEY.testButton],
      buttonDisabled: false,
    })
  })

  it('无测试结果且读数已落定：按桥档取四档档位句，控件不可用时禁用按钮', () => {
    const cases: ReadonlyArray<{
      status: BridgeStatusSnapshot | null
      tier: StatusTier
      key: FigmaMcpKey
    }> = [
      { status: snapshot('ready'), tier: 'green', key: KEY.statusReady },
      { status: snapshot('plugin-disconnected'), tier: 'yellow', key: KEY.statusPluginDisconnected },
      { status: snapshot('dependency-missing'), tier: 'red', key: KEY.statusDependencyMissing },
      { status: snapshot('unmounted'), tier: 'gray', key: KEY.statusNotMounted },
      { status: null, tier: 'gray', key: KEY.statusNoSurface },
    ]

    for (const item of cases) {
      const view = figmaConnectionViewOf({
        bridgeStatus: item.status,
        loading: false,
        testing: false,
        result: null,
        controlsDisabled: false,
        t: T_ZH,
      })
      expect(view.description, `${item.key} 状态句`).toBe(DICT_ZH[item.key])
      expect(view.statusTier, `${item.key} 档位`).toBe(item.tier)
      expect(view.buttonLabel, `${item.key} 按钮文案`).toBe(DICT_ZH[KEY.testButton])
      expect(view.buttonDisabled, `${item.key} 按钮可用`).toBe(false)
    }

    const disabled = figmaConnectionViewOf({
      bridgeStatus: snapshot('ready'),
      loading: false,
      testing: false,
      result: null,
      controlsDisabled: true,
      t: T_ZH,
    })
    expect(disabled.buttonDisabled).toBe(true)
    expect(disabled.buttonLabel).toBe(DICT_ZH[KEY.testButton])
  })

  it('闭集外的读数落灰档，不造第五档', () => {
    const unknown = { ...snapshot('ready'), state: 'unrecognized' } as unknown as BridgeStatusSnapshot
    const view = figmaConnectionViewOf({
      bridgeStatus: unknown,
      loading: false,
      testing: false,
      result: null,
      controlsDisabled: false,
      t: T_ZH,
    })

    expect(view.statusTier).toBe('gray')
    expect(view.description).toBe(DICT_ZH[KEY.statusUnknown])
  })

  it('恒等 t 下描述句与按钮文案全为字典键名（插值外无硬编码字符串）', () => {
    const identity: ConfigPageTranslate = (key) => key
    const testing = figmaConnectionViewOf({
      bridgeStatus: snapshot('ready'),
      loading: false,
      testing: true,
      result: null,
      controlsDisabled: false,
      t: identity,
    })
    expect(testing.description).toBe(KEY.statusTesting)
    expect(testing.buttonLabel).toBe(KEY.testRunning)

    const readout = figmaConnectionViewOf({
      bridgeStatus: snapshot('ready'),
      loading: false,
      testing: false,
      result: null,
      controlsDisabled: false,
      t: identity,
    })
    expect(readout.description).toBe(KEY.statusReady)
    expect(readout.buttonLabel).toBe(KEY.testButton)

    const untested = figmaConnectionViewOf({
      bridgeStatus: null,
      loading: true,
      testing: false,
      result: null,
      controlsDisabled: false,
      t: identity,
    })
    expect(untested.description).toBe(KEY.statusUntested)
  })
})
