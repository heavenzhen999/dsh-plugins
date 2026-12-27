---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/logs/review-3.1-test-round2.log, review-3.1-typecheck-round2.log, review-3.1-build-round2.log（复评，21 条用例 / 130 tests）；首轮日志 review-3.1-test.log、review-3.1-test-with-probe.log、review-3.1-check-repo.log、review-3.1-lint.log、review-3.1-oxfmt.log
---

# 任务 3.1 评审（装配插件配置与启动注册 / PluginEntry）

评审日 2026-11-18（首评 REJECTED → 整改 1 轮 → 复评 APPROVED）。实现真实、边界干净、六条「可观察完成」各有断言，机械门禁全绿；首评驳回的唯一理由（测试面缺「启用 false → true」的 volatile 写入方向，F1）已由两条新用例闭合，并经我自己跑两个变异复验。

## 发现明细

### F1（首评 Important → 复评已闭合）`enabled` 的 false → true 写入方向无用例

- 首评时的位置：`packages/dsh-open-design-mcp/tests/behaviors/assembly.spec.ts` ④ 组，全包 volatile 写入只有两处（改 `rawConfig`、`enabled` true → false），其余用例在装配期间不再改 volatile。
- 首评时的后果：若实现写成「`apply` 时 `enabled` 为假就提前 `return`，连 `loader/volatile-update` 订阅都不挂」，19 条仍全绿——①②③ 起始即未启用且从不启用，④⑤⑥ 起始即已启用。而这条错法直接打断主流程：设置卡首次保存时 `enabled` 与 `rawConfig` 同时从默认值写出（requirement 3.2 / 3.5，tasks.md:134），用户会看到「保存成功但工具永远不出现」。
- **复评核实（我自己复现，未采信实现者自述）**：
  - 新用例两条，在 ④ 组 :294–310（`启用由假变真（只改开关）即注册`）与 :312–330（`首次保存（enabled 与 rawConfig 同一次一起写）`）。
  - 变异 A（在 `const seam` 前插入 `if (!cfg.enabled.get()) return { getResolved, getViews, getMountError }`，即「未启用就不挂订阅」）：`2 failed | 128 passed (130)`，红的**恰好**是这两条，别处零红（`task-back/logs/review-3.1-mutA.log`）。
  - 变异 B（把 `getResolved` 里的 `cfg.enabled.get()` 换成 `apply` 时的 `enabledSnapshot`，即「缓存开关快照」）：`3 failed | 127 passed`（`task-back/logs/review-3.1-mutB.log`），红的是这两条**加上**原「写入停用后重跑即注销」——两个方向互补，合起来钉死「每次现取、订阅不依赖初值」。
  - 复原后 `md5` 与变异前逐字一致（`474da1c31f978fa8f42501e263a0c25b`），`grep enabledSnapshot` 零命中，`assembly.ts` 仍 176 行、`:111` 为 `const enabled = cfg.enabled.get()`。
- 断言硬度（逐项核）：:296 起始 `register` 未调用、`entries.size === 0`；:305–309 `register` 恰 1 次、`entries.size === 1`、`command === COMMAND`、`getMountError() === null`、`readStatus().state` 为 `{ kind: 'connecting' }` ——**五项全断言**。:314 起始未注册；:318 两字段一起写；:321–329 `register` 恰 1 次、`entries.size === 1`、命令为新值 `first-save`、`getMountError() === null`、`readStatus` 的 `enabled` / `hasConfig` / `command` 三项 —— 唯一的留白是第二条不再重复断言 `state`（已由第一条覆盖同一路径），不构成缺口。
- 结论：**闭合**。首评要求的两件事（两个方向都有用例、断言够硬）均达成。

### F2（Suggestion）`assemblePlugin` 的落点未回写 design 目录树

- `design.md:127–153` 的树里 `behaviors/` 只列五个文件，实际新增 `behaviors/assembly.ts`。
- 我核了两条门禁的确切口径：`scripts/check-repo.mjs:648–667` 的 `ALLOWED_FACADE_VALUES = {name, inject, apply, Config}`（导出口会红，所以装配体不能挂在入口）；`scripts/check-repo.mjs:1097–1132` 的 `R-1-CM-TEST-8` 只判 `tests/` **根**上只 import 单一面（可归面只有 `src/client/` 与 `src/index.ts`）的用例——把测试放 `tests/behaviors/` 后这条根本不适用，故实现者把 TEST-8 列为「落点理由」偏宽，真正的硬约束只有 NAME-5。
- 结论：这是「门禁倒逼的实现细节」，**不是行为偏离**，但 design 的树该同步补一行（现状 description 写「`index.ts`：apply：解析配置 → 注册 → effect 清理」已与代码不符）。归 `Suggestion`，建议随 3.2 收口一并补，不必为本票返工。

