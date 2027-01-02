/**
 * client 文案字典（只含自定义层）：`NS` = profile 条目 id 逐字一致；键字面量只在 `KEY` 写一遍，两侧用 `satisfies` 做编译期锁；`settings.title` 为既有常量，此后增补的键一律裸驼峰。
 *
 * @module dsh-open-design-mcp/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'

/** 字典命名空间座位（= profile 条目 id，见 `cordis.patch.yml`）。 */
export const NS = ENTRY_ID

/** 本包自定义层的键（`OpenDesignMcpKey` 真源；值即平台 locale 键）。 */
export const KEY = {
  /** 卡标题（通用键名，覆盖 shared 通用层的兜底值）。 */
  title: 'settings.title',

  /** 命名空间不可用时的范围说明（一句，含可修方向）。 */
  configPageUnavailableScope: 'settings.namespaceUnavailable',
  /** 部署只读时压在控件上方的提示。 */
  configPageReadOnly: 'settings.readOnly',
  /** 保存未被宿主接受时，底部保存键左侧的失败文案。 */
  configPageSaveFailed: 'settings.saveFailed',
  configPageSave: 'settings.save',
  configPageSaving: 'settings.saving',

  /** 状态读数档位句：从未配置。 */
  statusIdleHint: 'statusIdleHint',
  /** 状态读数档位句：已配置但停用。 */
  statusDisabledHint: 'statusDisabledHint',
  /** 状态读数档位句：配置无法解析。 */
  statusUnparsedHint: 'statusUnparsedHint',
  /** 状态读数档位句：连接中 / 已连接 / 连接失败。 */
  statusConnectingHint: 'statusConnectingHint',
  statusConnectedHint: 'statusConnectedHint',
  statusFailedHint: 'statusFailedHint',

  buttonTest: 'buttonTest',
  /** 测试进行中的按钮文案（与描述行的进行中句区分）。 */
  buttonTesting: 'buttonTesting',
  /** 字段行的常驻复位文字按钮（宿主词典原文「恢复默认」）。 */
  buttonReset: 'buttonReset',

  /** 连接测试操作行的标题行。 */
  verifyTitle: 'verifyTitle',

  labelEnabled: 'labelEnabled',
  hintEnabled: 'hintEnabled',
  /** 启用草稿为关时的就地说明：讲清未注册后果与打开保存的恢复动作。 */
  hintEnabledOff: 'hintEnabledOff',
  /** 插件行关闭且启用字段为真时的就地提示：说明位换这句，控件同时禁用。 */
  hintPluginRowOff: 'hintPluginRowOff',
  fieldInvalid: 'fieldInvalid',

  secretConfigured: 'secretConfigured',
  secretUnconfigured: 'secretUnconfigured',
  secretShow: 'secretShow',
  secretHide: 'secretHide',

  testRunningTitle: 'testRunningTitle',
  testSuccessTitle: 'testSuccessTitle',
  /** 非超时失败的自包含描述句：`{stage}` / `{message}` 两个占位符，原因与下一步同句承载。 */
  testFailedSentence: 'testFailedSentence',
  /** 超时失败的自包含描述句：在阶段与原因之间带超时语。 */
  testFailedTimeoutSentence: 'testFailedTimeoutSentence',
  /** 失败阶段词，填进两条失败描述句的 `{stage}`。 */
  testStageConnect: 'testStageConnect',
  testStageList: 'testStageList',
  /** 测试请求被服务端按「不可解析」拒绝（`400 draft-invalid`）时的描述句：不套失败尾注、不上屏原始 URL 与状态码。 */
  testDraftInvalid: 'testDraftInvalid',

  /** 读取最新安装信息失败四支（`DetectFailure` 逐支映射；原因 + 下一步）。 */
  detectFailedNoInstall: 'detectFailedNoInstall',
  detectFailedUnreadable: 'detectFailedUnreadable',
  detectFailedEndpointMissing: 'detectFailedEndpointMissing',
  detectFailedNotSocket: 'detectFailedNotSocket',
  /** 读取最新安装信息时的网络层 / 传输失败（带 `{message}`，并给出下一步）。 */
  readFailedTransport: 'readFailedTransport',

  fetchUnavailable: 'fetchUnavailable',
} as const

