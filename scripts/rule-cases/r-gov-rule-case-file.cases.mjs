/**
 * 规则负例：`R-GOV-RULE-CASE-FILE`。
 *
 * @module scripts/rule-cases/r-gov-rule-case-file
 */

export default [
  {
    files: {
      'scripts/rule-cases/r-gov-fixture-bad.cases.mjs':
        "export default [{ files: { 'docs/limits/rule-case-fixture.md': '# x\\n' }, extra: 1 }]\n",
    },
  },
  {
    files: {
      'scripts/rule-cases/r-gov-clause-scope.cases.mjs': 'export default []\n',
    },
  },
  {
    files: {
      'scripts/check/r-gov/r-gov-fixture-missing.mjs': 'export const nope = 1\n',
    },
  },
  {
    files: {
      'scripts/check/r-gov/r-gov-fixture-coverage.mjs': "export const name = 'R-GOV-FIXTURE-COVERAGE'\n",
    },
  },
]
