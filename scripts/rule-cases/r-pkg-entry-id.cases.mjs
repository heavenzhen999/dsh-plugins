/**
 * 规则负例：`R-PKG-ENTRY-ID`。
 *
 * @module scripts/rule-cases/r-pkg-entry-id
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/config.ts': "export const ENTRY_ID = 'wrong'\n",
    },
  },
]
