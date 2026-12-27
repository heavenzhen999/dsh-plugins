/**
 * 共用面配置值面：`CONFIG_DEFAULTS` 的默认值真源（零 IO、零 schema 库依赖；类型在 `packages/dsh-cost-panel/src/shared/types/index.ts`，其余运行期读值函数在 `packages/dsh-cost-panel/src/shared/config-runtime.ts`）。
 *
 * @module dsh-cost-panel/shared/config
 */
import type { ConfigValues } from './types/config.ts'
import type { ConfigProviderInstance } from './types/domain.ts'
import type { RouteConfig } from './route.ts'

/** profile 条目 id（= `cordis.patch.yml` 的 `id` = client locale NS = 设置表单命名空间）。 */
export const ENTRY_ID = 'heavenzhen999-dsh-cost-panel'

/** 值面默认值唯一真源：设置卡 `initialDraft` 与 schema 的逐个 `.default(...)` 一律指向本常量。 */
export const CONFIG_DEFAULTS = {
  providers: {
    deepseek: {
      apiKey: '',
      baseUrl: '',
      warnThreshold: 5,
      lowThresholdPercent: 5,
      progress: { dimension: 'rolling' },
      quota: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    },
    'opencode-go': {
      apiKey: '',
      baseUrl: '',
      warnThreshold: 5,
      lowThresholdPercent: 5,
      progress: { dimension: 'rolling' },
      quota: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    },
    openrouter: {
      apiKey: '',
      baseUrl: '',
      warnThreshold: 5,
      lowThresholdPercent: 5,
      progress: { dimension: 'rolling' },
      quota: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    },
    'command-code': {
      apiKey: '',
      baseUrl: '',
      warnThreshold: 5,
      lowThresholdPercent: 5,
      progress: { dimension: 'rolling' },
      quota: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    },
    'open-design': {
      apiKey: '',
      baseUrl: '',
      warnThreshold: 5,
      lowThresholdPercent: 5,
      progress: { dimension: 'rolling' },
      quota: { rollingMinAvailablePercent: 20, weeklyMinAvailablePercent: 10, monthlyMinAvailablePercent: 10 },
    },
  },
  /** 实例数组的值面缺省形状（空数组）。 */
  configProviders: [] as ConfigProviderInstance[],
  /** 路由配置的值面缺省形状。 */
  route: { entries: [], limitModeByInstance: {} } as RouteConfig,
  refreshMs: 300_000,
} satisfies ConfigValues
