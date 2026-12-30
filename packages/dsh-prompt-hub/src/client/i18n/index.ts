/**
 * dsh-prompt-hub — client locale 字典（本包自定义层，也是本包**唯一**文案真源）。
 *
 * @module dsh-prompt-hub/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'
import type { PromptHubErrorCode } from '../../shared/protocol.ts'

/** locale 命名空间 = profile 条目 id（`cordis.patch.yml` 的 `id:`）。 */
export const NS = ENTRY_ID

/** 本包文案键（`PromptHubKey` 的真源；值即平台 locale 键）。 */
export const KEY = {
  /** 「提示词」启动按钮的槽位可读名称（消费方：`packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.tsx` 的 `name`）。 */
  panelLauncherLabel: 'panel.launcherLabel',
  /** 面板标题兼可读名称（`role="dialog"` 的 aria-label）。 */
  panelTitle: 'panel.title',
  /** 搜索框占位：「搜索标题或正文」的入口文案。 */
  panelSearchPlaceholder: 'panel.searchPlaceholder',
  panelClose: 'panel.close',
  panelLoading: 'panel.loading',
  panelFilterTags: 'panel.filterTags',
  panelClearFilter: 'panel.clearFilter',
  /** 条目动作：追加到草稿末尾。 */
  panelInsert: 'panel.insert',
  /** 条目动作：替换整段草稿。 */
  panelOverwrite: 'panel.overwrite',
  panelOverwriteConfirm: 'panel.overwriteConfirm',
  panelEdit: 'panel.edit',
  panelDelete: 'panel.delete',
  panelNew: 'panel.new',
  /** 插入失败回落到整段写入时的提示。 */
  panelInsertFallback: 'panel.insertFallback',

  formTitleLabel: 'form.titleLabel',
  formBodyLabel: 'form.bodyLabel',
  formTagsLabel: 'form.tagsLabel',
  formSave: 'form.save',
  formCancel: 'form.cancel',
  /** 删除确认：文案须说明不可恢复且不进回收站。 */
  formDeleteConfirm: 'form.deleteConfirm',
  formErrorTitleRequired: 'form.errorTitleRequired',
  formErrorBodyRequired: 'form.errorBodyRequired',
  formErrorTagLimit: 'form.errorTagLimit',
  formErrorTagLength: 'form.errorTagLength',
  formSourceRoleUser: 'form.sourceRoleUser',
  formSourceRoleAssistant: 'form.sourceRoleAssistant',
  /** 来源标记：采集时间（角色不可判定时只展示它）。 */
  formSourceCapturedAt: 'form.sourceCapturedAt',

  clipSave: 'clip.save',
  clipSaved: 'clip.saved',
  clipNoSelection: 'clip.noSelection',
  clipTruncated: 'clip.truncated',

  settingsTitle: 'settings.title',
  settingsDescription: 'settings.description',
  settingsRowPromptButton: 'settings.rowPromptButton',
  /** 该字段的说明位：常态说明。 */
  settingsHintPromptButton: 'settings.hintPromptButton',
  settingsClipButtonRow: 'settings.clipButtonRow',
  settingsClipButtonHint: 'settings.clipButtonHint',
  settingsClipAnchorRow: 'settings.clipAnchorRow',
  settingsClipAnchorHint: 'settings.clipAnchorHint',
  settingsClipAnchorUp: 'settings.clipAnchorUp',
  settingsClipAnchorDown: 'settings.clipAnchorDown',
  settingsClipAnchorLeft: 'settings.clipAnchorLeft',
  settingsClipAnchorRight: 'settings.clipAnchorRight',
  /** 字段行常驻复位文字按钮（宿主词典原文「恢复默认」）。 */
  settingsResetDefault: 'settings.resetDefault',
  /** 草稿无法解析时说明位的替换文案。 */
  settingsInvalidValue: 'settings.invalidValue',

  /** 每一条对应路由面错误码联合里的一支，client 只渲染文案、不解析原文。 */
  errorLoopbackDenied: 'error.loopbackDenied',
  errorBodyInvalid: 'error.bodyInvalid',
  errorInvalidEntry: 'error.invalidEntry',
  errorNotFound: 'error.notFound',
  errorStoreWriteFailed: 'error.storeWriteFailed',
  errorNetwork: 'error.network',
  errorUnknown: 'error.unknown',
  errorInternal: 'error.internal',

  emptyNoEntries: 'empty.noEntries',
  emptyNoMatch: 'empty.noMatch',
  emptyMissing: 'empty.missing',
  /** 数据文件损坏时的只读提示（带 `{path}`）。 */
  emptyCorrupt: 'empty.corrupt',
  /** 词库读取失败（宿主没回 / 网络断了）：可重试，不是「没有数据」。 */
  emptyLoadFailed: 'empty.loadFailed',
} as const

