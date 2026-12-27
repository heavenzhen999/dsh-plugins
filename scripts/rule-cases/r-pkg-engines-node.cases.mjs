/**
 * 规则负例：`R-PKG-ENGINES-NODE`。
 *
 * @module scripts/rule-cases/r-pkg-engines-node
 */

export default [
  {
    files: {
      '.nvmrc': '22.0.0\n',
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
    },
  },
  {
    files: {
      '.nvmrc': '22.0.0\n',
      'packages/dsh-rule-case/package.json':
        '{"name":"@heavenzhen999/dsh-rule-case","engines":{"node":"not-a-range"}}\n',
    },
  },
  {
    files: {
      '.nvmrc': '22.0.0\n',
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case","engines":{"node":">=24.0.0"}}\n',
    },
  },
]
