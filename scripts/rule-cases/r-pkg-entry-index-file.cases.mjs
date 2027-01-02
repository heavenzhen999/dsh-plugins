/**
 * 规则负例：`R-PKG-ENTRY-INDEX-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-entry-index-file
 */

const PACKAGE = {
  'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
  'packages/dsh-rule-case/src/index.ts': "export * from './host/index.ts'\n",
}

export default [
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/index.ts': 'export const bad = 1\n',
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/index.ts':
        "export const name = 'wrong'\nexport const inject = []\nexport function apply() {}\nexport { Config } from './behaviors/config.ts'\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/index.ts': '',
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/index.ts': "export * from './host/index.ts'\nexport const extra = 1\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/index.ts': "export * from './node/index.ts'\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/index.ts':
        "export function apply() {}\nexport { Config } from './wrong/config.ts'\n",
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/host/index.ts':
        "export const inject = [], extra = 2\nexport function apply() {}\nexport { Config } from './behaviors/config.ts'\n",
    },
  },
]
