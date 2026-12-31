---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要
- `docs/limits/figma-mcp.md` 的 `## 共存与冲突结论`（:126 起）末尾新增 1 条 C4（新 :132）。
- `docs/limits/open-design-mcp.md` 同一节（:39 起）末尾新增 1 条 C4（新 :45）。
- 两处句式一致：`官方 Connectors 页只列出 profile 中模块为 `@deepseek-ai/dsh-mcp-manager/server` 的配置行，不列运行时 `mcpManager.register()` 注册的服务器，也不提供工具白名单过滤`，仅承接服务名不同。
- 纯插入（+2 / -0），未改既有行；`open-design-mcp.md:20` 版本归属表述原样，`都由该基线提供` 仍为 1 处。
- 未新增跨包链接，未写 `plugins.bundle.settings`，未动 tasks.md 与 spec 文档，未提交。

## 证据明细
RED（改前实测）：
- `docs/limits/figma-mcp.md`：`dsh-mcp-manager/server`=0，`mcpManager.register`=0，`plugins.bundle.settings`=0
- `docs/limits/open-design-mcp.md`：`dsh-mcp-manager/server`=0，`mcpManager.register`=2（既有），`plugins.bundle.settings`=0
- `open-design-mcp.md` `都由该基线提供`=1（与 design U4 判据「改前实测 1」一致）

GREEN（改后实测）：
- `docs/limits/figma-mcp.md`：`dsh-mcp-manager/server`=1，`mcpManager.register`=1，`plugins.bundle.settings`=0
- `docs/limits/open-design-mcp.md`：`dsh-mcp-manager/server`=1，`mcpManager.register`=3，`plugins.bundle.settings`=0
- `od_baseline`=1（未变）
- `git diff -U0`：hunk `@@ -131,0 +132 @@`、`@@ -44,0 +45 @@`；两文件均无删除行（`^-` 计数 0）
- 句式一致性核对：两行把服务名归一为同一占位后 `diff` 为空（SAME_TEMPLATE）

改动位置行号：`docs/limits/figma-mcp.md:132`、`docs/limits/open-design-mcp.md:45`。
