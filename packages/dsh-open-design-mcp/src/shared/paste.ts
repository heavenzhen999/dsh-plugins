/**
 * 粘贴配置解析面：失败四类闭集、结果判别联合与 `parsePastedConfig` / `formatPastedConfig` 一对互逆纯函数——界面、路由与注册侧共用同一套判定。Node 与浏览器两半区共用：不读文件、不 spawn、不碰环境变量。
 *
 * @module dsh-open-design-mcp/shared/paste
 */
import { SERVER_NAME } from './server.ts'
import type { ParsedServer } from './server.ts'

/** 解析失败四类闭集（`invalid-field` 的 `field` 用点路径，如 `servers.open-design.args`）。 */
export type ParseFailure =
  | { kind: 'invalid-json'; detail: string }
  | { kind: 'missing-servers'; detail: string }
  | { kind: 'missing-entry'; expected: 'open-design' }
  | { kind: 'invalid-field'; field: string; expected: string; actual: string }

/** 解析结果：成功支 `server.name` 恒为服务器名，`ignored` 列出被忽略的其余条目（只采用本插件条目，其余不丢弃也不报错）；解析与格式化互为反函数。 */
export type ParseResult = { ok: true; server: ParsedServer; ignored: string[] } | { ok: false; failure: ParseFailure }

/** 条目在粘贴文本里的点路径前缀（`invalid-field` 的 `field` 由它加字段名拼出）。 */
const ENTRY_PATH = `servers.${SERVER_NAME}`
function describeValue(value: unknown): string {
  if (value === undefined) return 'undefined'
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'object') return 'object'
  return typeof value
}
/** 非数组的普通对象判定（`isRecord` 的唯一实现；`packages/dsh-open-design-mcp/src/host/behaviors/autodetect.ts` 读 `install.json` 时也取这一份）。 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function invalidField(field: string, expected: string, value: unknown): ParseResult {
  return { ok: false, failure: { kind: 'invalid-field', field, expected, actual: describeValue(value) } }
}

/** 校验并规格化 `servers.<name>` 条目：判定次序固定 `type` → `command` → `args` → `env` → `cwd`，取第一个错误；成功时派生 `scriptPath`（`args[0]`）与 `dataDir`（`env.OD_DATA_DIR`）。 */
function parseEntry(entry: unknown): ParseResult {
  if (!isRecord(entry)) return invalidField(ENTRY_PATH, 'object', entry)

  const { type, command, args, env, cwd } = entry
  if (type !== undefined && type !== 'stdio') return invalidField(`${ENTRY_PATH}.type`, 'stdio', type)
  if (typeof command !== 'string' || command === '') {
    return invalidField(`${ENTRY_PATH}.command`, 'non-empty string', command)
  }
  if (!Array.isArray(args) || args.some((arg) => typeof arg !== 'string')) {
    return invalidField(`${ENTRY_PATH}.args`, 'string[]', args)
  }
  if (!isRecord(env) || Object.values(env).some((value) => typeof value !== 'string')) {
    return invalidField(`${ENTRY_PATH}.env`, 'Record<string, string>', env)
  }
  if (cwd !== undefined && typeof cwd !== 'string') return invalidField(`${ENTRY_PATH}.cwd`, 'string', cwd)

  const scriptPath = args[0] as string | undefined
  const dataDir = env.OD_DATA_DIR as string | undefined
  return {
    ok: true,
    server: {
      name: SERVER_NAME,
      command,
      args: args as string[],
      env: env as Record<string, string>,
      ...(typeof cwd === 'string' ? { cwd } : {}),
      ...(scriptPath === undefined ? {} : { scriptPath }),
      ...(dataDir === undefined ? {} : { dataDir }),
    },
    ignored: [],
  }
}

/** 把粘贴文本解析成注册条目或四类错误：恒返回判别联合、不抛异常；只识别 `servers.<本插件名>`，其余条目不动也不报错。 */
export function parsePastedConfig(text: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (error) {
    return { ok: false, failure: { kind: 'invalid-json', detail: (error as Error).message } }
  }

  if (!isRecord(data) || !isRecord(data.servers)) {
    return { ok: false, failure: { kind: 'missing-servers', detail: '顶层缺少 servers 对象' } }
  }

  const servers = data.servers
  if (!(SERVER_NAME in servers)) return { ok: false, failure: { kind: 'missing-entry', expected: SERVER_NAME } }

  const parsed = parseEntry(servers[SERVER_NAME])
  if (!parsed.ok) return parsed

  return { ...parsed, ignored: Object.keys(servers).filter((key) => key !== SERVER_NAME) }
}

/** 把条目写回可再解析的文本：只序列化注册五键（`cwd` 缺省不写），派生展示字段不回写，`type` 不必写（解析侧缺省即 stdio），故两个纯函数在五键上恒等。 */
export function formatPastedConfig(server: ParsedServer): string {
  const entry: Record<string, unknown> = {
    name: SERVER_NAME,
    command: server.command,
    args: server.args,
    env: server.env,
  }
  if (server.cwd !== undefined) entry.cwd = server.cwd

  return JSON.stringify({ servers: { [SERVER_NAME]: entry } }, null, 2)
}
