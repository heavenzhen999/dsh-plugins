---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-3.1-red.log, impl-3.1-green1.log, impl-3.1-green2.log, impl-3.1-test.log, impl-3.1-typecheck.log, impl-3.1-typecheck2.log, impl-3.1-build.log, impl-3.1-oxfmt-check.log, impl-3.1-check-repo.log, impl-3.1-green3.log, impl-3.1-green4.log, impl-3.1-mutation.log
---

# 任务 3.1 回执 — 装配插件配置与启动注册（PluginEntry）

## 变更摘要

插件从「占位空实现」变为可装配的 PluginEntry：读配置 → 未启用跳过 → 解析 → 注册，volatile 写入按新值
重放，失败转状态、不阻断启动，并把路由要读的三件读数（`getResolved` / `getViews` / `getMountError`）
组装成一个只读服务面。三处包内文件：

| 文件 | 作用 |
| --- | --- |
| `packages/dsh-open-design-mcp/src/behaviors/assembly.ts`（新增） | 装配体：`assemblePlugin(ctx, config): StatusReaders`，含读数面、注册重放、effect 清场、volatile 订阅 |
| `packages/dsh-open-design-mcp/src/index.ts`（改写） | 组合根：`name` / `inject` / `Config` 再导出 / `apply`；`apply` 转调装配体 |
| `packages/dsh-open-design-mcp/tests/behaviors/assembly.spec.ts`（新增） | 21 条集成测试，管理器与 `ctx` 全部以桩替换 |

实现要点（逐条对应 `tasks.md:130–137`）：

1. **消费 1.5 的 schema，不重复定义**：`behaviors/config.ts` 原样不动；装配体只取该 schema 实例过一遍后的
   取值形态（`VolatileConfig` 两个 `.get()` 引用，缺省 `ConfigSchema({})`），`src/index.ts` 仍原样再导出
   `Config`（R-1-HS-CFG-1）。
2. **两字段现取、不缓存**：`getResolved()` 每次都 `cfg.enabled.get()` / `cfg.rawConfig.get()` 并重新
   `parsePastedConfig`。写入后读到的必是新值，测试④ 用「改原文 → 只派发事件」钉住。
3. **服务面**：`assemblePlugin` 返回 `StatusReaders`（`getResolved` / `getViews` / `getMountError`），
   3.2 在 `apply` 内直接消费，路由不另读配置（`behaviors/status.ts` 的 `readStatus(readers)` 即可产出
   `StatusView`，本票测试全部经它观察状态）。
4. **`inject = ['webServer']`**：只声明路由要挂的服务，**不声明 `tools`**（本插件不注册模型工具）。
5. **订阅 `loader/volatile-update`**：收到后按新值重解析并 `mountServer` 重注册；旧注册的注销在 2.5 内部完成。
   `getResolved` / `getViews` 因「现取」天然刷新，不另存缓存（与票面第 2 条同源）。
6. **失败转 `getMountError()`**：`mountServer` 回 `ok:false`（同名冲突 / 管理器缺席）时写入其 `message`，
   成功注册或不该注册时清空。状态折叠据此判 `failed`，界面不会卡在「连接中」。
7. **`getViews()` 扁平化**：`mcpManager.list()` 取 `name === 'open-design'` 的嵌套条目，`state` 透传、
   `connected` 支带 `toolCount`、`reason` 取 `lastError`（缺失时**不写该键**）。
8. **失败不阻断 + 空原文落 idle**：解析失败只转 `unparsed`；启用但原文为空（含纯空白）→ `parsed === null`
   → 折叠为 `idle`（`hasConfig=false`）。

**与票面的一处结构偏离（非行为偏离）**：实现没有写在 `src/index.ts` 内，而是落
`src/behaviors/assembly.ts`、由 `apply` 转调。原因两条门禁：`R-1-CM-NAME-5` 的包入口值导出白名单只允许
`name` / `inject` / `apply` / `Config`（导出 `assemblePlugin` 会红），`R-1-CM-TEST-8` 要求留根测试横跨
两个面（`tests/index.spec.ts` 只 import 包入口会红）。初版曾被这两条各命中一次，输出原文为
`R-1-CM-NAME-5: 包入口导出了白名单外的值符号 assemblePlugin` 与 `R-1-CM-TEST-8: 留在 tests/ 根但只 import
单一面，应下沉到该面目录`；修复后复跑通过（`logs/impl-3.1-check-repo.log` 存的是通过版本）。`_Boundary: PluginEntry_`
未变：装配职责与文件面仍归 PluginEntry，只是拆出一个可测模块。

未触碰：`src/behaviors/config.ts`、`src/behaviors/{status,registration,probe,autodetect}.ts`、`src/shared/*`、
`src/client/**`、`src/routes/**`（3.2 归口）、`tasks.md`；未提交；未跑 `pnpm check:all`。

## 证据明细

