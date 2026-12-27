/**
 * 注册期创建的保存读取失败状态容器：`prepareSave` 读取最新安装信息失败时置位，卡订阅后在描述行显示失败句；下一次保存 / 测试开始或保存成功时清除；不持久化、不写配置。
 *
 * @module dsh-open-design-mcp/client/components/settings/save-gate
 */
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import type { DetectFailure } from '../../../shared/server.ts'
import { KEY } from '../../i18n/index.ts'
import { CardApiError } from './card-api.ts'

/** 一次读取最新安装信息失败：探测失败四支，或网络层 / 传输失败。 */
export type SaveFailure = { kind: 'detect'; failure: DetectFailure } | { kind: 'transport'; message: string }

/** 容器快照：`failure` 为空表示当前没有保存读取失败。 */
export interface SaveGateSnapshot {
  failure: SaveFailure | null
}

/** 订阅式小状态容器（`useSyncExternalStore` 的 `subscribe` / `getSnapshot` 直接接上）。 */
export interface SaveGate {
  getSnapshot(): SaveGateSnapshot
  subscribe(listener: () => void): () => void
  setFailure(failure: SaveFailure): void
  clear(): void
}

/** 把读取动作抛出的异常落成失败类型：可显示错误保留字典键作为消息，其余保留可读原因。 */
export function readFailureOf(error: unknown): SaveFailure {
  if (error instanceof CardApiError) return { kind: 'transport', message: error.key }
  return { kind: 'transport', message: messageOf(error) }
}

/** 建保存读取失败状态容器：失败落位并通知，清除只在确实有失败时通知。 */
export function createSaveGate(): SaveGate {
  let snapshot: SaveGateSnapshot = { failure: null }
  const listeners = new Set<() => void>()

  const publish = (failure: SaveFailure | null): void => {
    snapshot = { failure }
    for (const listener of [...listeners]) listener()
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setFailure: (failure) => {
      publish(failure)
    },
    clear: () => {
      if (snapshot.failure === null) return
      publish(null)
    },
  }
}

/** 空状态容器：未注入 gate 时卡只渲染无失败态（不提供写入面）且快照引用稳定。 */
const EMPTY_SNAPSHOT: SaveGateSnapshot = { failure: null }

/** 无失败态的空 gate：未注入时供卡安全渲染，不提供写入面。 */
export const EMPTY_SAVE_GATE: SaveGate = {
  getSnapshot: () => EMPTY_SNAPSHOT,
  subscribe: () => () => {},
  setFailure: () => {},
  clear: () => {},
}

/** 供测试判定的字典键集合（传输失败消息可能是 `CardApiError.key`）。 */
export const DICTIONARY_KEYS = new Set<string>(Object.values(KEY))