### F3（Suggestion）`getViews()` 不吞 `list()` 抛错——建议用一条用例固定现行行为

- 临时探针 P3 实测：桩 `list()` 抛错时，`getViews()` 抛出、`readStatus()` 同样抛出（`review-3.1-test-with-probe.log`），即异常会一路冒到 3.2 的路由，成为 500。
- 上游 `mcp-manager/src/index.ts:269–277` 的 `list()` 是纯内存读（`Object.keys` / `Map` / `Object.hasOwn`），现实抛错路径不存在，故不构成阻断。
- 建议（3.2 线）：在路由层兜住，或在本票补一条「`list()` 抛错 → `readStatus` 抛错」的用例，把现行行为钉住，避免以后有人误以为装配层兜过底。

### F4（FYI）三处已裁决，记录口径

1. **解析失败时一并注销旧注册（CONCERN ①）**：不是偏离。`design.md:176` 的保存流程原文即「注销旧注册 → 重新解析」，`:382` 亦写「收到后先 `dispose` 旧注册、再用新值重放」；且界面保存前有需求 1.2 的校验，坏原文只可能来自手改 patch 文件。故「原文已坏就别把旧连接留在管理器里继续显示成功」是对的，保留现状。
2. **`lastError` 为空串时 `reason: ''`**：`flattenView` 用 `typeof lastError === 'string'` 判存在，空串会写成 `''`（非 `undefined`）。上游 `McpConnectionStatus.lastError` 不会给空串（`api-findings.md` 第三项），实际不可达；不改也行。
3. **`mcpManager` 缺席只在 apply 与 volatile-update 两个时刻重试**：宿主若在本插件之后才挂 `mcpManager`，界面会长驻 `failed` 直到下一次配置写入。当前 profile 形态下 `mcp-manager` 是宿主核心插件，不可达。

### 机械检查（我自己跑的，未采信实现者自述）

| 检查 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | RC=0，11 文件 / 128 tests 全绿（`review-3.1-test.log`） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | RC=0（`review-3.1-typecheck.log`，无输出） |
| `pnpm -C packages/dsh-open-design-mcp build` | RC=0（`review-3.1-build.log`） |
| `pnpm lint`（oxlint，`--deny-warnings`） | RC=0，本包零命中（`review-3.1-lint.log`） |
| `pnpm check:repo` | RC=0，18 段 / 10 包（`review-3.1-check-repo.log`） |
| `oxfmt --check` 三改动文件 | RC=0（`review-3.1-oxfmt.log`） |
| TBD/TODO/FIXME/HACK/XXX | 零命中 |
| 硬编码凭据 grep | 零命中 |
| 边界面 | 只有 `src/index.ts`（改）、`src/behaviors/assembly.ts`（新）、`tests/behaviors/assembly.spec.ts`（新）；`config.ts` / `shared/*` / 2.x behaviors / `routes/` / `client/**` 零改动 |
| RED 证据 | 存在且可信：`task-back/logs/impl-3.1-red.log` 尾部 `Tests 18 failed | 1 passed (19)`，失败原因 `TypeError: assemblePlugin is not a function` |

## 逐条核实

