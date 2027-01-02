---
STATUS: READY_FOR_REVIEW
TASK: 5
RC: 0
EVIDENCE: task-back/impl-5.log
---

## 变更摘要

1. 新增断言函数 `expectNoConfigWrite(scope, savedBefore)`（`integration-save.spec.tsx:374`）：写入调用次数与写入路径数都按**集合长度**断言为 0，失败信息自带实际条数与中文标签；已保存配置用 `toEqual` 结构化相等与快照比较，新增配置字段自动进入比较。全部复用既有 `ScopeHarness`（`writes` / `mutateCalls()` / `saved`）与 `makeScope()`，未新建 spy、未改客户端源码。
2. 两个既有「测试」分支（成功 `:553`–`:574`、失败 `:585`–`:594`）各在点击前取 `{ ...scope.saved }` 快照，结论到达（`await flush()`）后调用同一断言函数一次（`:574`、`:594`）。既有断言（按钮文案与禁用态、结果描述行与状态点、失败错误码与原因）一行未动，diff 全为新增行。
3. 负向复核：临时在 `settings-card.tsx` 的 `runTest` 内注入一次 `actions.edit` + `actions.save`（不入库，运行后已撤销），本用例两个分支当场变红并报「配置写入次数: expected 1 to be +0」；撤销后全绿、`git status` 只剩本 spec 声明的测试文件。

## 证据明细

- 命令日志（三次运行的原始输出、退出码、注入与撤销记录）：`task-back/impl-5.log`，131 行；`*.log` 属忽略规则，不入库。日志内 vitest 抬头的工作区绝对前缀已替换为 `<worktree>`。

| 阶段 | 命令 | 结果 |
| --- | --- | --- |
| 断言落地（未注入） | `pnpm -C packages/dsh-figma-mcp test` | RC=0，21 个文件 / 489 个用例全绿 |
| 临时注入一次写入 | 同上 | RC=1，2 个文件 / 3 个用例红：`AssertionError: 点「测试」期间的配置写入次数: expected 1 to be +0`（本用例两个分支各一条）+ 既有卡用例 `expected [ { field: 'enabled', value: false } ] to have a length of +0 but got 1` |
| 撤销注入后 | 同上 | RC=0，21 个文件 / 489 个用例全绿 |
| 类型面 | `pnpm -C packages/dsh-figma-mcp typecheck` | RC=0（`tsc --noEmit` 无输出） |

- 改动面：`git diff --stat` = `.../settings/integration-save.spec.tsx | 17 +`（1 file changed, 17 insertions(+)，0 删除）；`git status --short` 只此一项。
- 需求逐条对应：2.1 写入调用 0 次 → `writeCalls.size` 断言；2.2 测试前后逐字段相等 → `expect(scope.saved).toEqual(savedBefore)`；2.3 失败信息带写入次数 → 上表注入运行的两条 AssertionError；2.4 成功 / 失败两分支各一次 → `:574` / `:594`；2.5 既有断言不回退 → diff 全为新增行，客户端与服务端源码零改动。
- design.md 对应：Components and Interfaces「Figma 客户端测试 · 不写盘断言」四条（断言契约、断言形态、复用、不变量）、Testing Strategy 两行集成用例、Error Handling「断言失败消息含实际写入条数」、Risks「临时注入一次写入复核（不入库）」。
- 边界自查：未改 `tasks.md`、未创建提交、未动其它测试与 docs；只触碰 `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx` 与两份 `task-back/impl-5.*`。
