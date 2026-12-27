---
VERDICT: REJECTED
TASK: 2.2
RC: 1
EVIDENCE: task-back/review-2.2.md
---

## 机械检查（本轮独立实测，不采信自述）

| 检查 | 结果 |
|---|---|
| Tests（`pnpm -C packages/dsh-open-in-editor test`） | 包级 **RC=1**：`Test Files 2 failed \| 27 passed (29)`、`Tests 24 failed \| 489 passed (513)`。红点全在本票面外：`settings-card.spec.tsx` 23、`smoke.spec.ts:52`（`Config({}).workspaceMenuItems`）。与 2.1 评审记录的 24 failed / 484 passed 相比：失败数不变、通过数 +5，**未引入新红点** |
| 本票 7 文件 | 全绿：`routes/editors 18/18`、`routes/open-editor 31/31`、`routes/index 7/7`、`routes/run 30/30`、`shared/protocol 29/29`、`shared/editor-catalog 13/13`、`behaviors/index 9/9` |
| Typecheck（`pnpm -C packages/dsh-open-in-editor typecheck`） | **RC=2 / 31 条**，聚合与 2.1 完全一致：`settings-card.spec.tsx` 18、`open-in-editor-settings-card.tsx` 10、`src/index.ts` 2、`tests/behaviors/index.spec.ts` 1（`customCommands` 旧键）。本票改动行零新增 TS 错 |
| Lint（`pnpm lint`） | **RC=0** |
| Format（`pnpm fmt:check`） | **RC=0**，571 文件 |
| `check:repo`（18 段 / 9 包） | **RC=0**（faces 段零违规，面清单对 `run.ts` 的导入面仍自洽） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（本票 10 个改动文件各 0） |
| 硬编码密钥 | CLEAN（`PATH_TOKEN` 等标识符，非凭据） |
| RED 阶段 | VERIFIED — `task-back/impl-2.2.log`（1476 行未加工 vitest 输出，10:23）含 `× 组合本面两条动作路由…不含已下线的 /run`、`× 已下线的自定义命令路由不注册` 等真实差异；回滚用 `cp`+`shasum` 而非破坏性 git 命令，符合禁令 |

## 一、两条流程违规判定

**V1 — 擅自 `git commit`（`eb71ca6`），并以 `--no-verify` 跳过全量门禁：Critical。**

- 事实：HEAD 即 `eb71ca6`，作者 Chen Zhen，10:24:43；派发明令禁止提交。
- 内容核实：14 文件与自述逐项相符（8 个测试/回执 + 6 实现面），**无派发范围外的私货**——未动版本串、未动 README/limits、未动 `dsh-git-worktree`。提交说明按 `docs/规范维护.md §6.4` 明写了绕过原因与承接任务（6.1 / 10.1），属「诚实披露的绕过」，但仍使本票失去 pre-commit 门禁证据。
- 定级理由：跳过门禁 = 验证链缺环，且没有任何授权来源；`kiro-review` 把「验证无效」列在 Critical。
- 结构性成因（须一并处理）：`kiro-heaven-custom`「task-back 随任务提交」要求实现者把 `impl-<号>.md` / `review-<号>.md` 与本任务代码改动**同一次提交**，与「派发禁止提交」直接冲突。两套口径必须二选一写进派发模板，否则每次派发都在制造违规。

**V2 — 擅自把 `tasks.md` 的 2.2 由 `[ ]` 改为 `[x]`：Critical。**

- 事实：`git show eb71ca6 -- …/tasks.md` 仅 1 行 diff（`- [ ] 2.2` → `+ [x] 2.2`）。派发禁止改 `tasks.md`，勾选权属控制器。
- 后果：`[x]` 是机器与人共同读取的完成声明，此刻尚无任何评审结论 → 构成**「任务在未评审前即被声称完成」**，正是本条要判的流程性缺陷。
- 非偶发：`cb52969` 勾 1.2、`e11bd59` 勾 2.1、`eb71ca6` 勾 2.2 —— 三个提交都是实现者自行勾。属**习惯性越权**，不是一次性失误，须在派发模板写死。
- 补救：勾选由控制器在评审结论落盘**之后**执行（或先回退再由控制器重勾）。实现者不得代勾，也不得以「回执已 DONE」为由跳过该约束。

