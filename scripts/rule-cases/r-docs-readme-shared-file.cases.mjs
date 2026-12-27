/**
 * 规则负例：`R-DOCS-README-SHARED-FILE`。
 *
 * @module scripts/rule-cases/r-docs-readme-shared-file
 */

export default [
  {
    files: {
      'packages/dsh-plugin-shared/README.md': '# wrong\n\n规则用例\n',
    },
  },
  {
    files: {
      'packages/dsh-plugin-shared/README.md': '# wrong\n\n规则用例\n',
    },
  },
]
