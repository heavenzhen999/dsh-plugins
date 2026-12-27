/**
 * 宿主组合根只暴露语音一条路由：只注册该路由、不订阅会话事件、卸载只摘这一条。
 *
 * @module dsh-session-notification/tests/host/routes/host-entry
 */
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { VOICE_ENDPOINT_PATH } from '../../../src/host/routes/voice.ts'

interface CapturedRoute {
  kind: string
  path: string
  handler: (req: unknown, res: unknown) => unknown
}

/** 真实 cordis `Context` 承载替身服务，并记录路由注册、事件订阅与 effect disposer 三类副作用。 */
function makeCtx() {
  const routes: CapturedRoute[] = []
  const registeredPaths: string[] = []
  const subscribedEvents: string[] = []
  let disposeEffect: (() => void) | undefined
  const ctx = Object.assign(new Context(), {
    webServer: {
      register(route: CapturedRoute) {
        routes.push(route)
        registeredPaths.push(route.path)
        return () => {
          const i = routes.indexOf(route)
          if (i >= 0) routes.splice(i, 1)
        }
      },
    },
    on(event: string, _listener: (...args: unknown[]) => void) {
      subscribedEvents.push(event)
      return () => {}
    },
    effect(fn: () => () => void) {
      disposeEffect = fn()
      return disposeEffect
    },
  })
  return { ctx, routes, registeredPaths, subscribedEvents, dispose: () => disposeEffect?.() }
}

describe('宿主组合根：只挂语音一条路由（需求 5.1）', () => {
  it('apply 只注册语音路由', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeCtx()
    mod.apply(env.ctx as unknown as Context)
    expect(env.registeredPaths).toEqual([VOICE_ENDPOINT_PATH])
  })

  it('装配全程不订阅任何会话事件（需求 5.2：宿主侧无事件桥）', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeCtx()
    mod.apply(env.ctx as unknown as Context)
    expect(env.subscribedEvents).toEqual([])
  })

  it('卸载只摘语音这一条', async () => {
    const mod = await import('../../../src/host/index.ts')
    const env = makeCtx()
    mod.apply(env.ctx as unknown as Context)
    expect(env.routes).toHaveLength(1)
    env.dispose()
    expect(env.routes).toEqual([])
  })
})