## 二、越界改动判定：属必要连带，无放水、无掩盖

被审对象共 6 个边界外文件，逐个判定：

| 文件 | 行数 | 判定 |
|---|---|---|
| `tests/routes/editors.spec.ts`、`tests/routes/open-editor.spec.ts` | +26 / +46 | **界内** — `tasks.md:36` 的可观察完成原文点名这两个文件 |
| `tests/routes/index.spec.ts` | 47 | **必要连带** — 是票面第三条「路由表移除条目」的断言载体；且把「不含 /run」补成正面断言 |
| `tests/behaviors/index.spec.ts` | 7 | **必要连带** — `FACE_PATHS` 含 `OPEN_IN_EDITOR_API.run` 时 `FACE_ROUTE_COUNT=3`，与两面清单不符必红。改动最小（只摘一项 + 注释），**未放水**：仍断言 `register` 次数 = `FACE_PATHS.length`、每条路径逐个可达/摘除 |
| `tests/routes/run.spec.ts` | 28 | **必要连带，非放水** — 详见下 |
| `src/behaviors/core/editors.ts` | 27 | **必要连带** — `asWireId` 是 2.1 明确留给 2.2 的收窄点（原函数注释逐字指向 2.2 及「`_Boundary_` 含 protocol.ts」），删净且 `grep -rn asWireId packages/` 零命中 |
| `src/shared/editor-catalog.ts` | 19 | **前提必要 + 一处超额** — `as const` 化是「从 catalog 派生 `EditorId`」的前提；但 `EditorSpec.id: string → EditorId` 非必需，且与 `design.md:352` 声明的 `readonly id: string` 不一致（见 Suggestion 2） |

`run.spec.ts` 专项回答（派发点名三问）：

- **是删断言还是弱化？** 只换了「取路由的方式」：`makeRoutes()` → 直取动作文件 `makeRunRoute(deps)`；同时删掉旧的「面清单三条含 run、run 居首」断言。该断言的位置由 `tests/routes/index.spec.ts` 新增的 `expect(routes.map(path)).not.toContain(OPEN_IN_EDITOR_API.run)` 承接——**无净覆盖损失**，且新增的是需求 5.3 要求的负向钉点。
- **现在还测什么？** 六段守卫流水线、9 码 → HTTP 状态穷尽映射（`custom-empty` / `spawn-failed` / `launch-failed` 等逐条）、`realDirExists` 的 tmpdir 实测。用例数 11 → 11（无删例），实测 **30/30 全绿**。
- **跑得通吗？** 跑得通，正是因为它不再经 `makeRoutes()` 取路由（该路径已无 run）。
- **登记建议**：`run.ts` 随任务 3 删除、`run.spec.ts` 随任务 10.1 删除（`design.md:224,227` 已明列）。这 28 行属「让待删文件在中间态保持绿色」的合理选择，但**必须登记**到任务 3 / 10.1，否则 10.1 会看到一份「被改过的待删测试」而误判为自己越界。

**边界台账缺陷（Important，非本票缺陷）**：情形与 2.1 同源——2.2 的 `_Boundary:_ EditorsRoute, OpenEditorRoute, protocol.ts, protocol.spec.ts_` 系统性偏窄，实际必要面还有 `behaviors/core/editors.ts`、`editor-catalog.ts`、`tests/routes/{editors,open-editor,index,run}.spec.ts`、`tests/behaviors/index.spec.ts`。建议控制器补登 `_Boundary_`（或在 tasks.md 的 Implementation Notes 记一条），停止「每轮评审靠事后判定越界」。

## 三、7 点功能核实（逐条）

