/** 冒烟：包可 require；`Config` schema 在模块根导出（loader 据此派生表单）。 */
import { describe, it, expect } from 'vitest'

describe('scaffold smoke', () => {
  describe('S1 host entry exports', () => {
    it('apply is a function', async () => {
      const mod = await import('../../../src/host/index.ts')
      expect(typeof mod.apply).toBe('function')
    })

    it('inject is an array', async () => {
      const mod = await import('../../../src/host/index.ts')
      expect(Array.isArray(mod.inject)).toBe(true)
    })

    it('模块根导出 Config schema（loader 经 resolveConfig 读取，dsh 0.1.7）', async () => {
      const mod = await import('../../../src/host/index.ts')
      expect(typeof mod.Config).toBe('function')
    })
  })

  describe('S2 config exports complete', () => {
    it('Config is exported', async () => {
      const mod = await import('../../../src/host/behaviors/config.ts')
      expect(mod.Config).toBeDefined()
    })

    it('defaultConfig 不再从 schema 模块导出（默认值真源只在 shared/config.ts）', async () => {
      const mod = await import('../../../src/host/behaviors/config.ts')
      expect((mod as Record<string, unknown>).defaultConfig).toBeUndefined()
    })

    it('schema 不再落共用面（shared/config.ts 零校验库依赖）', async () => {
      // 取 `Record` 视角读两个已迁出的键：类型面本就不该存在，故断言「缺位」。
      const mod = (await import('../../../src/shared/config.ts')) as unknown as Record<string, unknown>
      expect(mod.Config).toBeUndefined()
      expect((mod as Record<string, unknown>).defaultConfig).toBeUndefined()
    })

    it('eventKinds is exported', async () => {
      const mod = await import('../../../src/shared/sound.ts')
      expect(Array.isArray(mod.eventKinds)).toBe(true)
    })
  })
})
