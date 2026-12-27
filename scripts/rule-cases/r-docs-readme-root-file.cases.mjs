/**
 * 规则负例：`R-DOCS-README-ROOT-FILE`。
 *
 * @module scripts/rule-cases/r-docs-readme-root-file
 */

export default [
  {
    files: {
      'README.md': '# wrong\n\n规则用例\n',
    },
  },
  {
    files: {
      'README.md': '# dsh-plugins\n\n规则用例\n',
    },
  },
]
