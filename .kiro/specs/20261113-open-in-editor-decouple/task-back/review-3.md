---
STATUS: DONE
VERDICT: APPROVED
TASK: 3
RC: 0
EVIDENCE: task-back/review-3.log
---

## 变更摘要

`RC` = `pnpm -C packages/dsh-open-in-editor test` 退出码（中间态：3 文件失败，见证据明细）。
任务 3 的五项交付（删命令运行时与命令族、入口去注册与 inject、protocol 去 run 面、9 码不动、faces 段零违规）全部到位；判 REJECTED 只因 `src/routes/open-editor.ts` 一处**新引入的事实错误注释**，属「接受前必须修的 Important」，不是范围违约。

## 第二轮：整改核实（控制器改注释）

`packages/dsh-open-in-editor/src/routes/open-editor.ts` 的 `git diff` 只有两处 hunk、均为 JSDoc 注释（依赖注释指向 `routes/shared/route-deps.ts`、状态表注释改写），无逻辑/类型/导入改动，未夹带其它改动。

- ①与 `editors.ts` 对比：`grep -rn 'STATUS_BY_CODE' src` 仍只命中 `open-editor.ts:47/:101`，`editors.ts` 无同名表——「没有同名表」成立。`editors.ts` 的错误出口是 `403 → writeJson({error:{code:'loopback-denied'}})`、`405 → writeHead`（无 body）、`200 → {editors}`，只处理这两个非 200 码，「只内联 403 与 405」成立。
- ②「入口值域相同」「错误出口不同」：打开路由的 `editorId` 值域确为名册全量（`open-editor.ts:14-16`，名册外由 `EditorRuntime.launch` 抛 `entry-not-found`），探测路由载荷亦为名册全量已解析项，两者覆盖面相同；错误出口确然不同（一方 9 码满键映射 + fail-open 200，另一方 403/405/200 三态）→「不共用状态映射」成立。
- ③唯一残留措辞瑕疵（Suggestion，非阻塞）：注释说「只内联 403 与 405，**不发行错误信封**」，但 403 这一支恰恰经 `writeJson` 发 `{ error: { code } }`（与 `writeCodeError` 同形），不发信封的只有 405。注释主旨（无同名表、不共用映射）正确且可由同文件自证，故不阻塞；建议后续顺手把该句收窄为「405 不发行错误信封」。

## 证据明细

### 六点判定

1. **`src/routes/shared/route-deps.ts`：必要、最小、在边界内。**
   先纠正任务描述的前提：`RouteDeps` 与 `realDirExists` 在删除前**不住在** `commands/shared/command-face.ts`，而是住在 `src/routes/run.ts`（`git show HEAD:.../routes/run.ts` 第 22–46 行）。`command-face.ts` 里的是命令面自己的 `OpenCommandDeps`（`runtime` / `entries` thunk / `dirExists`）与 `TEXT_BY_CODE` / `ok` / `fail` 等命令面私有物——两处都有 `dirExists` 字段，大约是描述混淆的来源。实现者的实际迁移（`routes/run.ts` → `routes/shared/route-deps.ts`）与文件实际位置一致。
   落点合规：`R-2-CM-PKG-7` 明文「跨动作共用的助手放该面下的 `shared/` 子目录（`tools/shared/`、`routes/shared/`），该子目录按 `R-1-CM-NAME-5` 不得有 `index.ts`」——本文件正是在 `routes/shared/` 下且不带 barrel，两条条款均满足。出界问题不存在：`routes/shared/` 属 `routes` 面目录，tasks.md 3 的 `_Boundary: 路由面_` 覆盖它；faces 子项四把面下 `shared/**` 排除在「动作文件」之外（`manifestActionPath`），故无需进面清单，实测零违规。
   最小：只含 `RouteDeps`（已去掉无消费者的 `runtime: CommandRuntime`）与 `realDirExists`（producer 在 `src/index.ts` 的 `makeRoutes({ dirExists: realDirExists, ... })`），无多余导出、无遗留 `CommandRuntime` 依赖。

2. **`src/routes/open-editor.ts`：无逻辑改动，夹带一处错误注释（REJECTED 的唯一依据）。**
   diff 只有两处注释（`+4 −2`），无任何逻辑/类型变化。第一处（依赖注释指向 `routes/shared/route-deps.ts`）正确；第二处把 `STATUS_BY_CODE` 的对照物从 `routes/run.ts` 改成 `routes/editors.ts`，并称「与 `routes/editors.ts` 同名表逐键一致」——**该表在 `editors.ts` 里不存在**：`grep -rn 'STATUS_BY_CODE' packages/dsh-open-in-editor/src` 只命中 `open-editor.ts:46` 与 `:100`；`editors.ts` 的 403 是内联字面量，405 连错误信封都不发（其注释明写「9 错误码集合是稳定契约，不为此新增码」）。结果是注释陈述了一个不存在的对照关系，会让后续维护者去找一份需要同步的表，或误判 `editors.ts` 也走 9 码映射。此为任务 3 新引入（HEAD 该行本指向真实存在的 `run.ts` 同名表）。

