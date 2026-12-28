/**
 * 包安装补丁静态回归：仅插入本包自身插件行，不再停用官方打开插件。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const patch = readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')

describe('cordis.patch.yml · 仅插入本包条目且不修改官方插件启用状态', () => {
  it('不含官方 open-in-app 停用条目与 disabled/enabled 改写', () => {
    expect(patch).not.toMatch(/ui-open-in-app/)
    expect(patch).not.toMatch(/disabled\s*:/)
    expect(patch).not.toMatch(/enabled\s*:/)
    expect(patch).not.toMatch(/^\s*-\s*(?:disable|remove)\s*:/m)
  })

  it('唯一插件行是本包自身 insert 条目', () => {
    const ids = [...patch.matchAll(/^\s*-\s*id:\s*(\S+)\s*$/gm)].map((match) => match[1])
    expect(ids).toEqual(['heavenzhen999-dsh-open-in-editor'])
    expect(patch).toMatch(/name:\s*'@heavenzhen999\/dsh-open-in-editor'/)
    expect(patch.match(/^-\s+insert:/gm)).toHaveLength(1)
  })
})
