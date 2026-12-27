/**
 * dsh-cost-panel shared 字面量常量：类型真源在 `packages/dsh-cost-panel/src/shared/types/index.ts`，schema 默认值真源在 `packages/dsh-cost-panel/src/shared/config.ts`。
 *
 * @module dsh-cost-panel/shared/constants
 */
import type {
  ChannelId,
  ConfigProviderKind,
  PanelProviderId,
  ProviderKind,
  QuotaThresholds,
  WindowDimension,
} from './types/index.ts'

/** 面板支持的渠道清单：渠道 id 的封闭集合，顺序即展示序。 */
export const PANEL_PROVIDERS: readonly PanelProviderId[] = [
  'deepseek',
  'opencode-go',
  'openrouter',
  'command-code',
  'open-design',
] as const

/** 读数方案的品牌显示名（方案下拉与方案条目用）。走本表而非 locale 字典——品牌名不翻译。**缺失即回落 `providerId` 原文**，故新增方案（未登记显示名）时界面照常渲染，不需要改渲染代码。 */
export const PROVIDER_LABELS: Partial<Record<PanelProviderId, string>> = {
  deepseek: 'DeepSeek',
  'opencode-go': 'OpenCode Go',
  openrouter: 'OpenRouter',
  'command-code': 'Command Code',
  'open-design': 'Open Design',
}

/** 通道显示名（已知通道的品牌写法）：只影响展示，缺失回落通道原名；与 {@link PROVIDER_LABELS} 是不可互换的两张表，本表不参与任何判定。 */
export const CHANNEL_LABELS: Partial<Record<ChannelId, string>> = {
  'deepseek-official': 'DeepSeek',
  'deepseek-account': 'DeepSeek 账号',
  'opencode-go': 'OpenCode Go',
  openrouter: 'OpenRouter',
  'command-code': 'Command Code',
  'open-design': 'Open Design',
}

/** 通道类别的唯一真源：host 通道规格表与 client 设置卡判定都引用本常量，键集须与 {@link PANEL_PROVIDERS} 一致。 */
export const PROVIDER_KINDS: Readonly<Record<PanelProviderId, ProviderKind>> = {
  deepseek: 'money',
  'opencode-go': 'percent',
  openrouter: 'money',
  'command-code': 'percent',
  'open-design': 'percent',
}

/** 各家实际产出的百分比窗口（阈值行与设置卡阈值列的唯一裁剪依据）：`money` 类为空数组，月窗不得凭空渲染。 */
export const PROVIDER_WINDOWS: Readonly<Record<PanelProviderId, readonly WindowDimension[]>> = {
  deepseek: [],
  'opencode-go': ['rolling', 'weekly', 'monthly'],
  openrouter: [],
  'command-code': ['rolling', 'weekly'],
  'open-design': ['rolling', 'weekly'],
}

/** 卡片主进度条窗口的缺省维度（各家适配器与 config 默认同取此处）。 */
export const DEFAULT_PRIMARY_DIMENSION = 'rolling' as const

/** 三个窗口的默认剩余下限（%）：判定、schema 默认值与设置卡初值同取此处。 */
export const DEFAULT_QUOTA_THRESHOLDS: QuotaThresholds = {
  rolling: 20,
  weekly: 10,
  monthly: 10,
}

/** {@link ConfigProviderKind} 的运行时成员表（顺序 = 方案顺序）。 */
export const CONFIG_PROVIDER_KINDS: readonly ConfigProviderKind[] = [...PANEL_PROVIDERS]

/** 默认刷新间隔 5 分钟（ms）。 */
export const DEFAULT_REFRESH_MS = 300_000

/** 最小刷新间隔 30 秒（ms）。 */
export const MIN_REFRESH_MS = 30_000

/** 最大刷新间隔 1 小时（ms）。 */
export const MAX_REFRESH_MS = 3_600_000
