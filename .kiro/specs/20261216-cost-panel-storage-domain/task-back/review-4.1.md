---
STATUS: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md
---

## 变更摘要

- 独立核实 `git diff`：唯一改动 `packages/dsh-cost-panel/src/behaviors/config-write.ts`（+23/−37），落在 `_Boundary_: ConfigWriteSurfaces` 内，未溢到 `index.ts`、`storage-domain.ts`、`storage-migration.ts`、`shared/config.ts`、tests 与文档。
- 接口与 design `#### ConfigWriteSurfaces` 逐字对齐：`ConfigWriteDeps { store: Pick<CostPanelDomainStore,'writeConfigProviders'|'writeRoute'>; onCommitted?(): void }`、`RouteConfigWriteSurface { write; settled }`、两个导出名与调用形状不变。
- 失败语义：store 的未就绪 / zod 校验 / 后端失败原样 reject，不吞错、不回调；端点既有 `catch → 500 write-failed` 无需改契约。
- 路由写面：`write` 同步受理（IIFE 首句即调 `store.writeRoute`，入 store 队列保序），`run.catch(()=>undefined)` 防 unhandledRejection，`settled()` 仍是 FIFO `shift()`，失败只抛给对应等待方。
- 提交回调：两写面均 `await` 成功后调 `notifyCommitted`，每写至多一次、失败不触发；输入仍经 `cloneJson` 深拷贝交接（未弱化）。
- 残留扫描 `rg -n "configEditor|entry\?|ConfigEditorLike" …/config-write.ts` → RC=1、0 命中；占位标记与密钥扫描均 CLEAN。
- 包级三命令实测复现实现者数字，且失败集合全部可归因后续任务（见证据明细），本任务边界内零缺陷。
- CONCERNS 评估：`onCommitted` 同步异常的静默吞掉符合 design 后置条件（成功写不得被清键钩子改写成失败），但缺少告警通道属接口既定（deps 无 `warn`），只标 Suggestion 供 5.1 接线约束。

## 证据明细

### 1. 边界与改动面

```
$ git diff --numstat
23	37	packages/dsh-cost-panel/src/behaviors/config-write.ts
$ git status --porcelain
 M packages/dsh-cost-panel/src/behaviors/config-write.ts
?? .kiro/specs/20261216-cost-panel-storage-domain/task-back/impl-4.1.md
```

删除项：`ConfigEditorLike` 声明、`configEditor` / `entry` 依赖、`persist()` 写插件配置路径、`no config write surface` 错误。`ConfigEditorLike` 现由 `src/behaviors/storage-migration.ts:17` 独占（结构与删除前逐字一致），无第二份声明、无环。

### 2. 机械检查（本机实测，2026-12-18）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | RC=2，39 条 TS 错误：`src/index.ts` 3（写面装配 → 5.1）；`tests/behaviors/config-write.spec.ts` 14、`channel-members-e2e.spec.ts` 3、`instances-integration.spec.ts` 3、`tests/client/components/settings/{add-instance-chain,delete-chain}.spec.tsx` 各 4、`three-face-consistency.spec.tsx` 4、`recovery-three-face.spec.tsx` 4（→ 4.3）。**`config-write.ts` / `storage-domain.ts` / `storage-migration.ts` 零错误** |
| test | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` | RC=1：`Test Files 6 failed | 82 passed (88)`、`Tests 27 failed | 1946 passed`，与实现者报数一致；失败集合 = 上述 6 个仍按 `configEditor`/`entry` 装配写面的既有测试 |
| build | `pnpm -C packages/dsh-cost-panel build` | RC=2，3 条错误全在 `src/index.ts`（`ConfigEditorLike` 导入 1 + `ConfigWriteDeps` 实参不匹配 2 → 5.1） |
| 残留扫描 | `rg -n "configEditor|entry\?|ConfigEditorLike" packages/dsh-cost-panel/src/behaviors/config-write.ts` | RC=1，0 命中 |
| 占位标记 | `rg -n "TBD|TODO|FIXME|HACK|XXX"`（改动文件） | CLEAN |
| 密钥 | `rg -n "sk-[A-Za-z0-9]{8,}|api[_-]?key|password"`（改动文件） | CLEAN |

**中间态归因核验**：`storage-domain.spec.ts` 24 例、`storage-migration.spec.ts` 25 例、`config.spec.ts` 45 例、`stubs/storage-domain.spec.ts` 21 例全部通过——说明 4.1 的接口替换没有破坏 2.x/3.x 已交付边界，红面只在「写面装配方」两处（生产组合根 5.1、测试夹具 4.3）。

### 3. design 一致性逐条对表

- `#### ConfigWriteSurfaces` 接口：字段名、可选性、`Pick<…>` 收窄、两个函数签名逐字一致；`onCommitted` 语义为「成功写后回调」。
- 后置条件「返回的 Promise / `settled()` 在领域持久化完成后 resolve」：实例写面 `await store.writeConfigProviders(...)` 后才返回，路由写面 `run` 在 `await store.writeRoute(payload)` 后 resolve。
- 不变量「路由写顺序与发起顺序一致」：`write()` 内 IIFE 首句同步调用 `store.writeRoute`（未 await 前无宏任务让位），store 本地队列按调用序串行；`pending` 按 `push`/`shift` 保序。
- 不变量「单次失败不改变既有领域数据」：写面不写旁路、不吞错，数据一致性由 store 负责（已由 2.2 用例覆盖）。
- 不变量「`onCommitted` 只在成功后至多一次」：`notifyCommitted` 位于 `await` 之后、每写一次调用点；失败路径在到达前抛出。
- `## System Flows`「写实例/路由与失败」：写面不再出现 `configEditor.edit`，失败统一上抛由端点映射 `write-failed`，与流程图一致。
- `## Error Handling`「清理失败可重试」：清键失败告警与重试归迁移层（`retryCleanup` 内部 `warn`），写面仅发通知——静默吞钩子异常不掩盖迁移层自身告警。

