/**
 * 规则负例：`R-DOCS-BILINGUAL`。
 *
 * @module scripts/rule-cases/r-docs-bilingual
 */

const BASE = `# dsh-rule-case

[简体中文](README.md) | [English](README.en.md)

正文。

## 功能

- 项一
`

export default [
  {
    files: {
      'packages/dsh-rule-case/README.zz.md': BASE,
    },
  },
  {
    files: {
      'packages/dsh-rule-case/README.md': BASE,
      'packages/dsh-rule-case/README.zz.md': BASE.replace('# dsh-rule-case', '# 另一个标题'),
    },
  },
  {
    files: {
      'packages/dsh-rule-case/README.md': BASE,
      'packages/dsh-rule-case/README.zz.md': `${BASE}\n多出的一段。\n`,
    },
  },
  {
    files: {
      'packages/dsh-rule-case/README.md': BASE,
      'packages/dsh-rule-case/README.zz.md': BASE.replace('## 功能\n\n- 项一\n', ''),
    },
  },
  {
    files: {
      'packages/dsh-rule-case/README.md': BASE,
      'packages/dsh-rule-case/README.zz.md': BASE.replace('## 功能', '### 功能'),
    },
  },
]