### 1. RED（先写测试、后写实现）

`pnpm -C packages/dsh-open-design-mcp exec vitest run tests/index.spec.ts --maxWorkers=1`
→ `Tests 18 failed | 1 passed (19)`，RC=1。失败原因是功能缺失：`assemblePlugin` 尚未存在（`TypeError:
assemblePlugin is not a function`），唯一通过的一条是「`apply` 未给配置时不注册」——占位 `apply` 空实现恰
好满足「未启用不注册」，实现后仍保持绿。全文：`logs/impl-3.1-red.log`。

### 2. GREEN（六条可观察完成逐条对应用例）

测试文件 `tests/behaviors/assembly.spec.ts`（21 条，全绿；第 1 轮评审后补两条，见第 7 节）：

| 票面条目 | 用例（原文标题） |
| --- | --- |
| ① 未启用不注册 | `未启用时不调用管理器注册，管理器里没有条目`、`未启用时已存原文仍被解析（parsed 非空，供设置页预览）`、`启用但原文为空：不注册，状态落 idle 且 hasConfig=false` |
| ② 解析失败不注册且 `unparsed` | `解析失败不注册，状态为 unparsed 并带失败分类`、`非法 JSON 同样只转状态，不抛错` |
| ③ 重启后按保存配置重放 | `新会话（新管理器）装配即按已存配置注册，无需重新粘贴` |
| ④ volatile 写入不重跑 apply 仍换新值、同名只一条 | `改原文后由 loader/volatile-update 驱动重注册：命令换新值、同名仍只一条`（另断言旧 disposer 恰调 1 次、`getResolved` 读到新命令）、`写入停用后重跑即注销，管理器里不留条目`、`启用由假变真（只改开关）即注册：判据是挂在 volatile 事件上，而非 apply 时的初值`、`首次保存（enabled 与 rawConfig 同一次一起写）→ 管理器恰好一条且用新值` |
| ⑤ `ok:false` → `getMountError()` 非空，换成功桩后清空 | `管理器拒绝注册时原因进 getMountError()，状态 failed`、`换成可用管理器后重跑即清空 getMountError()`、`管理器缺席（宿主未装 mcp-manager）时同样给可读原因，不抛错` |
| ⑥ `lastError` → `reason`，缺失为 `undefined` | `lastError 被映射进 reason`、`缺 lastError 时 reason 为 undefined（键不出现，非空串）`、`connected 支带出 toolCount`、`只取本插件的条目；别的服务器条目不进视图`、`管理器缺席时回空数组` |
| 入口一致性 | `apply 与 assemblePlugin 行为一致：启用且解析成功即注册`、`apply 未给配置时按 schema 默认值（未启用）不注册` |

夹具纪律：配置桩是**可变引用**（`get()` 每次读当前值、`write()` 模拟设置页），实现若缓存快照，④ 与 ⑥ 会立即红；
管理器桩只实现真实语义（同名同步抛错、条目表、disposer 删条目、`list()` 回嵌套 `{name, configured, status}`，
`api-findings.md` 第二、三项）。

### 3. 门禁命令（全部落盘、RC 见行）

| 命令 | RC | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0（11 文件 / 130 tests 全绿） | `logs/impl-3.1-test.log` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0（`tsc --noEmit` 无输出） | `logs/impl-3.1-typecheck2.log` |
| `pnpm -C packages/dsh-open-design-mcp build` | 0（`lib/index.js` 16.62 kB） | `logs/impl-3.1-build.log` |
| `node_modules/.bin/oxfmt <三个改动文件>` | 0 | — |
| `node_modules/.bin/oxfmt --check packages` | 0（582→583 文件全合规，零命中） | `logs/impl-3.1-oxfmt-check.log` |
| `node scripts/check-repo.mjs`（额外自查，票面未要求） | 0（18 段 / 10 包通过） | `logs/impl-3.1-check-repo.log` |

另：`pnpm -C packages/dsh-open-design-mcp exec vitest run tests/behaviors/assembly.spec.ts --maxWorkers=1`
单文件复跑 RC=0（`logs/impl-3.1-green2.log`）。

### 4. 设计约束对照

- `design.md:382–384`：`apply` 次序读配置 → 未启用跳过 → 解析 → `mountServer`；`ctx.effect` 卸载调 disposer；
  「插件存在期间最多一个 disposer」由 `dispose` 单变量 + 2.5 内部先注销保证。
- `design.md:390–398`：`ResolvedConfigView` 与 `getResolved()` 的契约照实现；未启用时 `parsed` 仍可非空（有用例）。
- `design.md:499–513`：`ManagedServerView` 与 `StatusReaders` 三方法照实现；`getViews()` 由 `list()` 扁平化。
- `design.md:186`：保存永远先于注册；解析失败不阻塞启动；注册重放由 `loader/volatile-update` 驱动。

### 5. CONCERNS（非阻断，请评审注意）

