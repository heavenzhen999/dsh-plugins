/**
 * 规则负例：`R-PKG-TSCONFIG-FILE`。
 *
 * @module scripts/rule-cases/r-pkg-tsconfig-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/tsconfig.json': '{"compilerOptions":{"paths":{}}}\n',
    },
  },
]
