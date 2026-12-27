---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: 自查：全包 222 passed / typecheck RC=0 / oxfmt RC=0；独立复现 M1(1 红,仅①)、M2(2 红,仅②两支)、M3(2 红,②第一例+③)；`git status --porcelain -- packages/dsh-open-design-mcp/src/` 空
---

## 发现明细

| # | 级别 | 位置 | 发现 |
|---|---|---|---|
| F1 | Suggestion | `task-back/impl-4.1.md:30,32` | M3 的具体变异（`status.ts` connected → failed）不是「等价变异」而是**替代变异**，且非专属：我实测它同时打红 ② 第一例（`tests/integration/cross-component.spec.ts:283`）与 ③。报告未提这项连带。措辞应改为「目标变异（探测结果写状态）在本架构不可达，故以可达的状态折叠变异替代」。（实质成立，见 #4 核实） |
| F2 | Suggestion | `tests/integration/cross-component.spec.ts:266,267` | ① 的 `expect(values.rawConfig)` / `expect(values.enabled)` 不可证伪：`VolatileConfig`（`src/behaviors/assembly.ts:39–42`）只有 `get()`，生产侧没有任何写回能力，两个值只可能被用例自己的 `write()` 改。真正有效的「配置可再读」是 `getResolved()` 两次一致 + `readStatus` 的 `command`（:268–274），已足够。建议删掉这两条或改为「注册失败期间写回通道零调用」计数断言。 |
| F3 | Suggestion | `tests/integration/cross-component.spec.ts:299–313` | ② 的「清空原文」支未断言 `register` 调用次数不变（「写 enabled=false」支有，:292）。两支注销语义相同，断言不对称，建议补 `expect(manager.register).toHaveBeenCalledTimes(1)`。 |
| F4 | FYI | `tests/integration/cross-component.spec.ts:330–360` | 路径 ③ 不经 `apply` 属**可接受的注入缝**，不是绕开被测装配逻辑：状态仍由 `assemblePlugin` 交出、经生产 `readStatus` 与生产 route handler 读取；`/test` 走真实 handler（围栏 / 方法 / 限量读体 / 写 JSON 全过）。`apply` 侧 readers→routes 的接线已由既有 `tests/routes/index.spec.ts:229–244,293–301`（经 apply 的 `GET /status` connected 与 `POST /test` 回退支）覆盖；唯一未覆盖的是 `apply` 内 `probe:` 闭包绑定真实 `runProbe` 那一行（票面要求不依赖真实进程，不可测）。`design.md:661–665` 的集成测试清单也未要求经 apply 触发探测。 |
| F5 | FYI | 新文件 :72–157 | `makeManager` / `makeCtx` 与 `tests/behaviors/assembly.spec.ts`、`registration.spec.ts`、`tests/routes/index.spec.ts` 各有一份同类桩，属既有惯例（`tests/stubs/` 只放被 vitest alias 的模块替身），不新增风险；代价是管理器视图语义变更时需四处同步。 |

## 逐条核实

### 1. 三条路径是否真的「跨」组件
- ①（:244–275）：写回通道 → `assemblePlugin` → `mountServer`（真实 `registration.ts`）→ 管理器桩 → 真实 `parsePastedConfig` → `readStatus`。串起 PluginEntry / Registration / StatusFeed + 粘贴解析，4 个真实组件。
- ②（:279–313）：同链，断言落在装配体持有的 disposer 与管理器条目表的相互作用（`disposeRegistration` → `registration.ts` 的幂等闭包）+ 状态折叠两支 `idle`。
- ③（:317–361）：真实 HTTP → 生产 `makeTestRoute` handler → 探测桩 → 生产 `assemblePlugin` readers → 生产 `readStatus`，并再打一次生产 `GET /status`。串起 Probe（契约） / Registration（状态不被触碰） / StatusFeed / PluginEntry。
- 结论：三条都不是把 `status.spec` / `registration.spec` / `probe.spec` 的单层断言搬过来；缺口仅 F4 所述 `apply` 的探测闭包绑定。

### 2. 是否依赖真实进程
- `rg 'spawn|execa|child_process|TMPDIR|tmpdir|probeServer|runProbe'` 只命中注释（:14,:17,:323），无调用。
- 探测动作是 `vi.fn` 桩（:324–329）；配置里的 macOS 绝对路径（:38–44）只被解析与透传，从未被 spawn。
- 真实 `createServer` 只监听 `127.0.0.1:0`（:196–198），`afterEach` 逐个 close（:238–241）；与既有 `tests/routes/index.spec.ts:127–145` 同一做法，CI 漂移风险与既有测试同级，不构成 Important。
- 无读 `$TMPDIR` 真实套接字、无 `probeServer` 真实导出调用。

