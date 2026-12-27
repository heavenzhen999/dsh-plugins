/**
 * 规则负例：`R-PKG-SHARED-EXPORTS`。
 *
 * @module scripts/rule-cases/r-pkg-shared-exports
 */

export default [
  {
    files: {
      'packages/dsh-plugin-shared/package.json':
        '{"name":"@heavenzhen999/dsh-plugin-shared","exports":{"./extra":"./src/rule-case.ts"}}\n',
    },
  },
]