/** 本包自定义层的键联合（`KEY` 的**取值**，不是 `keyof KEY` 的属性名）。 */
export type OpenDesignMcpKey = (typeof KEY)[keyof typeof KEY]

/** zh 字典（键集基准）。 */
export const zh = {
  [KEY.title]: 'Open Design MCP',

  [KEY.configPageUnavailableScope]:
    '宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。',
  [KEY.configPageReadOnly]: '本部署把配置保存为只读，字段可以查看但不能保存。',
  [KEY.configPageSaveFailed]: '本部署没有接受这些值，已保留供你修改。',
  [KEY.configPageSave]: '保存',
  [KEY.configPageSaving]: '保存中…',

  [KEY.statusIdleHint]: '未配置：没有读取到 Open Design 的安装信息 · 先启动 Open Design，再点「测试」重试',
  [KEY.statusDisabledHint]: '配置已保存 · 打开上方的「启用」开关即可恢复',
  [KEY.statusUnparsedHint]: '配置无法解析：Open Design 的安装信息无法识别 · 点「测试」重新读取',
  [KEY.statusConnectingHint]: '正在建立连接 · 稍等片刻，无响应时点「测试」重试',
  [KEY.statusConnectedHint]: '可在会话里调用 mcp__open-design__* 的工具',
  [KEY.statusFailedHint]: '{reason} · 先启动 Open Design，再点「测试」重试',

  [KEY.buttonTest]: '测试',
  [KEY.buttonTesting]: '测试中…',
  [KEY.buttonReset]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],

  [KEY.verifyTitle]: '连接测试',

  [KEY.labelEnabled]: '启用',
  [KEY.hintEnabled]: '开启后把 Open Design 的 MCP 工具注册给模型；关掉即从工具列表移除。',
  [KEY.hintEnabledOff]: '关闭后 Open Design 的 MCP 工具未注册给模型；打开启用字段并保存后恢复。',
  [KEY.hintPluginRowOff]: '插件行已关闭，请先在插件列表里启用该插件。',
  [KEY.fieldInvalid]: SHELL_TEXT_ZH[SHELL_KEY.invalidValue],
  [KEY.secretConfigured]: '已配置',
  [KEY.secretUnconfigured]: '未配置',
  [KEY.secretShow]: '显示',
  [KEY.secretHide]: '隐藏',

  [KEY.testRunningTitle]: '测试进行中…',
  [KEY.testSuccessTitle]: '连接成功 · {count} 个工具 · {duration} s',
  [KEY.testFailedSentence]: '测试失败 · {stage} · {message} — 先启动 Open Design，再重试。',
  [KEY.testFailedTimeoutSentence]: '测试失败 · {stage} · 等待超时 · {message} — 先启动 Open Design，再重试。',
  [KEY.testStageConnect]: '启动阶段（spawn）',
  [KEY.testStageList]: '读取工具阶段（list）',
  [KEY.testDraftInvalid]: '读取到的最新配置无法解析 · 先启动 Open Design，再点「测试」重新读取',

  [KEY.detectFailedNoInstall]: '读取失败：没有找到 Open Design 的安装信息 · 先启动 Open Design，再点「测试」重试',
  [KEY.detectFailedUnreadable]:
    '读取失败：Open Design 的安装信息无法识别 · 重新安装或启动 Open Design，再点「测试」重试',
  [KEY.detectFailedEndpointMissing]:
    '读取失败：没有找到可连接的 Open Design 端点 · 先启动 Open Design，再点「测试」重试',
  [KEY.detectFailedNotSocket]: '读取失败：Open Design 的端点不是可连接的套接字 · 重启 Open Design，再点「测试」重试',
  [KEY.readFailedTransport]: '读取失败：{message} · 检查 Open Design 后重试',

  [KEY.fetchUnavailable]: '当前环境没有可用的 fetch 实现，无法连通服务',
} satisfies Record<OpenDesignMcpKey, string>

