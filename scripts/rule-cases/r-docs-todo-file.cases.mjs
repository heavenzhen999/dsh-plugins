/**
 * 规则负例：`R-DOCS-TODO-FILE`。
 *
 * @module scripts/rule-cases/r-docs-todo-file
 */

export default [
  {
    files: {
      'docs/todo/20260101-rule-case-format.md':
        '# 待决策：规则用例\n\n> 状态：**待决策**（2026-01-02：规则用例）\n> 类型：清单 ｜ 落点：docs/规范维护.md\n',
    },
  },
  {
    files: {
      'docs/todo/20260101-rule-case-done.md':
        '# 已完成：规则用例\n\n> 状态：**已完成**（2026-01-02：规则用例）\n> 类型：议题 ｜ 落点：无（无需落点）\n\n## 1 前因\n\n## 2 现状\n\n## 3 需要考虑的点\n\n## 4 候选选项\n\n## 5 裁决\n',
    },
  },
  {
    files: {
      'docs/todo/20260101-rule-case-empty-reason.md':
        '# 待决策：规则用例\n\n> 状态：**待决策**（2026-01-02：规则用例）\n> 类型：议题 ｜ 落点：无（）\n\n## 1 前因\n\n## 2 现状\n\n## 3 需要考虑的点\n\n## 4 候选选项\n\n## 5 待确认的问题\n',
    },
  },
]
