---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-3.2-red.log, impl-3.2-green1.log, impl-3.2-test.log, impl-3.2-typecheck1.log, impl-3.2-build.log, impl-3.2-oxfmt.log, impl-3.2-oxfmt-check.log, impl-3.2-check-repo.log, impl-3.2-check-repo-faces-negative.log, impl-3.2-check-repo-final.log, impl-3.2-round2-test.log, impl-3.2-round2-typecheck.log, impl-3.2-round2-build.log, impl-3.2-round2-oxfmt.log, impl-3.2-round2-oxfmt-check.log, impl-3.2-round2-check-repo.log
---

# 任务 3.2 回执 — 提供状态、测试与自动填充三条路由并在装配点挂载（Routes, PluginEntry）

## 变更摘要

三条路由落地并挂进 `apply`：`/status` 只经 `readStatus(readers)` 产出 `StatusView`，`/test` 用当前保存的
配置建一次临时连接并回 `ProbeOutcome`，`/detect` 回 `DetectOutcome`；三者都只过信任围栏，然后用真实
`ctx.webServer.register` 挂载、卸载时摘除。探测与推断失败一律 `200 + ok:false`，只有围栏类回 4xx。

| 文件 | 作用 |
| --- | --- |
| `src/routes/index.ts`（新增） | 面清单：`makeRoutes({ readers, probe, detect })` 返回三条 `exact` 路由 + `ROUTE_DEFS`；不触 `ctx` |
| `src/routes/status.ts`（新增） | `GET /api/dsh-open-design-mcp/status` → 200 `StatusView`（只由 `readStatus(readers)` 产出） |
| `src/routes/test.ts`（新增） | `POST …/test` → 200 `ProbeOutcome`；无可用配置时给 `ok:false` 失败支，不起子进程 |
| `src/routes/detect.ts`（新增） | `POST …/detect` → 200 `DetectOutcome`（不写入、不提交草稿） |
| `src/routes/shared/route-face.ts`（新增） | 面内共用助手：错误码闭集 `RouteErrorCode` + 满键状态表 + `writeRouteError`（信封 `{ error: { code, detail } }`） |
| `src/shared/routes.ts`（新增） | 跨半区契约：`OPEN_DESIGN_MCP_ROUTES`（`as const`，`/api/dsh-open-design-mcp/{status,test,detect}`）+ `OpenDesignRouteDeps` |
| `src/index.ts`（改写） | 接住 `assemblePlugin` 交出的 `readers`，新增路由挂载 effect（注册三条 / 卸载摘除），注入 `probe`（`runProbe(ctx, server, 15000)`，常量 = `DEFAULT_PROBE_TIMEOUT_MS`）与真实 `detect` |
| `tests/routes/index.spec.ts`（新增） | 14 条用例：装配挂载 / 三端点真实 HTTP 直接请求 / 三类围栏 / 失败仍 200 |
| `tests/stubs/dsh-host-webserver.ts`（新增） | `vitest.config.ts` 早已声明该替身；注册表 + `dispose` 摘除 |

逐条对应 `tasks.md:143–150`：

1. **四文件 + 面清单**：三个动作文件各自恰含一条带 `path` 的路由定义；`routes/index.ts` 只 import 同面
   动作文件，**不** import `behaviors/`（R-1-CM-NAME-5 面 barrel 约束），故 `readStatus` 由 `routes/status.ts`
   直连 `behaviors/status.ts`（票面「动作文件可直连 behaviors」）。路径常量另落 `src/shared/routes.ts`，
   满足 R-1-HS-ROUTE-2「路径字面量只落 `src/shared/`」，同时供 3.4 客户端复用。
2. **装配点注入**：`apply` 先 `assemblePlugin` 取 `readers`，再把 `{ readers, probe, detect }` 交给
   `makeRoutes`；配置一律经 `readers`（`readStatus(readers)`、`readers.getResolved()`），路由不另读
   `enabled` / `rawConfig`；`StatusView` 只在 `readStatus` 一处产出。
3. **路由挂载 effect**：注册与 disposer 收拢在同一条 `ctx.effect` 内（`'dsh-open-design-mcp: routes'`），
   3.1 的配置读取与注册逻辑一行未动（`apply` 只在其后追加）。
4. **响应语义**：`/status` → `StatusView`；`/test` → `ProbeOutcome`；`/detect` → `DetectOutcome`；探测 / 推断
   失败 200 + `ok:false`；403 非信任来源、405 错方法（仅 POST 动作）、413 超长 body（`content-length` >
   共享库 64 KiB 上限，回包后 `req.resume()` 排空）。
