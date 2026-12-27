import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DSH_HOME_DIR_NAME, DSH_HOME_ENV, expandTildePath, resolveDshHome } from '../../../src/index.ts'

describe('dsh-home 常量', () => {
  it('环境变量名与默认目录名是条款点名的字面量', () => {
    expect(DSH_HOME_ENV).toBe('DSH_HOME')
    expect(DSH_HOME_DIR_NAME).toBe('.dsh')
  })
})

describe('expandTildePath', () => {
  it('展开 `~` / `~/` / `~\\` 前缀，其余原样返回', () => {
    expect(expandTildePath('~')).toBe(homedir())
    expect(expandTildePath('~/nested')).toBe(join(homedir(), 'nested'))
    expect(expandTildePath('~\\nested')).toBe(join(homedir(), 'nested'))
    expect(expandTildePath('/abs/path')).toBe('/abs/path')
    expect(expandTildePath('~user/x')).toBe('~user/x')
  })
})

describe('resolveDshHome', () => {
  it('非空 $DSH_HOME 优先', () => {
    expect(resolveDshHome({ DSH_HOME: '/tmp/custom-home' })).toBe('/tmp/custom-home')
  })

  it('空白 $DSH_HOME 按未设置处理，回落到 ~/.dsh', () => {
    expect(resolveDshHome({ DSH_HOME: '   ' })).toBe(join(homedir(), '.dsh'))
    expect(resolveDshHome({})).toBe(join(homedir(), '.dsh'))
  })

  it('$DSH_HOME 里的 `~` 前缀展开成家目录', () => {
    expect(resolveDshHome({ DSH_HOME: '~' })).toBe(homedir())
    expect(resolveDshHome({ DSH_HOME: '~/nested' })).toBe(join(homedir(), 'nested'))
  })
})
