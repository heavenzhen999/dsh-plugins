---
STATUS: DONE
TASK: 2.9
RC: 0
EVIDENCE: task-back/impl-2.9.md
---

## 变更摘要
删除全部过渡符号与并行名：值面只剩 `EventRow{enabled}` / `Config` / `ConfigValues` / `CONFIG_DEFAULTS`；`defaultConfig` 收窄；`previewResolvedSound` / `isSupportedAudio` 别名删除；`Stored*` 两型删除；i18n 注释改 mp3 口径。

## 证据明细
typecheck RC=0；test 13 文件 / 211 用例 RC=0；oxfmt RC=0；十条旧符号全仓零残留。日志 `/tmp/kiro-v-2.9-*.log`、`/tmp/t29-rg.log`。
