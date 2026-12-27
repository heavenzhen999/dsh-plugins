/**
 * 规则负例：`R-DOCS-TODO-OWNER`。
 *
 * @module scripts/rule-cases/r-docs-todo-owner
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': '// TODO: 裸标注\nexport const ruleCase = 1\n',
    },
  },
]
