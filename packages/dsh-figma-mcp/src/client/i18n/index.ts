/**
 * client 文案字典（只含本包自定义层）：通用层 chrome 键由 shared 自动垫底，不得再抄；键字面量只在 `KEY` 写一遍，两侧用 `satisfies` 做编译期锁。
 *
 * @module dsh-figma-mcp/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'
// type-only：`LocaleNamespaceMap` 的声明合并基座（值 import 会被 tsdown 纯度门拒绝）。
import type {} from '@deepseek-ai/dsh-client-ui-slots/client'

/** 字典命名空间座位（= profile 条目 id）。 */
export const NS = ENTRY_ID

/** 本包自定义层的键（`FigmaMcpKey` 真源，值即平台 locale 键）；标题/描述覆盖通用层兜底。 */
export const KEY = {
  title: 'settings.title',
  description: 'settings.description',
  labelEnabled: 'settings.field.enabled.label',
  /** `enabled` 字段的说明位：讲清开启注册工具、关闭从工具列表移除。 */
  hintEnabled: 'settings.field.enabled.hint',
  /** `enabled` 字段的假态说明位：讲清关闭后工具未注册给模型、打开启用字段并保存后恢复。 */
  hintEnabledOff: 'settings.field.enabled.offHint',
  /** 连接测试操作行的标题行文案。 */
  verifyTitle: 'settings.verify.title',
  /** 布尔行的复位文字按钮（逐字取宿主词典「恢复默认」）。 */
  buttonReset: 'settings.field.reset',
  /** 「测试」按钮（只写动作词，不写作用对象名）。 */
  testButton: 'settings.test.button',
  /** 测试进行中的按钮文案（禁用态）。 */
  testRunning: 'settings.test.running',
  /** 探测成功（`{files}` / `{ms}` 插值）。 */
  testOk: 'settings.test.ok',
  /** 探测失败（`{code}` / `{reason}` 插值；句内自带失败原因与自包含下一步）。 */
  testFail: 'settings.test.fail',
  /** 描述行状态句：尚无测试结果且首读在飞时的未测试说明。 */
  statusUntested: 'settings.status.untested',
  /** 描述行状态句：测试进行中。 */
  statusTesting: 'settings.status.testing',
  /** 描述行状态句：桥已连接。 */
  statusReady: 'settings.status.ready',
  /** 描述行状态句：桥已启动、Figma 插件未连。 */
  statusPluginDisconnected: 'settings.status.pluginDisconnected',
  /** 描述行状态句：依赖未安装。 */
  statusDependencyMissing: 'settings.status.dependencyMissing',
  /** 描述行状态句：桥还没启动。 */
  statusNotMounted: 'settings.status.notMounted',
  /** 描述行状态句：宿主没有返回桥状态。 */
  statusNoSurface: 'settings.status.noSurface',
  /** 描述行状态句：桥返回了无法识别的读数。 */
  statusUnknown: 'settings.status.unknown',
} as const

/** 本包自定义层的键联合（`KEY` 的**取值**，不是 `keyof KEY` 的属性名）。 */
export type FigmaMcpKey = (typeof KEY)[keyof typeof KEY]

/** zh 字典（自定义层；键集基准）。 */
export const zh = {
  [KEY.title]: 'Figma MCP',
  [KEY.description]: '通过本机 Figwright 桥读写 Figma 画布（不需要 Personal Access Token；需要 Figma 桌面版）',
  [KEY.labelEnabled]: '启用',
  [KEY.hintEnabled]: '开启后把本包的工具注册给模型，关闭时从工具列表移除。',
  [KEY.hintEnabledOff]: '关闭后本包的工具未注册给模型；打开启用字段并保存后恢复。',
  [KEY.verifyTitle]: '连接测试',
  [KEY.buttonReset]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],
  [KEY.testButton]: '测试',
  [KEY.testRunning]: '测试中…',
  [KEY.testOk]: '桥已连接：{files} 个文件（{ms} ms）',
  [KEY.testFail]: '连接失败（{code}）：{reason}；先检查 Figma 桌面版与 Figwright 插件是否在运行，再点一次「测试」。',
  [KEY.statusUntested]: '未测试：点「测试」检查本机桥与 Figma 插件是否在线。',
  [KEY.statusTesting]: '测试进行中，上一轮读数已清空。',
  [KEY.statusReady]: '已连接：Figma 插件在线，直接在会话里让模型读写画布。',
  [KEY.statusPluginDisconnected]: '桥已启动：Figma 插件还没连上；在目标文件里运行 Figwright 插件后回到本页查看。',
  [KEY.statusDependencyMissing]: '依赖未安装：先安装 @figwright/mcp，再回到本页重试。',
  [KEY.statusNotMounted]: '状态未知：桥还没启动；首次调用工具或点「测试」后启动，之后回到本页查看。',
  [KEY.statusNoSurface]: '状态未知：宿主没有返回桥状态；重开本页会重新拉取一次。',
  [KEY.statusUnknown]: '状态未知：桥返回了无法识别的读数；重开本页重新拉取一次。',
} satisfies Record<FigmaMcpKey, string>

/** 英文表：键集由 {@link FigmaMcpKey} 锁定（缺键 / 多键都在 typecheck 报错）。 */
export const en = {
  [KEY.title]: 'Figma MCP',
  [KEY.description]:
    'Read and write the Figma canvas through the local Figwright bridge (no Personal Access Token needed; Figma desktop required)',
  [KEY.labelEnabled]: 'Enable',
  [KEY.hintEnabled]:
    "When on, registers this package's tools with the model; when off, removes them from the tool list.",
  [KEY.hintEnabledOff]:
    "When off, this package's tools are not registered with the model; turn Enable on and save to restore them.",
  [KEY.verifyTitle]: 'Connection test',
  [KEY.buttonReset]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],
  [KEY.testButton]: 'Test',
  [KEY.testRunning]: 'Testing…',
  [KEY.testOk]: 'Bridge connected: {files} files ({ms} ms)',
  [KEY.testFail]:
    'Failed ({code}): {reason}. First check that the Figma desktop app and the Figwright plugin are running, then click Test again.',
  [KEY.statusUntested]: 'Not tested: click Test to check whether the local bridge and the Figma plugin are online.',
  [KEY.statusTesting]: 'Testing in progress — the previous reading was cleared.',
  [KEY.statusReady]:
    'Connected: the Figma plugin is online — ask the model to read or write the canvas from your session.',
  [KEY.statusPluginDisconnected]:
    'Bridge running: the bridge is running but the Figma plugin is not connected yet — run the Figwright plugin in the target file, then check this page again.',
  [KEY.statusDependencyMissing]: 'Dependency missing: install @figwright/mcp first, then check this page again.',
  [KEY.statusNotMounted]:
    'Unknown: the bridge is not started yet — it starts on the first tool call or when you click Test, then check this page again.',
  [KEY.statusNoSurface]: 'Unknown: the host returned no bridge status — reopen this page to fetch it again.',
  [KEY.statusUnknown]: 'Unknown: the bridge returned an unrecognized reading — reopen this page to fetch it again.',
} satisfies Record<FigmaMcpKey, string>

/** 平台 locale 服务座位声明：NS 的 key 界 = {@link FigmaMcpKey}，座位名必须是包名。 */
declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    [NS]: FigmaMcpKey
  }
}
