---
'@heavenzhen999/dsh-cost-panel': minor
'@heavenzhen999/dsh-figma-mcp': minor
'@heavenzhen999/dsh-git-worktree': minor
'@heavenzhen999/dsh-open-design-mcp': minor
'@heavenzhen999/dsh-open-in-editor': minor
'@heavenzhen999/dsh-prompt-hub': minor
'@heavenzhen999/dsh-session-notification': minor
'@heavenzhen999/dsh-ui-plus': minor
---

兼容基线硬切到 DSH 0.3.0-rc.5（Node `^24.22.3 || >=26.13.1`、React 19.3.1），迁移客户端类型、槽位声明与宿主接口适配，移除已删除包引用与死槽位导出；同步修复 `pnpm smoke` 路径定位、React 19 用例与 `session-notification` 的 `uiSession.sessionStatus` 注入。
