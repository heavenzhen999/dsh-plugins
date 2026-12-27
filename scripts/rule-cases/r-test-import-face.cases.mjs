/**
 * 规则负例：`R-TEST-IMPORT-FACE`。
 *
 * @module scripts/rule-cases/r-test-import-face
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/tests/client/rule-case.spec.ts':
        "import { x } from '../../src/host/behaviors/config'\nit('归属面错误', () => {\n  void x\n})\n",
    },
  },
]
