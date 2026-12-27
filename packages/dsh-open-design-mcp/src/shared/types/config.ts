/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-open-design-mcp/shared/types/config
 */

import type { Volatile } from '@deepseek-ai/cordis'

/** 配置值面（严格面）：两字段必填。 */
export interface ConfigValues {
  enabled: boolean
  rawConfig: string
}

/** Host 侧 Config 实例面：两字段均可编辑，读即时值用 `.get()`。 */
export interface Config {
  enabled: Volatile<boolean>
  rawConfig: Volatile<string>
}
