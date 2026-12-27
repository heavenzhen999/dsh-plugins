import { createPluginVitestConfig } from '../dsh-plugin-shared/vitest-base.ts'

// 替身面按本包两半区的测试需求预留：client 卡用 ui-primitives，routes 用例挂 webServer。
export default createPluginVitestConfig({
  packageUrl: import.meta.url,
  stubs: ['ui-primitives', 'dsh-host-webserver'],
})
