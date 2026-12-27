/**
 * 语音素材键叶子：`eventKinds` / `langs` 的唯一真源（零 import，校验库因此不进浏览器 bundle）。
 *
 * @module dsh-session-notification/shared/sound
 */

export const eventKinds = ['completed', 'question', 'approval'] as const
/** 提示事件的种类取值域。 */
export type EventKind = (typeof eventKinds)[number]

/** 语音素材语种（内置语音 `assets/voice/<lang>/` 的目录名，也是界面语种全集）。 */
export const langs = ['zh', 'en'] as const
/** 语种取值面：i18n 字典键集与语音路由 `lang` 白名单的同一来源。 */
export type Lang = (typeof langs)[number]
