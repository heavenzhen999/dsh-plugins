---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log（RED 日志：task-back/impl-3.2-red.log）
---

## 变更摘要
- `src/client/index.ts`：hero 注入 effect 改为槽注册 effect（`conversation.hero.options`，id `worktree-arming-panel`、order `100`、locale `NS`、`inject: () => ({ panelPropsOf })`、组件 `HeroArmingSlot`），受 `showArmingPanel` 门控，开关变化先释放旧注册、disposer 停订阅并回收。
- 新增按 `sessionId` 的读面与动作闭包：`rowOf` / `cwdOf` / `blankOf` 读 `sessions.list` 快照 `byId[sessionId]`；`armWorktreeModeFor` / `armReuseModeFor` / `disarmWorktreeModeFor` 经 `binding(sessionId)?.session` 发命令并写该会话分片；`refreshWorktreesFor` / `refreshBranchesFor` 按会话 cwd 取数、in-flight 按会话去重。
- 删除按「当前会话」反查的面板动作与 refreshing（`currentSession` / `currentBlank` 及旧 `armWorktreeMode` / `armReuseMode` / `disarmWorktreeMode` / `refreshWorktrees` / `refreshBranches`）；`currentSessionId` / `currentCwd` 只留徽章用途。
- 删除 `src/client/components/legacy/hero-arming-injection.ts` 与其样式（目录随之消失）、`tests/client/legacy-hero-arming.spec.tsx`；`tests/client/components/panels/hero-arming-slot.spec.tsx` 去掉旧 marker 断言（保留零 DOM 查询/零 observer/无残留根节点用例）。
- `tests/client/client-index.spec.ts`：新增 hero 槽段（meta 五项、按会话注入面、开关关→开→关重挂无重复、连续翻转、传入 sessionId 与快照当前会话不同仍操作传入会话、零 DOM 注入残留 + legacy 目录消失）；原 `mountHeroArming` 捕获 props 的武装/复用/失败提示/store 分片用例迁到 `panelPropsOf(sessionId, t)`；新增 `disarmWorktreeMode` 成功/失败/无绑定三例；保留前置两个 degrade 标记用例与全部 3.1 浮层/菜单/图标/徽章断言。
- 未改开关名称/默认值/保存语义（仍经 `readWorktreeSwitches`，四开关投影逻辑零改动）；未改 `tasks.md`、未提交、未 `git add`。

## 证据明细
- RED（实现前）：`pnpm exec vitest run tests/client/client-index.spec.ts --maxWorkers=1` → RC=1，1 个测试文件失败 / **34 条用例失败**（旧注入 effect 仍在、hero 槽不存在、`panelPropsOf` 取不到），全文 `task-back/impl-3.2-red.log`。
- GREEN：`pnpm -C packages/dsh-git-worktree typecheck` → **TYPECHECK_RC=0**；`pnpm -C packages/dsh-git-worktree test` → **TEST_RC=0**，45 个测试文件 / **913 条用例全通过、失败 0**，全文 `task-back/impl-3.2.log`（同文件首段 `FMT_RC=0` / `LINT_RC=0`：`oxfmt --check`、`oxlint --deny-warnings` 对 3 个改动文件）。
- 自查：`src` 与 `tests` 检索 `mountHeroArming` / `hero-arming-injection` / `data-dsh-git-worktree-arming` / `hero arming injection` 零命中；`src/client/legacy` 目录已不存在；`TODO|FIXME|TBD` 零命中；`git status --short` 仅 3 改 3 删，无暂存。
- 保留项：`// degrade: git-worktree-context-menus`、`// degrade: git-worktree-open-in-editor-menu` 与 `// degrade: git-worktree-ui-workspace`（3.3 承接）均在原位。
- 既有红点（非本任务引入、承接 4.1）：`node scripts/check-repo.mjs` → RC=1，2 处 `R-2-CM-SHARE-4`——共享包 README 未登记 `SHELL_OVERLAY_SLOT`（HEAD 上 3.1 已消费，提交前即红）与本任务新增消费的 `CONVERSATION_HERO_OPTIONS_SLOT`；两者均由任务 4.1 的共享包 README / `docs/limits/plugin-shared.md` 槽名使用方清单收口。
- 未覆盖：hero 槽在真实宿主右侧选项区的呈现、z-index 与实际渲染顺序属实机确认（承接 6.x），本任务不宣称已实机验证。
