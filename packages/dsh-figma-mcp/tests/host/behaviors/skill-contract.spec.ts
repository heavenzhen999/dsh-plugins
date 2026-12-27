import { describe, expect, it } from 'vitest'

import {
  CONTRACT_REFERENCE,
  assertSkillCandidate,
  assertSkillDefinition,
} from '../../../src/host/behaviors/skill-contract.ts'

function candidate(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: 'figma-draw',
    description: '画 Figma 设计稿',
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'bundled',
    provider: 'dsh-figma-mcp',
    rank: 600,
    locator: new URL('file:///tmp/SKILL.md'),
    ...overrides,
  }
}

describe('宿主契约形状校验 · 候选', () => {
  it('齐备字段通过，并原样返回', () => {
    const value = candidate()
    expect(assertSkillCandidate(value)).toBe(value)
  })

  it('name 非空且 kebab-case', () => {
    expect(() => assertSkillCandidate(candidate({ name: '' }))).toThrow('name 必须是非空字符串')
    expect(() => assertSkillCandidate(candidate({ name: 'Figma_Draw' }))).toThrow('kebab-case')
  })

  it('description 不能为空', () => {
    expect(() => assertSkillCandidate(candidate({ description: '   ' }))).toThrow('description 必须是非空字符串')
  })

  it('provider 与 source 必须给出', () => {
    expect(() => assertSkillCandidate(candidate({ provider: '' }))).toThrow('provider 必须是非空字符串')
    expect(() => assertSkillCandidate(candidate({ source: '' }))).toThrow('source 必须是非空字符串')
  })

  it('invocation 两个布尔都要在', () => {
    expect(() => assertSkillCandidate(candidate({ invocation: { modelInvocable: true } }))).toThrow(
      'invocation.userInvocable',
    )
    expect(() => assertSkillCandidate(candidate({ invocation: { userInvocable: true } }))).toThrow(
      'invocation.modelInvocable',
    )
  })

  it('rank 必须是有限数字、locator 不能缺', () => {
    expect(() => assertSkillCandidate(candidate({ rank: Number.NaN }))).toThrow('rank')
    expect(() => assertSkillCandidate(candidate({ locator: undefined }))).toThrow('locator')
  })

  it('错误信息带契约版本锚点，升级宿主时能直接定位', () => {
    expect(() => assertSkillCandidate(candidate({ description: '' }))).toThrow(CONTRACT_REFERENCE)
  })
})

describe('宿主契约形状校验 · 定义', () => {
  it('content 非空才通过', () => {
    const value = { ...candidate(), content: '# 正文' }
    expect(assertSkillDefinition(value)).toBe(value)
    expect(() => assertSkillDefinition({ ...candidate(), content: '' })).toThrow('content 必须是非空字符串')
    expect(() => assertSkillDefinition({ ...candidate(), content: ' \n ' })).toThrow('content')
  })

  it('定义复用候选的身份校验（缺 provider 即拒）', () => {
    expect(() => assertSkillDefinition({ ...candidate({ provider: '' }), content: 'x' })).toThrow('provider')
  })
})
