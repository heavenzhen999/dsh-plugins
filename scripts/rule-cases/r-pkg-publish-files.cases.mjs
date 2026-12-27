/**
 * 规则负例：`R-PKG-PUBLISH-FILES`。
 *
 * @module scripts/rule-cases/r-pkg-publish-files
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case","files":["bogus"]}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case","files":["lib",1]}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case","files":["lib","locale"]}\n',
    },
  },
]
