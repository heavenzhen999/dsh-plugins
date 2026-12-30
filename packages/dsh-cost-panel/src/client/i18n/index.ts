/**
 * client locale 字典（只含本包自定义层）；命名空间 = profile 条目 id。
 *
 * @module dsh-cost-panel/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'

/** locale 命名空间 = 设置表单命名空间 = profile 条目 id（三处同值）。 */
export const NS = ENTRY_ID

/** 本包自定义层的键（`CostPanelKey` 真源；值即平台 locale 键）。标题/描述用通用键名 `settings.title` / `settings.description`，在本包字典里**覆盖**通用层 的兜底默认值；其余键是本包独有文案（余额面板、余额卡、设置卡字段）。 */
// shared 层已垫壳 chrome 键（SHELL_KEY / SHELL_TEXT_*），本文件不得再抄写这些键。
/** 本包自定义层的键（`CostPanelKey` 真源；值即平台 locale 键）。 */
export const KEY = {
  /** 卡标题（覆盖通用层兜底值）。 */
  title: 'settings.title',
  /** 卡描述（覆盖通用层兜底值）。 */
  description: 'settings.description',

  /** 命名空间不可用时的范围说明（一句，含可修方向）。 */
  configPageUnavailableScope: 'settings.namespaceUnavailable',
  /** 部署只读时压在控件上方的提示。 */
  configPageReadOnly: 'settings.readOnly',
  /** 保存未被宿主接受时，底部保存键左侧的失败文案。 */
  configPageSaveFailed: 'settings.saveFailed',
  /** 底部唯一操作键。 */
  configPageSave: 'settings.save',
  /** 保存传输中的保存键文案。 */
  configPageSaving: 'settings.saving',

  panelLabel: 'panelLabel',
  panelDisabled: 'panelDisabled',
  panelDisabledHint: 'panelDisabledHint',
  panelLoading: 'panelLoading',
  panelNoCredentials: 'panelNoCredentials',
  /** 端点拒绝凭据（401/403）：与「凭据不可解析」分档的第二种失败态。 */
  panelUnauthorized: 'panelUnauthorized',
  panelUsagePercent: 'panelUsagePercent',
  panelWeeklyWindow: 'panelWeeklyWindow',
  panelResetsAt: 'panelResetsAt',
  panelBalance: 'panelBalance',
  unitCredits: 'unitCredits',
  cardUpdatedAt: 'cardUpdatedAt',
  cardRefresh: 'cardRefresh',
  /** 没有可用的读取途径（host 降级码 `no-endpoint`：该通道取不到计费端点）。与 `panelError`（有途径但读取失败）分开：要求「无可用读法 / 凭据不可解析 / 读取失败」三档各自可见，不合并成一个标记。 */
  panelNoReadout: 'panelNoReadout',
  panelError: 'panelError',
  panelUnavailable: 'panelUnavailable',
  /** 只服务 hover 诊断，不暗示「过期」。 */
  panelLastSuccessHint: 'panelLastSuccessHint',
  panelFailureReason: 'panelFailureReason',

  chipCurrencyCNY: 'chipCurrencyCNY',
  chipCurrencyUSD: 'chipCurrencyUSD',

  cardWindowRolling: 'cardWindowRolling',
  cardWindowWeekly: 'cardWindowWeekly',
  cardWindowMonthly: 'cardWindowMonthly',
  cardTierPeak: 'cardTierPeak',
  cardTierOffPeak: 'cardTierOffPeak',
  cardRemaining: 'cardRemaining',

  settingsProvidersTitle: 'settingsProvidersTitle',
  settingsRefreshMs: 'settingsRefreshMs',
  settingsRefresh30s: 'settingsRefresh30s',
  settingsRefresh1m: 'settingsRefresh1m',
  settingsRefresh5m: 'settingsRefresh5m',
  settingsRefresh15m: 'settingsRefresh15m',
  settingsRefresh30m: 'settingsRefresh30m',
  settingsRefresh1h: 'settingsRefresh1h',
  settingsRefreshNow: 'settingsRefreshNow',
  /** 运行期动作行的标题（按钮文案见 `settingsRefreshNow`，）。 */
  settingsRefreshTitle: 'settingsRefreshTitle',
  settingsRefreshDone: 'settingsRefreshDone',
  settingsRefreshFailed: 'settingsRefreshFailed',
  settingsPriceInvalidNumber: 'settingsPriceInvalidNumber',
  /** 刷新频率字段的说明（副标题，字段行渲染期经 `hintKey` 取词）。 */
  settingsRefreshHint: 'settingsRefreshHint',

  settingsResetDefault: 'settingsResetDefault',
  settingsInvalidValue: 'settingsInvalidValue',
  settingsSecretConfigured: 'settingsSecretConfigured',
  settingsSecretUnconfigured: 'settingsSecretUnconfigured',
  settingsSecretShow: 'settingsSecretShow',
  settingsSecretHide: 'settingsSecretHide',
  /** 实例名（单行文本）字段的说明。 */
  settingsInstanceNameHint: 'settingsInstanceNameHint',
  /** 阈值数字字段的说明（三窗口共用一句）。 */
  settingsQuotaThresholdHint: 'settingsQuotaThresholdHint',
  /** 限制模式下拉的说明。 */
  settingsLimitModeHint: 'settingsLimitModeHint',

  settingsWarnThreshold: 'settingsWarnThreshold',
  settingsLowThreshold: 'settingsLowThreshold',
  settingsProgressDimension: 'settingsProgressDimension',
  // 剩余额度下限：额度路由判定的阈值（**剩余**百分比，低于即不可用）。
  settingsQuotaRolling: 'settingsQuotaRolling',
  settingsQuotaWeekly: 'settingsQuotaWeekly',
  settingsQuotaMonthly: 'settingsQuotaMonthly',

  /** 设置卡末尾的新增入口（同文案亦作新增弹窗标题）。 */
  instanceAdd: 'instanceAdd',
  instanceAddTitle: 'instanceAddTitle',
  instancePickProvider: 'instancePickProvider',
  instancePickKind: 'instancePickKind',
  /** 弹窗内第二级未选时的占位文案。 */
  instancePickerPlaceholder: 'instancePickerPlaceholder',
  instancePickerHint: 'instancePickerHint',
  instanceNoProviders: 'instanceNoProviders',
  /** 第二级候选为空时的缺项说明（与 `instanceNoProviders` 分开点名，两档各说缺哪一项）。 */
  instanceNoKinds: 'instanceNoKinds',
  /** 不可选条目说明行：两级选择之下的一条**只读**文本，逐条列出 「DSH 里存在但未列为候选」的 provider 与原因。 */
  instanceUnavailableLead: 'instanceUnavailableLead',
  instanceUnavailableItem: 'instanceUnavailableItem',
  instanceUnavailableReasonAccountCredential: 'instanceUnavailableReasonAccountCredential',
  instanceUnavailableReasonNoCredentials: 'instanceUnavailableReasonNoCredentials',
  instanceConfirm: 'instanceConfirm',
  instanceCancel: 'instanceCancel',
  /** 宿主弹窗头行关闭钮的可访问名（弹窗由宿主 `Modal` 承载，X 钮读这一句）。 */
  instanceClose: 'instanceClose',
  /** 读数方案标签：订阅窗口 / 绝对余额。 */
  instanceKindSubscription: 'instanceKindSubscription',
  instanceKindBalance: 'instanceKindBalance',
  instanceBroken: 'instanceBroken',
  instanceBrokenNote: 'instanceBrokenNote',
  instanceDelete: 'instanceDelete',
  /** 删除失败（`{code}` 插值：失败原因码，）。 */
  instanceDeleteFailed: 'instanceDeleteFailed',
  /** 实例字段保存失败（`{code}` 插值：失败原因码），行内保留草稿时可重试。 */
  instanceUpdateFailed: 'instanceUpdateFailed',
  /** 删除已落盘但随后重读 `/state` 失败（`{code}` 插值）：实例不会回到列表，只提示读数可能滞后。 */
  instanceReloadFailed: 'instanceReloadFailed',
  instanceEmpty: 'instanceEmpty',
  instanceToSettings: 'instanceToSettings',
  /** 额度条右上角时间位：正在取数（`states.html` 的 `.quota-when` 位）。 */
  instanceRefreshing: 'instanceRefreshing',
  /** 额度条点列的**可访问名**（`{index}` / `{total}` 插值）：视觉点列是 `aria-hidden`，辅助技术读不到当前位，故另挂一段视觉隐藏文本（。 */
  instancePager: 'instancePager',
  /** 设置卡卡头计数（`{count}` 插值，复数/量词由文案承担）。 */
  instanceCount: 'instanceCount',
  instanceDetailTitle: 'instanceDetailTitle',
  /** 详情里阈值行的前缀。 */
  instanceThreshold: 'instanceThreshold',
  instanceDetailOpenSettings: 'instanceDetailOpenSettings',
  /** 实例卡就地改名输入框的可访问名（与「阈值」等其它字段名区分）。 */
  instanceName: 'instanceName',

  /** 实例区的快速添加入口与快速添加弹窗：入口按钮 / 弹窗标题与引导、空态、脚部按钮与失败摘要。 */
  quickAdd: 'quickAdd',
  quickAddTitle: 'quickAddTitle',
  quickAddLead: 'quickAddLead',
  quickAddEmptyTitle: 'quickAddEmptyTitle',
  quickAddEmptyHint: 'quickAddEmptyHint',
  quickAddCancel: 'quickAddCancel',
  quickAddConfirm: 'quickAddConfirm',
  quickAddSubmitting: 'quickAddSubmitting',
  /** 部分失败摘要（`{added}` / `{failed}` / `{channels}` 插值）。 */
  quickAddPartialFailure: 'quickAddPartialFailure',
  /** 全部失败摘要（`{failed}` / `{channels}` 插值；成功数为零故不设占位）。 */
  quickAddAllFailed: 'quickAddAllFailed',
  /** 创建中提示（`{count}` 插值：本轮选中的实例数），压在候选列表上方。 */
  quickAddCreatingNotice: 'quickAddCreatingNotice',
  /** 失败行标记（候选行尾的短标记，无插值）。 */
  quickAddFailedTag: 'quickAddFailedTag',

  routeTitle: 'routeTitle',
  routeCardMeta: 'routeCardMeta',
  routeCardDesc: 'routeCardDesc',
  routeAdd: 'routeAdd',
  routeEmpty: 'routeEmpty',
  routePickInstance: 'routePickInstance',
  routePickModel: 'routePickModel',
  routePickEffort: 'routePickEffort',
  /** 思考等级下拉的首项 = 不指定（该模型默认档）。 */
  routeEffortDefault: 'routeEffortDefault',
  routePickWindow: 'routePickWindow',
  routeWindowOffPeak: 'routeWindowOffPeak',
  routeWindowPeak: 'routeWindowPeak',
  routeWindowBoth: 'routeWindowBoth',
  routeRecommended: 'routeRecommended',
  routeSkipThreshold: 'routeSkipThreshold',
  routeSkipUnavailable: 'routeSkipUnavailable',
  routeSkipStatusMissing: 'routeSkipStatusMissing',
  routeSkipOutOfWindow: 'routeSkipOutOfWindow',
  routeSkipBroken: 'routeSkipBroken',
  routeSkipLowerPriority: 'routeSkipLowerPriority',
  routeTierPeak: 'routeTierPeak',
  routeTierOffPeak: 'routeTierOffPeak',
  routeTierFlat: 'routeTierFlat',
  routeNoModels: 'routeNoModels',
  limitModeLabel: 'limitModeLabel',
  limitModeThreshold: 'limitModeThreshold',
  limitModeUnavailable: 'limitModeUnavailable',
} as const

