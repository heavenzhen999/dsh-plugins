---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要
`EngineDeps.play` 收窄为 `{ volume }`；`dispatch` 删 sound 读取与 none 判定；`client-inject.spec.ts` 两行接线（控制者授权）。

## 证据明细
typecheck RC=0；test 13 文件 / 216 用例 RC=0。日志 `/tmp/kiro-v-2.2-*.log`。