5. **`/status` 不测 413**：它是 GET、无 body，且按 design.md:559 的错误列只有 403，故该动作连 405 分支都不设。

另外两处为满足既有标准而做的取舍（见文末「待裁决」）：`/test` 在「无配置 / 解析失败」时给
`{ ok:false, stage:'connect', timedOut:false, message }`（`ProbeOutcome` 是设计指定的唯一响应形态）；
`probe` 绑定 `{ log: ctx.logger.info }`，让 design.md:650「探测结果写一条插件日志」有落点。

### 第 2 轮整改（评审裁决：路径口径走 A，按 `R-1-HS-ROUTE-2` 改）

变更前的前缀（`/api/open-design-mcp/*`，仅作追溯刻度）全量改为 `/api/dsh-open-design-mcp/*`，一批同步、不留并存：

| 文件 | 位置 | 改动 |
| --- | --- | --- |
| `packages/dsh-open-design-mcp/src/shared/routes.ts` | :6 注释、:21–23 三个常量 | 前缀加 `dsh-`；注释改为「按 R-1-HS-ROUTE-2 的 `/api/dsh-<pkg>/<action>`，与 design.md:559–561 同口径」 |
| `packages/dsh-open-design-mcp/src/routes/status.ts` | :2、:21 | 模块与工厂注释里的端点 |
| `packages/dsh-open-design-mcp/src/routes/test.ts` | :2、:62 | 同上 |
| `packages/dsh-open-design-mcp/src/routes/detect.ts` | :2、:39 | 同上 |
| `.kiro/specs/…/design.md` | :138–140（目录树注释）、:559–561（路由端面表） | 6 处路径，只改口径 |
| `docs/limits/open-design-mcp.md` | :24 | 前缀（全仓唯一其余落点） |
| `packages/dsh-open-design-mcp/tests/routes/index.spec.ts` | :204–206 | 新增断言 `Object.values(OPEN_DESIGN_MCP_ROUTES).every(p => p.startsWith('/api/dsh-open-design-mcp/'))` |

`README.md:83–91` 的核实结论：**没有该口径可改**——包内 `packages/dsh-open-design-mcp/README.md` 共 82 行、无路由表；
根 `README.md:83–91` 是「一键卸载 / 单包安装」段，全文 `grep` 只有 :16 的插件卡头且不含路径。全仓 `grep` 旧前缀
只命中上面六个文件与 `packages/dsh-open-design-mcp/lib/**` 产物（`build` 已重建为新口径，未跟踪）。

第 4 点（客户端只引用常量）确认无需改动：`OPEN_DESIGN_MCP_ROUTES` 由 `src/shared/routes.ts` 导出，并经
`src/routes/index.ts` 再导出；3.4–3.7 可直接 `import { OPEN_DESIGN_MCP_ROUTES } from '../shared/routes.ts'`，
`lib/types/shared/routes.d.ts` 亦已随 `build` 产出新口径。

## 证据明细

### RED（先写测试，实现前跑）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1 > …/impl-3.2-red.log 2>&1` → **RC=1**

```
FAIL  tests/routes/index.spec.ts [ tests/routes/index.spec.ts ]
Error: Cannot find module '../../src/routes/index.ts' imported from .../tests/routes/index.spec.ts
 Test Files  1 failed | 11 passed (12)
      Tests  130 passed (130)
```

新面尚不存在，故 14 条断言一条都没跑起来；其余 11 个既有 suite 保持全绿（说明 RED 只由本票测试引起）。

### GREEN（实现后）

