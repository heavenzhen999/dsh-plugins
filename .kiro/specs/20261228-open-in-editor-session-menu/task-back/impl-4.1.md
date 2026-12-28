---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md
---

## 变更摘要

- `packages/dsh-open-in-editor/README.md` / `README.en.md`：改写简介与功能/使用/安全模型/配置，描述宿主 `ctx.contextMenus` 的 `session`（会话行/标题菜单）与 `sessionHeader`（会话头「更多」菜单）双目标贡献（同 id `dsh-open-in-editor.openWith`、order 500，父动作无 `run`、有已装编辑器时给子菜单+末尾「复制目录」、无已装编辑器时只给「复制目录」）；写入设置显示名「会话菜单打开方式 / Session menu Open with」与工作区开关独立、官方 `open-in-app` 共存与用户手动停用、历史 profile 已物化官方停用行不自动清理（重新应用本包补丁或插件列表手动重新启用）、会话 cwd 来源（`ctx.sessions.list` 快照注入 `sessionCwd`，worktree 优先）与旧入口退役（会话打开入口只经这两个宿主菜单目标提供）；删除旧会话头自建 split button、旧「覆盖官方」、旧停用行安装注释。
- `docs/limits/open-in-editor.md`：改写槽位/上下文菜单/图标槽/路径/共存/开关/失败反馈/探测缓存各条；删除旧 `conversation.session.header.utilities` 槽、官方停用补丁与自建菜单描述；补充 `session`/`sessionHeader` 目标形状、会话 cwd 与观察源契约、`open-with` 图标 key、共存与手动停用及历史 profile 停用行处理；新增「会话工作区路径与会话菜单观察源」契约条。
- `docs/projects/internal-contracts/open-in-editor.md`：§3/§5/§6/§7 同步 `session-menu-contribution.ts` 贡献契约、会话菜单开关、默认态与失败反馈口径、会话 cwd/观察源注入、设置显示名、源码与测试布局（加入 `session-menu-contribution`、`cordis-patch.spec.ts`，删除 Seat 文件引用与旧槽位 meta 描述）。
- 根 `README.md` / `README.en.md`：包表行改为「会话菜单打开方式贡献（会话头与会话行）+ 工作区上下文菜单贡献 + 复制目录」。
- `packages/dsh-plugin-shared/README.md` / `README.en.md`：`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 使用方清单与消费文件明细移除本包并同步为 `dsh-git-worktree`（`CONTEXT_MENU_ICON_SLOT` 仍含本包，未动）；`docs/limits/plugin-shared.md`：失效后果条目移除「会话头菜单」。
- `docs/standards/05-测试与能力降级.md`：`open-in-editor-worktree-session-lookup` 行号 142→155、`open-in-editor-context-menus` 行号 155→169（按最终 `src/client/index.ts` `ctx.get` 行号）。
- 评审整改（仅文档）：
  - `docs/limits/open-in-editor.md` 第 24-25 行：改为「形状不全时不传 `sessionsSource`、仍注入恒返回 `undefined` 的 `sessionCwd`，注入存在时 `readSessionCwd` 不回读模块内注册表；会话菜单路径只有 `worktreeSessionLookup` 命中可用、否则为 `null`，贡献返回空数组」。
  - `docs/projects/internal-contracts/open-in-editor.md` 第 106 行：同步 `sessionList` 结构化判空、恒注入 `sessionCwd` 回调、不传 `sessionsSource` 与路径解析语义；第 90 行改为「注销后 `resolve` 返回空；中止以 `AbortError` 拒绝、不产出动作」。
- 未修改生产源码、配置、测试、版本号、CHANGELOG、`package.json`、`tasks.md` 或旧 spec 产物；未创建提交；未运行全量测试套件。

## 证据明细

- 阻塞解除（上一轮）：父级提交 `225f299` 将 `packages/dsh-open-in-editor/tests/client-index.spec.ts` 的旧槽位断言改为 slots 穷尽相等 + `registerCalls` 为空，不再值导入 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`；此后共享使用方门禁恢复通过。
- 完整命令输出：`task-back/impl-4.1.log`（含评审整改复跑命令、RC 与改动行输出）。
- 评审整改后静态门禁复跑结果（全部 RC=0）：
  - `node scripts/check/r-docs/index.mjs` → RC=0（扫描 12 项）。
  - `node scripts/check/r-pkg/index.mjs` → RC=0（扫描 25 项）。
  - `node scripts/check/r-repo/index.mjs` → RC=0（扫描 6 项）。
  - `pnpm exec oxfmt --check`（默认范围 1066 文件）→ RC=0；显式文档目标被 `.oxfmtrc.json` 的 `ignorePatterns`（`docs/**`、`README*.md`）忽略，无目标文件（非格式失败）。
  - 旧口径 grep（`覆盖官方|覆盖式|Override session|override the official|open-in-app-menu-seat|OpenInAppMenuSeat|dsh-open-in-editor-open-menu|conversation\.session\.header\.utilities|split button`）覆盖 DocsSet 全部文件 → RC=1（无匹配）。
- 一致性核对（此前已完成）：历史 profile 停用行说明见包中英文 README 与 `docs/limits/open-in-editor.md`；共享使用方清单仅 `dsh-git-worktree` 且 `CONTEXT_MENU_ICON_SLOT` 仍含本包；能力降级行号 `src/client/index.ts:155`/`:169` 与登记表第 192/193 行一致。
- 未验证/范围外：全量测试与 `check:all` 未运行（按任务要求）；`docs/todo/20261126-配置聚合待迁移.md` 等 DocsSet 外的历史计划文档仍含旧 open-in-editor 槽描述，未在本次范围修改。
