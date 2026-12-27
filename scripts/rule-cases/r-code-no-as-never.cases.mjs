/**
 * 规则负例：`R-CODE-NO-AS-NEVER`。
 *
 * @module scripts/rule-cases/r-code-no-as-never
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        'const value: unknown = 1\nexport const ruleCase = value as never\n',
    },
  },
]
