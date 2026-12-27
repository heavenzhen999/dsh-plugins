---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.md
---

## 变更摘要
值面新增收窄形状 `VoiceEventRow` / `VoiceConfig` / `VoiceConfigValues` / `VOICE_CONFIG_DEFAULTS`；旧音色符号保留为过渡导出（`@deprecated`，2.9 删除）。

## 证据明细
typecheck RC=0；test 13 文件 / 204 用例 RC=0。日志 `/tmp/kiro-v-1.1-tsc.log`、`/tmp/kiro-v-1.1-test.log`。
