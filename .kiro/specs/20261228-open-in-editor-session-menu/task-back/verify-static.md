---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/verify-static.md
---

# 任务 4.2 文档与规格静态一致性检查

## 一致性核对结论

| 核对口径 | 事实来源（行号） | 结论 |
| --- | --- | --- |
| 会话菜单双目标 `session`/`sessionHeader`，同 id `dsh-open-in-editor.openWith`，order 500 | 需求 1.1/1.2、3.3；设计 Requirements Traceability 289-290/307；实现 `session-menu-contribution.ts:20,23,128-141`；包 `README.md:5,61`、`README.en.md:5,65-69`；`docs/limits/open-in-editor.md:27,70`；内部契约 `:90` | 一致 |
| 开关显示名「会话菜单打开方式」/`Session menu Open with`，双开关独立 | 需求 2.1/2.2/2.5；实现 `i18n/index.ts:126-128,163-165`、`settings/fields.ts:11-25`、`locale/zh.json:4`、`locale/en.json:4`；`README.md:61,98,101`、`README.en.md:68,127,130`；limits `:70-72`；内部契约 `:91,114` | 一致 |
| 不再停用官方 `open-in-app`、共存与手动停用、历史 profile 已物化停用行说明 | 需求 3.1-3.5；`cordis.patch.yml:1-10`（仅自身插入行）；`README.md:27,30,62`、`README.en.md:31,34,70-74`；limits `:17-19,68`；内部契约 `:92`；设计 `:718` | **不一致已修正**：内部契约原缺共存/手动停用/历史 profile 表述（需求 5.3），已补 §5 `:92` |
| 会话 cwd 来源：`ctx.sessions.list` 快照注入、worktree 优先、形状不全时 `sessionCwd` 返回 `undefined`/不回退注册表/不传 `sessionsSource` | 需求 1.4/1.10；实现 `client/index.ts:70-77,147,157,190`、`session-path.ts:47-93`；limits `:23-25`；内部契约 `:104-107`；`README.md:6,88`、`README.en.md:9-10,115-117`；设计 `:665,712` | 一致（组合根注入的 `sessionCwd` 存在时 `readSessionCwd` 不回读注册表；注册表仅在未安装 deps/未提供 `sessionCwd` 时作模块内兜底，内部契约与 limits 已如实记载） |
| 失败反馈：打开失败本地化通知、复制失败 `failureLabel` | 需求 1.7/1.8；实现 `session-menu-contribution.ts:64-75,104-113`（复制 `failureLabel` :69、打开失败 `notify` :110）、`workspace-menu-contribution.ts:66-77,79-89`（打开失败 `notify` :72、复制 `failureLabel` :83）；`README.md:70`、`README.en.md:88-91`；limits `:41,48`；内部契约 `:90,95-97` | 一致 |
| 注销返回空数组、中止以 `AbortError` 拒绝 | 需求 4.2-4.5；实现 `session-menu-contribution.ts:83-91,147-151`；内部契约 `:90`；测试 `tests/client/components/menu/session-menu-contribution.spec.ts:627-668,684-709` | 一致 |
| 旧槽位/旧 Seat 退役 | 设计 `:194`；实现无 `open-in-app-menu-seat.tsx`，`src/` 无 `conversation.session.header.utilities`/`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`；limits 与包 README 仅描述 `session`/`sessionHeader` 目标；共享 README 使用方仅 `dsh-git-worktree` | 一致 |
| 能力登记行号与 `client/index.ts` 实际行号一致 | `docs/standards/05-测试与能力降级.md:192-194`：`client/index.ts:155`（`ctx.get('worktreeSessionLookup')`）、`:169`（`ctx.get('contextMenus')`）、`host/index.ts:46`（`ctx.get('storageDomain')`） | 一致 |
| 共享使用方清单与实际导入一致 | `packages/dsh-plugin-shared/README.md:86,93` / `README.en.md:94,101`：`CONTEXT_MENU_ICON_SLOT` 含本包、`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 仅 `dsh-git-worktree`；`docs/limits/plugin-shared.md:14-18`；`r-pkg`/`r-docs` 门禁 RC=0 | 一致 |
| 文档源码/测试布局与实现文件一致 | 实现 `src/client/components/settings/fields.ts:11` 导出 `FIELDS`；测试目录 `tests/client/components/menu/` 与 `tests/client/components/settings/`，`tests/client-index.spec.ts` 位于 `tests/` 根 | **不一致已修正**：内部契约 §6/§7 原写 `open-in-editor-fields.ts`/`OPEN_IN_EDITOR_FIELDS`、将 `client-index` 列在 `tests/client/` 下且将 `menu/`、`settings/` 误列为 `tests/client/` 直属子目录；已改为 `fields.ts`/`FIELDS`、`tests/client-index.spec.ts` 与 `tests/client/components/menu/`、`tests/client/components/settings/`（`:111-114,132,137-139`），并在 `:114` 补齐中英文显示名与说明口径 |
| 旧口径残留（「覆盖官方/覆盖会话」、旧槽位、旧 Seat、旧自建按钮） | DocsSet 全量 grep（旧「覆盖」口径、`open-in-app-menu-seat`/`OpenInAppMenuSeat`、`conversation.session.header.utilities`、`split button`、自建按钮）无匹配（grep RC=1） | 一致 |

未解决项：无（评审整改后已校正内部契约测试布局路径与本表全部行号引用）。修正仅限 DocsSet 文档 `docs/projects/internal-contracts/open-in-editor.md`；未改生产源码、测试、配置、版本号、`tasks.md`、需求/设计正文或旧 spec 产物。

## 门禁结果

| 命令 | 范围/摘要 | RC |
| --- | --- | --- |
| `node scripts/check/r-repo/index.mjs` | 扫描 6 项 | 0 |
| `node scripts/check/r-pkg/index.mjs` | 扫描 25 项 | 0 |
| `node scripts/check/r-code/index.mjs` | 扫描 3 项 | 0 |
| `node scripts/check/r-docs/index.mjs` | 扫描 12 项 | 0 |
| `node scripts/check/r-test/index.mjs` | 扫描 5 项 | 0 |
| `node scripts/check/r-host/index.mjs` | 扫描 6 项 | 0 |
| `node scripts/check/r-client/index.mjs` | 扫描 8 项 | 0 |
| `node scripts/check/r-config/index.mjs` | 扫描 1 项 | 0 |
| `node scripts/check/r-gov/index.mjs` | 150 条规则 | 0 |
| `pnpm exec oxfmt --check` | 默认范围 1066 文件全通过；`docs/**`、`README*.md` 在 `.oxfmtrc.json` 的 `ignorePatterns` 内不参与格式判定 | 0 |
| 修正后复查：`node scripts/check/r-docs/index.mjs` | 扫描 12 项 | 0 |
| 修正后复查：`node scripts/check/r-repo/index.mjs` | 扫描 6 项 | 0 |
| 修正后复查：`pnpm exec oxfmt --check` | 1066 文件 | 0 |
| 评审整改后复查：`node scripts/check/r-docs/index.mjs` | 扫描 12 项 | 0 |
| 评审整改后复查：`node scripts/check/r-repo/index.mjs` | 扫描 6 项 | 0 |
| 评审整改后复查：`pnpm exec oxfmt --check` | 1066 文件 | 0 |

失败清单：无。按任务边界未运行全量测试套件 `pnpm test`/`pnpm check:all`/`build`（由收尾任务 5.1 统一取证）。

## 证据明细

- 完整命令输出与三轮 RC：`task-back/impl-4.2.log`
- 任务回执：`task-back/impl-4.2.md`
- 本次文档修正 diff：`docs/projects/internal-contracts/open-in-editor.md`（`git diff --stat` 1 file, +7/-6）
