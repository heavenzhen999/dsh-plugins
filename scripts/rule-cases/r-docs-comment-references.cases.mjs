/**
 * 规则负例：`R-DOCS-COMMENT-REFERENCES`。
 *
 * @module scripts/rule-cases/r-docs-comment-references
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': '// 见 src/host/index.ts\nexport const ruleCase = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        '// 见 packages/not-exist/rule-case.ts\nexport const ruleCase = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        '// 见 dsh-cost-panel/src/shared/config.ts\nexport const ruleCase = 1\n',
    },
  },
]
