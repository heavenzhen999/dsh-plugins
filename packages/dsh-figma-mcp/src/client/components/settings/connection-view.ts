/**
 * figma 连接测试描述行的唯一取句处：按「测试进行中 > 最近测试结果 > 状态读数档位句」给出描述句、档位与按钮态。
 *
 * @module dsh-figma-mcp/client/components/settings/connection-view
 */
import { fmt } from '@heavenzhen999/dsh-plugin-shared'
import type { ConfigPageTranslate, StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'
import type { BridgeStatusSnapshot } from '../../../shared/protocol.ts'
import { KEY } from '../../i18n/index.ts'
import type { FigmaMcpProbeResult } from './card-api.ts'

/** 连接测试操作行的描述行与按钮视图：同一时刻只给一条描述句与一个档位。 */
export interface ConnectionView {
  description: string
  statusTier: StatusTier
  buttonLabel: string
  buttonDisabled: boolean
}

interface StatusReadout {
  readonly statusTier: StatusTier
  readonly description: string
}

/** 状态读数分支：首读在飞取未测试说明，落定后按桥档取档位句；`null` 落灰档无状态面，闭集外读数落灰档。 */
function statusReadoutOf(status: BridgeStatusSnapshot | null, loading: boolean, t: ConfigPageTranslate): StatusReadout {
  if (loading) return { statusTier: 'gray', description: t(KEY.statusUntested) }
  if (status === null) return { statusTier: 'gray', description: t(KEY.statusNoSurface) }
  switch (status.state) {
    case 'ready':
      return { statusTier: 'green', description: t(KEY.statusReady) }
    case 'plugin-disconnected':
      return { statusTier: 'yellow', description: t(KEY.statusPluginDisconnected) }
    case 'dependency-missing':
      return { statusTier: 'red', description: t(KEY.statusDependencyMissing) }
    case 'unmounted':
      return { statusTier: 'gray', description: t(KEY.statusNotMounted) }
    default:
      return { statusTier: 'gray', description: t(KEY.statusUnknown) }
  }
}

/** 连接测试视图：测试在飞优先，其次最近一次测试结果，最后才是状态读数档位句；状态读数刷新不覆盖已有结果。 */
export function figmaConnectionViewOf(input: {
  bridgeStatus: BridgeStatusSnapshot | null
  loading: boolean
  testing: boolean
  result: FigmaMcpProbeResult | null
  controlsDisabled: boolean
  t: ConfigPageTranslate
}): ConnectionView {
  const { bridgeStatus, loading, testing, result, controlsDisabled, t } = input
  if (testing) {
    return {
      description: t(KEY.statusTesting),
      statusTier: 'gray',
      buttonLabel: t(KEY.testRunning),
      buttonDisabled: true,
    }
  }
  if (result !== null) {
    return result.ok
      ? {
          description: fmt(t(KEY.testOk), { files: result.fileCount, ms: result.elapsedMs }),
          statusTier: 'green',
          buttonLabel: t(KEY.testButton),
          buttonDisabled: controlsDisabled,
        }
      : {
          description: fmt(t(KEY.testFail), {
            code: result.error?.code ?? 'unknown',
            reason: result.error?.message ?? '',
          }),
          statusTier: 'red',
          buttonLabel: t(KEY.testButton),
          buttonDisabled: controlsDisabled,
        }
  }
  const readout = statusReadoutOf(bridgeStatus, loading, t)
  return {
    description: readout.description,
    statusTier: readout.statusTier,
    buttonLabel: t(KEY.testButton),
    buttonDisabled: controlsDisabled,
  }
}
