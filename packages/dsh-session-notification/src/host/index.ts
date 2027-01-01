/**
 * dsh-session-notification — host half 组合根：装配信号源、判定引擎、分派器、播放集线器、系统通知通道与两条路由，并交出清理。
 *
 * 播放集线器只建一个实例，分派器、系统通知通道与事件流路由共用它，客户端连接登记一次、帧只投一份。
 * 配置变更经 `loader/volatile-update` 通知引擎重算；`webServer` 缺席只跳过路由注册，会话与任务服务缺席由信号源内部读作不可用。
 *
 * @module dsh-session-notification/host
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-host-webserver'
import { readConfigValues } from '../shared/config-runtime.ts'
import type { Config, ConfigValues } from '../shared/types/index.ts'
import { createPlaybackHub, createReminderDispatcher } from './behaviors/dispatcher.ts'
import { createReminderEngine, type TimerPort } from './behaviors/reminder-engine.ts'
import { createSessionTitleLookup, type SessionTitleLookupContext } from './behaviors/session-title.ts'
import { createHostSignalSource, type HostSignalSourceContext } from './behaviors/signal-source.ts'
import { createNativeNotifier, createSessionNavigation, createSystemNotifier } from './behaviors/system-notifier.ts'
import { makeRoutes, type VoiceEndpointBus } from './routes/index.ts'

/** 原样转出 schema：loader 从模块根读 `Config`，`dsh-settings` 再按 volatile 字段派生设置表单。 */
export { Config } from './behaviors/config.ts'

/** 服务依赖：webServer（两条路由注册）。设置值由 Host 从模块根 `Config` schema 派生，host 侧只经 volatile 引用现取。 */
export const inject = ['webServer']

/** loader 的 volatile 变更事件面：值写入后只派发该事件，不重跑 `apply`。 */
interface VolatileUpdateBus {
  on(event: 'loader/volatile-update', listener: () => void): unknown
}

/** 判定侧计时端口：稳定窗口、重复提醒与后台等待共用宿主时钟，句柄不拖住宿主退出。 */
const SYSTEM_TIMERS: TimerPort = {
  now: () => Date.now(),
  setTimer(callback, delayMs) {
    const handle = setTimeout(callback, delayMs)
    handle.unref?.()
    return handle
  },
  clearTimer(handle) {
    clearTimeout(handle as NodeJS.Timeout)
  },
}

/** apply：装配判定链与路由；effect 释放时按注册逆序回收全部句柄。 */
export function apply(ctx: Context, config?: Config): void {
  // 现值读取：volatile 字段每次判定现取，未注入 schema 解析（装配测试直调 apply）时回落默认值。
  const readConfig = (): ConfigValues => readConfigValues(config)
  let reload: (() => void) | undefined

  // volatile 变更入口：引擎按新配置重算等待条件与重复计时；引擎释放后重算无接收方。
  const events = ctx as unknown as VolatileUpdateBus
  events.on('loader/volatile-update', () => {
    reload?.()
  })

  ctx.effect(() => {
    const webServer: VoiceEndpointBus['webServer'] = ctx.webServer

    // 集线器、分派器、通知通道与引擎同寿：同一集线器注入三处，客户端连接只登记一次。
    const hub = createPlaybackHub()
    // 标题查询与通知通道同寿：投递时经 ctx 现取标题，服务缺席或读取失败按无标题回落；通道释放后不再调用。
    const titleLookup = createSessionTitleLookup(ctx as unknown as SessionTitleLookupContext)
    const notifier = createSystemNotifier({
      hub,
      native: createNativeNotifier({ navigation: createSessionNavigation() }),
      resolveSessionTitle: (sessionId) => titleLookup.resolve(sessionId),
    })
    const dispatcher = createReminderDispatcher({
      hub,
      notifier,
      readVolume: () => readConfig().volume,
    })
    const engine = createReminderEngine({
      timers: SYSTEM_TIMERS,
      emit: (decision) => dispatcher.dispatch(decision),
      readConfig,
    })
    reload = () => engine.handleConfigChange()

    // 信号源独占宿主事件与服务读取；首帧快照只登记基线，不补发历史。
    const source = createHostSignalSource(ctx as unknown as HostSignalSourceContext)
    const stopSignals = source.subscribe((signal) => engine.ingest(signal))
    void source.snapshot().then((snapshot) => engine.ingest(snapshot))

    // 能力探测：webServer 缺失或 register 不是函数时静默跳过路由注册（播放通道无接收方即静默）。
    const disposers: Array<() => void> = []
    if (typeof webServer?.register === 'function') {
      const register = webServer.register.bind(webServer)
      for (const route of makeRoutes({ events: { hub } }).routes) disposers.push(register(route))
    }

    return () => {
      reload = undefined
      for (const dispose of disposers) dispose()
      stopSignals()
      source.dispose()
      engine.dispose()
      dispatcher.dispose()
      notifier.dispose()
      hub.dispose()
    }
  }, 'dsh-session-notification: host-runtime')
}
