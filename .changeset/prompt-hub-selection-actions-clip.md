---
'@heavenzhen999/dsh-prompt-hub': minor
---

调整网页端剪藏入口：不再绘制独立浮标，也不自持选区标记，改为将「存为提示词」动作注册到宿主引用选区胶囊的 `conversation.chat.selection-actions` 槽；删除四向锚点配置 `clipAnchorDirection`，保留桌面端右键剪藏入口与双端互斥边界，并同步配置、文案、测试与限制说明。