### 3. CONCERN ① 是否可接受
- 关键判据「状态是否仍由装配层产出」成立：`readers` 即 `assemblePlugin(harness.ctx, config)` 的返回值（:176），③ 的 `readStatus(readers)`（:321,:357）与 `GET /status`（:358–360）都经它；`mountServer` 由装配体在 volatile 事件中调用（:254）。
- 「`POST /test` 是否真打到生产 handler」成立：路由由生产 `makeRoutes` 组装，请求经真实 HTTP 进入 handler，围栏段（`isTrustedRequest` 读 `remoteAddress` 与 `host`）、405、限量读体、`writeJson` 全部真实执行；不是把 handler 当纯函数直调。
- 未覆盖项只有 `apply` 内 `probe: (server) => runProbe(ctx, server, …)` 的绑定（`src/index.ts:119`）——该行必然 spawn，与票面「不依赖真实 Open Design 进程」互斥，且 `OpenDesignRouteDeps`（`src/shared/routes.ts:37–41`）是设计明写的测试注入契约（「组合根构造，测试注入桩」）。判为合理注入缝。

### 4. 变异自证是否真实（我独立复现）
| 变异 | 我做的改动 | 结果 | 是否仅对应用例变红 |
|---|---|---|---|
| M1 | `assembly.ts` sync 失败支 `mountError = result.message` → `null` | RC=1，`1 failed / 3 passed`，红的是 ① | 是 |
| M2 | 删 `sync()` 停用支的 `disposeRegistration()` | RC=1，`2 failed / 2 passed`，红的是 ② 两支 | 是（两支同属 ②） |
| M3 | `status.ts` connected 支 → `{kind:'failed',…}` | RC=1，`2 failed / 2 passed`，红的是 ② 第一例 + ③ | 否（见 F1） |
三次复原后 `git status --porcelain -- packages/dsh-open-design-mcp/src/` 为空。
「本架构探测结果无写状态通道」**核实成立**：`StatusReaders`（`src/shared/server.ts:131–135`）只有三个取值方法；`OpenDesignRouteDeps.probe` 形如 `(server: ParsedServer) => Promise<ProbeOutcome>`，不拿 `ctx`、不拿管理器；`mountError` 只在 `assembly.ts` 的 `sync()` 内赋值（:138,:145,:151）；模块级 `active` 只在 `registration.ts` 内读写（:51,:82,:120）；`src/routes/test.ts` 全文不含 `ctx.mcpManager`、不含任何 setter。故「让探测结果写状态」的目标变异必须先新增一条通道，属不可达变异，替代变异成立。真正的隔离保护由 `tests/behaviors/probe.spec.ts`「探测不触碰已注册连接」与 `tests/routes/index.spec.ts` 的 handler 用例双 covering。

### 5. 断言粒度
- ①「配置可再读」：读了写回通道（stub `values` 经 `.get()` 现取）+ 生产解析器两次读数一致（:271–274）+ `readStatus` 带 `command`（:268）。实质有效，仅 :266–267 两条不可证伪（F2）。
- ② 两支都断言了管理器条目消失：`entries.size === 0` 且 `disposers.get(SERVER_NAME) === undefined`（:290–291,:307–308），不是只看 status。缺口见 F3。
- ③ 四项齐全：条目仍在且 command 未变（:351–352）、`register` 次数不变（:353）、`getMountError()` 仍 null（:354）、`readStatus`（:357）与 `GET /status`（:360）都仍 connected 12；另断言探测恰一次且拿到的条目是当前配置（:347–348）。

### 6. 边界
- `git status --porcelain -uall`：只有 `packages/dsh-open-design-mcp/tests/integration/cross-component.spec.ts` 与 `task-back/impl-4.1.md`（后者是本层规定的实现回执）。
- `git status --porcelain -- packages/dsh-open-design-mcp/src/` 与 `-- src/` 均为空；`git diff --stat HEAD` 为空。
- `git status --porcelain -- .kiro/specs/20261116-open-design-mcp/tasks.md` 为空，未改 `tasks.md`。

### 7. 门禁（本会话实跑）
- `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → RC=0，`Test Files 20 passed (20)` / `Tests 222 passed (222)`。
- 单文件基线：`vitest run tests/integration/cross-component.spec.ts` → RC=0，`4 passed`。
- `pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0。
- `node_modules/.bin/oxfmt --check packages` → RC=0（603 文件全对）。
- `TBD|TODO|FIXME|HACK|XXX` grep：无命中；无硬编码凭据（`COMMAND` / `CLI` / `DATA_DIR` 是 Open Design 的公开安装路径，非密钥）。

### 附：与 requirements / design 的对应
- 需求 3.3 → ②（注销两支 + `hasConfig` 区分）；需求 3.4 → ①（failed + 原因 + 配置仍在）；需求 4.2 → ③（探测失败不改注册状态，失败一律 200）。
- `design.md:661–665` 的集成测试清单（围栏、探测失败 200、stub manager 注册失败 → failed 且配置仍在、`apply` 在 `enabled=false` 不注册）前三条由本文件 + 既有 `tests/routes/index.spec.ts` 覆盖，第四条由 `tests/behaviors/assembly.spec.ts:430–438` 覆盖，无遗漏项。
