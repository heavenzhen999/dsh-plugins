/**
 * 规则负例：`R-REPO-PKG-NAME`。
 *
 * @module scripts/rule-cases/r-repo-pkg-name
 */

export default [
  {
    files: {
      'packages/dsh-rule-case-mismatch/package.json': '{"name":"@heavenzhen999/other-case"}\n',
    },
  },
]
