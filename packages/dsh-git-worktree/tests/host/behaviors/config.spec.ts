/** settings.spec.ts —— Host 侧 `Config` schema 契约：键集/顺序、volatile 标记与缺省值单源。 */
import { describe, expect, it } from 'vitest'
import { Config } from '../../../src/host/behaviors/config.ts'
import { DEFAULT_DIR_NAME } from '../../../src/shared/dir-name.ts'
import { WORKTREE_SWITCH_DEFAULTS, WORKTREE_SWITCH_KEYS } from '../../../src/shared/worktree-switches.ts'

interface ResolvedFace {
  showSessionBadge: { get(): boolean }
  showForkEntries: { get(): boolean }
  forkInherit: { get(): boolean }
  showArmingPanel: { get(): boolean }
  showWorkspaceMenuRow: { get(): boolean }
  dirName: string
}

const parse = (raw: unknown): ResolvedFace => (Config as unknown as (value: unknown) => ResolvedFace)(raw)

const dict = (): Record<string, { meta?: { volatile?: boolean; default?: unknown } }> =>
  (Config as unknown as { dict: Record<string, { meta?: { volatile?: boolean; default?: unknown } }> }).dict

describe('Config schema（五开关 + dirName）', () => {
  it('根 dict 恰 6 键：五开关顺序 = WORKTREE_SWITCH_KEYS，外加 dirName', () => {
    expect(Object.keys(dict())).toEqual([...WORKTREE_SWITCH_KEYS, 'dirName'])
  })

  it('五开关都带 volatile 标记（漏标 → 不进设置表单 → 设置页空表单）', () => {
    for (const key of WORKTREE_SWITCH_KEYS) expect(dict()[key]?.meta?.volatile).toBe(true)
  })

  it('dirName 不带 volatile（仍走 composition 配置，不进设置卡）', () => {
    expect(dict().dirName?.meta?.volatile).toBeFalsy()
  })

  it('五开关 schema default 与 WORKTREE_SWITCH_DEFAULTS 同源；dirName default = DEFAULT_DIR_NAME', () => {
    for (const key of WORKTREE_SWITCH_KEYS) {
      expect(dict()[key]?.meta?.default).toBe(WORKTREE_SWITCH_DEFAULTS[key])
    }
    expect(dict().dirName?.meta?.default).toBe(DEFAULT_DIR_NAME)
    expect(DEFAULT_DIR_NAME).toBe('.dsh')
  })
})

describe('Config 取值面（volatile 字段输出 Volatile 引用，读值经 .get()）', () => {
  it('缺省输入 → 五开关全 true（含 forkInherit 默认开）、dirName 回默认值', () => {
    const resolved = parse({})
    for (const key of WORKTREE_SWITCH_KEYS) expect(resolved[key].get()).toBe(true)
    expect(resolved.forkInherit.get()).toBe(true)
    expect(resolved.dirName).toBe(DEFAULT_DIR_NAME)
  })

  it('round-trip：显式 false 被保留（不被默认值覆盖）', () => {
    expect(parse({ showForkEntries: false }).showForkEntries.get()).toBe(false)
    const allOff = parse({
      showSessionBadge: false,
      showForkEntries: false,
      forkInherit: false,
      showArmingPanel: false,
      showWorkspaceMenuRow: false,
    })
    for (const key of WORKTREE_SWITCH_KEYS) expect(allOff[key].get()).toBe(false)
  })

  it('dirName 是普通配置值（非 volatile 引用）：显式值原样读出', () => {
    expect(parse({ dirName: '.worktrees' }).dirName).toBe('.worktrees')
  })

  it('拒绝非法值：非布尔开关、非字符串 dirName（设置区是写入校验面，必须拒）', () => {
    expect(() => parse({ showForkEntries: 'no' })).toThrow()
    expect(() => parse({ dirName: 1 })).toThrow()
  })
})
