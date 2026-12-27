/**
 * 规则负例：`R-TEST-STUBS-TABLE`。
 *
 * @module scripts/rule-cases/r-test-stubs-table
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/vitest.config.ts': "export default { stubs: ['probe-stub'] }\n",
    },
  },
]