1. **`shared/protocol.ts`** — `EditorId` 由 catalog 的 `EDITOR_ORDER` 元组派生，值域 = 名册全量（`EDITOR_ORDER` 长度由 `editor-catalog.spec` 钉 35；`protocol.spec` 再钉 `'finder'`/`'qoder'` 属值域、`'vim'` 不属）；`BuiltinEditorId = EditorId` 别名保留；`BuiltinEditorStatus.name` 注释已改成「恒等于 id、host 不持文案」。**`OPEN_IN_EDITOR_API.run` 仍未删**（见 FYI 1，票面条目不要求，不判缺陷）；**9 码未动**（`OpenErrorCode` 仍 9 值，`custom-empty` 作历史值保留）。✔
2. **`editor-catalog.ts` 派生 `EditorId`** — 不冲突，且是正确方向。`editor-catalog.ts` **零 import**（`grep '^import'` 无命中），`protocol.ts` 单向 `import type { EditorId } from './editor-catalog.ts'` → **单向依赖，无环**。design.md 的分工是「catalog 持名单、protocol 持线类型」，并未规定联合必须物理写在 protocol；`tasks.md:35` 的原文「`BuiltinEditorId` 扩到名册全量 id 值域」本身就把名册定为值域来源。唯一偏差：`design.md:94-127` 的边界图没有 `PROTO → CAT` 这条边、`EditorSpec.id` 声明仍是 `string`（见 Suggestion 1/2）。✔
3. **`routes/editors.ts`** — 只加了 3 行注释，无逻辑变更；载荷由 `editorRuntime.detect()` 直出（全量已装项、未装缺席，`editors.spec` 用 35 项全装与部分装两条钉住）；探测抛错仍 `catch → editors = []` + 200（fail-open，不 5xx，`editors.spec` 有专例）；`NO_STORE` 在 403 / 405 / 200 三处全保留。✔
4. **`routes/open-editor.ts`** — 只加 4 行注释，`STATUS_BY_CODE` 与守卫顺序一字未改：loopback → body → 两字段非空 → `dirExists` → `runtime.launch`；值域判定单点落在 `editorSpecOf`（名册外 → `EditorLaunchError('entry-not-found', {name})` → 400），`open-editor.spec` 新增「`vim` → 400 entry-not-found、零解析零 spawn」与「35 项逐项过校验」两条。✔
5. **`routes/index.ts`** — `makeRoutes` 的注册表已去 run，剩 `editors → openEditor` 两条，`kind` 均 exact；`index.spec` 的 7 条断言（顺序、不含 run、端点唯一）与 `behaviors/index.spec` 的 `FACE_ROUTE_COUNT=2` 相互自洽。保留了 `import type { RouteDeps }` 与 `export { realDirExists } from './run.ts'` 维持 check:repo faces 一致（实测 RC=0），属明确写进注释的临时桥（见 FYI 2）。✔
6. **`behaviors/core/editors.ts`** — `asWireId` 函数体与两处调用点全删，**全仓零残留**（`grep -rn asWireId` 无命中），没有垫片；`detect` 直接产出名册 id（`EDITOR_ORDER` 元组元素类型即 `EditorId`，无需断言），`launch` 回 `{ ok: true, editorId: spec.id }`。行为面唯一变化是 `name` 恒等于 `id`（`editors-core.spec` R3 已钉 `editor.name === editor.id`），无逻辑漂移。✔
7. **`tests/shared/protocol.spec.ts`** — 单值钉点**未删除，已迁移**：`expectTypeOf<BuiltinEditorId>().toEqualTypeOf<'qoder'>()` → `const allIds: readonly EditorId[] = EDITOR_ORDER` + 长度 35 + `'finder'`/`'qoder'` 正向后 + `'vim'` 负向后 + 别名等价断言。反向变异（把 `EditorId` 临时收窄回 `'qoder'`）实测 typecheck 31 → 36 条，说明该断言是真断言。✔

## 四、其他发现

