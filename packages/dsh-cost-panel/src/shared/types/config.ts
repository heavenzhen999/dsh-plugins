/**
 * 共用面配置类型：ConfigValues 为普通值，Config 为 Host schema 形状。
 *
 * @module dsh-cost-panel/shared/types/config
 */

import type { Volatile } from '@deepseek-ai/cordis'
import type { RouteConfig } from '../route.ts'
import type { ConfigProviderInstance, ConfigProviderRow, PanelProviderId, ProviderRowConfig } from './domain.ts'

/** 值面普通形状：字段与 `CONFIG_DEFAULTS` 顶层键一致。 */
export interface ConfigValues {
  providers: Record<PanelProviderId, ConfigProviderRow>
  configProviders: ConfigProviderInstance[]
  route: RouteConfig
  refreshMs: number
}

/** Host 侧 Config 形状：可编辑字段经 `Volatile` 读取即时值。 */
export interface Config {
  providers: Record<PanelProviderId, ProviderRowConfig>
  configProviders: ConfigProviderInstance[]
  route: RouteConfig
  refreshMs: Volatile<number>
}
