/**
 * 规则负例：`R-PKG-SHARED-USAGE`。
 *
 * @module scripts/rule-cases/r-pkg-shared-usage
 */

export default [
  {
    append: {
      'packages/dsh-plugin-shared/src/index.ts': '\nexport const fixtureSharedExport = 1\n',
    },
  },
]