### 4. requirements 覆盖（1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 4.1）

- 1.1 / 1.2：两个写面唯一落盘通路为 `store.write*`，成功即已持久化（store 语义由 2.2 用例守护）。
- 1.3：`configEditor` / `entry` / raw config 回写路径全部删除，外部残留扫描 0 命中 → 不再可能写回插件配置。
- 1.4：非法记录由 store 写前 zod `parse` 拒绝，写面「原样 reject、不吞错」保证非法数据不落库、不覆盖旧值（守护用例在 4.3 重写）。
- 3.1：写面不再触碰 `configEditor.edit`，即消除「写入触发插件重挂」的唯一来源；写成功即 resolve，紧随读取走 store 内存快照。
- 3.2：任何失败沿 Promise 原样冒泡到 `persistInstances` / `commitWrite` 的既有 `catch → 500 write-failed`，内存不变由 store 保证。
- 4.1：`RouteConfigWriteSurface` 与实例写面签名、`write` 同步受理、`settled` 语义未变，`src/routes/**` 无需改动即可编译（typecheck 中 routes 零错误）。

### 5. 行为推演核对（对照 tasks.md 4.1 三条验收）

1. **实例写等待成功再回调、失败不回调**：`await store.writeConfigProviders(cloneJson(next))` → `notifyCommitted`；store reject 时异常在 `notifyCommitted` 之前抛出。✔
2. **路由同步受理 / FIFO / 失败隔离 / 受理不产生未处理拒绝**：`write` 同步返回且当场入队；`settled()` 取最早未等待项；`run.catch(()=>undefined)` 只处理「无人等待」的悬挂拒绝，等待方拿到的仍是原 rejection。✔
3. **只经领域存储、不调用配置编辑；导出名与调用形状不变**：✔（见第 1、2 节）

补充核对：`commitWrite`（`src/routes/shared/route-domain.ts`）对 `awaitWrite()` 的 rejection 统一 `500 write-failed`；`persistInstances` 同样，说明失败语义未因错误文案消失而改变（端点从不依赖错误消息内容）。

### 6. RED 证据

`task-back/impl-4.1.log:7-26` 有实现前临时用例的原始输出：`tests/behaviors/tmp-config-write-domain.spec.ts (4 tests | 4 failed)`，四例分别对应「等 store 后回调一次」「失败原样 reject + 不回调 + 交出克隆」「同步受理 + FIFO + 各自 settled」「失败隔离 + 只对成功回调」，与 tasks.md 4.1 验收一一对应；实现后同文件 4/4 绿，随后按 4.3 归属删除。属有效 RED 证据（测试交付物归 4.3，不构成本任务缺口）。

### 7. Findings（均非阻塞）

1. **[Suggestion] `onCommitted` 同步异常的静默吞掉**（`notifyCommitted` 的 `catch {}` 无日志）。判定：可接受。理由——design 后置条件要求「领域持久化完成后 resolve」，若让钩子异常改写结果，会把已落盘的写变成 `write-failed`，违反 3.1/3.2；而 `ConfigWriteDeps` 按 design 只含 `store` + `onCommitted`，没有 `warn`，写面在既定接口下无处上报。风险在接线侧：`onCommitted?(): void` 允许传入 `async` 函数，其拒绝会逃出同步 `try/catch` 成为 unhandledRejection。**行动项（归 5.1）**：组合根写成 `onCommitted: () => { void migration.retryCleanup() }`，`retryCleanup` 按 design 内部 `warn` 且不 reject。
2. **[FYI] 4.3 派发范围需补 4 个 design 未点名的测试文件**：`tests/client/components/settings/delete-chain.spec.tsx`、`tests/client/components/settings/add-instance-chain.spec.tsx`、`tests/behaviors/channel-members-e2e.spec.ts`、`tests/behaviors/instances-integration.spec.ts` 也以 `{ configEditor, entry }` 装配写面（本机 typecheck/test 均命中）。`## File Structure Plan` 只列了 `three-face-consistency.spec.tsx` / `recovery-three-face.spec.tsx`，遗漏这四处会让 4.3 收口后仍有红。
3. **[FYI] `impl-4.1.md` 缺 YAML 围栏**：首段四行存在但未用 `---` 包裹（kiro-heaven-custom「文件内部结构」要求）。不影响判读，建议后续回执统一。
4. **[FYI] 端点文档字符串已过时**：`src/routes/shared/route-face.ts:63` 仍写「缺省（宿主未提供 settings 服务）= 不可写」，迁移后不可写的判据变为 store 未就绪；属文档面，可在 5.2/收尾串带，不阻塞 4.1。

### 8. 结论

本任务在边界内完整、真实、与 design 接口逐字一致；机械失败全部可归因 4.3（测试夹具）与 5.1（组合根装配），无越界改动、无新耦合、无失败被吞的实现缺陷。`APPROVED`。
