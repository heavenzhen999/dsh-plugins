/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-prompt-hub/shared/types/config
 */

import type { Volatile } from '@deepseek-ai/cordis'
import type { ClipAnchorDirection } from './clip-anchor.ts'

/** Host settings 的值面（三项）。 */
export interface ConfigValues {
  promptButtonEnabled: boolean
  clipButtonEnabled: boolean
  clipAnchorDirection: ClipAnchorDirection
}

/** Host 侧 Config 实例面：可编辑字段是 `Volatile` 引用。 */
export interface Config {
  promptButtonEnabled: Volatile<boolean>
  clipButtonEnabled: Volatile<boolean>
  clipAnchorDirection: Volatile<ClipAnchorDirection>
}
