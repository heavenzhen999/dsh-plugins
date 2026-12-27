/**
 * 规则负例：`R-CODE-BARREL-EXPORTS`。
 *
 * @module scripts/rule-cases/r-code-barrel-exports
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/shared/index.ts': "export * from './other'\n",
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/index.ts': "export * from './other/index.ts'\n",
    },
  },
]
