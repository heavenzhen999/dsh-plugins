/**
 * 规则负例：`R-DOCS-README-LANGUAGES`。
 *
 * @module scripts/rule-cases/r-docs-readme-languages
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/README.zz.md': '# 规则用例\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/README.en.md':
        '# dsh-ui-plus\n\n[English](README.en.md) | [简体中文](README.md)\n\n正文。\n',
    },
  },
  {
    files: {
      'packages/dsh-ui-plus/locale/ja.json': '{}\n',
    },
  },
]
