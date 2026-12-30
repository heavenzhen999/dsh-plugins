/**
 * 配置卡（按包配置槽 `plugins.bundle.config`）：九行字段（音量 + 完成 / 提问 / 授权 + 两个等待开关、重复间隔下拉、系统提醒开关、静音时段行编辑器）；除静音时段外全走共享 `SettingsFieldRow`，静音时段行按同一数据属性契约自渲染（共享行组件不接自定义内容）；音量走共享滑块，事件行动作是同行行首的文字按钮组（试听 / 上传 / 已上传 / 清除），行内错误 `role="status"` 常驻。
 *
 * @module dsh-session-notification/client/components/settings/settings-card
 */
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { JSX } from 'react'
import {
  SettingsFieldRow,
  SettingsResetButton,
  type ConfigCardProps,
  type ConfigFieldSpec,
  type SettingsFieldRowLabels,
  type SettingsScopeFace,
} from '@heavenzhen999/dsh-plugin-shared/client'
import { CONFIG_DEFAULTS } from '../../../shared/config.ts'
import { configFieldOf, type ToggleFieldEntry } from '../../../shared/fields.ts'
import { eventKinds, type EventKind } from '../../../shared/sound.ts'
import type { RepeatIntervalMinutes } from '../../../shared/types/domain.ts'
import {
  CustomAudioError,
  MAX_CUSTOM_AUDIO_BYTES,
  deleteCustomAudio,
  getCustomAudio,
  isMp3Audio,
  putCustomAudio,
} from '../../behaviors/custom-audio.ts'
import { KEY, fmt, type NotificationsKey } from '../../i18n/index.ts'
import { QuietHoursEditor } from './quiet-hours-editor.tsx'
import css from './settings-card.module.css'
import { previewKindSound, setMasterVolume } from '../../behaviors/sounds.ts'

const VOLUME = configFieldOf('volume')

/** 表内文案键是普通字符串（共用面不认识字典），注册点按字典键域收窄。 */
const asTextKey = (key: string): NotificationsKey => key as NotificationsKey

/** 有字段键且带默认值的字段规格：非事件字段的行按字段键读草稿、复位与保存值，也按默认值判「空草稿要不要回退」。 */
type FieldRowSpec = Extract<ConfigFieldSpec, { defaultValue: unknown }> & { field: string }

/** settings scope 结构面（旧静音迁移与引擎读值共用）。 */
export type SettingsScopeLike<V> = SettingsScopeFace<V>

/** 音量字段规格：共享滑块形态，值域 0–100、读数后缀 %；`labelKey` 存字典键，规格里不出现成品文案。 */
const VOLUME_SPEC: ConfigFieldSpec = {
  kind: 'slider',
  field: VOLUME.key,
  labelKey: asTextKey(VOLUME.labelKey),
  defaultValue: VOLUME.defaultValue,
  min: VOLUME.min,
  max: VOLUME.max,
  unit: VOLUME.unit,
}

/** 一条事件行的字段规格：嵌套键 `[kind, 'enabled']`，`field` 仍是路径首段；共享页注册期把叶值摊到 `kind` 名下、把单段草稿展开成深路径 op。 */
function eventFieldOf(kind: EventKind): ConfigFieldSpec {
  const entry = configFieldOf(kind)
  return {
    kind: 'boolean',
    field: entry.key,
    path: entry.path,
    labelKey: asTextKey(entry.labelKey),
    defaultValue: entry.defaultValue,
  }
}

/** 三类事件字段规格（按 `eventKinds` 投影，渲染与注册共用同一批对象）。 */
const EVENT_FIELDS = Object.fromEntries(eventKinds.map((kind) => [kind, eventFieldOf(kind)])) as Readonly<
  Record<EventKind, ConfigFieldSpec>
>

/** 顶层开关的字段规格：值名即配置键，默认值取自共享表。 */
function toggleSpecOf(entry: ToggleFieldEntry): FieldRowSpec {
  return { kind: 'boolean', field: entry.key, labelKey: asTextKey(entry.labelKey), defaultValue: entry.defaultValue }
}

