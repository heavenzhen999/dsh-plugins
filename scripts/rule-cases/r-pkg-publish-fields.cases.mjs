/**
 * 规则负例：`R-PKG-PUBLISH-FIELDS`。
 *
 * @module scripts/rule-cases/r-pkg-publish-fields
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case","private":true}\n',
    },
  },
]
