---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 变更摘要

- `packages/dsh-cost-panel/package.json`（`version` 字段，`:3`）：`"0.11.0"` → `"0.12.0"`
- `packages/dsh-cost-panel/src/version.ts`（`PLUGIN_VERSION` 常量，`definePluginVersion(PLUGIN_NAME, …)` 第二参，`:13`）：`'0.11.0'` → `'0.12.0'`
- `packages/dsh-cost-panel/tests/version.spec.ts`（「版本字面量回归」用例 `expect(PLUGIN_VERSION.version).toBe(...)`，`:27`）：`'0.11.0'` → `'0.12.0'`（先改此断言跑出 RED，再改实现转 GREEN）
- `packages/dsh-cost-panel/README.md`（首行版本行 `> 当前版本：**vX.Y.Z**`，`:3`）：`v0.11.0` → `v0.12.0`
- `docs/limits/cost-panel.md`（首部版本行 `> 对应当前版本：**vX.Y.Z**`，`:3`）：`v0.11.0` → `v0.12.0`
- 沿革/白名单零改动：`docs/limits/cost-panel.md:62`（「账号登录类自 v0.11.0 起不再进说明行」沿革表述）与根 `README.md:134`（卡头举例 `费用面板（CostPanel）v0.11.0`）保持原值；`历史计划归档`、`tasks.md` 未触碰。
- `git diff --numstat` = 5 文件各 `1 1`，区段恰为 `@@ -3 +3 @@`（×3）、`@@ -13 +13 @@`、`@@ -27 +27 @@`；未建提交、未 `git add`。

## 证据明细

### 1. 改前 `rg -n "0\.11\.0" packages/dsh-cost-panel docs/limits/cost-panel.md README.md` 逐处分类

| 命中 | 分类 | 处置 |
| --- | --- | --- |
| `packages/dsh-cost-panel/package.json:3`（`"version"`） | lockstep 点位 | 改 → `0.12.0` |
| `packages/dsh-cost-panel/src/version.ts:13`（`PLUGIN_VERSION` 常量） | lockstep 点位 | 改 → `0.12.0` |
| `packages/dsh-cost-panel/tests/version.spec.ts:27`（版本字面量断言） | lockstep 点位 | 改 → `0.12.0`（RED 先行） |
| `packages/dsh-cost-panel/README.md:3`（`当前版本` 行） | lockstep 点位 | 改 → `v0.12.0` |
| `docs/limits/cost-panel.md:3`（`对应当前版本` 行） | lockstep 点位 | 改 → `v0.12.0` |
| `docs/limits/cost-panel.md:62`（「账号登录类自 v0.11.0 起不再进说明行」） | 沿革（白名单，不许改） | 不动，现仍为 `v0.11.0` |
| `README.md:134`（根 README 卡头举例 `费用面板（CostPanel）v0.11.0`） | 举例位（白名单，不许改） | 不动，现仍为 `v0.11.0` |

计划外文件命中：**零**（`packages/dsh-cost-panel` 命中恰为上述 4 个计划文件，无第五处）；`历史计划归档` 未扫描改动、未修改。

### 2. 改后 `rg -n "0\.12\.0"` —— 五点位逐处命中

```
docs/limits/cost-panel.md:3:> 对应当前版本：**v0.12.0**
packages/dsh-cost-panel/package.json:3:  "version": "0.12.0",
packages/dsh-cost-panel/README.md:3:> 当前版本：**v0.12.0**
packages/dsh-cost-panel/src/version.ts:13:export const PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.12.0')
packages/dsh-cost-panel/tests/version.spec.ts:27:    expect(PLUGIN_VERSION.version).toBe('0.12.0')
```

### 3. `packages/dsh-cost-panel` 内旧版本残留

`rg -n "0\.11\.0" packages/dsh-cost-panel` → 无输出（rc=1，零命中）。全仓 `0.11.0` 仅剩上表两处白名单（`docs/limits/cost-panel.md:62`、`README.md:134`）。

### 4. RED → GREEN

- RED（仅改断言 `tests/version.spec.ts:27`，实现仍是 `0.11.0`）：`pnpm -C packages/dsh-cost-panel test` **RC=1**，`FAIL tests/version.spec.ts > 插件元数据 · 版本 lockstep（V 系列） > 版本字面量回归（防误升/误降）`，`AssertionError: expected '0.11.0' to be '0.12.0'`；`Test Files 1 failed | 77 passed (78)`、`Tests 1 failed | 1924 passed (1925)`。日志见 `impl-4.3.log` 首段。
- GREEN（四点位改完）：`pnpm -C packages/dsh-cost-panel test` **RC=0**，`Test Files 78 passed (78)`、`Tests 1925 passed (1925)`。

### 5. 门禁复跑（RC 全部 0，全文落 `impl-4.3.log`）

| 命令 | RC | 关键输出 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `78 passed (78)` / `1925 passed (1925)` |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无 error（tsc `--noEmit` 通过） |
| `pnpm check:repo` | 0 | `check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `pnpm fmt:check` | 0 | `All matched files use the correct format.`（684 files） |
