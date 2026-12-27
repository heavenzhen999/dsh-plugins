/**
 * 规则负例：`R-CLIENT-INDEX-FILE`。
 *
 * @module scripts/rule-cases/r-client-index-file
 */

const PACKAGE = {
  'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
}

export default [
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/client/index.ts': 'export const bad = 1\n',
    },
  },
  {
    files: {
      ...PACKAGE,
      'packages/dsh-rule-case/src/client/index.ts':
        "export const name = 'dsh-rule-case'\nexport const inject = []\nexport function apply() {}\n",
    },
  },
]
