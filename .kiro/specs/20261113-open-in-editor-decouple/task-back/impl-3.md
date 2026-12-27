---
STATUS: DONE
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.log
---

## 变更摘要

- 删 `src/routes/run.ts`、`src/behaviors/core/command.ts`、`src/commands/` 整目录（index / open / open-list / shared/command-face / shared/open-input）；同批删 `tests/routes/run.spec.ts`、`tests/behaviors/command-core.spec.ts`、`tests/commands/*`。
- 新增 `src/routes/shared/route-deps.ts`：`RouteDeps`（去掉 `runtime`）与 `realDirExists` 从已删的 `run.ts` 迁入。落 `shared/` 而非面清单，因面 barrel 不得导入 `behaviors` 面（`R-1-CM-NAME-5`，首次改法即被 `check:repo` 拦下）。
- `src/index.ts`：去掉 `registerCommands` 调用、`commands` inject、`makeCommandRuntime` 与 `readEntries`，`inject` 收敛为 `['webServer', 'subprocess']`；`volatile-update` 钩子只保留路由重判。
- `src/shared/protocol.ts`：删 `OPEN_IN_EDITOR_API.run` 与 `CustomCommandEntry` / `RunRequest` / `RunResult`；9 码集合与 `custom-empty` 文案键原样保留；`command-not-found` 的注释指向改 `behaviors/core/editors.ts`。
- `tests/shared/protocol.spec.ts`：删 run 字面量断言与三线类型断言，路由族键集断言 `['run','editors','openEditor']` → `['editors','openEditor']`。
- `tests/routes/index.spec.ts`：去掉 `CommandRuntime` 替身、`RunResult` 导入与「/run 不注册」用例，`makeDeps` 只给 `{ dirExists, editorRuntime }`。
- `src/routes/open-editor.ts`：两处 `routes/run.ts` 注释指向改为现行落点。

## 证据明细

`task-back/impl-3.log`（全部原始输出；此处只留 RC 与计数）：

| 命令 | RC | 结果 |
|---|---|---|
| `pnpm -C packages/dsh-open-in-editor test`（`--maxWorkers=1`） | 1 | 24 文件：21 通过 / 3 失败；415 用例：392 通过 / 23 失败 |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 2 | 43 处 TS 错误（基线 31 → 现 43） |
| `pnpm check:repo` | 0 | 扫描 18 段 / 9 包，零违规 |
| `pnpm lint` | 0 | oxlint 无告警 |
| `pnpm fmt:check` | 0 | 559 文件全部合规 |
| 残留入口 grep | 1（无输出） | `src` + `tests` 内 `/api/dsh-open-in-editor/run` 与 `registerCommands` 零命中 |

失败与红点全部落在票面声明的三组承接地，无本任务引入的额外项：
- 已知不修：`tests/client/components/settings/settings-card.spec.tsx`（23 例 + 19 处 TS）、`tests/smoke.spec.ts`（2 处 TS）、`tests/behaviors/index.spec.ts`（4 处 TS）。后两者基线已红；`settings-card.spec.tsx` 的 23 例与基线逐条相同。
- 本任务边界外（client 侧 run-api 及其引用，票面明令不动）：`src/client/components/menu/run-api.ts` 1 处、`tests/client/components/menu/open-in-app-menu.spec.tsx` 2 处、`tests/client/components/menu/service-face.spec.tsx` 2 处，均报 `OPEN_IN_EDITOR_API.run` 属性不存在。
- 真新增红点仅 `tests/behaviors/index.spec.ts` 的文件级失败：它 import 已删的 `src/commands/open.ts` / `open-list.ts`，属 10.1 承接范围（基线该文件只有 1 处旧键 TS 错、测试仍在跑）。

## 遗留与承接

1. **client 侧 run 调用面仍在，typecheck 红属预期中间态**：`src/client/components/menu/run-api.ts` 仍 `fetch(OPEN_IN_EDITOR_API.run)`，连带 `open-in-app-menu.tsx` / `workspace-menu/rows.tsx` 及其测试（`workspace-menu.spec.tsx`、`open-in-app-menu.spec.tsx`、`service-face.spec.tsx`）。按票面归后续任务删除，本次未触碰；删除前 typecheck 不可能转绿。
2. **`tests/behaviors/index.spec.ts`**：仍 import 已删的 `src/commands/open.ts`、`open-list.ts`、`CustomCommandEntry` 与旧键 `customCommands`，且 mock 了已删的 `behaviors/core/command.ts` → 该文件当前**整体失败**（基线仅 1 处 TS 错、用例可跑）。归 10.1。
3. **`tests/smoke.spec.ts`**：`OPEN_COMMAND_NAME` / `OPEN_LIST_COMMAND_NAME` 动态 import 已删文件（2 处 TS 错 + 配置四键契约断言），归 10.1。
4. **`tests/client/components/settings/settings-card.spec.tsx` 与 `src/client/components/settings/open-in-editor-settings-card.tsx`**：旧四键（`customCommands` / `workspaceMenuItems`）与自定义命令表仍在，归 6.1 / 10.1。
5. **跨包镜像未动**：`packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts` 的注释仍引用 `protocol.ts:9`（run 路由）与 `behaviors/core/command.ts:46-57`，指向的行号当前已不存在；该文件按 design.md 与删除 run 路由同批清理，但不在本任务 Boundary 内，留在后续批次。
6. **构建产物**：`packages/dsh-open-in-editor/lib/` 是本包 `.gitignore` 忽略的产物，仍含旧 `command.d.ts` / `protocol.d.ts`；不进 `git status`、不参与门禁，未清理（下次 `build` 自动覆盖）。
7. **README 斜杠命令表与能力描述**（`/open`、`/open-list` 两节）已与实现不符，按 `tasks.md` 8.x 文档任务改写，本次未改。