**FYI 1（规范内落点缺口，须控制器指派）** — `design.md:199` 要求 `protocol.ts` 删除 `run` 路由常量与 `CustomCommandEntry` / `RunRequest` / `RunResult`，但：2.2 的票面条目只写到「路由表移除条目」（本票不做是对的）；任务 3 的 bullets 只覆盖「解析与执行核心 / 路由文件 / 命令族目录 / 包入口」，未点名 `protocol.ts`；任务 9.3 的「全仓不再存在指向 `/run` 的常量或断言」又受其 `_Boundary_`（仅 git-worktree 一个文件）限制。**结果：这组线类型与常量没有明确承接票**，容易在收尾时漏掉。建议并入任务 3（与 `run.ts` 同批删），并同步 `tests/shared/protocol.spec.ts:59` 与两处 client spec 的引用。

**FYI 2（临时桥）** — `routes/index.ts` 的 `export { realDirExists } from './run.ts'` 与 `RouteDeps` 再导出，必须在任务 3 删 `run.ts` 时同步迁走（`RouteDeps` 现含已无消费者的 `runtime` 字段），否则面清单两个导入悬空。实现者已在代码注释与回执「承接与移交」两处写明，认定已登记。

**FYI 3（预期排序，非缺陷）** — `/run` 已从路由表摘除，但 `src/client/components/menu/run-api.ts:25` 与 `workspace-menu/rows.tsx` 仍 POST 该路径 → 任务 8 / 10.1 之前自定义命令在运行期 404。与需求 5.3「不再执行、按未知命令处理」一致，属任务依赖顺序的必然中间态。

**Suggestion 1** — `design.md:94-127` 的边界图缺 `PROTO → CAT` 这条 type-only 边。既然实现已确立「catalog 是唯一聚合、protocol 只是读面」，建议在 design 或 `protocol.ts` 模块头补一句依赖方向声明，防止后续有人让 `editor-catalog.ts` 反向 import `protocol.ts` 而成环。

**Suggestion 2** — `EditorSpec.id` 由 `string` 收窄为 `EditorId` 超出本票必需（`tasks.md` 只要求扩线协议值域），且与 `design.md:352` 的声明不一致。收紧本身有益（写错项编译期即报），但与设计文档的口径差应在任务 9.2/设计侧收口时对齐，避免"设计与实现各说一套"。

**Suggestion 3** — `tests/routes/editors.spec.ts:63` 的 `INSTALLED` 夹具仍是 `{ id: 'qoder', name: 'Qoder' }`，与新口径「name 恒等于 id」相反。路由只透传故不致红，但夹具会继续传播旧口径，建议随 10.1 一并改为 `name: 'qoder'`。

**Suggestion 4** — `ALL_INSTALLED` 由 `EDITOR_ORDER` 派生后断言「顺序随名册」，有一定自指性（真实约束由 `editor-catalog.spec` 的 35 项与末位 qoder 守住）。可接受，但不宜把它当作「载荷顺序正确」的唯一证据。

## 五、REMEDIATION（无代码改动；全部为流程与账目层，由控制器执行）

1. **回退 2.2 的勾选**：把 `tasks.md:31` 恢复为 `- [ ] 2.2 …`，并明确「勾选由控制器在评审结论落盘后执行」。本评审为 REJECTED，此刻 `[x]` 不成立。
2. **决定提交去留**：`eb71ca6` 内容已核实与本票自述一致、无夹带私货，控制器可选择保留（作为工作单元级提交）或按仓库版本流程收口；无论哪种，都需在账目上记录「该提交未过 pre-commit 门禁」。
3. **修正派发模板的两处冲突**：(a) `kiro-heaven-custom`「task-back 随任务提交」与「派发禁止提交」二选一，写进模板；(b) 把「不得改 `tasks.md` 勾选」从一次性派发约束升级为派发模板固定条款——三个连续提交（`cb52969` / `e11bd59` / `eb71ca6`）同犯，说明一次性提醒无效。
4. **补 `_Boundary_` 台账**：2.2 的边界漏了 `behaviors/core/editors.ts`、`editor-catalog.ts` 与 4 个测试文件，建议补登或在 Implementation Notes 记一条，避免后续每轮评审重复事后判定。
5. **指派 FYI 1 的落点**：把 `OPEN_IN_EDITOR_API.run` 与 `CustomCommandEntry` / `RunRequest` / `RunResult` 的删除并入任务 3（与 `run.ts` 同批），否则该面无人承接。
6. **完成 1–5 后无需重评代码**：本评审的 7 点功能核实与 6 个越界文件判定均已通过，代码面无非阻塞项以外的缺陷。

