/**
 * client locale 字典（设置卡自定义层）：`NS` 恒等于 profile 条目 id，须与 `configForms.get(...)` 的入参一致。
 *
 * @module dsh-session-notification/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'
import type { Lang } from '../../shared/sound.ts'

/** 本包的 locale 命名空间（= profile 条目 id，须与 `configForms.get(...)` 入参逐字相同）。 */
export const NS = ENTRY_ID

// 键字面量只在 `KEY` 里写一遍，`zh` / `en` 用 `[KEY.x]` 引用（两侧 satisfies Record<NotificationsKey, string> 做编译期锁，用类型注解会让推断退化成索引签名）；壳文案键由共享包 `SHELL_KEY` / `SHELL_TEXT` 自持垫底。
/** 设置卡自定义层的键（`NotificationsKey` 真源，值即平台 locale 键）。 */
export const KEY = {
  title: 'settings.title',
  description: 'settings.description',

  configPageUnavailableScope: 'settings.namespaceUnavailable',
  configPageReadOnly: 'settings.readOnly',
  configPageSaveFailed: 'settings.saveFailed',
  configPageSave: 'settings.save',
  configPageSaving: 'settings.saving',
  volume: 'volume',
  fieldInvalid: 'fieldInvalid',
  /** 字段行的常驻复位文字按钮（宿主词典原文「恢复默认」）。 */
  buttonReset: 'buttonReset',
  // 字段行的凭据控件文案（本包没有凭据字段，行组件仍要求这四句）。
  secretConfigured: 'secretConfigured',
  secretUnconfigured: 'secretUnconfigured',
  secretShow: 'secretShow',
  secretHide: 'secretHide',
  completed: 'completed',
  question: 'question',
  approval: 'approval',
  /** 五项提醒策略字段：标签与重复间隔的五个选项（`0` 即关闭）。 */
  waitForBackground: 'waitForBackground',
  waitForSubagents: 'waitForSubagents',
  repeatIntervalMinutes: 'repeatIntervalMinutes',
  repeatIntervalOff: 'repeatIntervalOff',
  repeatInterval5: 'repeatInterval5',
  repeatInterval10: 'repeatInterval10',
  repeatInterval15: 'repeatInterval15',
  repeatInterval30: 'repeatInterval30',
  systemNotification: 'systemNotification',
  quietHours: 'quietHours',
  quietHoursStart: 'quietHoursStart',
  quietHoursEnd: 'quietHoursEnd',
  quietHoursTimeFormat: 'quietHoursTimeFormat',
  quietHoursAdd: 'quietHoursAdd',
  quietHoursRemove: 'quietHoursRemove',
  quietHoursFormat: 'quietHoursFormat',
  quietHoursEqual: 'quietHoursEqual',
  quietHoursTooLong: 'quietHoursTooLong',
  preview: 'preview',
  upload: 'upload',
  uploading: 'uploading',
  uploaded: 'uploaded',
  clear: 'clear',
  uploadError: 'uploadError',
  uploadTooLarge: 'uploadTooLarge',
  restoreError: 'restoreError',
  invalidAudio: 'invalidAudio',
  // 自定义音频存储的失败原因（`packages/dsh-session-notification/src/client/behaviors/custom-audio.ts` 抛出的可显示错误，文案由设置卡经 `t()` 取）。
  audioErrorNoIndexedDb: 'audioErrorNoIndexedDb',
  audioErrorOpenFailed: 'audioErrorOpenFailed',
  audioErrorBlocked: 'audioErrorBlocked',
  audioErrorQuota: 'audioErrorQuota',
  audioErrorUnavailable: 'audioErrorUnavailable',
  audioErrorSaveFailed: 'audioErrorSaveFailed',
} as const

/** 设置卡自定义层的键联合（`KEY` 的取值，不是 `keyof KEY` 的属性名）。 */
export type NotificationsKey = (typeof KEY)[keyof typeof KEY]

/** zh 字典（键集基准）。 */
export const zh = {
  [KEY.title]: '声音提醒',
  [KEY.description]: '主会话完成 / 向你提问 / 请求授权时播放提示音。',
  [KEY.configPageUnavailableScope]:
    '宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。',
  [KEY.configPageReadOnly]: '本部署把配置保存为只读，字段可以查看但不能保存。',
  [KEY.configPageSaveFailed]: '本部署没有接受这些值，已保留供你修改。',
  [KEY.configPageSave]: '保存',
  [KEY.configPageSaving]: '保存中…',
  [KEY.completed]: '完成',
  [KEY.question]: '提问',
  [KEY.approval]: '授权',
  [KEY.waitForBackground]: '等待后台任务',
  [KEY.waitForSubagents]: '等待子 Agent',
  [KEY.repeatIntervalMinutes]: '未处理重复提醒',
  [KEY.repeatIntervalOff]: '关闭',
  [KEY.repeatInterval5]: '每 5 分钟',
  [KEY.repeatInterval10]: '每 10 分钟',
  [KEY.repeatInterval15]: '每 15 分钟',
  [KEY.repeatInterval30]: '每 30 分钟',
  [KEY.systemNotification]: '系统提醒',
  [KEY.quietHours]: '静音时段',
  [KEY.quietHoursStart]: '开始时间',
  [KEY.quietHoursEnd]: '结束时间',
  [KEY.quietHoursTimeFormat]: 'HH:MM',
  [KEY.quietHoursAdd]: '添加时段',
  [KEY.quietHoursRemove]: '删除',
  [KEY.quietHoursFormat]: '格式需为 HH:MM',
  [KEY.quietHoursEqual]: '开始与结束时间不能相同',
  [KEY.quietHoursTooLong]: '静音时段总长度超过 1024 个字符，本次改动未保存，请减少时段',
  [KEY.preview]: '试听',
  [KEY.volume]: '音量',
  [KEY.fieldInvalid]: '取值不合法：需为 0 – 100 的数字',
  [KEY.buttonReset]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],
  [KEY.secretConfigured]: '已配置',
  [KEY.secretUnconfigured]: '未配置',
  [KEY.secretShow]: '显示',
  [KEY.secretHide]: '隐藏',
  [KEY.upload]: '上传',
  [KEY.uploading]: '上传中…',
  [KEY.uploaded]: '已上传',
  [KEY.clear]: '清除',
  [KEY.uploadError]: '上传失败：{msg}',
  [KEY.uploadTooLarge]: '文件需 ≤ 2 MB',
  [KEY.restoreError]: '清除失败：{msg}',
  [KEY.invalidAudio]: '仅支持 mp3 文件',
  [KEY.audioErrorNoIndexedDb]: '当前浏览器不支持 IndexedDB，无法保存自定义提示音',
  [KEY.audioErrorOpenFailed]: '无法打开浏览器音频存储（IndexedDB 不可用），自定义提示音暂不可用',
  [KEY.audioErrorBlocked]: '浏览器存储被其他页面占用，无法保存自定义提示音',
  [KEY.audioErrorQuota]: '浏览器存储空间不足，无法保存自定义提示音（配额已满，请先移除旧的）',
  [KEY.audioErrorUnavailable]: '自定义音频存储已不可用，请重试',
  [KEY.audioErrorSaveFailed]: '自定义提示音保存失败，请重试',
} satisfies Record<NotificationsKey, string>

