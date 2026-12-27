---
STATUS: DONE
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.md
---

## 变更摘要
`SoundConfig` 收窄为 `{ volume }`；新增 `previewKindSound` 复用实播单链；删 `previewSound`；保留 `previewResolvedSound` 宽参过渡别名。

## 证据明细
typecheck RC=0；test 13 文件 / 215 用例 RC=0。日志 `/tmp/kiro-v-2.4-*.log`。
