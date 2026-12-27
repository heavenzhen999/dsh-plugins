/**
 * 规则负例：`R-PKG-TSDOWN-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-tsdown-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/tsdown.config.ts': 'export default {}\n',
    },
  },
]
