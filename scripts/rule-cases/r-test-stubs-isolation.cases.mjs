/**
 * 规则负例：`R-TEST-STUBS-ISOLATION`。
 *
 * @module scripts/rule-cases/r-test-stubs-isolation
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import { x } from '../../dsh-cost-panel/tests/stubs/rule-case'\nit('跨包导入替身', () => {\n  void x\n})\n",
    },
  },
]
