/**
 * 规则负例：`R-PKG-TSCONFIG-BUILD-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-tsconfig-build-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/tsconfig.build.json': '{"extends":"./wrong.json"}\n',
    },
  },
]