/** 本包自定义层的键联合（`KEY` 的**取值**，不是 `keyof KEY` 的属性名）。 */
export type CostPanelKey = (typeof KEY)[keyof typeof KEY]

/** 中文全量字典（自定义层；键集基准）。 */
export const zh = {
  [KEY.title]: '成本面板',
  [KEY.description]: '每个实例对应一份订阅，阈值各自一份。同一家 provider 可以有多个实例。',

  [KEY.configPageUnavailableScope]:
    '宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。',
  [KEY.configPageReadOnly]: '本部署把配置保存为只读，字段可以查看但不能保存。',
  [KEY.configPageSaveFailed]: '本部署没有接受这些值，已保留供你修改。',
  [KEY.configPageSave]: '保存',
  [KEY.configPageSaving]: '保存中…',

  [KEY.panelLabel]: '成本面板',
  [KEY.panelDisabled]: '成本面板未启用',
  [KEY.panelDisabledHint]: '在设置页启用 Provider 后显示余额',
  [KEY.panelLoading]: '正在获取余额…',
  [KEY.panelNoCredentials]: '凭据不可解析',
  [KEY.panelUnauthorized]: '未授权',
  [KEY.panelUsagePercent]: '用量 {percent}%',
  [KEY.panelWeeklyWindow]: '每周',
  [KEY.panelResetsAt]: '重置于 {time}',
  [KEY.panelBalance]: '余额',
  [KEY.unitCredits]: 'credits',
  [KEY.cardUpdatedAt]: '更新于 {time}',
  [KEY.cardRefresh]: '刷新余额',
  [KEY.panelNoReadout]: '无可用读法',
  [KEY.panelError]: '读取失败',
  [KEY.panelUnavailable]: '—',
  [KEY.panelLastSuccessHint]: '上次成功 {time}',
  [KEY.panelFailureReason]: '原因 {reason}',

  [KEY.chipCurrencyCNY]: '¥',
  [KEY.chipCurrencyUSD]: '$',

  [KEY.cardWindowRolling]: '5h',
  [KEY.cardWindowWeekly]: '周',
  [KEY.cardWindowMonthly]: '月',
  [KEY.cardTierPeak]: '忙时',
  [KEY.cardTierOffPeak]: '闲时',
  [KEY.cardRemaining]: '剩余',

  [KEY.settingsProvidersTitle]: 'Provider',
  [KEY.settingsRefreshMs]: '刷新频率',
  [KEY.settingsRefresh30s]: '30 秒',
  [KEY.settingsRefresh1m]: '1 分钟',
  [KEY.settingsRefresh5m]: '5 分钟',
  [KEY.settingsRefresh15m]: '15 分钟',
  [KEY.settingsRefresh30m]: '30 分钟',
  [KEY.settingsRefresh1h]: '1 小时',
  [KEY.settingsRefreshNow]: '刷新',
  [KEY.settingsRefreshTitle]: '额度刷新',
  [KEY.settingsRefreshDone]: '已刷新',
  [KEY.settingsRefreshFailed]: '刷新失败：{code}',
  [KEY.settingsPriceInvalidNumber]: '单价需为 ≥ 0 的数字',
  [KEY.settingsRefreshHint]: '按该间隔轮询额度；数值越大，读数越旧。',
  [KEY.settingsResetDefault]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_ZH[SHELL_KEY.invalidValue],
  [KEY.settingsSecretConfigured]: '已配置',
  [KEY.settingsSecretUnconfigured]: '未配置',
  [KEY.settingsSecretShow]: '显示',
  [KEY.settingsSecretHide]: '隐藏',
  [KEY.settingsInstanceNameHint]: '留空时显示通道名。',
  [KEY.settingsQuotaThresholdHint]: '剩余额度低于该百分比即视为不可用。',
  [KEY.settingsLimitModeHint]: '阈值限制按剩余额度判定；不可用限制只认服务端明确报告的不可用。',

  [KEY.settingsWarnThreshold]: '余额警告阈值',
  [KEY.settingsLowThreshold]: '低额阈值（%）',
  [KEY.settingsProgressDimension]: '进度条维度',
  [KEY.settingsQuotaRolling]: '5h 剩余下限（%）',
  [KEY.settingsQuotaWeekly]: '周剩余下限（%）',
  [KEY.settingsQuotaMonthly]: '月剩余下限（%）',

  [KEY.instanceAdd]: '新增 Config Provider',
  [KEY.instanceAddTitle]: '新增 Config Provider',
  [KEY.instancePickProvider]: '选择通道',
  [KEY.instancePickKind]: '选择读数方案',
  [KEY.instancePickerPlaceholder]: '请选择读数方案',
  [KEY.instancePickerHint]:
    '通道来自 DSH 模型里已配置的 provider，这里只做选择、不能新增或修改。读数方案一律手选——插件不替你猜某一条通道该按余额还是按订阅窗口读。两项都选好才能确认。',
  [KEY.instanceNoProviders]: '尚未在模型中配置任何通道',
  [KEY.instanceNoKinds]: '没有可选的读数方案',
  [KEY.instanceUnavailableLead]: '以下通道未列为候选：',
  [KEY.instanceUnavailableItem]: '{label}（{reason}）',
  [KEY.instanceUnavailableReasonAccountCredential]: '账号登录通道，不是 API key 通道',
  [KEY.instanceUnavailableReasonNoCredentials]: '凭据不可解析',
  [KEY.instanceConfirm]: '确认新增',
  [KEY.instanceCancel]: '取消',
  [KEY.instanceClose]: '关闭',
  [KEY.instanceKindSubscription]: '订阅窗口',
  [KEY.instanceKindBalance]: '绝对余额',
  [KEY.instanceBroken]: '已损坏',
  [KEY.instanceBrokenNote]:
    '关联的 provider 已从 DSH 移除，该实例不再发起请求。到 DSH 把 provider 改好即可恢复；不想用了就删掉这张卡。',
  [KEY.instanceDelete]: '删除',
  [KEY.instanceDeleteFailed]: '删除失败：{code}',
  [KEY.instanceUpdateFailed]: '保存失败：{code}',
  [KEY.instanceReloadFailed]: '重读失败：{code}',
  [KEY.instanceEmpty]: '尚无实例',
  [KEY.instanceToSettings]: '前往设置',
  [KEY.instanceRefreshing]: '刷新中',
  [KEY.instancePager]: '第 {index} / {total} 个实例',
  [KEY.instanceCount]: '{count} 个实例',
  [KEY.instanceDetailTitle]: '实例详情',
  [KEY.instanceThreshold]: '阈值',
  [KEY.instanceDetailOpenSettings]: '打开设置',
  [KEY.instanceName]: '实例名',
  [KEY.quickAdd]: '快速添加',
  [KEY.quickAddTitle]: '快速添加',
  [KEY.quickAddLead]: '已自动识别可快速添加的通道。请选择要添加的实例。',
  [KEY.quickAddEmptyTitle]: '暂无可快速添加的通道',
  [KEY.quickAddEmptyHint]: '请通过手动添加配置实例。',
  [KEY.quickAddCancel]: '取消',
  [KEY.quickAddConfirm]: '添加选中项',
  [KEY.quickAddSubmitting]: '添加中…',
  [KEY.quickAddPartialFailure]: '已添加 {added} 项，{failed} 项失败：{channels}。失败项保留在列表中，可再次尝试。',
  [KEY.quickAddAllFailed]: '添加失败：{failed} 项全部未添加（{channels}）。失败项保留在列表中，可再次尝试。',
  [KEY.quickAddCreatingNotice]: '正在创建选中的 {count} 个实例，请稍候…',
  [KEY.quickAddFailedTag]: '失败',
  [KEY.routeTitle]: '额度路由',
  [KEY.routeCardMeta]: '当前：{tier}',
  [KEY.routeCardDesc]: '按顺序取第一条可用',
  [KEY.routeAdd]: '新增条目',
  [KEY.routeEmpty]: '尚无路由条目',
  [KEY.routePickInstance]: '选择实例',
  [KEY.routePickModel]: '选择模型',
  [KEY.routePickEffort]: '思考等级',
  [KEY.routeEffortDefault]: '默认（不指定）',
  [KEY.routePickWindow]: '适用时段',
  [KEY.routeWindowOffPeak]: '仅闲时',
  [KEY.routeWindowPeak]: '仅忙时',
  [KEY.routeWindowBoth]: '两者皆可',
  [KEY.routeRecommended]: '推荐',
  [KEY.routeSkipThreshold]: '达到阈值',
  [KEY.routeSkipUnavailable]: '额度不可用',
  [KEY.routeSkipStatusMissing]: '额度状态缺失',
  [KEY.routeSkipOutOfWindow]: '不在适用时段',
  [KEY.routeSkipBroken]: '实例已损坏',
  [KEY.routeSkipLowerPriority]: '可用但优先级低',
  [KEY.routeTierPeak]: '忙时',
  [KEY.routeTierOffPeak]: '闲时',
  [KEY.routeTierFlat]: '通用',
  [KEY.routeNoModels]: '该实例没有可用模型',
  [KEY.limitModeLabel]: '限制模式',
  [KEY.limitModeThreshold]: '阈值限制',
  [KEY.limitModeUnavailable]: '不可用限制',
} satisfies Record<CostPanelKey, string>

