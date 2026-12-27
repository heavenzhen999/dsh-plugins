---
STATUS: DONE
TASK: 1.5
RC: 2
EVIDENCE: task-back/impl-1.5.md
---

> RC=2 取最后一次验证命令（包级 `typecheck`）的退出码：那是本仓 1.x–4.x 的**预期中间态**（回绿点 5.1）。
> 同批其余门禁：全包 `test` RC=1（67 失败，逐条落在承接票，见 E5）、`fmt:check` RC=0、四个新增用例 RC=0。
> 全包失败集与基线**逐条一致**（新增红点 0 / 消失红点 0），`typecheck` 错误身份 26/26 与基线一致。

## Task Brief

**验收标准（ticket 1.5 逐条）**

| # | 票面要求 | 判定 |
|---|---|---|
| A1 | 宿主注入面补齐「读文件」「跑带输出的子进程」「用户主目录」三项，缺省走真实系统能力，测试可替换；只扩注入面缺省，不动组合根装配 | `EditorInternals` 加 `readFile` / `run` / `home`（均可选）+ `resolveInternals()` 填真实缺省；`src/index.ts`、`routes/index.ts` 未改 |
| A2 | 路由依赖面补图标存储注入点，**本票只做可选**（缺省不填） | `RouteDeps.iconStore?: IconStore`；不填时行为不变（图标路由仍自建） |
| A3 | 线协议只改注释（启动目标的按平台语义），不改字节形状 | `protocol.ts` diff 全为注释行，字段名 / 类型 / 顺序零变化 |
| A4 | 集合不变量断言：终端族名单 ≡ `group:'terminal'` 的 id 集合（一份真源两种读取） | **1.1 已落地**，本票核实并复跑取证（`tests/shared/editor-catalog.spec.ts:234-244`） |
| A5 | 全包测试跑一次，失败清单逐条落在已登记承接票内，且无本票引入的类型错误 | 67 条全部落在 4.1 / 4.2 / 5.1 / 5.2 / 6.1 / 6.3；typecheck 新增 0 条 |

**完成定义**：RED 先红（4 例 + 2 条类型错误）→ GREEN 全绿；无 TODO/FIXME/TBD、无桩；注入面缺省为真实现（真读文件 / 真跑子进程 / 真取 homedir）；`fmt:check` RC=0。

**设计约束**：`design.md` EditorRuntime:533（`EditorInternals` 扩 `readFile`/`run`/`home`，均可选有真实缺省）、IconStore:571-579、File Structure:188-202（`route-deps` 增 `iconStore`）、Boundary Commitments:31/46-50。边界 = EditorRuntime / route-deps / protocol_（本票不进 EditorCatalog）。

**验证方式**：票面权威命令（单包 `test` 恒跑全包 + `--maxWorkers=1`、单包 `typecheck`、单文件快验、`pnpm fmt:check`）。

## 变更摘要

1. `src/behaviors/core/editors.ts`：`EditorInternals` 加三项可选注入项 `readFile` / `run` / `home`；新增 `ResolvedInternals` 与 `resolveInternals()`，把未注入项填成真实系统实现（`fs/promises` UTF-8 读、异步 `execFile` 回 stdout、`os.homedir()`），失败一律抛、由调用方逐条 catch。
2. `src/routes/shared/route-deps.ts`：`RouteDeps` 加**可选** `iconStore?: IconStore`，缺省不填（转发给 `makeIconsRoute` 与转必填归 5.1）。
3. `src/shared/protocol.ts`：两处 `resolved` 注释改为「启动目标按平台语义」（macOS = 应用包路径 / 其余 = 可执行路径）；零字节形状变化，`35 项` 口径注释留给 6.1 未动。
4. `tests/behaviors/editors-core.spec.ts`：新增「宿主注入面缺省」3 例（真读临时文件 / 真跑当前 node 子进程 / 真取 homedir；替身逐项替换；失败即抛）；文件头注释就地限定「真实 IO 仅末组」。
5. `tests/routes/index.spec.ts`：新增 1 例（`iconStore` 注入与不注入都构造同三条路由）。
6. 集合不变量：核实 1.1 已满足，本票**未改** catalog 与该 spec（复跑 46 例全绿取证）。

## 证据明细

### E1 · RED（先红）

- `CI=true npx vitest run tests/behaviors/editors-core.spec.ts --maxWorkers=1` → **RC=1**，`Tests 31 failed | 3 passed (34)`：新增 3 例均 `TypeError: resolveInternals is not a function`（基线 28 例同批仍红）。
- `pnpm typecheck` → **RC=2，26 → 28 条**，新增恰好 2 条：`TS2305 … has no exported member 'resolveInternals'`、`TS2353 … 'iconStore' does not exist in type 'RouteDeps'`。

### E2 · GREEN（后绿）

- `CI=true npx vitest run tests/behaviors/editors-core.spec.ts tests/routes/index.spec.ts --maxWorkers=1` → **RC=1**，`Tests 30 failed | 11 passed (41)`（= 基线 28 + routes/index 基线 2；新增 4 例逐条 ✓）。
- `pnpm typecheck` → **RC=2，28 → 26 条**（回到基线）。
- `pnpm fmt:check` → **RC=0**（首跑 RC=1 仅命中本票新增的两个 spec 文件，`oxfmt` 写入后复检通过）。