1. **volatile 现取**：`getResolved()`（assembly.ts:109–114）每次 `cfg.enabled.get()` / `cfg.rawConfig.get()` 并重新 `parsePastedConfig`；`sync()` 只调 `getResolved()`，装配体内无任何 `let` 快照（`dispose` / `mountError` 两个变量与配置无关）。我构造的实际组合——起始 `enabled=false`、原文已在、只写 volatile 改 `enabled=true`、不重跑 `apply` → **管理器内真的注册上**（探针 P1 绿）；另测「停用 → 再启用」条目恢复且 `register` 恰两次（P2 绿）。
2. **volatile-update 重注册**：订阅挂在 `ctx.on('loader/volatile-update', …)`（assembly.ts:169–173），回调即 `sync()`（重解析 + 重调 `mountServer`）。上游语义核对：`vendor/loader/lib/types/config/entry.js:174` 按 `self[Context.filter] = (owner) => owner.fiber === fiber` 逐条目派发，故本监听器只收到**本条目**的 volatile 变更，不会因别家设置写入而抖动；`deepEqual(ref.get(), source.get())` 相同值不派发，无意义保存不会空转重挂。断言质量抽查「假绿」：桩 `register` 对同名同步抛错，若 2.5 未先注销旧注册，第二次注册必抛 → `ok:false` → 条目命令仍是旧值，:288 的 `command === '/opt/od/bin/new'` 会红；若装配体缓存了快照，同一条也会红。**断言确实咬住了实现**，不是空壳。
3. **`getMountError()`**：`ok:false`（同名冲突/管理器拒绝）与 `mcpManager` 缺席两条路径都经 `mountServer` 的 `{ ok:false, message }` 写入（assembly.ts:142–151），成功注册（:143–147）与「不该注册」（:136–139）都清空。用例 ⑤ 三条分别覆盖「拒绝 → 非空」「换健康管理器重跑 → 清空」「管理器缺席 → 含 mcp-manager 文案且不抛」。
4. **`getViews()`**：只取 `item.name === SERVER_NAME`（`'open-design'`，shared/server.ts:18）；`flattenView` 把 `status.state` 透传、`connected` 支带 `toolCount`、`reason` 取 `lastError` 且**缺失时不写该键**（不是 `''`、不是 `'unknown'`，用例 :347–355 断言 `'reason' in view === false`）。`cleanup` 支（`failed` + 只带 `result`、无 `lastError`）与本用例走的是同一行 `typeof lastError === 'string'` 分支，结构上已覆盖。管理器缺席回 `[]`。
5. **`inject`**：`export const inject = ['webServer'] as const`，无 `tools`（index.ts:40–47），注释写清「MCP 工具由 mcpManager 挂载」。`import type {} from '@deepseek-ai/dsh-host-webserver'` 为类型面且该包在 dev/peer 两侧已声明。
6. **CONCERNS ①（解析失败注销旧注册）**：见 F4-1，与 design:176 / :382 一致，**不是偏离**，无需整改。
7. **CONCERNS ②（落点）**：NAME-5 复核成立（`ALLOWED_FACADE_VALUES` 只四个符号），装配体确实无法挂在入口；TEST-8 的理由偏宽但不影响结论。design 目录树需补一行，见 F2。
8. **CONCERNS ③（不吞抛错）**：实测抛错穿透 `getViews` → `readStatus`；上游 `list()` 无抛错路径，风险≈0。见 F3，建议补用例或由 3.2 的路由兜住。
9. **六条「可观察完成」逐条点名**：①「未启用不注册」= :193–200；②「解析失败不注册且 `unparsed`」= :236–246（另有非法 JSON 不抛 :248–253）；③「重启后按保存配置重放注册」= :257–272；④「volatile 写入不重跑 apply、命令换新值、同名只一条」= :276–292（另断言旧 disposer 恰 1 次、`getResolved` 读新值）+ 停用注销 :294–304；⑤「`ok:false` → `getMountError()` 非空，换成功桩重跑后清空」= :308–328；⑥「`lastError` → `reason`，缺失为 `undefined`」= :339–355。**六条齐全、各自独立**。另票面 :137「启用但原文为空落 idle」= :211–218 亦有用例。
10. **边界**：未写路由（`src/routes/` 不存在）、未写 client 组件、未改 `config.ts` / `shared/*` / 2.x 五个 behaviors、未改 `tasks.md`——`git status --porcelain -uall` 只有三处预期改动加上回执 `.md`。`apply` 把 `assemblePlugin` 的返回值丢弃，3.2 在 `apply` 内取 `readers` 挂路由即可，无需返工本票。
11. **验证**：见上机械检查表，四项自跑全绿（test / typecheck / build / lint / check:repo / oxfmt 六项）。

## 整改验收（复评）

首评要求的一条整改（新增 `enabled` false → true 的 volatile 用例）已落地，并超额补了「首次保存」用例；两条都在 ④ 组、断言见 F1。

- 复评门禁（我自己跑）：`test --maxWorkers=1` RC=0（11 文件 / **130** tests，`review-3.1-test-round2.log`）、`typecheck` RC=0（`review-3.1-typecheck-round2.log`）、`build` RC=0（`review-3.1-build-round2.log`）、`check:repo` RC=0、`oxlint`（`--deny-warnings`）RC=0、`oxfmt --check packages/dsh-open-design-mcp` RC=0。
- 生产代码零改动：`git diff --stat` 仍只有 `src/index.ts`（33+/10−），`assembly.ts` md5 与首评一致；`git status --porcelain -uall` 只有三处预期改动加两个回执 `.md`。
- 无新增问题：测试文件无 `.only` / `.skip` / `TODO`；两条新用例都在 `afterEach` 的统一卸载下收场（模块级 `registration.active` 不留残）；新增用例未触碰他组语义，其余 19 条行号整体下移 38 行（+38 = 两条用例长度），可证明插入只在 ④ 组。
- 遗留非阻断项（不变，见 F2–F4）：design 目录树缺 `behaviors/assembly.ts` 一行（建议随 3.2 收口补）、`getViews()` 不吞 `list()` 抛错（上游无抛错路径，建议 3.2 路由兜或补用例）、`lastError` 空串与 `mcpManager` 晚挂两条 FYI。
