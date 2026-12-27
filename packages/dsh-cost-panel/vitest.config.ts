import { createPluginVitestConfig } from '../dsh-plugin-shared/vitest-base.ts'

export default createPluginVitestConfig({
  packageUrl: import.meta.url,
  stubs: ['ui-primitives', 'dsh-host-webserver', 'dsh-scope', 'dsh-timeout'],
  inlineSchemaChain: true,
})