const WAIT_BACKGROUND_SPEC = toggleSpecOf(configFieldOf('waitForBackground'))
const WAIT_SUBAGENTS_SPEC = toggleSpecOf(configFieldOf('waitForSubagents'))
const SYSTEM_NOTIFICATION_SPEC = toggleSpecOf(configFieldOf('systemNotification'))

const REPEAT_INTERVAL = configFieldOf('repeatIntervalMinutes')

/** 重复间隔的**登记**规格：按存储形状登记为数值（host schema 是 `0/5/10/15/30` 的数值封闭域），下拉只改呈现。 */
const REPEAT_INTERVAL_SPEC: FieldRowSpec = {
  kind: 'number',
  field: REPEAT_INTERVAL.key,
  labelKey: asTextKey(REPEAT_INTERVAL.labelKey),
  defaultValue: REPEAT_INTERVAL.defaultValue,
  min: 0,
  max: 30,
}

/** 重复间隔的**呈现**规格：共享表登记的五个选项换成原生下拉（选中值即分钟数文本，写回时由登记规格解析成数值）。 */
const REPEAT_INTERVAL_SELECT_SPEC: FieldRowSpec = {
  kind: 'select',
  field: REPEAT_INTERVAL.key,
  labelKey: asTextKey(REPEAT_INTERVAL.labelKey),
  options: REPEAT_INTERVAL.options.map((option) => ({
    value: String(option.value),
    labelKey: asTextKey(option.labelKey),
  })),
  defaultValue: String(REPEAT_INTERVAL.defaultValue),
}

const QUIET_HOURS = configFieldOf('quietHours')

/** 静音时段的注册规格：存储形态仍是多行原文（超长与格式校验在共享解析层），卡面呈现为行编辑器。 */
const QUIET_HOURS_SPEC: FieldRowSpec = {
  kind: 'multiline',
  field: QUIET_HOURS.key,
  labelKey: asTextKey(QUIET_HOURS.labelKey),
  defaultValue: QUIET_HOURS.defaultValue,
}

/** 注册点声明的字段规格表：九项按设置卡渲染顺序；`defaultValue` 是复位按钮的默认态判据。 */
export const CONFIG_FIELDS: readonly ConfigFieldSpec[] = [
  VOLUME_SPEC,
  ...eventKinds.map((kind) => EVENT_FIELDS[kind]),
  WAIT_BACKGROUND_SPEC,
  WAIT_SUBAGENTS_SPEC,
  REPEAT_INTERVAL_SPEC,
  SYSTEM_NOTIFICATION_SPEC,
  QUIET_HOURS_SPEC,
]

/** 卡内消费面：音量 + 三事件 + 五项策略字段（缺项逐类回落 `CONFIG_DEFAULTS`）。 */
type CardValues = {
  volume: number
  waitForBackground: boolean
  waitForSubagents: boolean
  repeatIntervalMinutes: RepeatIntervalMinutes
  systemNotification: boolean
  quietHours: string
} & { [K in EventKind]: boolean }
function messageOf(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason)
}

/** 失败原因的可读文案：`CustomAudioError` 的 `message` 是 locale 键，经 `t()` 取文案。 */
function reasonTextOf(reason: unknown, t: (key: NotificationsKey) => string): string {
  return reason instanceof CustomAudioError ? t(reason.key) : messageOf(reason)
}

/** 顶层开关的取值回退：非布尔一律回落默认值。 */
function toggleValueOf(raw: Record<string, unknown>, key: ToggleFieldEntry['key']): boolean {
  const value = raw[key]
  return typeof value === 'boolean' ? value : CONFIG_DEFAULTS[key]
}

/** 重复间隔的取值回退：只认共享表的五个选项，其余回落默认值。 */
function repeatIntervalValueOf(raw: unknown): RepeatIntervalMinutes {
  const matched = typeof raw === 'number' ? REPEAT_INTERVAL.options.find((option) => option.value === raw) : undefined
  return matched?.value ?? CONFIG_DEFAULTS.repeatIntervalMinutes
}

