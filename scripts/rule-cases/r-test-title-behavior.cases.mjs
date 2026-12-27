/**
 * 规则负例：`R-TEST-TITLE-BEHAVIOR`。
 *
 * @module scripts/rule-cases/r-test-title-behavior
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts': "it('should work', () => {})\n",
    },
  },
]
