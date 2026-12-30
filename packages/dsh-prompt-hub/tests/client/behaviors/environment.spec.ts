/** environment.spec.ts — 环境判定只认宿主 preload 注入的桌面标记，不读写属性值、不改写 host 或全局。 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isDesktopRuntime } from '../../../src/client/behaviors/environment.ts'

const MARKER = 'dshDesktop'
const COMPONENTS_DIR = fileURLToPath(new URL('../../../src/client/components', import.meta.url))

const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, MARKER)

function restoreGlobalMarker(): void {
  if (originalDescriptor === undefined) Reflect.deleteProperty(globalThis, MARKER)
  else Object.defineProperty(globalThis, MARKER, originalDescriptor)
}

beforeEach(restoreGlobalMarker)
afterEach(restoreGlobalMarker)

describe('环境判定 · 注入 host', () => {
  it('标记存在时判定桌面端', () => {
    expect(isDesktopRuntime({ [MARKER]: true })).toBe(true)
  })

  it('标记存在但值为 undefined 时仍只按存在性判定桌面端', () => {
    expect(isDesktopRuntime({ [MARKER]: undefined })).toBe(true)
  })

  it('标记缺失时判定网页端', () => {
    expect(isDesktopRuntime({})).toBe(false)
  })

  it('不读取属性值：getter 抛错时仍按存在性判定且不抛出', () => {
    const host = {
      get [MARKER](): never {
        throw new Error('属性值不应被读取')
      },
    }
    expect(isDesktopRuntime(host)).toBe(true)
  })

  it('不修改 host：缺标记对象不被写入新属性且保持冻结可用', () => {
    const empty = {}
    expect(isDesktopRuntime(empty)).toBe(false)
    expect(Reflect.ownKeys(empty)).toEqual([])
    expect('dshDesktop' in empty).toBe(false)

    const frozen = Object.freeze({})
    expect(isDesktopRuntime(frozen)).toBe(false)
  })
})

describe('环境判定 · 默认全局', () => {
  it('缺省 host 取 globalThis：存在标记时判定桌面端', () => {
    Object.defineProperty(globalThis, MARKER, { value: true, configurable: true, writable: true })
    expect(isDesktopRuntime()).toBe(true)
  })

  it('缺省 host 取 globalThis：缺失标记时判定网页端', () => {
    Reflect.deleteProperty(globalThis, MARKER)
    expect(isDesktopRuntime()).toBe(false)
    expect(MARKER in globalThis).toBe(false)
  })

  it('判定过程不改写全局标记的存在性', () => {
    Reflect.deleteProperty(globalThis, MARKER)
    expect(isDesktopRuntime()).toBe(false)
    expect(Reflect.ownKeys(globalThis)).not.toContain(MARKER)

    Object.defineProperty(globalThis, MARKER, { value: 'marker', configurable: true, writable: true })
    expect(isDesktopRuntime()).toBe(true)
    expect(Object.getOwnPropertyDescriptor(globalThis, MARKER)?.value).toBe('marker')
  })
})

describe('环境判定 · 组件不读取全局', () => {
  it('组件 .tsx 不调用 isDesktopRuntime、不读取 dshDesktop 标记', () => {
    const tsxFiles = (readdirSync(COMPONENTS_DIR, { recursive: true }) as string[])
      .filter((relativePath) => relativePath.endsWith('.tsx'))
      .map((relativePath) => join(COMPONENTS_DIR, relativePath))

    expect(tsxFiles.length).toBeGreaterThan(0)
    for (const filePath of tsxFiles) {
      const source = readFileSync(filePath, 'utf8')
      expect(source).not.toMatch(/\bisDesktopRuntime\b/)
      expect(source).not.toMatch(/\bdshDesktop\b/)
    }
  })
})
