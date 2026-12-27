/**
 * 实例 id 的路径编码（`instancePath`）。
 *
 * 只钉一件事：id 作为单段路径编码进 URL，不引入新的路径段——`/`、空格、`?`、`#` 都是编码字符。
 */
import { describe, expect, it } from 'vitest'
import { PATH_INSTANCES, instancePath } from '../../src/shared/protocol.ts'

describe('实例 id 的路径编码', () => {
  it('id 经 URL 编码后仍是单段：不引入新的路径段', () => {
    const encoded = instancePath('a/b c?d#e')
    expect(encoded).toBe(`${PATH_INSTANCES}/a%2Fb%20c%3Fd%23e`)
    expect(encoded.split('/').length).toBe(PATH_INSTANCES.split('/').length + 1)
  })
})
