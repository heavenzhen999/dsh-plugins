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
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import { homedir } from 'node:os'\nimport { writeFileSync } from 'node:fs'\nwriteFileSync(join(homedir(), '.rule-case'), 'x')\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import { writeFileSync } from 'node:fs'\nwriteFileSync('~/rule-case', 'x')\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import { writeFileSync } from 'node:fs'\nwriteFileSync('/etc/rule-case', 'x')\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import fs from 'node:fs'\nfs.writeFileSync('/outside/rule-case', 'x')\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/tests/rule-case.spec.ts':
        "import os from 'node:os'\nimport { writeFileSync } from 'node:fs'\nwriteFileSync(join(os.homedir(), '.rule-case'), 'x')\n",
    },
  },
]