1. **解析失败时同时注销旧注册**：票面只要求「解析失败不注册」。实现里 `sync()` 在「未启用 / 原文空 / 解析失败」
   三支统一 `disposeRegistration()`，理由是「管理器里留着一条与当前配置不一致的连接」比「工具仍可用但界面报未解析」
   更矛盾（停用注销是 3.3 明文）。若评审认为解析失败应保留旧注册，改一行即可（把该支拆开）。
2. **`assemblePlugin` 的落点**：`src/behaviors/assembly.ts` 不在 `design.md:127–153` 的目录树里（树里 behaviors 只有
   五个文件）。这是门禁倒逼的结果（见上「结构偏离」）。若要求与 design 目录树逐字一致，需在 `design.md` 补一行，
   或改由入口导出（会红 `R-1-CM-NAME-5`）——两条路都要控制器裁决，本票按「门禁优先」落地。
3. **`getResolved()` 每次调用都重解析**：单次 `JSON.parse` 量级，路由每请求一次可忽略；换来的是「绝无跨 volatile
   快照」。若后续出现高频轮询，可在此加 memo（须以 `rawConfig` 原文为键，不得缓存跨 update）。
4. **`getViews()` 不吞 `manager.list()` 抛错**：上游 `list()` 只读内存 Map、不抛；`behaviors/status.ts` 的折叠次序
   已保证「挂载错误优先」的分支不触碰视图。若未来上游改为可能抛错，折叠路径应在此处兜底（3.2 的 500 面）。
5. **测试文件落在 `tests/behaviors/`**：因 `R-1-CM-TEST-8`（留根测试须横跨两面）。它与被测模块同目录、镜像 `src/`
   布局，但语义上是装配层测试；若评审要求更贴切的位置，需先裁决该门禁的口径。

### 6. 自审清单

- 六个票面条目逐条有用例，且都能说出「哪处生产代码改动会让它红」（见第 2 节表格）。
- 变异自证：把「enabled 为假就提前 return、连 volatile 订阅也不挂」加进装配体后，两条新增用例变红（`2 failed | 19 passed`），其余 19 条仍绿；验完已复原（`logs/impl-3.1-mutation.log`）。
- 无 mock 替身逻辑进入生产代码：`assemblePlugin` 真实调用 `mountServer` / `parsePastedConfig` / `manager.list()`；
  桩只在测试文件内。
- 三个改动文件无 `TODO` / `TBD` / `FIXME`（`rg` 零命中）。
- 无 `any`、无新增运行时依赖、无 `env` 值进日志（`disposeRegistration` 只记 disposer 的错误原文）。
- 未改 `tasks.md`、未提交、未越界（3.2 的路由、3.4–3.7 的 client 组件均未触碰）。

### 7. 第 1 轮评审整改与变异自证（2026-11-18）

评审结论：REJECTED（一条 Important）——「`enabled` 由假变真」这条主通路没有用例。实现与 design 均无需改动，
只补入库用例。两条都落在 ④ 组：

| 用例 | 咬住的缺陷 |
| --- | --- |
| `启用由假变真（只改开关）即注册：判据是挂在 volatile 事件上，而非 apply 时的初值` | 未启用装配 → 只 `write({ enabled: true })` + 派发事件 → `register` 恰 1 次、`entries` 恰 1 条且命令为 `COMMAND`、`getMountError()` 为 `null`、状态 `connecting`。实现若在入口「enabled 为假就提前 return（连 volatile 订阅也不挂）」，此条必红。 |
| `首次保存（enabled 与 rawConfig 同一次一起写）→ 管理器恰好一条且用新值` | 从 schema 默认值（`enabled=false`、`rawConfig=''`）起，一次 `write` 两个字段（requirement 3.2 / 3.5 的首次保存形态）→ `register` 恰 1 次、`entries.size === 1`、命令为新写的 `/opt/od/bin/first-save`、`getMountError()` 为 `null`、`readStatus` 的 `enabled` / `hasConfig` / `command` 三项同步。 |

**变异自证**（验完已复原，工作区无残留）：

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| 变异前 | `vitest run tests/behaviors/assembly.spec.ts --maxWorkers=1` | RC=0，21 条全绿（`logs/impl-3.1-green3.log`） |
| 加变异：`assemblePlugin` 的 `const seam = …` 之前插入 `if (!cfg.enabled.get()) return { getResolved, getViews, getMountError }` | 同上 | RC=1，`2 failed | 19 passed`——**恰为两条新用例**（`logs/impl-3.1-mutation.log`） |
| 复原后 | 同上 | RC=0，21 条全绿（`logs/impl-3.1-green4.log`） |

变异后的红榜就是「设置卡首次保存永久失效」这个后果的可执行证据：其余 19 条（含 ④ 组的「改原文」「停用」）
在变异下仍全绿，说明旧用例集确实漏掉了这条主通路。
