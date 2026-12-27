/**
 * 规则负例：`R-TEST-DEGRADE-COVERAGE`。
 *
 * @module scripts/rule-cases/r-test-degrade-coverage
 */

export default [
  {
    append: {
      'packages/dsh-ui-plus/src/host/index.ts': "\nconst __fixtureDegrade = ctx.get('fixture-unregistered')\n",
    },
  },
]
