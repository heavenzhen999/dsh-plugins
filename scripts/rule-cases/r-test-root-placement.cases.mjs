/**
 * 规则负例：`R-TEST-ROOT-PLACEMENT`。
 *
 * @module scripts/rule-cases/r-test-root-placement
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import { x } from '../src/host/behaviors/config'\nit('单面用例留在根', () => {\n  void x\n})\n",
    },
  },
]
