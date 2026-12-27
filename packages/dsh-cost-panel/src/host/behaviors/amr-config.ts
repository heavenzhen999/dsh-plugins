/**
 * host 侧 AMR 登录配置读取：只认 `profiles.prod` 的 `apiUrl` 与 `controlKey`，任何异常一律读作「无配置」，不抛错。
 *
 * @module dsh-cost-panel/host/behaviors/amr-config
 */

// 本文件是包内唯一为 AMR 触碰 node:fs 的模块，必须留在 host 面。
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { expandTildePath, trimmedText as nonEmptyString } from '@heavenzhen999/dsh-plugin-shared'

/** 覆盖 AMR 配置目录的环境变量名。 */
export const AMR_HOME_ENV = 'AMR_HOME'

const AMR_HOME_DIR_NAME = '.amr'

const AMR_CONFIG_FILE_NAME = 'config.json'

/** 生产档案键：只认这一档，其余档位不参与任选。 */
const PROD_PROFILE_KEY = 'prod'

/** 读取环境的注入缝（测试可直接传字面量，不必改 `process.env`）。 */
export interface AmrEnv {
  AMR_HOME?: string
}

/** 解析成功的 AMR 档案。 */
export interface AmrProfile {
  /** 计费接口根地址（已去尾斜杠）。 */
  apiUrl: string
  /** 控制密钥（已 trim；永不出现在日志与错误消息中）。 */
  controlKey: string
}

/** 解析 AMR 配置目录。 */
export function resolveAmrHome(env: AmrEnv | undefined = process.env): string {
  const raw = env?.AMR_HOME
  const selected = raw !== undefined && raw.trim().length > 0 ? raw : join(homedir(), AMR_HOME_DIR_NAME)
  return resolve(expandTildePath(selected))
}

/** 容错读文件：任何读取/解码异常一律视为「无文件」。 */
function readTextFile(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return undefined
  }
}

/** 容错解析 JSON：非 JSON / 空文件 → `undefined`。 */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** 安全取对象的自有属性（数组/`null`/原始值一律视为无该键）。 */
function fieldOf(source: unknown, key: string): unknown {
  if (typeof source !== 'object' || source === null || Array.isArray(source)) return undefined
  return (source as Record<string, unknown>)[key]
}

/** 解析 AMR 登录配置；不可用时返回 `null`（永不抛错）。 */
export function readAmrProfile(env: AmrEnv | undefined = process.env): AmrProfile | null {
  try {
    const configPath = join(resolveAmrHome(env), AMR_CONFIG_FILE_NAME)
    const text = readTextFile(configPath)
    if (text === undefined) return null

    const root = parseJson(text)
    const prod = fieldOf(fieldOf(root, 'profiles'), PROD_PROFILE_KEY)

    const apiUrl = nonEmptyString(fieldOf(prod, 'apiUrl'))
    const controlKey = nonEmptyString(fieldOf(prod, 'controlKey'))
    if (apiUrl === undefined || controlKey === undefined) return null

    const normalizedApiUrl = apiUrl.replace(/\/+$/, '')
    if (normalizedApiUrl.length === 0) return null

    return { apiUrl: normalizedApiUrl, controlKey }
  } catch {
    // 归一为「不可用」：不返回异常对象，也不把 controlKey 放进任何消息。
    return null
  }
}
