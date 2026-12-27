/**
 * 规则负例：`R-PKG-SCRIPTS-COMMANDS`。
 *
 * @module scripts/rule-cases/r-pkg-scripts-commands
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json':
        '{"name":"@heavenzhen999/dsh-rule-case","scripts":{"check:all":"echo x"}}\n',
    },
  },
]
