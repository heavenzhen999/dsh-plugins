/**
 * 规则负例：`R-PKG-LOCALE-FILES`。
 *
 * @module scripts/rule-cases/r-pkg-locale-files
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
      'packages/dsh-rule-case/locale/zh.json': '{}\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/locale/ja.json': '{}\n',
    },
  },
]
