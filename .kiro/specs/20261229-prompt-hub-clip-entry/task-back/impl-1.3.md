---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-1.3.log
---

> 配置读取逻辑任务，不走 Feature Flag Protocol；按 TDD 先写测试并留下 RED 失败输出；未改 `tasks.md`；未创建提交。

## 变更摘要

- `packages/dsh-prompt-hub/src/client/components/settings/switches.ts`：新增 `readPromptHubConfig(scope): ConfigValues`，从 `scope.getSnapshot()` 读取 `promptButtonEnabled`、`clipButtonEnabled`、`clipAnchorDirection` 三项；scope 缺失、`getSnapshot()` 抛错、`status !== 'ready'`、`value` 缺失或非对象时整组回落 `CONFIG_DEFAULTS`，字段缺失或布尔类型不符时逐项回落 `CONFIG_DEFAULTS`，方向经 `isClipAnchorDirection` 守卫且非四向时回落 `CONFIG_DEFAULTS.clipAnchorDirection`。读取仅调用 `getSnapshot()`，不订阅、不写配置、不改快照值，返回新对象。
- 同一文件：`readButtonSwitches` 保留导出与 `PromptHubButtonSwitches` 类型，改为委托 `readPromptHubConfig(scope).promptButtonEnabled`，无第二份读取逻辑；`SettingsSnapshotRead` 类型保持；未迁移路径、未改导入、未动 `client/index.ts`。
- 新增 `packages/dsh-prompt-hub/tests/client/components/settings/switches.spec.ts`：覆盖 ready 读取、合法四向方向、scope 缺失、抛错、loading/unavailable、`value` 缺失或非对象、字段缺失、布尔类型不符、非法方向回落 down，以及只读断言（只调 `getSnapshot` 一次、不调用 subscribe/mutate/set/unset、快照值不变）与旧导出委托一致性。该模块此前无既有测试文件，故新建。

## 需求与设计核对

- Requirements：1.5（默认值与守卫取自 `CONFIG_DEFAULTS` / `isClipAnchorDirection`，未重写默认值或四向字面量集合）、4.5（非法方向回落 `down`）、5.2（读取面统一返回三项，方向值保留）、5.3（三项均被读取，供网页端使用）。
- Design：Boundary Commitments（配置读取面留在 client 既有模块、不改共享源码与组件导入边界）；`ConfigReader`（签名、前后置条件、不变量与旧导出委托注意）；Data Models（三项类型与默认值）；Testing Strategy（`switches.spec.ts` 的 ready/未 ready/抛错/缺值/非法枚举回落与枚举守卫）。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/components/settings/switches.spec.ts --maxWorkers=1` | `RC=1`，`Tests 24 failed | 2 passed (26)`；关键失败：`TypeError: readPromptHubConfig is not a function` |
| GREEN（单文件） | 同上 | `RC=0`，`Tests 26 passed (26)` |
| FINAL typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0`（无报错） |
| FINAL test | `pnpm -C packages/dsh-prompt-hub test` | `RC=0`，`Test Files 30 passed (30)`、`Tests 705 passed (705)` |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-1.3.log` | 含 RED 段与 FINAL typecheck/test 全文及各自退出码 |

## 备注

- `impl-1.3.log` 不提交；`tasks.md` 未改；未创建提交。
- 旧 `readButtonSwitches` 导出按约定暂留，由 2.5 接管组合根后移除；本任务未触碰剪藏模块与设置卡实现。
