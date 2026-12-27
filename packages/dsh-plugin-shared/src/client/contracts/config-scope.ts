/**
 * 配置作用域的结构面：消费卡透传宿主 `configForms.get(NS)` 返回值时用到的四个类型。
 *
 * @module dsh-plugin-shared/client/contracts/config-scope
 */

/** 一次设置写入（本地最小面：不 import 平台类型）。 */
export interface SettingsPathOp {
  readonly op: 'set' | 'unset'
  readonly path: readonly string[]
  readonly value?: unknown
}

/** 路径写入目标：单段字段名与路径数组的等价形态。 */
export type SettingsPathTarget = string | readonly string[]

/** 只读快照面（结构兼容官方 `SettingsScopeSnapshot<T>`）。 */
export interface SettingsScopeSnapshotFace<T = unknown> {
  status: 'loading' | 'ready' | 'unavailable'
  revision: number | undefined
  writable?: boolean
  value?: T
}

/** scope 结构面：各包在 `ctx.configForms.get(NS)`（dsh ≥ 0.1.7）后直接透传。 */
export interface SettingsScopeFace<T = unknown> {
  getSnapshot(): SettingsScopeSnapshotFace<T>
  subscribe(listener: () => void): () => void
  mutate?(ops: readonly SettingsPathOp[], expectedRevision?: number): Promise<boolean | void>
  set?(field: string, value: unknown): Promise<boolean | void>
  unset?(field: string): Promise<boolean | void>
}
