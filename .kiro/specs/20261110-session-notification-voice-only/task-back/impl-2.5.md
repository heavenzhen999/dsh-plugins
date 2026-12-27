---
STATUS: DONE
TASK: 2.5
RC: 0
EVIDENCE: task-back/impl-2.5.md
---

## 变更摘要
设置卡试听改调 `previewKindSound(kind, { volume })`，删除对 `previewResolvedSound` 的引用。

## 证据明细
typecheck RC=0；test 13 文件 / 216 用例 RC=0。日志 `/tmp/kiro-v-2.5-*.log`。
