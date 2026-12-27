/**
 * 规则负例：`R-CODE-NAMING-UNDERSCORE`。
 *
 * @module scripts/rule-cases/r-code-naming-underscore
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts': 'const _hidden = 1\nexport const ruleCase = _hidden\n',
    },
  },
]
