/**
 * 规则负例：`R-DOCS-README-PLUGIN-FILE`。
 *
 * @module scripts/rule-cases/r-docs-readme-plugin-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/README.md': '# dsh-rule-case\n\n规则用例\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/README.md': '# 命名不一致\n\n规则用例\n',
    },
  },
]
