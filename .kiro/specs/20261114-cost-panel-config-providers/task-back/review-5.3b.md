---
VERDICT: APPROVED
TASK: 5.3
RC: 0
EVIDENCE: task-back/review-5.3.md（上一轮驳回）+ 本文件
---

## 结论摘要

- 上一轮 F1 / F2 / F3 三条均已落实：
  - F1 只读断言扩到四类（`input` / `textarea` / `[contenteditable]` / `[role=textbox]`），控制器独立复验：往弹层根 div 内插 `<div contentEditable>` → **恰好 N1 与 F1 两例转红**（`2 failed | 11 passed`），还原后 13 例全绿。
  - F2 文案断言改为逐字等于 `t(KEY)` 渲染值（sentinel 前缀法），实现者变异「改回中文字面量『关闭』」→ 1 红（回执 RED 段）。
  - F3 死键 `instanceCredentialHint` / `instanceCredentialSave` 保留不删，并在 `i18n/index.ts` 就地写明「5.3 裁决后无消费面、键集守卫仍要求双侧齐备」。
- 控制器实测六条门禁：TC / TEST（1239）/ BUILD / LINT / FMT / REPO 全 RC=0。
- 越界检查：`package.json` 未加依赖；`relay` 面未动；改动限于 `src/client/components/settings/**`、`i18n/index.ts`（+2 键与注释）、对应测试、`docs/limits/cost-panel.md` 一条。
- 未做项（实现者已挂账，非本轮要求）：Suggestion-4/-5/-6。

## 证据明细

- 变异复验：`git status` 只余本票 4 项产出；变异文件已 `cp` 还原，还原后单文件 13 例全绿、`git diff` 与变异前逐字节一致。
- 首次两次变异尝试因 JSX 插入位置造成 PARSE_ERROR（非断言判别力问题），第三次改为插在 `.head` 之前通过类型检查并真正进入 DOM，证明 N1 的断言是查 DOM 而非查源码文本。
