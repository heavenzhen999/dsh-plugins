/**
 * 规则负例：`R-DOCS-LINK-TARGET`。
 *
 * @module scripts/rule-cases/r-docs-link-target
 */

export default [
  {
    files: {
      'docs/rule-case-link.md': '# 规则用例\n\n[x](./not-exist-rule-case.md)\n',
    },
  },
]
