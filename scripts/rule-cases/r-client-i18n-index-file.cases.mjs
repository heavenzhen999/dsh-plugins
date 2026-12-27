/**
 * 规则负例：`R-CLIENT-I18N-INDEX-FILE`。
 *
 * @module scripts/rule-cases/r-client-i18n-index-file
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/i18n/index.ts': "export const NS = 'x'\n",
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/src/client/i18n/index.ts': "export const zh = { a: '文案' }\nexport const en = {}\n",
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/locale/ja.json': '{}\n',
    },
  },
]
