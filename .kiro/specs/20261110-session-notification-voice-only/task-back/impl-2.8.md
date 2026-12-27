---
STATUS: DONE
TASK: 2.8
RC: 0
EVIDENCE: task-back/impl-2.8.md
---

## 变更摘要
`writeMuteRow` 走 `scope.mutate([set enabled=false, unset sound])`（缺通道回落 `set`），失败静默；`startLegacyMuteMigration` 仅对仍带 `sound:'none'` 的行执行并退订；读侧归一保留为写回落定前的窗口；播放注入原样只传音量。

## 证据明细
typecheck RC=0；test 13 文件 / 218 用例 RC=0（G7/G8/G9/G10）；oxfmt RC=0。日志 `/tmp/kiro-v-2.8-*.log`。
