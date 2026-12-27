/**
 * 规则负例：`R-TEST-NAME-SPEC-FILE`。
 *
 * @module scripts/rule-cases/r-test-name-spec-file
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.ts': "it('缺少用例后缀', () => {})\n",
    },
  },
]
