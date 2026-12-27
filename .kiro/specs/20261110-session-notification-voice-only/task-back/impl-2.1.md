---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要
`isSupportedAudio` → `isMp3Audio`（六别名 ∪ `.mp3` 后缀 + 2 MB 上限）；`getCustomAudio` 对非 mp3 记录 best-effort 删除后返 null；保留过渡别名。

## 证据明细
typecheck RC=0；test 13 文件 / 213 用例 RC=0。日志 `/tmp/kiro-v-2.1-*.log`。
