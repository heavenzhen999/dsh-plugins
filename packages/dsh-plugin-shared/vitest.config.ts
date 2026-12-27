import { createPluginVitestConfig } from './vitest-base.ts'

export default createPluginVitestConfig({ packageUrl: import.meta.url, stubs: ['ui-primitives'] })
