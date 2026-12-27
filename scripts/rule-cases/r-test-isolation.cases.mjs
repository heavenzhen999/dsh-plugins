/**
 * 规则负例：`R-TEST-ISOLATION`。
 *
 * @module scripts/rule-cases/r-test-isolation
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "it('请求网络', () => {\n  void fetch('https://example.com')\n})\n",
    },
  },
]
