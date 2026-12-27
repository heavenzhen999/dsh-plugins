import { describe, expect, it } from 'vitest'
import { fmt, trimmedText } from '../../../src/index.ts'

describe('fmt', () => {
  it('占位符替换', () => {
    expect(fmt('已保存 {name}', { name: 'dsh-cost-panel' })).toBe('已保存 dsh-cost-panel')
    expect(fmt('{a}-{b}', { a: '1', b: '2' })).toBe('1-2')
  })

  it('数值参数', () => {
    expect(fmt('HTTP {status}', { status: 503 })).toBe('HTTP 503')
    expect(fmt('{n} 项', { n: 0 })).toBe('0 项')
  })

  it('缺参原样保留占位符', () => {
    expect(fmt('失败: {reason}', {})).toBe('失败: {reason}')
    expect(fmt('{a}{b}', { a: 'x' })).toBe('x{b}')
  })

  it('无占位符模板原样返回', () => {
    expect(fmt('没有占位符', { a: 'x' })).toBe('没有占位符')
  })
})

describe('trimmedText', () => {
  it('非字符串与空白串一律视为缺失', () => {
    expect(trimmedText(undefined)).toBeUndefined()
    expect(trimmedText(null)).toBeUndefined()
    expect(trimmedText(42)).toBeUndefined()
    expect(trimmedText({})).toBeUndefined()
    expect(trimmedText('')).toBeUndefined()
    expect(trimmedText('   ')).toBeUndefined()
  })

  it('返回去首尾空白后的非空字符串', () => {
    expect(trimmedText('  /tmp/x  ')).toBe('/tmp/x')
    expect(trimmedText('value')).toBe('value')
  })
})
