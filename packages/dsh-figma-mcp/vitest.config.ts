import { createPluginVitestConfig } from '../dsh-plugin-shared/vitest-base.ts'

export default createPluginVitestConfig({
  packageUrl: import.meta.url,
  stubs: ['ui-primitives', 'dsh-scope', 'dsh-timeout'],
  inlineSchemaChain: true,
})