/** 命名空间快照值（投影后的扁平叶值）→ 卡内必填面 `CardValues`：缺项逐类回落 `CONFIG_DEFAULTS`，不做第二份默认值字面量。 */
function configValuesOf(raw: Record<string, unknown>): CardValues {
  const events = Object.fromEntries(
    eventKinds.map((kind) => [kind, typeof raw[kind] === 'boolean' ? raw[kind] : CONFIG_DEFAULTS[kind].enabled]),
  ) as Readonly<Record<EventKind, boolean>>
  return {
    volume: typeof raw.volume === 'number' ? raw.volume : CONFIG_DEFAULTS.volume,
    ...events,
    waitForBackground: toggleValueOf(raw, 'waitForBackground'),
    waitForSubagents: toggleValueOf(raw, 'waitForSubagents'),
    repeatIntervalMinutes: repeatIntervalValueOf(raw.repeatIntervalMinutes),
    systemNotification: toggleValueOf(raw, 'systemNotification'),
    quietHours: typeof raw.quietHours === 'string' ? raw.quietHours : CONFIG_DEFAULTS.quietHours,
  }
}

/** 试听音量取输入框草稿：合法数字直接用；空或非法草稿才回落已保存值。 */
function draftVolumeOf(text: string, fallback: number): number {
  const trimmed = text.trim()
  if (trimmed === '') return fallback
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 系统提醒权限的申请时机（设计「权限请求时机」）：只在不支持才跳过、只在默认权限态申请；被拒绝或申请失败都静默，不影响保存。 */
function requestNotificationPermission(): void {
  if (typeof Notification === 'undefined' || Notification.permission !== 'default') return
  try {
    void Promise.resolve(Notification.requestPermission()).catch(() => {})
  } catch {
    // 申请失败静默：权限不阻断保存，也不阻断声音通道。
  }
}

/** 配置卡：音量 + 三行事件 + 五项提醒策略（九行都是字段行，各带常驻复位）。 */
export function SettingsCard({ state, actions, t }: ConfigCardProps): JSX.Element {
  const value = configValuesOf(state.value)
  const disabled = !state.writable || state.saving
  // 各字段的草稿态由共享页按字段投影（`text` / `invalid`）：卡只读，不持有第二份草稿。
  const volumeDraft = state.field(VOLUME.key)
  // 事件行试听按当次草稿音量发声，不读已保存值。
  const draftVolume = draftVolumeOf(volumeDraft.text, value.volume)

  // 运行音量跟**已保存值**走（编辑期间运行音量不变，保存落定后随快照更新）。
  useEffect(() => {
    setMasterVolume(value.volume)
  }, [value.volume])

  // 权限申请只跟随**已保存值**的 false → true 跳变：打开设置页本身不弹权限。
  const savedSystemNotification = value.systemNotification
  const previousSystemNotification = useRef<boolean | undefined>(undefined)
  useEffect(() => {
    const previous = previousSystemNotification.current
    previousSystemNotification.current = savedSystemNotification
    if (previous === false && savedSystemNotification) requestNotificationPermission()
  }, [savedSystemNotification])

  const [uploadedNames, setUploadedNames] = useState<Partial<Record<EventKind, string>>>({})
  const [uploading, setUploading] = useState<Partial<Record<EventKind, boolean>>>({})
  const [feedback, setFeedback] = useState<Partial<Record<EventKind, string>>>({})
  const inputRefs = useRef<Partial<Record<EventKind, HTMLInputElement | null>>>({})
  const uploadLocks = useRef<Partial<Record<EventKind, boolean>>>({})

  // 挂载：串行读三类已上传标记（失败静默 → 无标记）。
  useEffect(() => {
    let alive = true
    void (async () => {
      const names: Partial<Record<EventKind, string>> = {}
      for (const kind of eventKinds) {
        names[kind] = await getCustomAudio(kind)
          .then((record) => record?.name)
          .catch(() => undefined)
      }
      if (alive) setUploadedNames((prev) => ({ ...prev, ...names }))
    })()
    return () => {
      alive = false
    }
  }, [])

  /** 试听：唯一入口 = `previewKindSound`；素材选择在播放链内部与实播共用同一条链。 */
  const preview = (kind: EventKind, volume: number): void => {
    previewKindSound(kind, { volume })
  }

  /** 一步式上传：先校验（≤2MB 且 mp3，违规不落库）再 put；上传中该行独立标记并可被保护；任何失败 → 行内可读错误，不抛未捕获。 */
  const uploadFile = async (kind: EventKind, file: File): Promise<void> => {
    if (uploadLocks.current[kind] === true) return
    setFeedback((prev) => ({ ...prev, [kind]: undefined }))
    if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
      setFeedback((prev) => ({ ...prev, [kind]: t(KEY.uploadTooLarge) }))
      return
    }
    if (!isMp3Audio(file)) {
      setFeedback((prev) => ({ ...prev, [kind]: fmt(t(KEY.uploadError), { msg: t(KEY.invalidAudio) }) }))
      return
    }
    uploadLocks.current[kind] = true
    setUploading((prev) => ({ ...prev, [kind]: true }))
    try {
      await putCustomAudio(kind, file)
      // 标记只承载文件名（展示文案走 t(KEY.uploaded)，文件名放 title）。
      setUploadedNames((prev) => ({ ...prev, [kind]: file.name }))
    } catch (reason) {
      setFeedback((prev) => ({ ...prev, [kind]: fmt(t(KEY.uploadError), { msg: reasonTextOf(reason, t) }) }))
    } finally {
      uploadLocks.current[kind] = false
      setUploading((prev) => ({ ...prev, [kind]: false }))
    }
  }

  /** 清除（deleteCustomAudio 幂等）；成功清标记与错误，失败可读错误。 */
  const clear = async (kind: EventKind): Promise<void> => {
    setFeedback((prev) => ({ ...prev, [kind]: undefined }))
    try {
      await deleteCustomAudio(kind)
      setUploadedNames((prev) => ({ ...prev, [kind]: undefined }))
    } catch (reason) {
      setFeedback((prev) => ({ ...prev, [kind]: fmt(t(KEY.restoreError), { msg: reasonTextOf(reason, t) }) }))
    }
  }

  /** 文件选择：选中即上传；清 value 使同文件可重选。 */
  const pickFile =
    (kind: EventKind) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (file !== undefined) void uploadFile(kind, file)
    }

  /** 字段行的行内文案；本包的字段形态（滑块 / 布尔 / 下拉 / 多行）都不进凭据分支，但共享行组件按契约要这几句。 */
  const rowLabels: SettingsFieldRowLabels = {
    reset: t(KEY.buttonReset),
    invalid: t(KEY.fieldInvalid),
    secretConfigured: t(KEY.secretConfigured),
    secretUnconfigured: t(KEY.secretUnconfigured),
    secretShow: t(KEY.secretShow),
    secretHide: t(KEY.secretHide),
  }

  /** 静音时段一行：字段行的数据属性契约（行 / 标签 / 复位键）与共享行一致，内容换成时段行编辑器。 */
  const quietHoursRow = (): JSX.Element => {
    const draft = state.field(QUIET_HOURS.key)
    // 空草稿 = 清除 = 默认态（共享 `isDraftAtDefault` 的同一口径），故复位键按空草稿判禁用。
    const atDefault = draft.text === ''
    return (
      <div data-settings-field-row="" className={css['quietHoursRow']}>
        <QuietHoursEditor
          text={draft.text}
          disabled={disabled}
          idPrefix={QUIET_HOURS.key}
          t={t}
          onChange={(next) => {
            actions.edit(QUIET_HOURS.key, next)
          }}
        />
        <div className={css['quietHoursReset']}>
          <SettingsResetButton
            label={t(KEY.buttonReset)}
            disabled={disabled || atDefault}
            onClick={() => {
              actions.reset(QUIET_HOURS.key)
            }}
          />
        </div>
      </div>
    )
  }

  /** 非事件字段的一行：草稿、保存值与复位都走宿主模型的字段键，卡不持有第二份草稿。 */
  const rowOf = (spec: FieldRowSpec): JSX.Element => {
    const draft = state.field(spec.field)
    const savedValue = (value as unknown as Record<string, unknown>)[spec.field]
    // 空草稿回退只给**默认文本非空**的控件（布尔 / 下拉）：它们没有空态，空草稿按已保存值（已含默认值回落）显示，
    // 默认态才不会落成第一个选项；默认文本为空的多行文本里空草稿就是空态本身，回退会把「恢复默认」的结果换回旧值。
    const text = draft.text === '' && spec.defaultValue !== '' ? String(savedValue) : draft.text
    return (
      <SettingsFieldRow
        key={spec.field}
        spec={spec}
        value={savedValue}
        text={text}
        invalid={draft.invalid}
        disabled={disabled}
        labels={rowLabels}
        t={t}
        onEdit={(next) => {
          actions.edit(spec.field, next)
        }}
        onReset={() => {
          actions.reset(spec.field)
        }}
      />
    )
  }

  return (
    <div className={css['rows']}>
      <SettingsFieldRow
        spec={VOLUME_SPEC}
        value={value.volume}
        text={volumeDraft.text}
        invalid={volumeDraft.invalid}
        disabled={disabled}
        labels={rowLabels}
        t={t}
        onEdit={(next) => {
          actions.edit(VOLUME.key, String(next))
        }}
        onReset={() => {
          actions.reset(VOLUME.key)
        }}
      />

      {eventKinds.map((kind) => {
        const label = t(asTextKey(EVENT_FIELDS[kind].labelKey))
        const uploadedName = uploadedNames[kind]
        const isUploading = uploading[kind] === true
        const rowError = feedback[kind]
        const draft = state.field(kind)
        return (
          <div key={kind} role="group" aria-label={label} className={css['eventGroup']}>
            <SettingsFieldRow
              spec={EVENT_FIELDS[kind]}
              value={value[kind]}
              text={draft.text}
              invalid={draft.invalid}
              disabled={disabled}
              labels={rowLabels}
              t={t}
              onEdit={(next) => {
                actions.edit(kind, String(next))
              }}
              onReset={() => {
                actions.reset(kind)
              }}
            />

            <div className={css['fieldActions']}>
              <div className={css['subactions']}>
                <button
                  type="button"
                  className={css['subaction']}
                  disabled={disabled || isUploading}
                  onClick={() => {
                    preview(kind, draftVolume)
                  }}
                >
                  {t(KEY.preview)}
                </button>
                {uploadedName !== undefined && (
                  <span className={css['uploadedState']} title={uploadedName}>
                    {t(KEY.uploaded)}
                  </span>
                )}
                {uploadedName !== undefined && (
                  <button
                    type="button"
                    className={css['subaction']}
                    disabled={disabled}
                    onClick={() => {
                      void clear(kind)
                    }}
                  >
                    {t(KEY.clear)}
                  </button>
                )}
                <button
                  type="button"
                  className={css['subaction']}
                  disabled={disabled || isUploading}
                  onClick={() => inputRefs.current[kind]?.click()}
                >
                  {isUploading ? t(KEY.uploading) : t(KEY.upload)}
                </button>
                <input
                  ref={(node) => {
                    inputRefs.current[kind] = node
                  }}
                  type="file"
                  accept=".mp3,audio/mpeg"
                  hidden
                  aria-label={t(KEY.upload)}
                  onChange={pickFile(kind)}
                />
              </div>
              {/* 行内错误常驻（上传/清除报错不能被吞）。 */}
              <p role="status" className={css['rowError']}>
                {rowError}
              </p>
            </div>
          </div>
        )
      })}

      {rowOf(WAIT_BACKGROUND_SPEC)}
      {rowOf(WAIT_SUBAGENTS_SPEC)}
      {rowOf(REPEAT_INTERVAL_SELECT_SPEC)}
      {rowOf(SYSTEM_NOTIFICATION_SPEC)}
      {quietHoursRow()}
    </div>
  )
}
