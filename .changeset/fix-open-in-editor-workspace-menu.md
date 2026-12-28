---
'@heavenzhen999/dsh-open-in-editor': patch
---

修复工作区菜单打开行未注册：在 `contextMenus` 服务晚于本插件就绪时等待其出现后再挂载菜单贡献与图标槽。
