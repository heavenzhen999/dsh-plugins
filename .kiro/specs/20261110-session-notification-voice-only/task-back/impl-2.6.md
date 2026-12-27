---
STATUS: DONE
TASK: 2.6
RC: 0
EVIDENCE: task-back/impl-2.6.md
---

## 变更摘要
设置卡删除音色下拉与 `SOUND_CHOICES` / `soundOptions` / `soundOf` / `commitPath([kind,'sound'])`；上传改用 `isMp3Audio`，`accept=".mp3,audio/mpeg"`。

## 证据明细
typecheck RC=0；test 13 文件 / 214 用例 RC=0；`oxfmt --check` 通过。日志 `/tmp/kiro-v-2.6-*.log`。
