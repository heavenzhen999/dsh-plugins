/**
 * 进程侧 Config schema 落点（设置表单据此派生），默认值的唯一真源在 `shared/config.ts` 的 `CONFIG_DEFAULTS`。
 *
 * @module dsh-cost-panel/host/behaviors/config
 */
// host 半区专用：不得被 `src/client/**` 以任何形式引用（含 `import type`），否则 client bundle 会内联宿主配置面。
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../../shared/config.ts'

/** 卡片进度条维度：带默认故 `{}` 也能解析出确定值；仅 `dimension` 标 volatile。 */
const progressSchema = z
  .object({
    dimension: z
      .union([z.const('rolling'), z.const('weekly'), z.const('monthly')])
      .default(CONFIG_DEFAULTS.providers.deepseek.progress.dimension)
      .volatile(),
  })
  .default(CONFIG_DEFAULTS.providers.deepseek.progress)

/** 剩余额度下限阈值（**严格小于**才算不可用）：三键带默认、越界由 `min(0).max(100)` 拒绝；三键标 volatile。 */
const quotaSchema = z
  .object({
    rollingMinAvailablePercent: z
      .number()
      .min(0)
      .max(100)
      .default(CONFIG_DEFAULTS.providers.deepseek.quota.rollingMinAvailablePercent)
      .volatile(),
    weeklyMinAvailablePercent: z
      .number()
      .min(0)
      .max(100)
      .default(CONFIG_DEFAULTS.providers.deepseek.quota.weeklyMinAvailablePercent)
      .volatile(),
    monthlyMinAvailablePercent: z
      .number()
      .min(0)
      .max(100)
      .default(CONFIG_DEFAULTS.providers.deepseek.quota.monthlyMinAvailablePercent)
      .volatile(),
  })
  .default(CONFIG_DEFAULTS.providers.deepseek.quota)

/** 单 provider 行的配置片：不进设置表单的透传字段。 */
function providerRowPlain() {
  return {
    apiKey: z.string().role('secret').default(CONFIG_DEFAULTS.providers.deepseek.apiKey),
    baseUrl: z.string().default(CONFIG_DEFAULTS.providers.deepseek.baseUrl),
  }
}

/** 单 provider 行的表单片：阈值、进度维度与额度下限，卡上逐项渲染输入框。 */
function providerRowForm() {
  return {
    warnThreshold: z
      .number()
      .min(0)
      .max(1_000_000)
      .default(CONFIG_DEFAULTS.providers.deepseek.warnThreshold)
      .volatile(),
    lowThresholdPercent: z
      .number()
      .min(0)
      .max(100)
      .default(CONFIG_DEFAULTS.providers.deepseek.lowThresholdPercent)
      .volatile(),
    progress: progressSchema,
    quota: quotaSchema,
  }
}

/** 单 provider 行 schema（键名与 `ConfigProviderRow` 逐一对应）：两片摊平合并。 */
function providerRow(): z {
  return z.object({ ...providerRowPlain(), ...providerRowForm() })
}

/** 实例阈值 schema：数组元素无 `CONFIG_DEFAULTS` 值面路径，元素字段默认值用字面量并保留数值边界。 */
const instanceThresholdsSchema: z = z.object({
  rollingMinAvailablePercent: z.number().min(0).max(100).default(20),
  weeklyMinAvailablePercent: z.number().min(0).max(100).default(10),
  monthlyMinAvailablePercent: z.number().min(0).max(100).default(10),
})

/** 单张 Config Provider 实例 schema：元素字段均带默认值（数组元素无独立默认对象）。 */
const instanceSchema: z = z.object({
  id: z.string().default(''),
  label: z.string().default(''),
  sourceProviderId: z.string().default(''),
  kind: z
    .union([
      z.const('deepseek'),
      z.const('opencode-go'),
      z.const('openrouter'),
      z.const('command-code'),
      z.const('open-design'),
    ])
    .default('deepseek'),
  thresholds: instanceThresholdsSchema.default({
    rollingMinAvailablePercent: 20,
    weeklyMinAvailablePercent: 10,
    monthlyMinAvailablePercent: 10,
  }),
})

const routeEntrySchema: z = z.object({
  id: z.string().default(''),
  instanceId: z.string().default(''),
  model: z.string().default(''),
  reasoningEffort: z.string().default(''),
  window: z.union([z.const('offPeak'), z.const('peak'), z.const('both')]).default('both'),
})

/** 限制模式映射 schema：实例 id → 两档之一（缺键 = 阈值档，由 `limitModeOf` 读取）。 */
const limitModeDictSchema = z.dict(z.union([z.const('threshold'), z.const('unavailable')]))

/** 路由配置 schema：条目数组默认空、限制模式映射默认空。 */
const routeSchema: z = z.object({
  entries: z.array(routeEntrySchema).default(CONFIG_DEFAULTS.route.entries),
  limitModeByInstance: limitModeDictSchema.default(CONFIG_DEFAULTS.route.limitModeByInstance),
})

/** 实例数组 schema：默认空数组。 */
const instanceArraySchema: z = z.array(instanceSchema).default(CONFIG_DEFAULTS.configProviders)

/** 表单片：刷新间隔，钳制 [30000, 3600000]，卡上可编辑。 */
const configForm = {
  refreshMs: z.number().min(30_000).max(3_600_000).default(CONFIG_DEFAULTS.refreshMs).volatile(),
}

/** 配置片：providers / 实例数组 / 路由配置——都由进程内消费面读取，不进设置表单，整片不标 volatile。 */
const configPlain = {
  providers: z
    .object({
      deepseek: providerRow().default(CONFIG_DEFAULTS.providers.deepseek),
      'opencode-go': providerRow().default(CONFIG_DEFAULTS.providers['opencode-go']),
      openrouter: providerRow().default(CONFIG_DEFAULTS.providers.openrouter),
      'command-code': providerRow().default(CONFIG_DEFAULTS.providers['command-code']),
      'open-design': providerRow().default(CONFIG_DEFAULTS.providers['open-design']),
    })
    .default(CONFIG_DEFAULTS.providers),
  configProviders: instanceArraySchema,
  route: routeSchema.default(CONFIG_DEFAULTS.route),
}

/** 插件设置表单 schema（`Config`）：两片摊平合并（只能摊平、不能嵌套——loader 只读模块根的 `Config`）。 */
export const Config = z.object({
  ...configForm,
  ...configPlain,
})
