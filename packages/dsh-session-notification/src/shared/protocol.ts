/**
 * 协议常量：宿主路由路径与提醒帧版本的唯一真源。
 *
 * @module dsh-session-notification/shared/protocol
 */

export const VOICE_ENDPOINT_PATH = '/dsh-session-notification/voice' as const

/** 提醒事件流端点：宿主按 role 注册长连接，客户端按角色构造连接地址。 */
export const EVENTS_ENDPOINT_PATH = '/dsh-session-notification/events' as const

/** 提醒帧协议版本：帧以 `type` 判别，新增字段向后兼容。 */
export const REMINDER_FRAME_VERSION = 1 as const
