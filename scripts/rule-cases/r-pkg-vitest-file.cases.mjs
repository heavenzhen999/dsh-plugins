/**
 * 规则负例：`R-PKG-VITEST-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-vitest-file
 */

const PACKAGE = {
  'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
}

export default [
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/vitest.config.ts': 'export default {}\n',
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/vitest.config.ts':
        "import { defineConfig } from 'vitest/config'\nexport default defineConfig({ resolve: { alias: { x: 'y' } } })\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/vitest.config.ts':
        "import { createPluginVitestConfig } from '../dsh-plugin-shared/vitest-base.ts'\nexport default {}\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/vitest.config.ts':
        "import { createOther } from '../dsh-plugin-shared/vitest-base.ts'\nexport default createOther({ packageUrl: import.meta.url, stubs: [] })\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/vitest.config.ts':
        "import { createPluginVitestConfig } from '../dsh-plugin-shared/vitest-base.ts'\nconst extra = 1\nexport default createPluginVitestConfig({ packageUrl: import.meta.url, stubs: [] })\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/vitest.config.ts':
        "import { createPluginVitestConfig } from '../dsh-plugin-shared/vitest-base.ts'\nexport default createPluginVitestConfig({ packageUrl: import.meta.url, stubs: [], inline: [import('vite')] })\n",
    },
  },
]
