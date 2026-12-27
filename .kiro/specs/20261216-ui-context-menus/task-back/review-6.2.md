---
STATUS: APPROVED
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.md
---

## 变更摘要

- 评审对象：未提交改动 6 文件——`README.md`、`docs/limits/open-in-editor.md`、`docs/limits/git-worktree.md`、`docs/limits/plugin-shared.md`、`packages/dsh-open-in-editor/README.md`、`packages/dsh-git-worktree/README.md`；`.kiro/steering/roadmap.md` mtime 为 2026-12-17 01:15，属实现前上游改动，非本任务；未改源码、配置、版本号与 `tasks.md`。
- 三份 limits 均保持三节结构（依赖的非公开契约 / 已知功能缺口 / 共存与冲突结论）；工作区菜单 DOM 根与文案/aria 反查、会话头菜单 DOM 结构、伪槽探针、`menu-cell` 借用、`closeOnPointerLeave`、同址注入等旧条目已删除或就地改写，未追加补丁段。
- `open-in-editor.md` 核对：`src/client/index.ts` 的 `ctx.get('contextMenus')` 结构化判空、fail-open 早退与 scope 变化先注销再重挂；`workspace-menu-contribution.ts` 的 id/order 400、`editor:<id>`/`copy-path`、默认图标变体、打开失败 notify、复制失败 failureLabel、取消与防重入守卫；`context-menu-register.ts` 单循环 `slots.inject` 与三类图标 key；探测缓存口径与 `editors-api.ts`（仅非空结果写缓存）、`open-in-app-menu.tsx`（挂载探测一次）一致。
- `git-worktree.md` 核对：`src/client/index.ts` 的三 effect 与图标槽、holder 仅 Modal 且无 Escape/Toast；`fork-entry-contribution.ts` 的 id/order 600、`target.sessionId` 查询、两动作顺序与 `dsh-git-worktree.fork`、失败/成功经 `notify`；`workspace-menu-contribution.ts` 的 id/order 500 与 `onManage`；`session-lookup.ts` 的 AbortSignal 透传与 null 归一；`legacy/` 仅余 hero 两文件；`activate` 仅由分叉新会话动作触发。
- `plugin-shared.md` 核对：`slot-names.ts` 10 条常量（删 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`、加 `CONTEXT_MENU_ICON_SLOT`）、三个零消费方槽名与测试 10 条钉值均属实；`contracts/context-menu.ts` 两目标值形状与 `ContextMenusLike` 仅 `register`/`notify`；`menu-cell` 行已删除。
- README 同步核对：根 README 包表 `dsh-open-in-editor` 行改为「会话头自建菜单 + 工作区上下文菜单贡献 + 复制目录」；两包 README 的接入方式、失败反馈、legacy 残留、分叉图标与宿主通知描述与实现一致；配置开关名称/默认值与产品文案未改；shared README 已由 5.1 对齐且无旧口径。
- 门禁与格式（本次实跑）：`node scripts/check-repo.mjs docs limits` RC=0（2 段）；`node scripts/check-repo.mjs` 全段 RC=0（25 段 / 9 包）；`npx oxfmt --check` 6 文件 RC=0。
- 旧口径检索：6 个改动文件中 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` / `menu-cell` / `borrowCellClasses` / `classToken` / `OfficialCellClasses` / 旧注入 marker 0 命中；残留 `注入`/`aria` 字样均为 hero 武装入口（设计明示保留）或新口径的否定表述。
- 非阻塞备注：`git-worktree.md` hero 条目由「DOM 注入契约」改称「行尾挂载契约」并保留原锚点判据，事实无误，仅术语与源码 `hero-arming-injection.ts` 命名略不统一；`open-in-editor.md` 共存节「共享包只承载槽名常量与窄契约类型」系菜单语境概称（共享包另含配置页/i18n 基座）。
- 结论：满足任务 6.2 全部可观察完成与需求 7.4、8.1，批准。

## 证据明细

- 真实 diff：`git diff --stat` = 7 文件（上述 6 文件 + 预先存在的 `.kiro/steering/roadmap.md`）；`git status --porcelain -- docs README.md packages` 仅 6 个文档文件为 M；无源码/测试/版本改动。
- 表格行级核对：open-in-editor 删除 6 条旧注入行（菜单根、文案、触发按钮、延迟关闭、快照字段、注入行样式）并新增上下文菜单服务 / 工作区贡献 / 图标槽 3 行；git-worktree 删 4 条旧行（工作区菜单 DOM、会话头菜单 DOM、`menu-cell`、旧 legacy 行）并新增上下文菜单服务 / 会话头分叉贡献行；plugin-shared 删除 `menu-cell` 行并在官方槽名列换入 `CONTEXT_MENU_ICON_SLOT`；其余行保留原判据与失效后果。
- 门禁输出落盘（本次评审）：`/tmp/review-6.2-docs.log`（RC=0）、`/tmp/review-6.2-all.log`（RC=0）、`/tmp/review-6.2-fmt.log`（RC=0）。
- 占位标记与密钥：改动 6 文件无新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 与密钥字面量。
- 边界遵守：全部改动落在 `_Boundary: DocsAndVersion_` 允许的文档面；未改实现代码、配置开关、版本号、`tasks.md`，未创建提交。
- 证据一致性：`task-back/impl-6.2.md` 与 `task-back/impl-6.2.log` 均 RC=0，命令与本次独立复跑一致；实现者声明未改 `roadmap.md` 与 mtime 证据吻合。
- 评审 model：deepseek-v4.1-flash；reasoning_effort：未随派发提供。
