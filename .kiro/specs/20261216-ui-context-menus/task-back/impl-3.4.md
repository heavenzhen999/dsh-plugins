---
STATUS: DONE
TASK: 3.4
RC: 0
EVIDENCE: task-back/impl-3.4.log
---

## 变更摘要

- `tests/client/client-index.spec.ts`：假 `contextMenus` 改为严格重复 id 校验；新增开关连续切换/无关设置变化重挂不抛重复 id 且活动贡献与双开关一致的用例；新增全量 effect 卸载回收贡献与图标槽注入、重复清理不抛、后续设置不再重挂的用例。
- 新增带 `// degrade: open-in-editor-context-menus` 标记的降级用例：服务缺失时 `apply` 不抛、不注册菜单贡献与图标槽、不注入 DOM，设置卡与自建菜单槽/服务出口照常；文件切到 jsdom 环境用于 DOM 注入断言。
- `tests/client/components/menu/workspace-menu-contribution.spec.ts`：补打开成功后下次解析默认态切换（旧默认项恢复普通图标）用例；既有 22 条已覆盖可见行顺序与默认态、复制目录、打开/复制成功与失败反馈、探测失败仅剩复制行、locale 重解析、取消信号、在飞重复执行保护与注销幂等。
- 未改源码（RED 敏感性验证临时变异后已恢复，源码 diff 为空）；未改 tasks.md、未创建提交。

## 证据明细

- 类型检查：RC=0，失败 0 条。
- 全量测试：RC=0，失败 0 条（34 文件 / 591 条通过）。
- check-repo slots / shared：RC=0，失败 0 条。
- 改动文件 oxfmt --check / oxlint --deny-warnings：RC=0，失败 0 条。
- RED 敏感性验证（临时移除重挂前旧贡献注销）：RC=1，失败 3 条，恢复后 RC=0。
- 完整命令与输出见 `task-back/impl-3.4.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
