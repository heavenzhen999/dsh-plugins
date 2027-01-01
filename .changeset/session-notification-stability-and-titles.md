---
'@heavenzhen999/dsh-session-notification': patch
---

修复提醒时序与通知标题：等待后台任务或子 Agent 解除后经过稳定期再判完成，后台任务超时按 jobId 处理，通知展示会话标题并在无标题时回落；修复点击通知无法回到对应会话的问题。
