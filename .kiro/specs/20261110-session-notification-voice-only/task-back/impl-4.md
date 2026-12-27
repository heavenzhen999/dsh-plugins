---
STATUS: DONE
TASK: 4
RC: 0
EVIDENCE: task-back/impl-4.md
---

## 变更摘要
`docs/limits/session-notification.md` 与包 README 改写为单链语音（每事件开关 + 上传 mp3 覆盖 + 语音不可用即无声）；版本 0.5.2 → 0.6.0 全点位同步；`voice-cache.ts` / `custom-audio.ts` / `notifications-section.tsx` 的过期「降级内置音」注释改净。

## 证据明细
typecheck RC=0；test 13 文件 / 213 用例 RC=0；oxfmt RC=0；残留 `0.5.2` 仅三处历史沿革。日志 `/tmp/kiro-v-4-*.log`。
