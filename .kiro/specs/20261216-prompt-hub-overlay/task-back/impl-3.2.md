---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 装配类型收口到 `client/index.ts`：导出 `PanelTriggerRef` / `PanelSession` / 新版 `ClientShares`（`api`、`t`、`sessionOf`、`closeAllSessions`、`refresh`）；删除 `panels/register.ts` 的 `PromptHubSessionBinding` 结构镜像与 launcher 里的 `PanelTriggerRef` 重定义。
- 按 `R-1-CM-DOC-4` 把两处导出符号上方的 `//` 说明改写为单句 TSDoc（一句写清它是什么、不复述符号名）。
- `createClientShares` 改由共享库 `createPanelLibrary()` + `createSessionPanelState()` 装配：`sessionOf(sessionId)` 惰性缓存会话绑定（独立 `open/filter/form`、触发引用、绑定该会话的 save/delete），`refresh()` 只写一份共享库，`closeAllSessions()` 只收起已创建会话。
- 保存/删除只清本会话 `form`；删除 `not-found` 也回可读错误键并收起表单，失败不伪造成功；刷新失败仍写「读取失败」降级快照（所有会话同一份，条目不退成普通空态）。
- 双槽同门控：`attachGatedSlot` 增加 `onDisabled`；`apply` 用同一 `ctx.effect` 挂摘按钮槽与浮层槽，关闭时先卸载两个条目再 `closeAllSessions()`，重开只挂回条目、浮层保持收起。
- `register.ts` 新增 `registerPromptHubSlots`（一次挂两组、后挂先摘）作为门控持有的单一 disposer；`PromptHubRegistrationShares.sessionOf` 直接用 `PanelSession`。
- 装配测试扩到 28 例：两槽同时注册/释放、关开不自动弹出、同 id 同实例与两会话隔离、共享库同一份（一次请求）、按钮与浮层注入同一状态/触发引用、保存成功广播到另一会话、保存/删除错误路径；原「草稿读面」两条改由浮层槽驱动。
- 备注：`registerPromptHubSlots` 是 design 三函数之外的第 4 个导出（为在同一门控下满足 `R-1-CL-SLOT-5` 而设），按评审结论列为非阻塞建议，留待后续 design/实现单点化，本轮不展开。
- 未改 `tasks.md`、未创建提交。

## 证据明细

- 起点（3.2 接手态）：typecheck RC=2（5 错，全在 `src/client/index.ts`）、全包 test RC=1（`2 failed | 621 passed`）；`task-back/impl-3.2.baseline.log`。
- RED（新增/改写用例先跑，实现前）：test RC=1（`16 failed | 618 passed`）；`task-back/impl-3.2.red.log`。
- GREEN：typecheck RC=0；test RC=0（`634 passed`）；`task-back/impl-3.2.log`。
- 门禁（整改后复跑）：oxfmt --check RC=0、oxlint RC=0、全量 `check-repo`（25 段，不带段名）RC=0、typecheck RC=0、test RC=0（`634 passed`）；`task-back/impl-3.2.gate.log`。

model: deepseek-v4.1-flash
reasoning_effort: high
