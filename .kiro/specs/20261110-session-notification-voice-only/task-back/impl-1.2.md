---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要
`eventRow` 只剩 `enabled` 叶子并保持 volatile；默认值改取 `VOICE_CONFIG_DEFAULTS`；音色 union 与 `storedSoundChoices` 导入删除；`defaultConfig` 暂留过渡宽形状。

## 证据明细
typecheck RC=0；test 13 文件 / 204 用例 RC=0。日志 `/tmp/kiro-v-1.2-*.log`。