/** 本包文案键的联合（`KEY` 的**取值**，不是属性名）。 */
export type PromptHubKey = (typeof KEY)[keyof typeof KEY]

/** 中文全量字典（对用户可见的措辞基准）。 */
export const zh = {
  [KEY.panelLauncherLabel]: '提示词',
  [KEY.panelTitle]: '提示词库',
  [KEY.panelSearchPlaceholder]: '搜索标题或正文',
  [KEY.panelClose]: '关闭',
  [KEY.panelLoading]: '正在加载词库…',
  [KEY.panelFilterTags]: '标签',
  [KEY.panelClearFilter]: '清除筛选',
  [KEY.panelInsert]: '插入',
  [KEY.panelOverwrite]: '覆盖',
  [KEY.panelOverwriteConfirm]: '覆盖当前草稿？可撤销一次。',
  [KEY.panelEdit]: '编辑',
  [KEY.panelDelete]: '删除',
  [KEY.panelNew]: '新建',
  [KEY.panelInsertFallback]: '输入框未接受插入，已改为整段写入。',

  [KEY.formTitleLabel]: '标题',
  [KEY.formBodyLabel]: '正文',
  [KEY.formTagsLabel]: '标签',
  [KEY.formSave]: '保存',
  [KEY.formCancel]: '取消',
  [KEY.formDeleteConfirm]: '删除后不可恢复，也不会进入回收站，确认删除？',
  [KEY.formErrorTitleRequired]: '标题不能为空',
  [KEY.formErrorBodyRequired]: '正文不能为空',
  [KEY.formErrorTagLimit]: '最多 10 个标签',
  [KEY.formErrorTagLength]: '单个标签最长 24 字符',
  [KEY.formSourceRoleUser]: '用户消息',
  [KEY.formSourceRoleAssistant]: '助手消息',
  [KEY.formSourceCapturedAt]: '采集于 {time}',

  [KEY.clipSave]: '存为提示词',
  [KEY.clipSaved]: '已存为提示词',
  [KEY.clipNoSelection]: '请先选中文字',
  [KEY.clipTruncated]: '已截断为前 8000 字符',

  [KEY.settingsTitle]: '提示词库',
  [KEY.settingsDescription]: '提示词按钮、剪藏入口与锚点方向的配置。',
  [KEY.settingsRowPromptButton]: '「提示词」按钮',
  [KEY.settingsHintPromptButton]: '在输入框旁显示「提示词」按钮，点开后可从词库插入或覆盖草稿。',
  [KEY.settingsClipButtonRow]: '剪藏入口',
  [KEY.settingsClipButtonHint]: '在聊天文本选区提供「存为提示词」入口：桌面端为右键菜单项，网页端为选区旁的浮标。',
  [KEY.settingsClipAnchorRow]: '锚点方向',
  [KEY.settingsClipAnchorHint]: '剪藏浮标相对选区的位置；仅在网页端生效。',
  [KEY.settingsClipAnchorUp]: '上',
  [KEY.settingsClipAnchorDown]: '下',
  [KEY.settingsClipAnchorLeft]: '左',
  [KEY.settingsClipAnchorRight]: '右',
  [KEY.settingsResetDefault]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_ZH[SHELL_KEY.invalidValue],

  [KEY.errorLoopbackDenied]: '仅允许本机访问',
  [KEY.errorBodyInvalid]: '请求内容不合法',
  [KEY.errorInvalidEntry]: '条目内容不合法',
  [KEY.errorNotFound]: '条目不存在',
  [KEY.errorStoreWriteFailed]: '保存失败，已保留当前编辑内容',
  [KEY.errorNetwork]: '网络不可达，请稍后重试',
  [KEY.errorUnknown]: '未知错误',
  [KEY.errorInternal]: '服务内部错误',

  [KEY.emptyNoEntries]: '还没有提示词：选中聊天文字剪藏，或新建一条。',
  [KEY.emptyNoMatch]: '没有命中当前筛选条件的提示词',
  [KEY.emptyMissing]: '词库文件尚未创建，保存第一条后自动生成。',
  [KEY.emptyCorrupt]: '词库文件损坏，已按空词库打开；修复后重启即可载入：{path}',
  [KEY.emptyLoadFailed]: '读取词库失败：请确认插件已启动，稍后重新打开面板再试。',
} satisfies Record<PromptHubKey, string>

