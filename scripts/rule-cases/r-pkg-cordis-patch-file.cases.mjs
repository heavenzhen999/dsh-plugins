/**
 * 规则负例：`R-PKG-CORDIS-PATCH-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-cordis-patch-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/cordis.patch.yml':
        'insert:\n  - id: heavenzhen999-dsh-rule-case\n    name: "@heavenzhen999/dsh-rule-case"\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/cordis.patch.yml': '- insert: bad\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/cordis.patch.yml': '- insert:\n    - id: other\n      name: "@heavenzhen999/other"\n',
    },
  },
]
