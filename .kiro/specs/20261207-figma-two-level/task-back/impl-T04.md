---
STATUS: READY_FOR_REVIEW
TASK: T04
RC: 0
EVIDENCE: task-back/logs/impl-T04.log
---

## 变更摘要

1. `FILES_CHANGED`（6 项）：`src/behaviors/mount.ts`（重写）、`src/behaviors/probe.ts`（删）、`src/index.ts`（无 config 装配）、`src/routes/shared/route-face.ts`（依赖面去 `readConfig`）、`src/tools/shared/tool-runtime.ts`（整改：`statusResult` 改纯读）、`tests/behaviors/mount.spec.ts`（28 例）、`tests/behaviors/probe.spec.ts`（删）。
2. `statusResult` 改成什么：只 `JSON.stringify(deps.status())` 直出挂载快照（不再 `deps.call('ping')`、不再 `deps.listFiles()`、不再拼提示行）；连同删掉 `stateOnPingFailure` 与 `BridgeState` 的 import，`src/tools/**` 内 `ensureMounted` 0 命中。
3. `figma_status` 零 spawn 自验：临时 spec（跑完即删、未落仓库）用「`createClient` 只计数并抛错」的 mount + 计数的 `ToolRegistryDeps` 调 `runOnce(deps,'figma_status',{})`，断言 `spawns=0`、桥依赖调用 `=0`、`state='unmounted'`、快照键序 6 字段；结果 **GREEN 通过**（换回 HEAD 版 `tool-runtime.ts` 同脚本为 RED：`expected 2 to be 0`）。
4. `mount.ts`：`remount`/`fingerprintOf`/`enabled` 门全删 → `ensureMounted`（在飞 promise 合并，只 spawn 一次）+ `probe`（复用常驻客户端，`ping`+`list_files`，15s 预算）+ `call` 先挂载 + `status` 只读 + `dispose` 释放复位；另加代际保护（`dispose` 期间的在飞挂载不回写、不留孤儿客户端）。
5. `stateOf`：`client === null` 时 `!mountAttempted → unmounted` / `entryPath === null → dependency-missing` / 其余 `unmounted`；`client !== null` 时按 `lastPing`/`pluginConnected` 分 `unmounted` / `plugin-disconnected` / `ready`。
6. `src/index.ts`：`apply(ctx)` 无 config；删 `ConfigSchema` import / `Config` 再导出 / `readValues` / 两处 enabled 门 / `loader/volatile-update` 监听；恒注册 5 工具与技能；卸载 `mount.dispose()`；路由 `probe: () => mount.probe()`。
7. `src/index.ts` 注释已核：`:6` 现为「首次需要桥的工具调用或测试连接才起桥；`figma_status` 只读状态面，不触发挂载」，全文 `enabled`/`config` 仅剩 `:11`「启用边界只有宿主行开关…不接收 config」与 `:102`「不接收 config」，无旧口径残留。
8. grep 读数：`values.enabled|config.enabled` = 1 命中（`src/shared/config.ts:7` 沿革说明注释，代码行 0）；`readConfig`(routes) = 0；`probeBridgeConnection` = 0；`src/tools` 内 `ensureMounted` = 0。
9. 用例：`tests/behaviors` 5 文件 97 例 RC=0（mount 28 例）。

## 证据明细

**RED（mount，实现前）** `vitest run tests/behaviors/mount.spec.ts --maxWorkers=1` → RC=1，`23 failed | 4 passed (27)`；主因 `TypeError: mount.ensureMounted is not a function`×7、`mount.probe`×8。全文 `task-back/logs/impl-T04.red.log`。

**GREEN（mount，实现后）** → RC=0，`27 passed`；补代际保护用例后 28 例仍 RC=0。

**整改项 RED→GREEN（figma_status 只读）**：把 `src/tools/shared/tool-runtime.ts` 临时换回 HEAD 版本跑同一临时脚本 → RC=1，`AssertionError: expected 2 to be 0`（旧实现经 `deps.call('ping')` + `deps.listFiles()` 触发两次桥调用并 spawn）；改后同脚本 RC=0。临时 spec 已删（`tests/behaviors/` 只剩 5 个既有文件），未新增仓库测试文件。

**复跑（父控制器指定命令）** `pnpm -C packages/dsh-figma-mcp exec vitest run tests/behaviors --maxWorkers=1` → `RC=0`，`Test Files 5 passed (5)` / `Tests 97 passed (97)`。

**新增断言清单（`tests/behaviors/mount.spec.ts`，28 例）**

- 懒挂载：未挂载 `status()` = `unmounted` 且零 spawn（连读两次仍零 spawn）；首个 `call` 只 spawn 一次，挂载序 `ping → list_files` 前置于本次调用；`listFiles()` 同走懒挂载。
- 并发合并：两个并发 `call` / 两个并发 `ensureMounted` 各只 spawn 一次；挂载后 `ensureMounted` 不再 spawn。
- 四态：入口缺失 → `dependency-missing`（`lastError` = 入口缺失句、零 spawn）；插件未连接 → `plugin-disconnected`；`ping` 落 `bridge-down` → `unmounted`；正常 → `ready`；快照键序恰 6 字段。
- probe：`created` 恒 1、调用序 `ping,list_files,ping,list_files`、常驻实例不被释放；回报并刷新文件面；键序 = `ProbeOutcome`；入口缺失 → `dependency-missing` 零 spawn；`plugin-not-connected` / `bridge-down` 透传 / `list_files` 不可解析保留 ping 结论 / 超时 → `bridge-down` + 「超时」；`PROBE_TIMEOUT_MS === 15_000`。
- 失败不抛：`createClient` 抛错 → `call` 回 `bridge-down`、`lastError` 留因；入口缺失时 `call` 回 `bridge-down`、`listFiles()` 抛；非法 JSON 时 `listFiles()` 必抛。
- dispose：释放一次（幂等）、复位（再调用重新挂载）、释放失败不改写可用性；`dispose` 期间的在飞挂载不回写状态面、不留孤儿客户端（代际保护）。

**预期中间态红点（本票未越界修）**

- `tests/tools/index.spec.ts`（22 处 typecheck：`apply(ctx, config)` 双参 + `CONFIG_DEFAULTS`/`values.enabled` 夹具）、`tests/tools/tool-registry.spec.ts`（2）、`tests/routes/index.spec.ts`（4：`readConfig` 替身 3 + 快照 `enabled` 1）、`tests/bundle-entry-id.spec.ts`（1）→ **7 号票**
- `tests/client/components/settings/{figma-mcp-settings-card.spec.tsx, card-api.spec.ts, figma-mcp-fields.spec.ts}`（7）→ **6 号票**
- `src/client/components/settings/{figma-mcp-fields.ts, figma-mcp-settings-card.tsx}`（2，T03 删 schema 的连带）→ **5 号票**

**CONCERNS（更新）**

1. 需求 5.3 已在扩边界内落地（`statusResult` 纯读 + `figma_status` 零 spawn 自验通过）；7 号票仍需补「未挂载调 `figma_status` 不 spawn」的仓库断言。
2. grep 判据 [1] 字面非 0：唯一命中是 `src/shared/config.ts:7` 的沿革说明注释（需求 4.6 明确豁免「沿革说明」），代码行 0 命中。
3. 票面三条 `grep` 对目录缺 `-r`（字面执行 RC=2），日志已补 `-rn` 读数并注明。
