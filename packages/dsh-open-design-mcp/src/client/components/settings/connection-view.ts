/**
 * open-design 连接测试描述行的唯一取句处：按「测试进行中 > 保存读取失败 > 测试读取失败 / 测试错误 / 测试结果 > 状态读数档位句」给出描述句、档位与按钮态。
 *
 * @module dsh-open-design-mcp/client/components/settings/connection-view
 */
import { fmt } from '@heavenzhen999/dsh-plugin-shared'
import type { ConfigPageTranslate, StatusTier } from '@heavenzhen999/dsh-plugin-shared/client'
import type { ProbeOutcome, StatusView } from '../../../shared/server.ts'
import { KEY, type OpenDesignMcpKey } from '../../i18n/index.ts'
import { statusTierOf, summaryOf, type CardBusy } from './card-model.ts'
import { DICTIONARY_KEYS, type SaveFailure } from './save-gate.ts'

/** 连接测试操作行的描述行与按钮视图：同一时刻只给一条描述句与一个档位。 */
export interface ConnectionView {
  description: string
  statusTier: StatusTier
  buttonLabel: string
  buttonDisabled: boolean
}

const MIDDLE_DOT = ' · '

const STAGE_KEYS = { connect: KEY.testStageConnect, list: KEY.testStageList } as const

function secondsOf(durationMs: number): string {
  return (durationMs / 1000).toFixed(1)
}

/** 读取失败句：`DetectFailure` 四支按类型映射到原因与下一步；传输失败带可读消息（消息是字典键时按当前语言取词）。 */
export function failureSentenceOf(failure: SaveFailure, t: ConfigPageTranslate): string {
  if (failure.kind === 'detect') {
    switch (failure.failure.kind) {
      case 'no-install':
        return t(KEY.detectFailedNoInstall)
      case 'unreadable-install':
        return t(KEY.detectFailedUnreadable)
      case 'endpoint-missing':
        return t(KEY.detectFailedEndpointMissing)
      case 'endpoint-not-socket':
        return t(KEY.detectFailedNotSocket)
    }
  }
  const message = DICTIONARY_KEYS.has(failure.message) ? t(failure.message as OpenDesignMcpKey) : failure.message
  return fmt(t(KEY.readFailedTransport), { message })
}

/** 测试结果句与档：失败按阶段 / 超时 / 原因与下一步拼句；成功给读数。 */
function probeSentenceOf(probe: ProbeOutcome, t: ConfigPageTranslate): { description: string; statusTier: StatusTier } {
  if (probe.ok) {
    return {
      description: fmt(t(KEY.testSuccessTitle), {
        count: String(probe.toolCount),
        duration: secondsOf(probe.durationMs),
      }),
      statusTier: 'green',
    }
  }
  const head = fmt(t(KEY.testFailedTitle), { stage: t(STAGE_KEYS[probe.stage]) })
  const withTimeout = probe.timedOut ? `${head}${MIDDLE_DOT}${t(KEY.testTimedOut)}` : head
  return {
    description: `${withTimeout}${MIDDLE_DOT}${fmt(t(KEY.testFailedBody), { message: probe.message })}`,
    statusTier: 'red',
  }
}

/** 连接测试视图：同一时刻只返回一条描述句与一个档位；测试中禁用按钮并取「测试中…」文案，其余按钮只含动作词。 */
export function openDesignConnectionViewOf(input: {
  busy: CardBusy | 'saving' | string
  probe: ProbeOutcome | null
  probeError: OpenDesignMcpKey | null
  readFailure: SaveFailure | null
  saveFailure: SaveFailure | null
  status: StatusView
  t: ConfigPageTranslate
}): ConnectionView {
  const { busy, probe, probeError, readFailure, saveFailure, status, t } = input
  if (busy === 'testing') {
    return {
      description: t(KEY.testRunningTitle),
      statusTier: 'gray',
      buttonLabel: t(KEY.buttonTesting),
      buttonDisabled: true,
    }
  }
  const action = { buttonLabel: t(KEY.buttonTest), buttonDisabled: busy !== 'idle' }
  if (saveFailure !== null) {
    return { description: failureSentenceOf(saveFailure, t), statusTier: 'red', ...action }
  }
  if (readFailure !== null) {
    return { description: failureSentenceOf(readFailure, t), statusTier: 'red', ...action }
  }
  if (probeError !== null) {
    return { description: t(probeError), statusTier: 'red', ...action }
  }
  if (probe !== null) {
    return { ...probeSentenceOf(probe, t), ...action }
  }
  return { description: summaryOf(status, t), statusTier: statusTierOf(status), ...action }
}
