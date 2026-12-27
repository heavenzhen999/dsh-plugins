/**
 * harness home（`$DSH_HOME`）的解析：进程侧插件共用同一份口径。
 *
 * @module dsh-plugin-shared/host/behaviors/dsh-home
 */

import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

/** `$DSH_HOME` 的环境变量名（唯一字面量来源）。 */
export const DSH_HOME_ENV = 'DSH_HOME'

/** 未设置 `$DSH_HOME` 时的回落目录名（`~/.dsh`）。 */
export const DSH_HOME_DIR_NAME = '.dsh'

/** 展开开头的 `~` / `~/` / `~\`（不展开 `~user`，与 harness 同口径）。 */
export function expandTildePath(path: string): string {
  if (path === '~') return homedir()
  if (path.startsWith('~/') || path.startsWith('~\\')) return join(homedir(), path.slice(2))
  return path
}

/** 解析 harness home 根。 */
export function resolveDshHome(env: Record<string, string | undefined> = process.env): string {
  const raw = env[DSH_HOME_ENV]
  const selected = raw !== undefined && raw.trim().length > 0 ? raw : join(homedir(), DSH_HOME_DIR_NAME)
  return resolve(expandTildePath(selected))
}
