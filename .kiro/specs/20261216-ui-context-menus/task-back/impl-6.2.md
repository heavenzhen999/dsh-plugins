---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.log
---

## 变更摘要
- 三份 `docs/limits/*.md` 就地改写：删除菜单 DOM 注入、aria/文案反查、伪槽探针、menu-cell 类名借用、同址注入等旧条目，改写为 `ctx.contextMenus` 注册式贡献、失败经宿主 `notify`/`failureLabel` 提示、holder 仅持 Modal 等迁移后事实，三节结构完整、版本 blockquote 保持 `v0.16.0`（6.3 承接）。
- `docs/limits/open-in-editor.md` 新增上下文菜单服务、工作区贡献（id/order 400/动作与失败反馈）、`contextMenu.icon` 图标槽契约；修正探测缓存与开关注册口径。
- `docs/limits/git-worktree.md` 改写工作区贡献、会话头分叉贡献（id/order 600/异步查找/通知）、`activate` 触发面与 holder 条目；保留 hero 行尾挂载等未变事实。
- `docs/limits/plugin-shared.md` 槽名列更新为含 `CONTEXT_MENU_ICON_SLOT` 的九条官方槽，删除 menu-cell 借用条目；共享包 README 已于 5.1 对齐，本次无旧菜单口径。
- 同步 `packages/dsh-open-in-editor/README.md`、`packages/dsh-git-worktree/README.md` 与根 `README.md` 包表菜单接入描述；配置开关名称、默认值与产品文案未改。
- 未改源码、测试、版本号、共享导出与 `tasks.md`；未创建提交。

## 证据明细
- RC=0，失败条数=0（`check-repo docs limits`、`check-repo` 全段、`oxfmt --check` 6 files；旧口径检索 0 命中）
- 日志：`task-back/impl-6.2.log`
- model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
