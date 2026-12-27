---
STATUS: DONE
TASK: 2.2
RC: 1
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- `shared/editor-catalog.ts`：`EDITOR_ORDER` 由 `readonly string[]` 改为 `as const` 元组，新增派生的 `EditorId`（值域 = 名册全量 id，不再另写联合）；`EditorSpec.id` 收窄为 `EditorId`。
- `shared/protocol.ts`：`EditorId` 改由 catalog 派生并再导出，`BuiltinEditorId` 保留为其别名（旧引用不孤立）；`BuiltinEditorStatus.name` 注释改为「恒等于 id、host 不持文案」；三处 `BuiltinEditorId` 引用迁到 `EditorId`。
- `behaviors/core/editors.ts`：删掉 2.1 留的 `asWireId` 收窄点（值域已是名册全量，`detect` / `launch` 直接产出名册 id）。
- `routes/index.ts`：面清单移除 `/run`（改为 `import type` 保留依赖面与 `realDirExists` 一致性，等 `tasks.md` 3 连动作文件一起移走）。
- `routes/editors.ts` / `routes/open-editor.ts`：载荷口径（至多 35 项、未装缺席）与 id 值域（名册全量、无第二张映射表）的注释落定。
- 测试：`protocol.spec.ts` 单值钉点迁到全量值域 + 别名断言；`editors.spec.ts` 补全量/部分已装两条；`open-editor.spec.ts` 补「名册外 id → entry-not-found」与 35 项逐项过校验；`routes/index.spec.ts` 断表内不含 `/run`；`routes/run.spec.ts` 改直取动作文件；`behaviors/index.spec.ts` 的路由集合改两条。

> 目录：变更摘要 L8｜证据明细 L19（测试 L21 / RED L27 / typecheck L34 / 门禁 L39 / 反向变异 L51）｜承接与移交 L55

## 证据明细

### 测试（`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`，原始输出 `/tmp/t22-final2.log`）

- **包级 `RC=1`** —— 回执首段取本行。`Test Files 2 failed | 27 passed (29)`、`Tests 24 failed | 489 passed (513)`。
- 本任务六个测试文件全绿（**子集口径，非包级**）：`routes/editors 18/18`、`routes/open-editor 31/31`、`routes/index 7/7`、`routes/run 30/30`、`shared/protocol 29/29`、`shared/editor-catalog 13/13`。
- 剩余红点与 2.1 同源、归属未变：`tests/client/components/settings/settings-card.spec.tsx` 24 tests / 23 failed（旧四键，6.1 承接）；`tests/smoke.spec.ts` 2 tests / 1 failed，失败行 `smoke.spec.ts:52` 的 `Config({}).workspaceMenuItems`（10.1 承接）。本任务未触碰这两处的承接面。

### RED 阶段（原始输出 `task-back/impl-2.2.log`）

先落断言、后改实现两步走：

1. **测试先行**（`/tmp/t22-red.log`）：新断言对着 HEAD 的实现跑，`routes/index.spec.ts` 2 条红——`expected [ '/api/dsh-open-in-editor/run', …(2) ] to deeply equal [ …(2) ]`，正是「面清单还带 run」的差异。
2. **实现回滚**（`task-back/impl-2.2.log`，1476 行原始 vitest 输出）：四个实现文件全部 `git show HEAD:<path>` 回滚、测试保持新版，跑全包得 `Test Files 4 failed | 25 passed (29)`、`Tests 29 failed | 484 passed (513)`。回滚覆盖了 `/run` 在表内、`EditorId` 收窄回单值、`asWireId` 存在三件事，证明新断言确实钉住了本次改动。还原用「先 `cp` 到 `/tmp` 备份 → 回滚 → 跑 → `cp` 回」，`shasum -a 256 -c` 四文件 **OK**（逐字节相同），未用任何破坏性 git 命令。

### typecheck（`pnpm -C packages/dsh-open-in-editor typecheck`，原始输出 `/tmp/t22-tc2.log`）

- **`RC=2`，31 条 TS 错误**，聚合与 2.1 完全一致、承接归属不变：`tests/client/components/settings/settings-card.spec.tsx` 18、`src/client/components/settings/open-in-editor-settings-card.tsx` 10、`src/index.ts` 2、`tests/behaviors/index.spec.ts` 1（`customCommands` 旧键）。
- 本任务改动的 6 个文件零 TS 错误（按文件聚合里不出现）。

### 门禁与跨包回归

| 命令 | RC |
|---|---|
| `pnpm lint` | 0 |
| `pnpm exec oxfmt --check packages scripts`（571 文件） | 0 |
| `pnpm check:repo`（18 段 / 9 包） | 0 |
| `pnpm -C packages/dsh-git-worktree test -- --maxWorkers=1` | 0（40 文件 / 940 用例全绿） |
| `pnpm -C packages/dsh-git-worktree typecheck` | 0 |

`check:repo` 的 `faces` 段零违规：面清单对 `run.ts` 保留 `import type` + `realDirExists` 再导出，清单指向的动作文件集合仍与磁盘一致，删路由与删文件不在同一次改动里，中间态不破门禁。

### 反向变异（值域断言是真断言）

把 `EditorId` 临时改成 `'qoder'`（`protocol.ts` 备份到 `/tmp/protocol.ts.bak`）：typecheck 报错从 31 条升到 **36 条**，新增 5 条分别落在 `tests/shared/protocol.spec.ts`（2）、`tests/routes/editors.spec.ts`（1）、`src/shared/protocol.ts`（1）、`src/behaviors/core/editors.ts`（1）——其中 `protocol.spec.ts` 的 `const allIds: readonly EditorId[] = EDITOR_ORDER` 与新值域断言正是红的来源。还原后 `shasum` **RESTORED=IDENTICAL**。

## 承接与移交

- **`tasks.md` 3 承接**：`src/routes/run.ts`（动作文件，仍含 `RouteDeps` 定义与 `realDirExists`）、`RouteDeps.runtime` 字段、`behaviors/core/command.ts`、`commands/` 目录、`src/index.ts` 的 `registerCommands` 与 `commands` inject。本任务只把 `/run` 从**路由表**摘掉（票面第三条原文），文件删除不越界。
- **`RouteDeps` 落点**：`routes/run.ts` 删除时，`RouteDeps` 与 `realDirExists` 需一并迁到兄弟动作文件（`routes/editors.ts` 或新建 `routes/shared/`），否则面清单的两个导入会悬空；本任务在 `routes/index.ts` 的注释里写明了这一衔接。
- **10.1 承接**：`tests/routes/run.spec.ts` 随 `run.ts` 删除（现仍直取 `makeRunRoute` 全绿）；`tests/behaviors/index.spec.ts` 的 `customCommands` 旧键引用（TS 错误 1 条）。
- **未新增错误码 / 未改 9 码表**：`custom-empty` 作历史值保留，`protocol.ts` 的码表与 `STATUS_BY_CODE` 均未动。
