/**
 * 规则负例：`R-PKG-SRC-FACETS`。
 *
 * @module scripts/rule-cases/r-pkg-src-facets
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/rule-case.ts':
        "import { readFileSync } from 'node:fs'\nexport const ruleCase = readFileSync\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/src/host/rule-case.tsx': 'export const ruleCase = 1\n',
    },
  },
]