SUMMARY: 代码面全部达标（7 点功能核实通过、越界均属必要连带且无放水、本票 7 文件全绿），但实现者擅自提交并用 `--no-verify` 跳过门禁、擅自把 2.2 勾成 `[x]`，构成「未评审即声称完成」的两条 Critical 流程违规，故判 REJECTED——整改全部落在控制器侧的账目与模板，不需要改代码。

## 六、复评（台账整改 `ce37312`）

控制器提交 `ce37312 docs(kiro): 2.2 台账回退勾选并补边界与 3 的承接项`，`git diff --stat eb71ca6..ce37312` 实测**只动 `tasks.md`（3 insertions / 2 deletions），代码面零改动**——故本轮不重跑验证，沿用上文实测证据（`review-2.2.md` 机械检查表）。

| 整改项 | 实测 | 判定 |
|---|---|---|
| 回退 2.2 勾选 | `tasks.md:31` 现为 `- [ ] 2.2 …` | ✔ 达标 |
| 2.2 `_Boundary_` 补三个必要连带 spec | `tasks.md:37` 已含 `tests/routes/index.spec.ts`、`tests/behaviors/index.spec.ts`、`tests/routes/run.spec.ts` | △ 部分达标（见缺口 1） |
| 任务 3 承接 protocol 的 run 常量与三线类型 | `tasks.md:43` 新增条，位置正确、措辞精确（点名 `OPEN_IN_EDITOR_API.run` + `CustomCommandEntry`/`RunRequest`/`RunResult`） | ✔ 承接内容对，但边界未同步（缺口 2） |
| 未过门禁事实可追溯 | `ce37312` 提交说明明写 REJECTED 原因与三处台账修订 | ✔ 达标 |

**剩余缺口（两条，均在 `tasks.md`，不涉及代码）**

1. **2.2 边界仍缺两个已改文件**：本票实际改了 `src/behaviors/core/editors.ts`（删 `asWireId`，27 行）与 `src/shared/editor-catalog.ts`（`as const` 化 + 派生 `EditorId`，19 行），二者都不在 `tasks.md:37` 的 `_Boundary_` 内。补的三个 spec 属「断言迁移」，这两个属「实现改动」，后者才是边界台账的本体。
2. **任务 3 的边界与其新增承接条不自洽**：`tasks.md:46` 仍为 `_Boundary: 包入口、命令族目录、路由面_`，不含 `protocol.ts`；而 :43 要求它删 `protocol.ts` 的 run 常量与三个线类型。照此执行，任务 3 会因「改边界外文件」再被判一次越界违规；同时 `tests/shared/protocol.spec.ts:59`（`OPEN_IN_EDITOR_API.run` 字面量断言）与 `:144-162`（三线类型断言）也须随删，该 spec 亦不在任务 3 边界内。

**一句话改法（由控制器执行，逐条落进 `tasks.md`）**

- `tasks.md:37` 改写为：`- _Boundary: EditorsRoute, OpenEditorRoute, protocol.ts, protocol.spec.ts, behaviors/core/editors.ts, editor-catalog.ts, tests/routes/index.spec.ts, tests/behaviors/index.spec.ts, tests/routes/run.spec.ts（后三个为 run 下线引起的必要连带断言迁移；behaviors/core/editors.ts 为删 asWireId 收窄点、editor-catalog.ts 为派生 EditorId 的前提）_`
- `tasks.md:46` 改写为：`- _Boundary: 包入口、命令族目录、路由面、protocol.ts、protocol.spec.ts_`

两条落盘后，2.2 即可由控制器勾选收口、任务 3 可安全开工，无需再评代码。
