/**
 * 规则负例：`R-DOCS-MODULE-JSDOC`。
 *
 * @module scripts/rule-cases/r-docs-module-jsdoc
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': 'export const ruleCase = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        '/**\n * 规则用例。\n *\n * @module dsh-ui-plus/shared/wrong\n */\nexport const ruleCase = 1\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/host/rule-case.ts':
        '/**\n * 规则用例。\n *\n * @module dsh-ui-plus/host/wrong\n */\nexport const ruleCase = 1\n',
    },
  },
]
