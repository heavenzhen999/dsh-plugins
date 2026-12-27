---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: packages/dsh-open-design-mcp/tests/behaviors/cross-component.spec.ts（4 用例）+ .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-4.1-*.log
---

## 变更摘要

新增 `packages/dsh-open-design-mcp/tests/behaviors/cross-component.spec.ts`（本票唯一改动；未改 `src/**`、未改 `tasks.md`、未提交）。落点取 `tests/behaviors/`——`src/behaviors/` 的镜像目录：`R-1-CM-TEST-1` 要求 tests 的一级目录对应 `src/` 下实际存在的目录，初版落在 `tests/integration/` 被该门禁拦下，本次迁址；相对 import 层级不变（`src` 与 `stubs` 相对 `tests/<一级>/` 的深度一致），故无需改任何 import。该文件只咬组件之间的接缝：配置写回 → `assemblePlugin`（PluginEntry）→ `mountServer`（Registration）→ 管理器桩 → `readStatus`（StatusFeed），外加「已注册连接 × 一次探测」经 `makeRoutes` 的路由面路径。

三条路径各自独立断言：

1. **注册失败保留配置且状态 `failed`（需求 3.4）**——初始未配置；经写回通道写入 `enabled:true` + `rawConfig` 并触发 volatile 事件，管理器以同名冲突原文拒绝注册。断言：`register` 恰一次、管理器条目与 disposer 均无残留；`readStatus().state` 深等于 `{kind:'failed', reason:<管理器原文>}`；`getMountError()` 为该原文；写回通道的原值未被回滚（`values.rawConfig` 不变），两次 `getResolved()` 结果一致且 `parsed.ok` / `command` 仍在（配置可再被读到）。
2. **停用后状态回 `idle` 并注销（需求 3.3）**——在已注册且 `connected` 状态下分别写 `enabled:false` 与清空原文。断言：管理器条目与 disposer 双双清空、未重注册；前者 `readStatus` 深等于 `{enabled:false, hasConfig:true, state:{kind:'idle'}}`（停用不清原文，`command` 不再给出），后者深等于 `{enabled:true, hasConfig:false, state:{kind:'idle'}}`。
3. **探测失败不改注册状态（需求 4.2）**——已注册 `connected`（toolCount 12）时经本机回环真实 HTTP 向 `POST /test` 触发一次桩探测失败。断言：响应 200 且 body 为 `{ok:false, stage:'connect', timedOut:true, message}`；探测恰一次且拿到的是当前条目；管理器条目仍在、command 未变、`register` 未再被调、`getMountError()` 仍 null；`readStatus` 与 `GET /status` 都仍是 `{kind:'connected', toolCount:12}`。

装配层级说明：路径 1/2 直接经 `assemblePlugin(ctx, config)`（装配层入口）；路径 3 取同一装配层产物 `readers`，再用生产函数 `makeRoutes` 组装三条路由，仅把 `probe` 换成桩——`apply` 内部把 `probe` 硬编码为真实 `runProbe`（会起子进程），票面要求不依赖真实进程，故按设计已有的注入缝 `OpenDesignRouteDeps` 替换动作函数。全文件未 spawn 任何进程、未读本机 `$TMPDIR`。

## 证据明细

### RED 证据（变异自证）

本票是补测试而非新行为，三条路径在现有实现下全绿，故按票面要求用变异自证。每个变异只改一处、跑对应用例、确认变红后从备份复原；复原后 `git status --porcelain -- src/` 与 `git diff --stat -- src/` 均为空。

| 变异 | 改动 | 对应用例 | 结果 |
|---|---|---|---|
| M1 注册失败不回写状态 | `src/behaviors/assembly.ts`：`mountError = result.message` → `mountError = null` | ① 写回配置后注册被拒 | RC=1；`expected { kind: 'connecting' } to deeply equal { kind: 'failed', …}` |
| M2 停用不调 disposer | `src/behaviors/assembly.ts`：删去 `sync()` 停用支的 `disposeRegistration()` | ② 写 enabled=false | RC=1；`expected 1 to be +0`（管理器条目未清空） |
| M3 探测结果写进状态 | `src/behaviors/status.ts`：`connected` 支改为返回 `{kind:'failed', reason:'probe: connect timed out after 15000 ms'}` | ③ 已连接时经 /test 触发失败探测 | RC=1；`expected { kind: 'failed', … } to deeply equal { kind: 'connected', toolCount: 12 }` |

日志：`task-back/logs/impl-4.1-mutation-{1-failed-state,2-disable-dispose,3-probe-pollutes}.log`。M3 的口径说明：本架构里探测结果没有写状态通道（`StatusReaders` 只读、`probe` 拿不到 `ctx`），故「把探测结果写进状态」以等价变异落地——让状态折叠把 `connected` 误判为 `failed`，即一次探测失败被当成注册失败呈现，本票 ③ 随即变红。

### 门禁

- `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → RC=0，`Test Files 20 passed (20)` / `Tests 222 passed (222)`（`task-back/logs/impl-4.1-test.log`）
- `pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0（`task-back/logs/impl-4.1-typecheck.log`）
- `node_modules/.bin/oxfmt <新文件>` → RC=0；`node_modules/.bin/oxfmt --check packages` → RC=0（603 文件零命中，`task-back/logs/impl-4.1-oxfmt-check.log`）
- `pnpm check:repo` → RC=0，`check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））`（`task-back/logs/impl-4.1-check-repo.log`）

### 未做与自查

- 未跑 `pnpm check:all`（票面明令不跑）；已按控制票的新要求跑 `pnpm check:repo`；未提交。
- 与既有单测的重复检查：`tests/behaviors/assembly.spec.ts` 的 ⑤ 覆盖「装配即失败 + 换管理器恢复」、② 的停用用例只断言管理器条目与调用次数。本文件补的是同一链路上的另两段——失败时配置可再读、停用时状态折叠两支——并新增「探测 × 注册状态」的隔离断言，没有重写既有层级的用例。
- 自审：新文件无 `TBD` / `TODO` / `FIXME`；断言均落在可观察行为（配置读数、管理器条目、`StatusView`、HTTP 响应体）上，不是脚手架或 happy path 壳。
