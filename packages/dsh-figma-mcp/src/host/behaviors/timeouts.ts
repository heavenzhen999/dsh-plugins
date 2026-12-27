/**
 * 桥的超时预算表（唯一真源）：握手与单次调用是客户端的网关卡，探测预算是挂载面的整段上限，三者互不推导。
 *
 * @module dsh-figma-mcp/host/behaviors/timeouts
 */

/** `initialize` 握手：桥进程起来后等到 `initialize` 应答的上限。 */
export const HANDSHAKE_TIMEOUT_MS = 10_000

/** 单次 `tools/call`：一帧请求从发出到回包的上限（不含握手）。 */
export const CALL_TIMEOUT_MS = 30_000

/** 探测预算：懒挂载 + `ping` + `list_files` 整段的上限（覆盖 `probe()` 的默认值）。 */
export const PROBE_TIMEOUT_MS = 15_000