/** en 镜像：必须覆盖全部 zh key（`satisfies` 编译期锁 + 运行时契约用例双保险）。 */
export const en = {
  [KEY.title]: 'Sound Alerts',
  [KEY.description]: 'Play a sound when the main session completes, asks you a question, or requests approval.',
  [KEY.configPageUnavailableScope]:
    'The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing.',
  [KEY.configPageReadOnly]: 'This deployment saves configuration as read-only: fields are visible but cannot be saved.',
  [KEY.configPageSaveFailed]: 'This deployment did not accept these values; they are kept for you to edit.',
  [KEY.configPageSave]: 'Save',
  [KEY.configPageSaving]: 'Saving…',
  [KEY.completed]: 'Completed',
  [KEY.question]: 'Question',
  [KEY.approval]: 'Approval',
  [KEY.waitForBackground]: 'Wait for background tasks',
  [KEY.waitForSubagents]: 'Wait for sub-agents',
  [KEY.repeatIntervalMinutes]: 'Repeat unhandled reminders',
  [KEY.repeatIntervalOff]: 'Off',
  [KEY.repeatInterval5]: 'Every 5 minutes',
  [KEY.repeatInterval10]: 'Every 10 minutes',
  [KEY.repeatInterval15]: 'Every 15 minutes',
  [KEY.repeatInterval30]: 'Every 30 minutes',
  [KEY.systemNotification]: 'System notifications',
  [KEY.quietHours]: 'Quiet hours',
  [KEY.quietHoursStart]: 'Start time',
  [KEY.quietHoursEnd]: 'End time',
  [KEY.quietHoursTimeFormat]: 'HH:MM',
  [KEY.quietHoursAdd]: 'Add time range',
  [KEY.quietHoursRemove]: 'Remove',
  [KEY.quietHoursFormat]: 'Use the HH:MM format',
  [KEY.quietHoursEqual]: 'Start and end must differ',
  [KEY.quietHoursTooLong]: 'Quiet hours text exceeds 1024 characters; this change was not saved, remove some ranges',
  [KEY.preview]: 'Preview',
  [KEY.volume]: 'Volume',
  [KEY.fieldInvalid]: 'Invalid value: must be a number from 0 to 100',
  [KEY.buttonReset]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],
  [KEY.secretConfigured]: 'Configured',
  [KEY.secretUnconfigured]: 'Not configured',
  [KEY.secretShow]: 'Show',
  [KEY.secretHide]: 'Hide',
  [KEY.upload]: 'Upload',
  [KEY.uploading]: 'Uploading…',
  [KEY.uploaded]: 'Uploaded',
  [KEY.clear]: 'Clear',
  [KEY.uploadError]: 'Upload failed: {msg}',
  [KEY.uploadTooLarge]: 'File must be ≤ 2 MB',
  [KEY.restoreError]: 'Failed to clear: {msg}',
  [KEY.invalidAudio]: 'Only mp3 files are supported',
  [KEY.audioErrorNoIndexedDb]: 'This browser has no IndexedDB support, so custom sounds cannot be saved',
  [KEY.audioErrorOpenFailed]:
    'Cannot open the browser audio store (IndexedDB unavailable), custom sounds are unavailable for now',
  [KEY.audioErrorBlocked]: 'The browser store is held by another page, so custom sounds cannot be saved',
  [KEY.audioErrorQuota]:
    'Browser storage is full, so custom sounds cannot be saved (quota reached, remove an old one first)',
  [KEY.audioErrorUnavailable]: 'The custom audio store is no longer available, please retry',
  [KEY.audioErrorSaveFailed]: 'Saving the custom sound failed, please retry',
} satisfies Record<NotificationsKey, string>

/** 本包字典表（键集 = 语种真源 `langs`）：缺任一语种即 `tsc` 报错。 */
export const dictionaries = { zh, en } satisfies Record<Lang, Record<NotificationsKey, string>>

/** {name} 插值（实现来自共享包）：缺参原样保留占位符。 */
export { fmt } from '@heavenzhen999/dsh-plugin-shared'