/** 英文全量字典：逐键显式真翻译（`satisfies` 编译期保证键集与 `KEY` 对齐）。 */
export const en = {
  [KEY.panelLauncherLabel]: 'Prompts',
  [KEY.panelTitle]: 'Prompt Library',
  [KEY.panelSearchPlaceholder]: 'Search titles and bodies',
  [KEY.panelClose]: 'Close',
  [KEY.panelLoading]: 'Loading prompt library…',
  [KEY.panelFilterTags]: 'Tags',
  [KEY.panelClearFilter]: 'Clear filters',
  [KEY.panelInsert]: 'Insert',
  [KEY.panelOverwrite]: 'Overwrite',
  [KEY.panelOverwriteConfirm]: 'Overwrite the current draft? One undo is available.',
  [KEY.panelEdit]: 'Edit',
  [KEY.panelDelete]: 'Delete',
  [KEY.panelNew]: 'New',
  [KEY.panelInsertFallback]: 'The composer refused the insertion, so the whole draft was written instead.',

  [KEY.formTitleLabel]: 'Title',
  [KEY.formBodyLabel]: 'Body',
  [KEY.formTagsLabel]: 'Tags',
  [KEY.formSave]: 'Save',
  [KEY.formCancel]: 'Cancel',
  [KEY.formDeleteConfirm]: 'This cannot be undone and it will not go to the recycle bin. Delete it?',
  [KEY.formErrorTitleRequired]: 'Title is required',
  [KEY.formErrorBodyRequired]: 'Body is required',
  [KEY.formErrorTagLimit]: 'At most 10 tags',
  [KEY.formErrorTagLength]: 'Each tag is at most 24 characters',
  [KEY.formSourceRoleUser]: 'User message',
  [KEY.formSourceRoleAssistant]: 'Assistant message',
  [KEY.formSourceCapturedAt]: 'Captured at {time}',

  [KEY.clipSave]: 'Save as prompt',
  [KEY.clipSaved]: 'Saved as prompt',
  [KEY.clipNoSelection]: 'Select some text first',
  [KEY.clipTruncated]: 'Truncated to the first 8000 characters',

  [KEY.settingsTitle]: 'Prompt Library',
  [KEY.settingsDescription]: 'Settings for the prompt button, clip entry and anchor direction.',
  [KEY.settingsRowPromptButton]: '“Prompt” button',
  [KEY.settingsHintPromptButton]:
    'Show the “Prompt” button beside the composer to insert or overwrite a draft from the library.',
  [KEY.settingsClipButtonRow]: 'Clip entry',
  [KEY.settingsClipButtonHint]:
    'Offer “Save as prompt” for selected chat text: a context-menu item on desktop and a badge beside the selection on the web.',
  [KEY.settingsClipAnchorRow]: 'Anchor direction',
  [KEY.settingsClipAnchorHint]: 'Where the clip badge appears relative to the selection; applies on the web only.',
  [KEY.settingsClipAnchorUp]: 'Up',
  [KEY.settingsClipAnchorDown]: 'Down',
  [KEY.settingsClipAnchorLeft]: 'Left',
  [KEY.settingsClipAnchorRight]: 'Right',
  [KEY.settingsResetDefault]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_EN[SHELL_KEY.invalidValue],

  [KEY.errorLoopbackDenied]: 'Local access only',
  [KEY.errorBodyInvalid]: 'Malformed request body',
  [KEY.errorInvalidEntry]: 'Invalid entry',
  [KEY.errorNotFound]: 'Entry not found',
  [KEY.errorStoreWriteFailed]: 'Saving failed; your edits were kept',
  [KEY.errorNetwork]: 'Network unreachable; try again later',
  [KEY.errorUnknown]: 'Unknown error',
  [KEY.errorInternal]: 'Internal service error',

  [KEY.emptyNoEntries]: 'No prompts yet: clip selected chat text, or create one.',
  [KEY.emptyNoMatch]: 'No prompt matches the current filters',
  [KEY.emptyMissing]: 'The library file does not exist yet; it is created with the first save.',
  [KEY.emptyCorrupt]: 'The library file is corrupt, so an empty library was opened. Fix it and restart to load: {path}',
  [KEY.emptyLoadFailed]: 'Could not read the library; make sure the plugin is running, then reopen the panel.',
} satisfies Record<PromptHubKey, string>

/** 路由面错误码 → 文案键的映射（client 只按键渲染，不解析原文）。 */
export const ERROR_KEY_BY_CODE = {
  'loopback-denied': KEY.errorLoopbackDenied,
  'body-invalid': KEY.errorBodyInvalid,
  'invalid-entry': KEY.errorInvalidEntry,
  'not-found': KEY.errorNotFound,
  'store-write-failed': KEY.errorStoreWriteFailed,
  network: KEY.errorNetwork,
  unknown: KEY.errorUnknown,
  internal: KEY.errorInternal,
} satisfies Readonly<Record<PromptHubErrorCode, PromptHubKey>>
