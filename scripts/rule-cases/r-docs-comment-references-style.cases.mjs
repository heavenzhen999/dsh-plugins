/**
 * 规则负例：`R-DOCS-COMMENT-REFERENCES-STYLE`。
 *
 * @module scripts/rule-cases/r-docs-comment-references-style
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/rule-case.css': '/* 见 src/host/index.ts */\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/client/rule-case.css': '/* 见 packages/not-exist/rule-case.ts */\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/client/rule-case.css': '/* 见 dsh-cost-panel/src/shared/config.ts */\n',
    },
  },
]