/** en 字典：键集由 {@link OpenDesignMcpKey} 锁定。 */
export const en = {
  [KEY.title]: 'Open Design MCP',

  [KEY.configPageUnavailableScope]:
    'The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing.',
  [KEY.configPageReadOnly]: 'This deployment saves configuration as read-only: fields are visible but cannot be saved.',
  [KEY.configPageSaveFailed]: 'This deployment did not accept these values; they are kept for you to edit.',
  [KEY.configPageSave]: 'Save',
  [KEY.configPageSaving]: 'Saving…',

  [KEY.statusIdleHint]:
    'Not configured: no Open Design installation information found · start Open Design first, then click "Test" to retry',
  [KEY.statusDisabledHint]: 'Configuration saved · turn on the "Enable" switch above to restore it',
  [KEY.statusUnparsedHint]:
    'Cannot parse the configuration: the Open Design installation information is unrecognized · click "Test" to read it again',
  [KEY.statusConnectingHint]: 'Establishing the connection · wait a moment, then click "Test" to retry',
  [KEY.statusConnectedHint]: 'Call its tools in a session through mcp__open-design__*',
  [KEY.statusFailedHint]: '{reason} · start Open Design first, then click "Test" to retry',

  [KEY.buttonTest]: 'Test',
  [KEY.buttonTesting]: 'Testing…',
  [KEY.buttonReset]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],

  [KEY.verifyTitle]: 'Connection test',

  [KEY.labelEnabled]: 'Enable',
  [KEY.hintEnabled]:
    'Registers the Open Design MCP tools with the model; turn it off to remove them from the tool list.',
  [KEY.hintEnabledOff]:
    "When off, Open Design's MCP tools are not registered with the model; turn Enable on and save to restore them.",
  [KEY.hintPluginRowOff]: 'The plugin row is off; enable the plugin in the plugin list first.',
  [KEY.fieldInvalid]: SHELL_TEXT_EN[SHELL_KEY.invalidValue],
  [KEY.secretConfigured]: 'Configured',
  [KEY.secretUnconfigured]: 'Not configured',
  [KEY.secretShow]: 'Show',
  [KEY.secretHide]: 'Hide',

  [KEY.testRunningTitle]: 'Test in progress…',
  [KEY.testSuccessTitle]: 'Connected · {count} tools · {duration} s',
  [KEY.testFailedSentence]: 'Test failed · {stage} · {message} — start Open Design first, then retry.',
  [KEY.testFailedTimeoutSentence]:
    'Test failed · {stage} · Timed out · {message} — start Open Design first, then retry.',
  [KEY.testStageConnect]: 'startup stage (spawn)',
  [KEY.testStageList]: 'tool listing stage (list)',
  [KEY.testDraftInvalid]:
    'The latest configuration just read cannot be parsed · start Open Design first, then click "Test" to read it again',

  [KEY.detectFailedNoInstall]:
    'Read failed: no Open Design installation information found · start Open Design first, then click "Test" to retry',
  [KEY.detectFailedUnreadable]:
    'Read failed: the Open Design installation information is unrecognized · reinstall or start Open Design, then click "Test" to retry',
  [KEY.detectFailedEndpointMissing]:
    'Read failed: no connectable Open Design endpoint found · start Open Design first, then click "Test" to retry',
  [KEY.detectFailedNotSocket]:
    'Read failed: the Open Design endpoint is not a connectable socket · restart Open Design, then click "Test" to retry',
  [KEY.readFailedTransport]: 'Read failed: {message} · check Open Design and retry',

  [KEY.fetchUnavailable]: 'No usable fetch implementation in this environment, cannot reach the service',
} satisfies Record<OpenDesignMcpKey, string>
