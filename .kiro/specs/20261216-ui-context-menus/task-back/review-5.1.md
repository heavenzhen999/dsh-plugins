---
STATUS: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.md
---

## 变更摘要

- 评审对象：`packages/dsh-plugin-shared/{README.md,src/client/contracts/slot-names.ts,src/client/index.ts,tests/client/contracts/slot-names.spec.ts,tests/client/contracts/client-entry.spec.ts}` 与删除的 `src/client/behaviors/menu-cell.ts`、`tests/client/behaviors/menu-cell.spec.ts`；`.kiro/steering/roadmap.md` 为实现前上游改动，非本任务。
- `menu-cell` 实现与测试整文件删除；`slot-names.ts` 删除 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`、文件头条数改为 10；client 入口删除 `borrowCellClasses`/`classToken`/`OfficialCellClasses` 与伪槽导出，导出面收口为 10 条槽名常量 + 上下文菜单窄契约类型。
- 槽名测试改为 10 条唯一性 + 模块导出键精确等于 10 条；client 入口新增「只导出当前 10 条槽名常量」「不再导出 menu-cell 类名借用工具」两条钉值断言，旧导出残留即失败。
- 共享 README 删除旧「官方 cell 规格桥接」能力行（七组→六组）及 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`/`borrowCellClasses`/`classToken` 三条登记行，槽名表更新为含 `CONTEXT_MENU_ICON_SLOT` 的 10 条，`CONTEXT_MENU_ICON_SLOT` 使用方行按最终状态登记两消费包与 8 个消费文件（含共享测试）。
- 两消费包源码/测试/README 对五名称零命中；旧注入 marker 属性在包源码/测试中仅剩范围外 hero/modal 属性与 4.4 负向断言；`docs/limits/*`、`docs/todo`、`docs/plans` 的旧引用按设计由 6.2 与历史文档口径承接。
- 独立复核：shared typecheck RC=0；test RC=0（23 文件 / 325 通过）；`check-repo shared` RC=0；`check-repo slots` RC=0；改动文件 oxfmt/oxlint RC=0；`git diff --check` RC=0。
- RED 证据有效：`task-back/impl-5.1.log` 记录 3 条新断言失败（slot-names 1 + client-entry 2），实现后复绿；新增测试移除实现即失败。
- 结论：实现满足需求 6.1、6.3、6.5 与任务 5.1 可观察完成，改动未越出 `SharedSlotNames` / `SharedContextMenuContract`（共享 README 属任务指定收口面），批准。
- 复评轮（提交 `5854fc36` 后门禁漏检整改）：`packages/dsh-plugin-shared/src/client/index.ts:46` 仅把注释中的 `slot-names.ts` 改为仓根全路径 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 以满足 `R-1-CM-DOC-6`；无其它行为改动，结论维持批准。

## 证据明细

- 机械检查：`pnpm -C packages/dsh-plugin-shared typecheck` RC=0（tsc --noEmit）；`pnpm -C packages/dsh-plugin-shared test` RC=0（23 files / 325 tests passed）；`node scripts/check-repo.mjs shared` RC=0；`node scripts/check-repo.mjs slots` RC=0；`oxfmt --check`（README + 4 个改动 TS/TS）RC=0；`oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0；`git diff --check HEAD` RC=0。
- 占位标记与密钥：本次改动文件无新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`，无密钥/凭据字面量。
- 边界遵守：全部改动落在 `packages/dsh-plugin-shared` 与任务指定的 README 收口；未改两消费包、未改 `tasks.md`、未改宿主、未创建提交。
- 导出面一致性：`slot-names.ts` 10 条常量与 README 槽名表 10 条一致；client 入口 `_SLOT` 运行时导出 10 条（`SETTINGS_PLUGIN_ITEM_SLOT` 经 `settings-slot.ts` 转出，其余 9 条直出），与新增导出键测试一致；`package.json` `exports` 未变。
- 残留检索：排除 `node_modules`/忽略的 `logs/` 后，五名称命中仅 `docs/limits/{git-worktree,open-in-editor,plugin-shared}.md`（6.2 承接）、`docs/todo/*` 与 `docs/plans/*`（历史文档）、`.kiro/steering/roadmap.md`（本阶段描述）；`packages/**` 源码/测试/README 为 0 命中。旧注入 marker `data-dsh-open-in-editor-row`、`data-dsh-git-worktree-fork-menu-row`、`data-dsh-git-worktree-menu-row`、`data-dsh-open-in-editor-ws` 在 `packages/` 为 0 命中；`data-dsh-git-worktree-ws` 仅存 4.4 负向断言 `tests/client/client-index.spec.ts:1721` 与待 6.2 收口的 git-worktree README 描述。
- RED/测试质量：`task-back/impl-5.1.log` 首段为旧导出未删、测试先写时的 RED（3 failed / 332 passed），其后 typecheck/test 复绿；新增两条导出面断言直接锁定旧导出删除与 10 条槽名常量集合，删实现或恢复旧导出即失败。
- 非阻塞备注：`src/client/index.ts` 槽名注释分述「自持 1 条 + 其余 9 条由 slot-names.ts 提供」，而 `slot-names.ts` 实际含全部 10 条常量（`SETTINGS_PLUGIN_ITEM_SLOT` 仅经 `settings-slot.ts` 转出），属表述细节，不影响导出面、测试与门禁。
- 本次评审 model：deepseek-v4.1-flash；reasoning_effort：未随派发提供。
- 复评证据：`git diff HEAD -- packages/dsh-plugin-shared/src/client/index.ts` 仅 1 行注释路径变更（`slot-names.ts` → `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`）；评审者独立重跑 `node scripts/check-repo.mjs` 全段 RC=0（扫描 25 段 / 9 包），`oxfmt --check` / `oxlint --config .oxlintrc.json --format=unix --deny-warnings` 对该文件 RC=0，`pnpm -C packages/dsh-plugin-shared typecheck` RC=0；实现者日志 `task-back/impl-5.1.log` 记录整改后全段门禁、typecheck、test（23 文件 / 325 通过）、oxfmt/oxlint 均 RC=0，回执已更新。复评结论：APPROVED。
