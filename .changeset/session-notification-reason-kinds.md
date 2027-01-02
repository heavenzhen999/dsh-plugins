---
'@heavenzhen999/dsh-session-notification': minor
---

提醒判定接入 `turn/end` 的 `reason.kind`：区分成功、出错、中止与阻塞，按结束原因决定完成类提醒、清理挂起请求，并将原因沿既有宿主通知帧下发到客户端，用于选择系统通知文案；不接入 TTS。
