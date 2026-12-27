# 实现 · 4.1 工具注册跟随启用开关

## 结论

`enabled` 成为工具面上唯一开关：注册/注销并入既有 `sync()` 驱动（与桥重挂、技能注册同一驱动），翻转后注册数在 0 与 5 之间切换；关断态既不注册工具也不创建桥客户端，且不接线 `tools/pre-execute`。

## 改动

| 文件 | 位置 | 改动 |
|---|---|---|
| `src/index.ts` | 1–15 | 头注释装配顺序 4：`registerFigmaTools` 6 → 5 个，并注明注册/注销跟随 `enabled` |
| `src/index.ts` | 167–189 | 删除 `apply` 顶层无条件 `registerFigmaTools(...)`，改为 `let toolDisposer` + `syncTools()`：真→注册 5 个、假→调 disposer 注销并置 `undefined` |
| `src/index.ts` | 199–203 | `sync()` 内先 `syncTools()` 再 `mount.remount(readValues())`；该 `sync` 既在 effect 首次执行，也在 `loader/volatile-update` 上执行 |
| `src/index.ts` | 211–212 | effect disposer：`toolDisposer?.()` 后置 `undefined`（关断态无 disposer，且不留悬垂引用） |
| `tests/behaviors/index.spec.ts` | 17 | 引入 `FACADE_TOOL_NAMES`（注册数真源） |
| `tests/behaviors/index.spec.ts` | 149–150 | harness 扩 `liveTools()`：返回宿主工具面存活工具名（注册数的可观察面） |
| `tests/behaviors/index.spec.ts` | 303–309 | 既有「未启用时不注册 provider」用例：`definitions` 5 → 0（provider 侧断言不动） |
| `tests/behaviors/index.spec.ts` | 328–401 | 新增 `工具注册跟随启用开关（EnableLifecycle）` 块，5 条用例 |

## 保持既有

- `registerFigmaTools` 本体零改动：命名冲突预检、批量注册、审批接线、全或无回滚，disposer 逆序且幂等。
- 工具定义、参数、kind、工具名集合未触碰。
- 3.x 断言未改；仅 `未启用` 用例里与 4.1 直接对立的那条工具数断言随需求改为 0。

## RED → GREEN

- RED（`task-back/red-4.1.log`，RC=1）：`Tests 5 failed | 15 passed (20)`
  - `expected [ Array(5) ] to have a length of +0 but got 5`（关断态仍注册 5 个）
  - `expected [ 'figma_delete', 'figma_edit', …(3) ] to have a length of +0 but got 5`（真→假翻转未注销）
  - `expected [] to have a length of 10 but got +0`（反复翻转无注销）
- GREEN（`task-back/impl-4.1.log`）：`Tests 20 passed (20)`；全包 `Test Files 18 passed (18) / Tests 447 passed (447)`。

## 翻转后的注册数

| 状态 | 宿主工具面存活数 | 桥客户端 | 审批钩子 |
|---|---|---|---|
| 初始 `enabled=true` | 5 | 1（判活一次） | 1 条 |
| 真 → 假 | 0 | 旧客户端释放 | 随 disposer 解绑 |
| 假 → 真 | 5 | 新建 | 重新接线 |
| `[false,true,false,true]` 反复翻转 | 5（无叠加） | 按次重建 | 无残留 |

## 验证

| 门禁 | 命令 | 结果 |
|---|---|---|
| 单包测试 | `pnpm -C packages/dsh-figma-mcp test` | RC=0，447 passed |
| 类型检查 | `pnpm -C packages/dsh-figma-mcp typecheck` | RC=0 |
| Lint | `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-figma-mcp/src/index.ts packages/dsh-figma-mcp/tests/behaviors/index.spec.ts` | RC=0，0 warnings / 0 errors |
