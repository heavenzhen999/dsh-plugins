---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要

- 删除 `packages/dsh-plugin-shared/src/client/behaviors/menu-cell.ts` 与 `tests/client/behaviors/menu-cell.spec.ts`。
- `src/client/contracts/slot-names.ts` 删除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 及其注释，文件头常量计数改为 10 条。
- `src/client/index.ts` 删除 `borrowCellClasses` / `classToken` / `OfficialCellClasses` 导出与伪槽导出，槽名注释改为「自持 1 条 + 上游官方 9 条」并以仓根全路径写出 `slot-names.ts` 位置。
- `tests/client/contracts/slot-names.spec.ts` 删除旧常量钉值，改为 10 条唯一性与模块导出键断言；`client-entry.spec.ts` 增加 client 入口槽名导出面与 cell 类名借用工具零导出的断言（先写测试保留 RED）。
- `packages/dsh-plugin-shared/README.md` 删除「官方 cell 规格桥接」能力行及三条旧导出登记行，槽名表换为 `CONTEXT_MENU_ICON_SLOT`、能力组数改为六组，并登记 `CONTEXT_MENU_ICON_SLOT` 最终消费文件。
- 未改两消费包源码、未改 `tasks.md`、未创建提交。

## 证据明细

- RED：`pnpm -C packages/dsh-plugin-shared test` RC=1，失败 3 条 / 通过 332 条（2 文件失败 / 24），见 `task-back/impl-5.1.log`。
- typecheck：RC=0，失败 0 条；test：RC=0，失败 0 条（23 文件 / 325 通过）；`check-repo shared`：RC=0；`check-repo slots`：RC=0。
- 改动文件 oxfmt / oxfmt --check / oxlint：RC=0，0 warnings / 0 errors。
- 残留检索：`packages/**`（源码/测试/共享 README）对 `menu-cell`、`borrowCellClasses`、`classToken`、`OfficialCellClasses`、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 与三处旧注入 marker 属性零命中；其余命中仅在 `docs/limits/*`、历史 `docs/plans/*`、`docs/todo/*`、`.kiro/steering/roadmap.md` 的描述性文字（`docs/limits` 与 `git-worktree` README 旧注入描述由 6.2 承接，`data-dsh-git-worktree-ws` 另留 4.4 负向断言）。
- 整改（`R-1-CM-DOC-6`）：`src/client/index.ts:46` 注释中的 `slot-names.ts` 改为仓根全路径 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`；`node scripts/check-repo.mjs` 全段 RC=0（25 段），typecheck RC=0，test RC=0（23 文件 / 325 通过），该文件 `oxfmt --check` / `oxlint` RC=0。
- 完整命令与输出：`task-back/impl-5.1.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
