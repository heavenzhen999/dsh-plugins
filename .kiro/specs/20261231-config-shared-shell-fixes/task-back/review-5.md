---
VERDICT: APPROVED
TASK: 5
RC: 0
EVIDENCE: task-back/review-5.log
---

## 审查发现

### 机械核对（独立复跑，未采信实现者报告）

- `pnpm -C packages/dsh-figma-mcp test -- --maxWorkers=1`：RC=0，21 文件 / 489 用例全绿。
- `pnpm -C packages/dsh-figma-mcp typecheck`：RC=0（`tsc --noEmit` 无输出）。
- `oxlint --config .oxlintrc.json --deny-warnings` 与 `oxfmt --check` 在改动文件上 RC=0。
- 改动面：`git diff --stat` = 1 file changed, 17 insertions(+), 0 deletions(-)；`git status --porcelain` 只有该测试文件与 `task-back/impl-5.md`。客户端源码零改动（`settings-card.tsx` 的 `runTest` 仍只调 `api.runProbe` + `refreshBridgeStatus`）。
- 新增行占位标记 / 密钥扫描：CLEAN。边界：落在 `_Boundary: Figma 客户端测试` 内。

### 三条断言逐条核实（真断言，非空转）

1. 写入调用 0 次：`writeCalls` 把 `mutateCalls()` 展开成下标集合，`size === 0` 等价于调用计数为 0。计数源 `makeScope` 的 `mutate`（`:160`–`:162`）同步自增；既有用例 `:464`–`:465` 已证真实保存路径上该计数会到 1，故本断言对「测试动作里加写」会真的变红。
2. 写入路径集合为空：`scope.writes.flatMap(ops => ops.map(op => op.path.join('.')))` 的集合长度为 0；任何一次写入都会 push 一条 `WriteCall`，路径集合随之非空，断言成立。
3. 已保存配置逐字段相等：`expect(scope.saved).toEqual(savedBefore)`，快照 `{ ...scope.saved }`；`mutate` 是 `saved` 的唯一写入点，`toEqual` 对新增键同样敏感。
4. 时机：两分支都在 `renderPage` 之后、点击之前取快照（`:556`、`:588`），都在结论到达 + `flush()` 之后调用同一断言函数（`:574`、`:594`）。`mutate` 的 `calls` / `writes` 在调用时同步记录，不依赖 promise 落定，不存在「断言先于写入」的窗口。

### 需求对应

2.1 → `:377`；2.2 → `:380`；2.3 → 注入运行的两条 `AssertionError: 点「测试」期间的配置写入次数: expected 1 to be +0`；2.4 → `:574` / `:594` 两个既有分支各一次；2.5 → diff 全为新增行，既有按钮文案/禁用态、描述行与状态点、失败错误码与原因断言零删改。

### 负向有效性证据

`task-back/impl-5.log:63`–`67` 记录：临时注入一次 `actions.edit` + `actions.save` 后 RC=1、3 例变红（本用例两分支各一条，另加既有卡用例「`expected [ { field: 'enabled', value: false } ] to have a length of +0 but got 1`」），报数形态与 helper 的自定义标签唯一对应；撤销注入后 RC=0、489 用例全绿。

### 非阻塞项（不影响放行）

1. **Suggestion**：`impl-5.log` 的注入运行只有 4 行手写摘要，没有原始 vitest 输出与注入 diff（首末两次运行都是原始输出）。注入已撤销、无法复算，建议下次把注入 diff 与失败原文一并落盘，避免「摘要自证」。
2. **Suggestion**：helper JSDoc「快照取结构化相等，新增配置字段自动进入比较」对当前 `saved` 只含 `enabled` 的 harness 不成立——新增字段的写入由写入计数/路径两条断言兜住，比较本身不会自动覆盖新字段。表述可写实为「写入计数断言覆盖任意字段的写入」。
3. **FYI**：需求 2.2 字面为「用例结束时断言」，实现按 design 的「结论到达后断言」放在既有断言之前；其后仅剩纯 DOM 断言，无写入可能，行为无差。
