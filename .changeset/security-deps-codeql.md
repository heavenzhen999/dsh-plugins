---
'@heavenzhen999/dsh-cost-panel': patch
'@heavenzhen999/dsh-figma-mcp': patch
'@heavenzhen999/dsh-git-worktree': patch
'@heavenzhen999/dsh-open-design-mcp': patch
'@heavenzhen999/dsh-open-in-editor': patch
'@heavenzhen999/dsh-prompt-hub': patch
'@heavenzhen999/dsh-session-notification': patch
'@heavenzhen999/dsh-ui-plus': patch
---

修复依赖漏洞与 CodeQL 告警：升级 vitest 并通过 overrides 固定已修补版本，将回溯正则改为线性扫描，预览服务仅返回通用错误信息。