3. **删除彻底：host 面零残留，client 面残留属 5.x/8 边界。**
   `grep -rn '/api/dsh-open-in-editor/run|registerCommands' packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=1、零命中。`OPEN_IN_EDITOR_API.run` 的剩余命中全在 client 面：`src/client/components/menu/run-api.ts:25`、`tests/client/components/menu/service-face.spec.tsx:253,270`、`tests/client/components/menu/open-in-app-menu.spec.tsx:104,123`——均为 client 调用面，票面明令不动。`src/commands/` 与 `tests/commands/` 两个目录已整体消失（`ls` 报 No such file），不是空壳。host 面唯一残留是 `src/behaviors/config.ts:22` 的说明性注释提到旧键名，非代码引用。

4. **9 码未动，run 面已真删。**
   `src/shared/protocol.ts:76-85` 仍为 9 值、`custom-empty` 保留（注释「命中的条目 command 为空」原样）；`packages/dsh-plugin-shared/src/host/i18n/error-message.ts:37` 的 `custom-empty` 文案键未动；`custom-empty` 在 `open-editor.ts:51` 的满键表里仍在。`OPEN_IN_EDITOR_API` 只剩 `editors` / `openEditor` 两键，`CustomCommandEntry` / `RunRequest` / `RunResult` 三线类型整体删除。`tests/shared/protocol.spec.ts` 是**等量删除**而非弱化：`run` 精确字面量 1 例、三线类型 3 例全部移除，路由族键集断言由 `['run','editors','openEditor']` 改为 `['editors','openEditor']`（仍是逐字 `toEqual`），9 码 `toHaveLength(9)` 与逐项 `toEqual` 原样保留。

5. **「归 10.1 承接」站得住。**
   `tests/behaviors/index.spec.ts` 现在失败在文件级（0 test）：`Cannot find module '.../src/commands/open.ts' imported from .../tests/behaviors/index.spec.ts`（:17/:18），另 `vi.mock('../../src/behaviors/core/command.ts')`（:41）指向已删模块。`tests/smoke.spec.ts` 同因（:45/:46 动态 import）文件级失败。tasks.md 10.1 的原文与可观察完成都能覆盖：「含 `tests/smoke.spec.ts` 的配置四键契约断言与 `tests/behaviors/index.spec.ts` 的旧键引用」，且可观察完成为「包内测试全绿且**无「测试文件指向已删除模块」的孤儿**」——后半句正是本次两个文件的失败形态。故归属成立，无需另立承接票。

6. **`pnpm check:repo` faces 段零违规（自跑）。**
   `RC=0`，输出 `check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））`，无任何 `R-1-CM-NAME-5` / `R-2-CM-PKG-7` 条目。

### 机械检查

| 检查 | 结果 |
|---|---|
| `pnpm -C packages/dsh-open-in-editor test` | RC=1；24 文件：21 过 / 3 失败；415 用例：392 过 / 23 败。失败面 = `smoke.spec.ts`(0) / `behaviors/index.spec.ts`(0) / `settings-card.spec.tsx`(23)，全部落在 10.1 与 6.1 承接面，与基线一致 |
| `pnpm -C packages/dsh-open-in-editor typecheck` | RC=2；43 处 `error TS`，全在 client 面与两个孤儿测试文件（settings-card 19 + settings-card.tsx 13 + behaviors/index 4 + smoke 2 + service-face 2 + open-in-app-menu 2 + run-api 1） |
| `pnpm check:repo` | RC=0（见第 6 点） |
| `pnpm lint` | RC=0，oxlint 无告警 |
| 占位标记 / 密钥（改动与新增文件） | CLEAN（无 TBD/TODO/FIXME/HACK/XXX，无凭据） |
| 边界 | WITHIN（改动文件全在「包入口 / 命令族目录 / 路由面 / protocol.ts / protocol.spec.ts」之内；另含两处必要连带测试：`tests/routes/index.spec.ts` 与 `tests/behaviors/command-core.spec.ts` 等删除项，属命令族与 run 路由的配套） |

### 附注（不阻塞本判决）

- `tests/routes/editors.spec.ts:4`、`tests/routes/open-editor.spec.ts:4` 的注释仍以已删的 `routes/run.spec.ts` 作「先例照」，属指向已删文件的悬空说明（非 import，不影响运行），可并入 10.1 顺手改。
- `tests/client/components/menu/apps-api.spec.ts` 仍在盘（design.md 删除清单含 `apps-api.ts`），归属 5.1/10.1 的 client 面清理，不在任务 3 边界内。