| 验证 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | 12 files / **145 tests passed**（其中 `tests/routes/index.spec.ts` 15 条，含本轮补的路径前缀断言）；`impl-3.2-green1.log`、`impl-3.2-test.log`、`impl-3.2-round2-test.log` |
| 类型检查 | `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 无输出；`impl-3.2-typecheck1.log` |
| 构建 | `pnpm -C packages/dsh-open-design-mcp build` | 0 | `tsc -p tsconfig.build.json && tsdown`；`impl-3.2-build.log` |
| 仓检 | `pnpm check:repo` | 0 | 扫描 18 段 / 10 包全过（faces 段零命中）；`impl-3.2-check-repo.log`、`impl-3.2-check-repo-final.log` |
| 格式 | `node_modules/.bin/oxfmt <9 个新建/改动文件>`；`node_modules/.bin/oxfmt --check packages` | 0 / 0 | 591 files 全部格式正确、零命中；`impl-3.2-oxfmt.log`、`impl-3.2-oxfmt-check.log` |

**faces 段自证（判什么、确实在判）**：faces 子项四（`R-2-CM-PKG-7`）以「动作文件集合 = 面 `index.ts` 相对
导入集合」判清单一致性，动作面目录只取 `tools` / `commands` / `routes`，且排除面 `index.ts` 与面内
`shared/**`。我用一个临时动作文件 `src/routes/zz-tmp-probe.ts` 做负例：`pnpm check:repo` → **RC=1**，
命中 `R-2-CM-PKG-7: 动作文件未进清单 …/src/routes/index.ts`（`impl-3.2-check-repo-faces-negative.log`）；
删除该文件后复跑 → **RC=0**（`impl-3.2-check-repo-final.log`）。即本票三个动作文件都已在清单内、
`routes/shared/` 按豁免不计入动作文件。

### 用例覆盖（`tests/routes/index.spec.ts`，请求走真实 HTTP 交换）

装配层（`apply(ctx, config)` → 真实 `ctx.webServer.register` → `node:http` 服务器按 `exact` 路径分发）：

0. 路径常量全部落在 `/api/dsh-open-design-mcp/` 前缀下（第 2 轮补，防口径再漂移）。
1. 注册三条 `exact`，路径与顺序 = `status` / `test` / `detect`。
2. 卸载后路由表为空（effect disposer 生效）。
3. `GET /status` → 200 + `StatusView`（`connected` / `toolCount:12` / `command`）。
4. 空配置时 `GET /status` → 200 + `idle`（无 `command` 键）。
5. 三条路由的非信任来源（`Host: evil.example`）→ 403 `loopback-denied`。
6. `test` / `detect` 错方法（GET）→ 405 `method-not-allowed`。
7. `test` / `detect` 超长 body（64 KiB + 1）→ 413 `body-too-large`。
8. 空配置时 `POST /test` → **200 + `ok:false`**（`stage:'connect'`、`timedOut:false`），不起子进程。
9. `POST /detect` 走装配点构造的真实实现 → 200 且 `ok` 为布尔（不假设本机是否装了 Open Design）。

handler 语义层（`makeRoutes` + 注入桩，仍走真实 HTTP）：

10. 探测成功 → 200 + 完整 `ProbeOutcome`（`toolCount` / `toolNames` / `endpoint` / `durationMs`）。
11. 探测失败（`stage:'connect'`、`timedOut:true`）→ **200**，body 即该失败支（4.2）。
12. 推断失败（`endpoint-missing`）→ **200** + `ok:false`（2.4）。
13. 推断成功 → 200 + `DetectOutcome`（结果只进草稿）。
14. handler 内抛出 → 500 信封 `{ error: { code:'internal', detail } }`，不穿出到宿主（ROUTE-7）。

需求映射：2.1（`/detect` 回填连接参数）、4.1（`/test` 用当前保存配置建连）、4.3（`/test` 有 15000 ms 预算、
恒回包不挂起）、5.3（失败态同样可通过 `/test` 触发一次测试）。

### 待裁决（CONCERNS）

1. **路径口径（已裁决）**：评审第 1 轮否决后用户裁决走 A，本票已按 `R-1-HS-ROUTE-2` 的
   `/api/dsh-<pkg>/<action>` 改为 `/api/dsh-open-design-mcp/{status,test,detect}`，并同批同步 design.md 与
   `docs/limits/open-design-mcp.md`，补了前缀断言兜住再漂移；条款侧不改。
2. **design.md 目录树（125–150 行）与实际文件面仍有一类差异**：缺 `behaviors/assembly.ts`（3.1 已落），
   也未列本票新增的 `src/shared/routes.ts` 与 `src/routes/shared/route-face.ts`（本轮只按裁决同步了路径口径，
   未增补文件清单）。两者都有标准出处：路径字面量必须落 `src/shared/`（ROUTE-2）；面 `index.ts` 不得 import
   同包其它面（R-1-CM-NAME-5），而 faces 段显式豁免面内 `shared/**`，`dsh-figma-mcp` / `dsh-cost-panel`
   两处样板同形。
3. **`/status` 无 405 分支**：design.md:559 的「错误」列只列 403，故 `POST /status` 亦回 200 + `StatusView`。
   若期望 405，需先改 design 再补一条用例。
4. **`/test` 的两条自拼失败文案**（「尚未保存可探测的配置」/「配置无法解析，请先修正后再测试」）不由 2.4 的
   `runProbe` 产出——缺配置时仍需落在 `ProbeOutcome` 联合内。3.4 / 3.7 若按 `stage` 走字典兜底，需知道这两条
   `message` 已存在。
5. **探测日志绑定**：`index.ts` 给 `runProbe` 注入 `{ log: (line) => ctx.logger.info(line) }`（2.4 只提供缝），
   对齐 design.md:650；若认为日志应归别的票，删该参数即可，路由语义不受影响。
