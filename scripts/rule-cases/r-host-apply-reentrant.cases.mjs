/**
 * 规则负例：`R-HOST-APPLY-REENTRANT`。
 *
 * @module scripts/rule-cases/r-host-apply-reentrant
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/host/behaviors/rule-case.ts':
        "const seen = new Set()\nexport function apply() {\n  seen.add('x')\n}\n",
    },
  },
]
