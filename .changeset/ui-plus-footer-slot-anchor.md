---
'@heavenzhen999/dsh-ui-plus': patch
---

修复脚部动作槽的排布定位：改用宿主槽锚点 `[data-slot='sidebar.footer.action']` 选择容器，不再依赖 `.footArea` 与 `.footerActions` 私有类名；宿主未渲染该锚点时规则静默不生效，折叠态仍被排除，同步样式回归测试。
