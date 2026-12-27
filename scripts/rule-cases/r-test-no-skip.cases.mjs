/**
 * 规则负例：`R-TEST-NO-SKIP`。
 *
 * @module scripts/rule-cases/r-test-no-skip
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts': "it.skip('跳过用例', () => {})\n",
    },
  },
]
