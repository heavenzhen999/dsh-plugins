/**
 * 规则负例：`R-PKG-DEPS`。
 *
 * @module scripts/rule-cases/r-pkg-deps
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json':
        '{"name":"@heavenzhen999/dsh-rule-case","optionalDependencies":{"@deepseek-ai/dsh-client-runtime":"1.0.0"}}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json':
        '{"name":"@heavenzhen999/dsh-rule-case","devDependencies":{"@heavenzhen999/dsh-plugin-shared":"1.0.0"}}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json':
        '{"name":"@heavenzhen999/dsh-rule-case","dependencies":{"@heavenzhen999/dsh-cost-panel":"workspace:*"}}\n',
    },
  },
]
