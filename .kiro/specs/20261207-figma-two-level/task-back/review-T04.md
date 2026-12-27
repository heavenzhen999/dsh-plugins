---
VERDICT: APPROVED
TASK: T04
---

目录：核验要点 L8-20 ｜ 机械项 L24-30 ｜ grep 复跑 L32-37 ｜ 关键代码位 L39-43 ｜ 结论 L45-48

## 核验要点（≤12 行，含 CONCERN 裁决）

1. **上轮 Critical 已闭合**：`statusResult`（`src/tools/shared/tool-runtime.ts:472-473`）现为 `JSON.stringify(deps.status())` 直出挂载快照；`deps.call('ping')`、`deps.listFiles()`、`stateOnPingFailure`、`BridgeState` import 全删。
2. 无隐藏挂载路径：`runOnce` 在 `figma_status` 分支（:506）之前只有 `figma_edit` / `figma_delete` 的 `deps.listFiles()`（:488，写在 `tool==='figma_edit'||'figma_delete'` 块内），`figma_status` 直达纯读分支。
3. **一次性复现验证（自跑）**：node 直载 `mount.ts` + `tool-runtime.ts`，`createClient` 只计数并抛错，调 `runOnce(deps,'figma_status',{})` → `spawns=0, pings=0, lists=0, state=unmounted`，输出 6 字段快照，`RC=0`（日志 `logs/review-T04-status-probe.log`）。
4. **边界只扩一处**：`git status --porcelain` = 上轮 6 文件 + `src/tools/shared/tool-runtime.ts`；`tests/tools|routes|client/**`、`src/client/**`、`packages/dsh-plugin-shared/**`、`docs/**`、版本号仍 0 改动。
5. 注释自洽：`src/index.ts:6`「`figma_status` 只读状态面，不触发挂载」与 `:11`「启用边界只有宿主行开关…不接收 config」现均为真（本轮该文件 mtime 未变，见 FYI）。
6. 回归：`vitest run tests/behaviors --maxWorkers=1` `RC=0`，5 文件 97 例（mount 28 = 上轮 27 + 新增代际用例）；票面六条仍全覆盖，并发仍为真并发（`Promise.all([call,call])`）。
7. **上轮 Suggestion 已闭合**：`mount.ts:135` 加 `generation`、`:164` `stale()`、`:363` `dispose` 自增代际；在飞挂载不回写，卸载窗口内造出的客户端就地 `dispose`（`:181-188`）；新用例 `mount.spec.ts:310` 直击（`disposedCount=1`、`state=unmounted`、`entryPath/lastError` 均 null）。
8. 残余（Suggestion，不阻塞）：`refreshFiles`（`mount.ts:151-155`）在 dispose 后仍可能回写 `lastFiles`，属卸载后快照 `fileCount` 的观感残留；不产生孤儿子进程，卸载后也无人再读该快照。
9. **CONCERN 裁决（复评）**：上轮判定的「需求 5.3 实质冲突」已在扩边界内闭合，5.3 的可观察行为（调 `figma_status` 零 spawn）成立；`7` 号票仍需补仓库断言（`tests/tools/index.spec.ts:208` 的 `toContain('ping')` 属其整段重写范围，本票不越界）。
10. 静态：包 typecheck 仍 `RC=2` / 38 处，全部落在 5/6/7 号票文件，`tool-runtime.ts` 0 处 → 中间态预期，无回归。
11. FYI：自述「`src/index.ts:6` 注释已改」与实测不符（该文件本轮 mtime 未变，`00:57` 属上轮；注释是靠行为修正后才变真）；`FILES_CHANGED` 写「6 项」实列 7 项；`tasks.md:56` 第 2/3 条 grep 缺 `-r`（建议同批修票面）。

## 证据明细

**机械项**

- Tests: PASS — `pnpm -C packages/dsh-figma-mcp exec vitest run tests/behaviors --maxWorkers=1` → `RC=0`，`Test Files 5 passed` / `Tests 97 passed`（`mount.spec.ts` 28）；日志 `task-back/logs/review-T04-vitest.log`。
- figma_status 零 spawn 复现: PASS — `/tmp/t04-status-probe.mjs`（一次性脚本，跑完即弃，未落仓库；仅日志留档 `task-back/logs/review-T04-status-probe.log`）：`{"spawns":0,"pings":0,"lists":0,"beforeState":"unmounted","afterState":"unmounted"}`，文本 `{"state":"unmounted","pluginVersion":null,"fileCount":0,"boundFile":null,"entryPath":null,"lastError":null}`，`RC=0`。
- Typecheck: `RC=2` / `TS_ERRORS=38`，分布仍为 `tests/tools/index.spec.ts` 22、`tests/client/**` 7、`tests/routes/index.spec.ts` 4、`tests/tools/tool-registry.spec.ts` 2、`tests/bundle-entry-id.spec.ts` 1、`src/client/**` 2；`tool-runtime.ts` 0 处 → 中间态预期；日志 `task-back/logs/review-T04-typecheck.log`。
- TBD/TODO/FIXME/HACK/XXX: CLEAN；Secrets: CLEAN；Boundary: WITHIN；Boundary audit: CLEAN（无新增隐藏耦合）。
- RED phase: VERIFIED（`task-back/logs/impl-T04.red.log`，`23 failed | 4 passed (27)`）。

**三条 grep 复跑（本票可观察完成）**

- `values.enabled|config.enabled`（`src/`）：仅 `src/shared/config.ts:7` 一处沿革说明注释，代码行 0 → 需求 4.6「沿革说明除外」豁免成立。
- `readConfig`（`src/routes/`）：0 命中（`RC=1` 于 grep）。
- `probeBridgeConnection`（`src/`）：0 命中（`RC=1` 于 grep）。
- `src/behaviors/probe.ts` 已删，`src/tools` 内 `ensureMounted` 0 命中。

**关键代码位（复评亲读）**

- `src/tools/shared/tool-runtime.ts:472-473`（只读快照）、`:487-488`（`listFiles` 仅 edit/delete 分支）、`:506`（`figma_status` 直达纯读）。
- `src/behaviors/mount.ts:209-219`（inflight 共享 promise 合并）、`:163-207`（mountOnce 全段代际保护）、`:151-155`（`refreshFiles` 残余窗口）、`:362-371`（dispose 自增代际 + 复位）。
- `tests/behaviors/mount.spec.ts:310-325`（dispose 期间在飞挂载）。

**结论**

上轮驳回理由（需求 5.3 不可达、无票承接）已由「边界只扩 `src/tools/shared/tool-runtime.ts`」+ 纯读 `statusResult` 闭合，且我以独立的一次性脚本复现了「未挂载调 `figma_status` 零 spawn / 零 ping / 零 listFiles」。边界内其余工作保持上轮结论（挂载面、四态、probe 复用、门删除、六条行为用例、RED 证据均核实为真）。残余 `refreshFiles` 观感残留与若干自述措辞误差不构成阻塞，交后续票或文档收口处理。
