---
STATUS: READY_FOR_REVIEW
TASK: T03
RC: 0
EVIDENCE: task-back/logs/impl-T03.log
---

## 变更摘要
- `src/shared/config.ts`：删 `Config` / `ConfigValues` / `CONFIG_DEFAULTS` 与 `Volatile` import；保留 `ENTRY_ID` / `PACKAGE_NAME` / `PLUGIN_SHORT` / `BRIDGE_*`，模块头改写为「标识与上游桥常量」。
- 删除 `src/behaviors/config.ts` 与 `tests/behaviors/config.spec.ts`。
- `src/shared/protocol.ts`：`BridgeStatusSnapshot` 收为 6 字段（`state` / `pluginVersion` / `fileCount` / `boundFile` / `entryPath` / `lastError`），删 `enabled`；`BridgeState.unmounted` 注释改「未挂载（未探测 / 启动失败）」；头注 7 → 6 字段。
- `src/routes/status.ts`：响应体 = `deps.mountStatus()`（`const body: BridgeStatusSnapshot`），删 `deps.readConfig()` 与 `{ ...snapshot, enabled }`。
- `cordis.patch.yml`：删 `config:` 子树，插入行只留 `id` / `name`；头部注释同步去掉 schema/lockstep 口径。
- `tests/shared/protocol.spec.ts`：快照断言改 6 字段且键序无 `enabled`；类型负例改「`enabled` 多余键编译失败」（与 `mounted` 分列两条，一个对象只报一条多余键诊断）；新增「配置值面退场」用例（`CONFIG_DEFAULTS` 不再导出、四个标识/桥常量仍在）。
- 读数：`grep -n 'enabled' src/shared/protocol.ts` = **0 命中**（字段 0，注释也已按新语义改写）；`grep -c 'config:' cordis.patch.yml` = **0**。
- 本票用例：`vitest run tests/shared --maxWorkers=1` → `Test Files 1 passed` / `Tests 13 passed`，RC=0。

## 证据明细
- RED（`task-back/logs/impl-T03-red.log`）：先改测试后跑 = `Tests 1 failed | 11 passed`，失败点 `tests/shared/protocol.spec.ts:143` `expect(mod.CONFIG_DEFAULTS).toBeUndefined()` —— 实际仍导出 `{ enabled: false }`。
  说明：`enabled` 退场是类型面事实，vitest 不做类型检查，故 RED 以「值面仍导出」的运行期断言呈现；字段数的类型面由 GREEN 后 tsc 在本票边界 0 错误 + 两条 `@ts-expect-error` 生效共同确认。
- GREEN：`vitest run tests/shared --maxWorkers=1` RC=0（13 passed），RC 与两条 grep 读数全文落在 `impl-T03.log`。
- typecheck（`task-back/logs/impl-T03-typecheck.log`，RC=2，属票面预期中间态）：错误全在承接票文件——`src/index.ts`（4 号票：`behaviors/config.ts` 与 `Config` 旧引用）、`src/behaviors/mount.ts`（4）、`src/client/**` 与 `tests/client/**`（5/6）、`tests/tools/**`、`tests/routes/index.spec.ts`、`tests/behaviors/mount.spec.ts`、`tests/bundle-entry-id.spec.ts`（7）。本票边界文件（`src/shared/config.ts`、`src/shared/protocol.ts`、`src/routes/status.ts`、`tests/shared/protocol.spec.ts`）0 错误。
- 未触碰：`src/index.ts`、`mount.ts`、`routes/test.ts`、`routes/shared/route-face.ts`、`src/client/**`、`tests/client/**`、`tests/routes/**`、`tests/tools/**`、`packages/dsh-plugin-shared/**`、`docs/**`、版本号、`tasks.md`；未创建提交。
