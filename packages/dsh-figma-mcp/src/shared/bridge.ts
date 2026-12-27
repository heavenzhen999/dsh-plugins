/**
 * dsh-figma-mcp — 上游 Figwright 桥常量：包名、入口路径、版本、relay 端口与 Release 链接。
 *
 * @module dsh-figma-mcp/shared/bridge
 */

/** 上游桥包名：入口解析与「依赖未安装」判据都用它（`bin` 指向包内 `dist/index.mjs`）。 */
export const BRIDGE_PACKAGE = '@figwright/mcp'

/** 上游包内入口相对路径（与 `BRIDGE_PACKAGE` 的包根拼成绝对路径，不猜路径）。 */
export const BRIDGE_ENTRY_RELATIVE = 'dist/index.mjs'

/** 锁定的上游版本（与 `package.json` 的 `@figwright/mcp` 依赖版本一致）。 */
export const BRIDGE_VERSION = '0.6.0'

/** Figma 端插件 manifest 声明的本机 relay 端口：**仅作文档与排错提示**，本包不连接该端口。 */
export const BRIDGE_RELAY_PORT = 3055

/** Figma 端插件的 Release 页（卡上指引段与 README 的链接真源；版本段由 {@link BRIDGE_VERSION} 拼出）。 */
export const BRIDGE_PLUGIN_RELEASE_URL = `https://github.com/awdr74100/figwright/releases/tag/v${BRIDGE_VERSION}`
