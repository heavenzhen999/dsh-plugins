# T07 评审记录 · figma 宿主侧用例改写

- 评审对象：工作区未提交改动（`git status --short`）+ 前序 T03/T04/T06 已提交面
- 复跑证据：`/tmp/r7-test.log`（RC=0，11 文件 / 397 用例）、`/tmp/r7-tc.log`（`tsc --noEmit` RC=0）
- 结论：APPROVED

## 一、机械检查

| 检查 | 读数 | 判 |
| --- | --- | --- |
| 回归安全（本票验收命令） | `exec vitest run tests/behaviors tests/routes tests/tools tests/bundle-entry-id.spec.ts` → `RC=0`，11 files / 397 tests passed | PASS |
| typecheck（6 号票延后判据） | `pnpm -C packages/dsh-figma-mcp typecheck` → `RC=0`，0 error | PASS |
| 旧契约残留 grep | `config.enabled|values.enabled|BridgeStatusSnapshot.enabled|CONFIG_DEFAULTS|readConfig` 在 behaviors/routes/tools/bundle-entry-id 0 命中（`GREP_RC=1`）；`src/**` 仅 `src/shared/config.ts:7` 一句沿革注释 | PASS |
| 占位标记 / `.only` / `.skip` | 范围内 0 命中 | CLEAN |
| 硬编码密钥 | 无新增（bundle-entry-id 反向断言 `token`/`proxy` 不得出现） | CLEAN |
| 边界 | 仅 4 个测试文件改动（bundle-entry-id、routes/index、tools/index、tools/tool-registry）+ 未跟踪 `task-back/impl-T07.md`；`src/**`、`tests/client/**`、`tests/shared/protocol.spec.ts`、`tasks.md` 零改动 | WITHIN |
| RED 证据 | `impl-T07.md` 记录了 4 文件红的面（import 期 `CONFIG_DEFAULTS`/`Config` 缺失 + `enabled` 字段断言），与 T03/T04 已落地的 src 面一致 | VERIFIED |

## 二、任务原文逐条核对

1. **`tests/behaviors/mount.spec.ts` 五条覆盖**（本票未改动，核对现状，文件 360 行）：
   - 懒挂载：`:88`（status 只读零 spawn，连读两次仍不挂）、`:100`（首调挂载且只 spawn 一次，挂载序 `ping→list_files`）、`:134`（`listFiles()` 同样懒挂）；
   - 并发合并：`:113`、`:120`（两个调用 / 两个 `ensureMounted` 同时在场 → `created.length === 1`）；
   - 状态区分：`:141`（dependency-missing）、`:151`（plugin-disconnected）、`:157`（bridge-down→unmounted）、`:194`（ready + 文件面刷新），另有 `:356` 锁 6 字段键序；
   - 失败不抛：`:165`（createClient 抛错不冒泡，`lastError` 落面）、`:181`、`:189`；
   - dispose：`:310`（在飞挂载代际保护、不留孤儿）、`:327`（释放后重挂）、`:340`（幂等）、`:349`（释放失败不改写可用性）。
   五条均有真实断言，无缺口。
2. **`tests/behaviors/probe.spec.ts` 删除**：目录内仅 `bridge-client / mount / session-port / skill-contract / skill`，无 probe.spec；probe 语义归 `mount.spec.ts:214-307`（复用同一常驻客户端、超时 15s 契约）。
3. **`tests/routes/index.spec.ts`**：
   - `:133` 键集**恰 6 个**且逐项 `toEqual` 声明序 + `not.toHaveProperty('enabled')` —— 锁定键集与键序，非单字段抽查；
   - `:150` 两次请求回不同快照（`reads === 2`），证明逐请求现取、无字段覆盖；
   - `readConfig` 替身彻底移除（`makeDeps` 仅 `mountStatus`/`probe`/`isLoopback`）；非 loopback 用例改为断言 `mountStatus` 零读取（`:105-129`）；
   - `:208` 走注入的 `probe`（恰一次）+ 结果原样；`src/routes/test.ts:41` 即 `deps.probe()`，`src/index.ts:156` 注入 `mount.probe`，src 内已无 `probeBridgeConnection` / 临时客户端，结构上不存在旁路。
   - 「enabled 取配置即时值」用例已删并被更强的逐请求现取用例替代，不是删除断言换绿。
