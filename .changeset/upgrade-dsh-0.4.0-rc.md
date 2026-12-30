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

兼容基线硬切到 DSH 0.4.0-rc 线（`>=0.4.0-rc.1 <0.5.0`；构建依赖 cordis 4.3.0 / schemastery 3.21.0 / cordis-plugin-loader 1.3.0），迁移 `dsh-llm/types` 类型声明、工作区环境主目录与会话计数、`remote:commands` / `uiSession:sessionStatus` 关联服务键；Node `^24.22.3 || >=26.13.1` 与 React 19.3.1 不变。