/** 英文真翻译：逐键显式写出，不得从 zh 复制（`satisfies` 编译期保证键集对齐）。 */
export const en = {
  [KEY.title]: 'Cost Panel',
  [KEY.description]:
    'Each instance stands for one subscription and keeps its own thresholds. The same provider can appear as several instances.',

  [KEY.configPageUnavailableScope]:
    'The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing.',
  [KEY.configPageReadOnly]: 'This deployment saves configuration as read-only: fields are visible but cannot be saved.',
  [KEY.configPageSaveFailed]: 'This deployment did not accept these values; they are kept for you to edit.',
  [KEY.configPageSave]: 'Save',
  [KEY.configPageSaving]: 'Saving…',

  [KEY.panelLabel]: 'Cost Panel',
  [KEY.panelDisabled]: 'Cost panel is disabled',
  [KEY.panelDisabledHint]: 'Enable a Provider in settings to show balance',
  [KEY.panelLoading]: 'Loading balance…',
  [KEY.panelNoCredentials]: 'Credentials cannot be resolved',
  [KEY.panelUnauthorized]: 'Unauthorized',
  [KEY.panelUsagePercent]: '{percent}% used',
  [KEY.panelWeeklyWindow]: 'Weekly',
  [KEY.panelResetsAt]: 'Resets at {time}',
  [KEY.panelBalance]: 'Balance',
  [KEY.unitCredits]: 'credits',
  [KEY.cardUpdatedAt]: 'Updated {time}',
  [KEY.cardRefresh]: 'Refresh balance',
  [KEY.panelNoReadout]: 'No usable readout',
  [KEY.panelError]: 'Reading failed',
  [KEY.panelUnavailable]: '—',
  [KEY.panelLastSuccessHint]: 'Last success {time}',
  [KEY.panelFailureReason]: 'Reason: {reason}',

  [KEY.chipCurrencyCNY]: '¥',
  [KEY.chipCurrencyUSD]: '$',

  [KEY.cardWindowRolling]: '5h',
  [KEY.cardWindowWeekly]: 'Week',
  [KEY.cardWindowMonthly]: 'Month',
  [KEY.cardTierPeak]: 'Peak',
  [KEY.cardTierOffPeak]: 'Off-peak',
  [KEY.cardRemaining]: 'Remaining',

  [KEY.settingsProvidersTitle]: 'Provider',
  [KEY.settingsRefreshMs]: 'Refresh interval',
  [KEY.settingsRefresh30s]: '30 seconds',
  [KEY.settingsRefresh1m]: '1 minute',
  [KEY.settingsRefresh5m]: '5 minutes',
  [KEY.settingsRefresh15m]: '15 minutes',
  [KEY.settingsRefresh30m]: '30 minutes',
  [KEY.settingsRefresh1h]: '1 hour',
  [KEY.settingsRefreshNow]: 'Refresh',
  [KEY.settingsRefreshTitle]: 'Quota refresh',
  [KEY.settingsRefreshDone]: 'Refreshed',
  [KEY.settingsRefreshFailed]: 'Refresh failed: {code}',
  [KEY.settingsPriceInvalidNumber]: 'Price must be ≥ 0',
  [KEY.settingsRefreshHint]: 'Polling interval for quota reads; larger values show older readings.',
  [KEY.settingsResetDefault]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_EN[SHELL_KEY.invalidValue],
  [KEY.settingsSecretConfigured]: 'Configured',
  [KEY.settingsSecretUnconfigured]: 'Not configured',
  [KEY.settingsSecretShow]: 'Show',
  [KEY.settingsSecretHide]: 'Hide',
  [KEY.settingsInstanceNameHint]: 'Falls back to the channel name when left empty.',
  [KEY.settingsQuotaThresholdHint]: 'Below this remaining percentage the instance counts as unavailable.',
  [KEY.settingsLimitModeHint]:
    'Threshold limit judges by remaining quota; unavailability limit only trusts a reported outage.',

  [KEY.settingsWarnThreshold]: 'Balance warning threshold',
  [KEY.settingsLowThreshold]: 'Low balance threshold (%)',
  [KEY.settingsProgressDimension]: 'Progress dimension',
  [KEY.settingsQuotaRolling]: 'Minimum remaining 5h (%)',
  [KEY.settingsQuotaWeekly]: 'Minimum remaining weekly (%)',
  [KEY.settingsQuotaMonthly]: 'Minimum remaining monthly (%)',

  [KEY.instanceAdd]: 'Add Config Provider',
  [KEY.instanceAddTitle]: 'Add Config Provider',
  [KEY.instancePickProvider]: 'Select channel',
  [KEY.instancePickKind]: 'Select reading scheme',
  [KEY.instancePickerPlaceholder]: 'Select a reading scheme',
  [KEY.instancePickerHint]:
    'Channels come from the providers configured in DSH models; this dialog only selects, it cannot add or modify them. The reading scheme is always picked by hand — the plugin does not guess whether a channel should be read by balance or by subscription windows. Both selections are required to confirm.',
  [KEY.instanceNoProviders]: 'No channels configured in models yet',
  [KEY.instanceNoKinds]: 'No reading schemes available',
  [KEY.instanceUnavailableLead]: 'Not available as candidates:',
  [KEY.instanceUnavailableItem]: '{label} ({reason})',
  [KEY.instanceUnavailableReasonAccountCredential]: 'Account sign-in channel, not an API key channel',
  [KEY.instanceUnavailableReasonNoCredentials]: 'Credentials cannot be resolved',
  [KEY.instanceConfirm]: 'Create instance',
  [KEY.instanceCancel]: 'Cancel',
  [KEY.instanceClose]: 'Close',
  [KEY.instanceKindSubscription]: 'Subscription windows',
  [KEY.instanceKindBalance]: 'Absolute balance',
  [KEY.instanceBroken]: 'Broken',
  [KEY.instanceBrokenNote]:
    'The linked provider was removed from DSH, so this instance no longer sends requests. Fix the provider in DSH and it recovers; delete this card if you no longer need it.',
  [KEY.instanceDelete]: 'Delete',
  [KEY.instanceDeleteFailed]: 'Delete failed: {code}',
  [KEY.instanceUpdateFailed]: 'Save failed: {code}',
  [KEY.instanceReloadFailed]: 'Reload failed: {code}',
  [KEY.instanceEmpty]: 'No instances yet',
  [KEY.instanceToSettings]: 'Go to settings',
  [KEY.instanceRefreshing]: 'Refreshing',
  [KEY.instancePager]: 'Instance {index} of {total}',
  [KEY.instanceCount]: '{count} instances',
  [KEY.instanceDetailTitle]: 'Instance details',
  [KEY.instanceThreshold]: 'Threshold',
  [KEY.instanceDetailOpenSettings]: 'Open settings',
  [KEY.instanceName]: 'Instance name',
  [KEY.quickAdd]: 'Quick add',
  [KEY.quickAddTitle]: 'Quick add',
  [KEY.quickAddLead]:
    'Channels that can be added in one step were detected automatically. Select the instances to add.',
  [KEY.quickAddEmptyTitle]: 'No channels available for quick add',
  [KEY.quickAddEmptyHint]: 'Add a config instance manually.',
  [KEY.quickAddCancel]: 'Cancel',
  [KEY.quickAddConfirm]: 'Add selected',
  [KEY.quickAddSubmitting]: 'Adding…',
  [KEY.quickAddPartialFailure]:
    'Added {added}, {failed} failed: {channels}. Failed items stay in the list so you can retry.',
  [KEY.quickAddAllFailed]:
    'Nothing was added: {failed} failed ({channels}). Failed items stay in the list so you can retry.',
  [KEY.quickAddCreatingNotice]: 'Creating the {count} selected instances, please wait…',
  [KEY.quickAddFailedTag]: 'Failed',
  [KEY.routeTitle]: 'Quota Routing',
  [KEY.routeCardMeta]: 'Current: {tier}',
  [KEY.routeCardDesc]: 'Takes the first available entry in order',
  [KEY.routeAdd]: 'Add entry',
  [KEY.routeEmpty]: 'No routing entries yet',
  [KEY.routePickInstance]: 'Select instance',
  [KEY.routePickModel]: 'Select model',
  [KEY.routePickEffort]: 'Reasoning effort',
  [KEY.routeEffortDefault]: 'Default (unspecified)',
  [KEY.routePickWindow]: 'Applicable window',
  [KEY.routeWindowOffPeak]: 'Off-peak only',
  [KEY.routeWindowPeak]: 'Peak only',
  [KEY.routeWindowBoth]: 'Both windows',
  [KEY.routeRecommended]: 'Recommended',
  [KEY.routeSkipThreshold]: 'Threshold reached',
  [KEY.routeSkipUnavailable]: 'Quota unavailable',
  [KEY.routeSkipStatusMissing]: 'Quota status missing',
  [KEY.routeSkipOutOfWindow]: 'Outside its window',
  [KEY.routeSkipBroken]: 'Instance broken',
  [KEY.routeSkipLowerPriority]: 'Usable, lower priority',
  [KEY.routeTierPeak]: 'Peak',
  [KEY.routeTierOffPeak]: 'Off-peak',
  [KEY.routeTierFlat]: 'Generic',
  [KEY.routeNoModels]: 'This instance has no available models',
  [KEY.limitModeLabel]: 'Limit mode',
  [KEY.limitModeThreshold]: 'Threshold limit',
  [KEY.limitModeUnavailable]: 'Unavailability limit',
} satisfies Record<CostPanelKey, string>
