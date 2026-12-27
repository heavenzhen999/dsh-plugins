/**
 * 规则负例：`R-PKG-SCREENSHOTS-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-screenshots-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/screenshots.json': '{"screenshots":[]}\n',
    },
  },
]
