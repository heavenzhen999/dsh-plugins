/**
 * 规则负例：`R-GOV-RULE-FILE`。
 *
 * @module scripts/rule-cases/r-gov-rule-file
 */

export default [
  {
    files: {
      'scripts/check/r-gov/r-gov-fixture-bad.mjs': 'export const nope = 1\n',
    },
  },
  {
    append: {
      'scripts/check/r-gov/r-gov-clause-scope.mjs':
        "\nconst __fixtureCollected = []\n__fixtureCollected.push({ file: '-', message: 'fixture' })\n",
    },
  },
  {
    append: {
      'scripts/check/r-gov/r-gov-clause-scope.mjs':
        "\nconst __fixtureReport = () => addViolation(RULE_NAME, '-', 'fixture')\n",
    },
  },
  {
    append: {
      'scripts/check/r-gov/r-gov-clause-scope.mjs': '\nexport function fixtureSkeleton() {}\n',
    },
  },
  {
    append: {
      'scripts/check/r-gov/r-gov-clause-scope.mjs': '\nexport const fixtureExtra = 1\n',
    },
  },
]
