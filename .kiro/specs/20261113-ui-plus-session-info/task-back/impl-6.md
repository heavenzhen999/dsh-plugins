---
STATUS: READY_FOR_REVIEW
TASK: 6
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/verify-full.md
---

## 变更摘要

本票零代码改动，只产证据：

- 先 `rm -rf packages/dsh-ui-plus/lib`，再按票面六条命令顺序跑全套门禁，六项 RC 全为 0。
- 增量构建残留取证：清 `lib` 后重建，`grep -rn -i 'session-id-badge\|showSessionIdBadge' packages/dsh-ui-plus/lib` 零命中；`lib/types/client/badge/` 仅 `contracts` / `model-badge` / `provider-display` 三个 `.d.ts`。
- 证据新鲜：六项跑完 `git status --porcelain -uall` 为 0 行，证据出自最终状态，无需改码重跑。
- 门禁无红，未触碰任何源码、文档或其它包。

## 证据明细

- RC：6/6 = 0（test 13 文件 / 191 例、typecheck、build、lint、fmt:check、check-repo）
- 失败条数：0
- gate.log：`.kiro/specs/20261113-ui-plus-session-info/task-back/gate.log`