### E3 · 集合不变量（票面第 4 条：已满足，非本票新增）

`CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` → **RC=0，46 passed (46)**。
锚点 = `tests/shared/editor-catalog.spec.ts:234-244`「终端族与命令行组集合相等（design.md 不变量：一份真源、两种读取）」：双向逐项相等 + 长度 8 + 无重复 + 族内每项 `EDITOR_SPECS[id].group === 'terminal'`。故本票**不需要**补断言（1.1 已落地），未改该文件。

### E4 · 线协议只改注释（票面第 3 条）

`git diff src/shared/protocol.ts` → 3 处 `+` 块全为 JSDoc：`BuiltinEditorStatus` 条目行、`BuiltinEditorStatus.resolved`、`OpenEditorResult.resolved`；无字段增删、无类型 / 字段名 / 顺序变化。`name: '35 项'` 相关注释按 6.1 承接未动。全文见 log [11]。

### E5 · 全包跑一次 + 失败清单归属核对（票面第 5 条）

`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → **RC=1**，`Tests 67 failed | 469 passed (536)`（基线 67 / 465 / 532：差异恰为本票新增的 4 个用例）。
失败名单与基线 `comm` 双向比对：**新增红点 0 条、消失红点 0 条**（名单逐字相同）。逐条归属：

| 承接票 | 条数 | 文件与性质 |
|---|---|---|
| 4.1 运行时重写 + harness 扩注入项 | 28 | `tests/behaviors/editors-core.spec.ts`：依赖旧 `EditorSpec` 字段（`candidates`/`macApp`/`macDeveloper`）与旧启动语义 |
| 4.2 图标三平台取用 | 9 | `tests/behaviors/icons.spec.ts`：`macExecutable` 反查退役 + `IconStore` 返回形态 |
| 5.1 组合根装配 / 路由表 | 2 | `tests/routes/index.spec.ts`（真实运行时 × 路由、路由表） |
| 5.2 路由级集成测试 | 3 | `tests/routes/editors.spec.ts`(2) + `tests/routes/open-editor.spec.ts`(1，名册 35 项值域) |
| 6.1 结算判据 + 基数 35→34 断言 | 12 | `locales`(2)、`app-labels`(5)、`editors-api`(1)、`icon.spec.tsx`(1)、`protocol.spec.ts`(1)、`visible-editors`(2) |
| 6.3 三处菜单与服务面断言 | 13 | `open-in-app-menu`(4) + `service-face`(6) + `workspace-menu`(3) |

合计 28+9+2+3+12+13 = **67**，无票外项。注：票面字面只写「4.1 / 5.1」，实际已登记承接票为 4.1 / 4.2 / 5.1 / 5.2 / 6.1 / 6.3（`tasks.md:113` 明示 6.1 承接 `protocol.spec.ts` / `locales.spec.ts` / `editors-api.spec.ts` / `icon.spec.tsx` 的基数断言，6.3 承接三处菜单断言）——逐条仍在已登记范围内。

### E6 · 类型错误零新增

`pnpm -C packages/dsh-open-in-editor typecheck` → **RC=2，26 条**；与基线错误集做「去行号归一」比对：`diff` 为空（错误身份 26/26 完全一致，仅因插入代码导致行号位移）。全文见 log [10]。

### 代码路径清单（本票全部改动，5 文件 +2 证据文件）

- `packages/dsh-open-in-editor/src/behaviors/core/editors.ts`（注入面三项 + `resolveInternals`）
- `packages/dsh-open-in-editor/src/routes/shared/route-deps.ts`（可选 `iconStore`）
- `packages/dsh-open-in-editor/src/shared/protocol.ts`（仅注释）
- `packages/dsh-open-in-editor/tests/behaviors/editors-core.spec.ts`（+3 例，头注释就地限定）
- `packages/dsh-open-in-editor/tests/routes/index.spec.ts`（+1 例）
- `.kiro/specs/20261121-open-in-app-cross-platform/task-back/impl-1.5.md` / `impl-1.5.log`

### 自审

- 无 TBD/TODO/FIXME（`git diff | rg 'TODO|FIXME|TBD|XXX'` 零命中）；无桩：三项缺省分别是 `fs/promises.readFile` / 异步 `execFile`（带 10s 超时 + 8MiB 输出上限）/ `os.homedir()`，测试用临时目录与 `process.execPath` 真跑，不依赖 PATH 上装了什么。
- 未改 `tasks.md` / `design.md`，未创建 git 提交，未越出边界（未碰 `editor-catalog.ts`、未碰 `src/index.ts` / `routes/index.ts` 装配）。
- 未重跑全包 test：注释收紧（仅 `editors-core.spec.ts` 文件头与 `route-deps.ts` 注释）后只复验了受影响的两个 spec + typecheck + fmt（log [12]），无代码语义变化。