4. **`tests/tools/index.spec.ts`**：
   - `apply` 无 config 入参：`:193`（`apply.length === 1` + 无参调用不抛，覆盖需求 4.7）、全部用例改 `apply(h.ctx)`；
   - `CONFIG_DEFAULTS` / `values.enabled` 夹具删除，`EnableLifecycle` 整块退场；
   - `:199` 加载即注册 5 工具 + 审批钩子恰 1 条、未调用前零 spawn；
   - `:222` `figma_status` 只读：经 **真实工具定义 `execute`**（`harness().invoke` 取自 `ctx.tools.register` 捕获的真实定义，定义由 `registerFigmaTools` 产出、`deps.status = mount.status`，见 `src/index.ts:155`、`src/tools/index.ts:56-62`）走到组合根，断言 `state === 'unmounted'` + 6 键序 + `clients.length === 0` / `calls.length === 0`。若 status 误走 `deps.call`，mock 客户端必被创建，用例即红——断言非空转；
   - `:242` 首个桥调用挂载且只 spawn 一次（之后 `figma_read` 复用同一客户端）；`:258` 两路并发（`Promise.all` 同时在场）→ 1 客户端 / 1 次 ping；`:268` disposer 收拢路由 + 5 工具 + 桥；`:187` 包根无 `Config` 导出 + `config.spec.ts` 不存在。
5. **`tests/tools/tool-registry.spec.ts`**：`SNAPSHOT` 去 `enabled`（`:57`）；`figma_status` 三条用例改为「原样透传 `deps.status()` + `call` 零调用」并锁 6 字段键序（`:1148`、`:1166`、`:1180` 三条），比旧的 ping 成功/失败分支更强。
6. **`tests/bundle-entry-id.spec.ts:33`**：`insert.config` 0 命中（正则含缩进形态）+ 插入行子键读出 `toEqual(['id','name'])`（对 `cordis.patch.yml` 实文为非空断言：6 空格子键恰 `id`/`name`）+ `token`/`proxy` 负例。`CONFIG_DEFAULTS` 锁步用例已删，无替代性弱断言。

## 三、判断检查

- 真实性：全部断言打在真实 `apply` / 真实工具定义 / 真实 `createBridgeMount` 上，仅 `bridge-client` 与 cordis `Context` 为替身（原设计即注入缝），无替身自证。
- requirements 一致性：4.1→`tools/index.spec.ts:187`；4.3/4.6→`routes/index.spec.ts:133` + `mount.spec.ts:356` + grep 0 命中；4.4→`routes/index.spec.ts:150`；4.5→`bundle-entry-id.spec.ts:33`；4.7→`tools/index.spec.ts:193`；5.1→`:199`；5.2→`:222` + `mount.spec.ts:88`；5.3→`:242`/`:258`；5.4→`mount.spec.ts:215` + `routes/index.spec.ts:208`；5.6→`mount.spec.ts:165`；5.7→`mount.spec.ts:327`。5.5「行关闭整包不加载」属宿主行为，包级测试以「无 enabled 门」表达，与任务口径一致。
- design 一致性：`routes/status` 响应体 = `deps.mountStatus()` 逐字段、`test` = `deps.probe()`；`BridgeStatusSnapshot` 6 字段无 `enabled`；懒挂载只在首个需桥调用/探测发生。均与 design 一致。
- 边界审计：未把下游行为推入上游，未引入新隐藏依赖；测试面与 src 面无跨边界协作。

## 四、非阻塞建议（不构成驳回）

- `mount.spec.ts:113` / `:120` 的「并发合并」用例，因 `createClient` 同步返回、`mount.ts:189` 在首个 `await` 之前就赋值 `client`，第二路实际命中 `client !== null` 短路，而非 `mount.ts:209-218` 的 `inflight` 合并支路；该支路在当前注入形态下不可达，属防御代码。用例仍如实断言了「两路同时在飞 → 只 spawn 一次」的可观察契约，故不判缺口。若将来 `createClient` 改为异步，建议补一条以闸门拖住 `createClient` 的用例来守护合并支路。

## 五、可观察完成判据

- 验收命令 `RC=0`：✅（本记录复跑）
- `typecheck RC=0`：✅（本记录复跑）
- 旧契约三 grep 0 命中：✅
