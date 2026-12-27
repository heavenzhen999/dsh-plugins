# 6.1 全量测试套件与覆盖矩阵

- FEATURE：`20261216-git-worktree-hero-slot`
- HEAD：`9fe77cebf601967ae5e822609a62920a886c39a9`（`validate-full.log` 首行记录；取证时工作区干净，此后仅改本 spec 的说明文档，产品源码/测试/配置未再改动）
- 本文件证据：`task-back/validate-full.log`（段 1 = 全量测试全文，段 2 = 八项门禁补跑全文）、`task-back/impl-5.2.md`（整改后真实宿主 25 项全通过）、`task-back/complete-assertion.md`
- 判定：**GO**

## 1. 判定与判据

1. **机械面全绿**：整改提交 `9fe77ceb` 之后重跑根全量套件与八项门禁——`RC=0`（9/9 包、299 测试文件、5755 用例、失败 0）；八项门禁 `8/8 RC=0`，全文在 `validate-full.log`。
2. **需求覆盖 40/40 满足**：初验的 2 条未满足（`2.6`、`4.2`）已由整改提交与真实宿主复验关闭；5 条部分项（`1.2`、`1.4`、`4.3`、`4.4`、`8.1`）已补测并关闭；无未满足、无部分项。
3. **真实宿主实机 25/25 通过**：`task-back/impl-5.2.md` 逐项表在 3081 既有实例上完成；包括 `2.6` 面板 `title` 显示 handler 级错误、`4.2` 两路失败 Toast、`4.3` 淡出后指针释放、`1.4` 宿主 DOM 改动后槽仍渲染、`8.1` `forkInherit` 开/关对照。manifest 已恢复 2 条基线、开关恢复默认 `true`。
4. **结论**：`GO`（无未满足需求、无阻断、无未关闭部分项；证据新鲜度满足，见 §6）。

## 2. 证据面

### 2.1 段 1 · 全量测试（整改后最终证据）

- 命令：`pnpm --workspace-concurrency=1 -r test`（等价根 `pnpm test` = `pnpm -r test`，仅压包间并发）。
- 结果：`RC=0`，失败清单为空。包级读数（`Test Files` / `Tests`）：

| 包 | 文件 | 用例 |
| --- | --- | --- |
| dsh-plugin-shared | 23 | 329 |
| dsh-cost-panel | 88 | 2005 |
| dsh-figma-mcp | 21 | 489 |
| dsh-git-worktree | 45 | 921 |
| dsh-open-design-mcp | 25 | 296 |
| dsh-open-in-editor | 34 | 592 |
| dsh-prompt-hub | 30 | 638 |
| dsh-session-notification | 19 | 276 |
| dsh-ui-plus | 14 | 209 |
| 合计 | 299 | 5755（失败 0） |

- 落盘形态：首行 `RC=0 | 失败清单：无 | 段 1 全量测试 9/9 包、299 文件/5755 用例全绿（失败 0）；段 2 八项门禁补跑 8/8 RC=0 | HEAD=9fe77ceb... | 2026-12-18T19:22:32+08:00`，末行 `EXIT_CODE=0`；全文未截断、未过滤（共 1126 行）。
- 相比初验（HEAD `71d8ed91`，299/5747）增加的 8 个用例即本轮新增：2.6 远程命令回执/回退 4 例 + forkInherit 继承 4 例。

### 2.2 段 2 · 八项门禁补跑

- 命令：`for c in lint fmt:check check:repo check:standards check:gate check:git typecheck build; do pnpm "$c"; done`。
- 结果：`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `build` 全部 `RC=0`；`validate-full.log` 段 2 落盘完整。
- 整改中曾触发两处门禁：`fmt:check`（格式化 2 文件后通过）、`check:repo` 的 `R-2-CM-DEGRADE-2`（为新增可选读取口登记 `git-worktree-remote.commands` 数据行并加治理标记后通过）。最终 HEAD 复核 `check:repo` / `check:standards` 均通过。

### 2.3 实机证据（整改后，单一来源 `impl-5.2.md`）

- 环境：既有 3081 实例（宿主 `0.2.2-rc.5-9c2670d`，`DSH_HOME=~/.dsh-plugins-workspace`），未重启实例，仅在 worktree 内重新 build 客户端并 hard reload；浏览器使用既有 Chrome DevTools MCP 页面。
- 逐项表 25 行（`1.1–1.6`、`2.1–2.6`、`3.1–3.6`、`4.1–4.4`、`7.5`、`8.1`、`8.3`）全部通过；其中关键整改观察：
  - `2.6`：manifest 注入非法记录 `worktree/verify52-bad`（path 指向主 checkout）后从复用下拉选中，面板 `title` 实测为 `cannot bind the main checkout; reuse requires a task worktree checkout`，修复前为空。
  - `4.2`：临时 `window.fetch` 拒绝 `/api/dsh-git-worktree/activate` 与 `api/session/fork`，两处 `role=alert` Toast 实际出现，文案逐字匹配 `errorActivateFailed` / `errorForkFailed`，`--dsh-toast-hold: 3000ms`；无未捕获异常，拦截已恢复。
  - `4.3`：对失败 Toast 轮询，约 `3856ms` 后 `role=alert` 计数归 0；Toast 中心 `elementFromPoint` 命中底层 `DIV.AtWkpq_tabs`（对话轨迹），指针释放。
  - `1.4`：在线修改 host 按钮文案、私有 `data-*` 属性、插入节点并重排按钮后 300ms，hero 面板仍为 1 个、可见且 rect 不变。
  - `8.1`：`forkInherit` 关闭→子会话「更多操作」仅宿主 3 行、manifest 不新增；开启→子会话恢复「分叉新会话 / 分叉会话」两行并新增继承记录；测试后恢复 manifest 2 条与开关 `true`。
- 清理：manifest 验证前后恢复到 2 条基线；5 个开关均为默认 `true`；3081 上新增的测试会话（`OK 确认回复 (2)`–`(5)` 等）按惯例保留并登记在 `impl-5.2.md`。

### 2.4 同一份证据被读取

- 最终全量测试 1 份（本 `validate-full.log` 段 1）；八项门禁 1 份（段 2）；实机 1 份（`impl-5.2.md`）。6.2 与本文件直接读取同一组证据，不各跑一次。
- 初验（`71d8ed91`）的日志已被本轮整改后最终日志覆盖；因整改提交 `9fe77ceb` 改动了产品源码与测试，按新鲜度要求重跑全量套件与八项门禁后再判。

## 3. 需求覆盖矩阵（逐条 ID · 实现位 / 测试位 / 判定）

路径省略前缀：`packages/dsh-git-worktree/src/` 与 `packages/dsh-git-worktree/tests/`；`shared/` 前缀指 `packages/dsh-plugin-shared/src/client/contracts/`。「+5.2」表示另有 `impl-5.2.md` 真实宿主证据。

| 需求 | 实现位 | 测试位 | 判定 |
| --- | --- | --- | --- |
| 1.1 | `client/index.ts`（`CONVERSATION_HERO_OPTIONS_SLOT` 注册，id `worktree-arming-panel`、order 100、locale NS）；`client/panels/hero-arming-slot.tsx` | `client-index.spec.ts`（hero 槽注册）、`hero-arming-slot.spec.tsx` | 通过（+5.2 实机：工作在预设选项右侧） |
| 1.2 | 同一注册 effect：仅 `showArmingPanel` 开时注册，宿主仅在有 Session 时渲染槽 | `client-index.spec.ts`（关→零注册；服务缺失仍注册）；`hero-arming-slot.spec.tsx` | 通过（+5.2 实机：非 hero 阶段与无 hero 行页面均 0 面板、无报错；宿主槽门控提供的无 Session 态不可构造） |
| 1.3 | `client/panels/worktree-panel.tsx`（控件、顺序、禁用）；`hero-arming-slot.tsx` 只做注入 | `panel.spec.tsx`（控件/顺序/禁用）、`client-index.spec.ts`、`hero-arming-slot.spec.tsx` | 通过（+5.2 1.3 逐控件） |
| 1.4 | `hero-arming-slot.tsx` 零 DOM 查询；唯一 `document.body` 是 `client/components/searchable-select.tsx` 下拉 portal | `hero-arming-slot.spec.tsx`（无查询/无观察器）、`client-index.spec.ts`（槽注册入口） | 通过（+5.2 1.4 在线改写宿主文案、私有属性与 DOM 结构后槽仍可见） |
| 1.5 | 槽条目只渲染自身（根 flex + `aria-hidden` 竖线 + 面板） | `hero-arming-slot.spec.tsx` | 通过（+5.2 1.5 宿主按钮原样） |
| 1.6 | effect disposer 回收注册，无观察器/占位节点 | `client-index.spec.ts`（卸载/生命周期）、`hero-arming-slot.spec.tsx` | 通过（+5.2 停用插件后零残留） |
| 2.1 | `client/index.ts` 的开关门控；`client/settings/switches.ts` | `client-index.spec.ts`、`settings/switches.spec.ts` | 通过（+5.2 2.1） |
| 2.2 | 配置订阅触发先摘后挂（同一 effect 内） | `client-index.spec.ts`（值未变不重挂/翻转重挂） | 通过（+5.2 同页即时生效） |
| 2.3 | `client/index.ts` `armWorktreeModeFor` / `panelPropsOf`；`worktree-panel.tsx` `syncArm` | `client-index.spec.ts`（arm/declare、槽绑定）、`panel.spec.tsx` | 通过（+5.2 2.3 三条命令实机） |
| 2.4 | `client/index.ts` `armReuseModeFor` | `client-index.spec.ts`、`panel.spec.tsx` | 通过（+5.2 2.4 复用与回空） |
| 2.5 | `client/index.ts` `disarmWorktreeModeFor`；`worktree-panel.tsx` | `client-index.spec.ts`（disarm/store clear）、`panel.spec.tsx` | 通过（+5.2 2.5 暂存清空） |
| 2.6 | `client/index.ts` `runWorktreeCommand`（`remote.commands` 完整回执判 `kind!=='success'`，缺失时回退 `session.command`）；降级登记行 `git-worktree-remote.commands` | `client-index.spec.ts`（远程成功/错误文案/服务缺席回退）、`panel.spec.tsx`（catch→notice）；治理标记 `// degrade: git-worktree-remote.commands` | 通过（+5.2 实机：非法归属选择后面板 `title` 显示 handler 级错误；修复前为空） |
| 2.7 | `client/behaviors/worktree-store.ts` 按 `sessionId` 分片；`panelPropsOf(sessionId, t)` 取对应片 | `client-index.spec.ts`（会话不同→分片不串） | 通过（单测；5.2 未单列） |
| 3.1 | `client/index.ts` 注入 `SHELL_OVERLAY_SLOT`（id `worktree-manager-modal`、order 100）；`manager-modal-holder.tsx`；`worktree-manager-modal.tsx` | `client-index.spec.ts`（overlay 注册）、`manager-modal.spec.tsx` | 通过（+5.2 3.1 菜单行打开） |
| 3.2 | holder 条件渲染宿主 Modal（根级浮层，不落主区列滚动容器） | `manager-modal.spec.tsx`（焦点落入、Escape 嵌套守卫） | 通过（+5.2 3.2 视口覆盖、Escape、遮罩） |
| 3.3 | 关闭态 holder 返回 `null`，打开态交宿主 Modal | `manager-modal.spec.tsx`、`client-index.spec.ts` | 通过（+5.2 3.3 `elementFromPoint` 底层命中） |
| 3.4 | 关闭且无提示时零节点（holder 直接 `null`） | `manager-modal.spec.tsx`（无覆盖节点/底层点击可达） | 通过（+5.2 3.4 遮挡层计数 0） |
| 3.5 | `client/panels/manager-modal-state.ts`（open/close/重复 open 幂等） | `manager-modal-state.spec.ts`、`manager-modal.spec.tsx` | 通过（+5.2 3.5 重复打开恒 1 个 dialog） |
| 3.6 | effect disposer 回收槽条目与状态 | `client-index.spec.ts` | 通过（+5.2 停用插件后零 dialog/遮挡层） |
| 4.1 | `client/menu/fork-entry-actions.ts`（`postActivate` → notify `showNotice`） | `fork-entry-actions.spec.ts`（成功 Toast/复用态） | 通过（+5.2 4.1 Toast 文案与新会话复用态） |
| 4.2 | `fork-entry-actions.ts`（`errorForkNoWorkspace` / `errorActivateFailed` / `errorForkFailed` 分支与 `forkSession` 失败 catch） | `fork-entry-actions.spec.ts`（失败文案/不重试/不 open）、`fork-entry-contribution.spec.ts`（经 `notify` 呈现） | 通过（+5.2 实机：拒绝 `/activate` 与 `api/session/fork` 两路失败 Toast 均出现，无未捕获异常） |
| 4.3 | 提示经宿主 `contextMenus.notify`（宿主 Toast 层级），插件不自建 Toast 节点 | `fork-entry-actions.spec.ts`、`client-index.spec.ts` | 通过（+5.2 实机：层级/面积 + `--dsh-toast-hold: 3000ms`，约 3856ms 后消失，Toast 中心 `elementFromPoint` 穿透到下层 tab） |
| 4.4 | `fork-entry-contribution.ts`（`run` → `forkActions`，经 `notify` 适配） | `fork-entry-contribution.spec.ts`（动作执行/通知）、`fork-entry-actions.spec.ts`（成功/失败） | 通过（+5.2 实机成功与失败 Toast 均见；三失败文案键与既有词典一致） |
| 5.1 | `client/index.ts`（`retainedBy.mainView > 0` 取行） | `client-index.spec.ts` | 通过（单测；+5.2 徽章/hero 侧证） |
| 5.2 | `client/index.ts`（`uiWorkspace.openSession` 唯一导航；`uiWorkspace` 必需注入） | `fork-entry-actions.spec.ts`（三路径零触达旧方法）、`client-index.spec.ts` | 通过（单测） |
| 5.3 | 当前/目标会话识别共用同一解析（`client/index.ts` + 槽注入 sessionId） | `client-index.spec.ts`、`client/badge/badge.spec.tsx` | 通过（+5.2 徽章与分叉识别不回归） |
| 5.4 | 旧分支与夹具已删（无 `src/client/components/legacy/`、无旧字段读取路径） | `client-index.spec.ts`（`LEGACY_DIR` 不存在/旧字段不读取） | 通过（+§6 残留检索零命中） |
| 5.5 | 无降级路线：`uiWorkspace` 必需注入，源码无 fallback 分支 | `fork-entry-actions.spec.ts`、`client/index.ts` | 通过（结构性；范围外宿主不保证） |
| 6.1 | `shared/slot-names.ts`（`conversation.hero.options` / `shell.overlay`）；`client/index.ts` 引用常量 | `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`client-index.spec.ts` | 通过 |
| 6.2 | 两包五处点位：`package.json`、`src/version.ts`、包 `README`、`docs/limits/*.md`、`tests/version.spec.ts` | `tests/version.spec.ts`；`check:repo` 的 `R-2-CM-DEP-2` RC=0 | 通过（观测值 0.17.0；其余包不变） |
| 6.3 | `packages/dsh-plugin-shared/README.md`、`docs/limits/plugin-shared.md`（13 条契约含 `CONVERSATION_INPUT_OVERLAY_SLOT`） | `check:repo` / `check:standards` RC=0 | 通过 |
| 7.1 | `docs/limits/git-worktree.md`、`packages/dsh-git-worktree/README.md`（hero 选项区 + 根级浮层 + rc.2 单一路线） | `check:repo` / `check:standards` RC=0；grep 无 `document.body` root / `MutationObserver` / 双分支 / 旧目录退役字样 | 通过 |
| 7.2 | `docs/standards/2-common-能力降级.md` 数据行：既有 `openInEditorMenu` / `contextMenus` + 新增 `git-worktree-remote.commands`（`client/index.ts:217`） | 治理标记 `manager-modal.spec.tsx`、`client-index.spec.ts`（含 `// degrade: git-worktree-remote.commands`）；`check:repo` / `check:standards` RC=0 | 通过 |
| 7.3 | 测试改由槽注册 + 组件渲染驱动（`client-index.spec.ts`、`hero-arming-slot.spec.tsx`） | 旧夹具 `legacy-hero-arming.spec.tsx` 已删 | 通过 |
| 7.4 | — | 段 2 八项 RC=0；段 1 全量 RC=0（日志首行 RC、末行退出码、全文未截断） | 通过 |
| 7.5 | — | `impl-5.2.md` 25 行实机逐项全部通过，无剩余缺件 | 通过（登记义务履行） |
| 8.1 | `src/shared/worktree-switches.ts`（5 键）、`client/settings/worktree-settings-card.tsx`；`client/menu/fork-entry-actions.ts` forkInherit 补记接口；`client/index.ts` 传 `inheritWorktree` | `settings/switches.spec.ts`、`settings-register.spec.tsx`、`worktree-fields.spec.ts`、`fork-entry-actions.spec.ts`（继承开启/关闭/绑定失败）、`fork-entry-contribution.spec.ts` | 通过（+5.2 实机：五键名称/默认/保存/即时生效；`forkInherit` 关闭不新增继承、开启经子会话菜单/manifest 实测继承；需求「四个」为既有开关口径） |
| 8.2 | 未改动面：徽章、`/worktree` 命令、模型工具、`worktreeSessionLookup`、host 端点 | `tests/host/routes/index.spec.ts`、`commands/worktree.spec.ts`、`tools/*`、`behaviors/lookup-service.spec.ts`（段 1 全绿） | 通过（+5.2 徽章实机） |
| 8.3 | `client/menu/workspace-menu-contribution.ts`、`fork-entry-contribution.ts`（菜单贡献，无 DOM 注入） | `workspace-menu-contribution.spec.ts`、`fork-entry-contribution.spec.ts` | 通过（+5.2 8.3 两处入口实机） |
| 8.4 | effect disposer + 贡献 `disposed` 守卫（重复摘除幂等） | `client-index.spec.ts`、`fork-entry-contribution.spec.ts`、`workspace-menu-contribution.spec.ts` | 通过 |

### 3.1 未满足与部分项点名

- **未满足：无。**
- **部分：无。**
- 注：`2.6`、`4.2` 的初验未满足已分别由 `9fe77ceb` 的修复与真实宿主复验覆盖；`1.2`、`1.4`、`4.3`、`4.4`、`8.1` 的初验部分项均已补测关闭，判定以本表与 `impl-5.2.md` 整改后记录为准。

## 4. 跨任务一致性核对（同一契约 · 实现/测试/文档三处）

| 契约 | 实现 | 测试 | 文档 | 结论 |
| --- | --- | --- | --- | --- |
| 槽名常量（`conversation.hero.options` / `shell.overlay`） | `shared/slot-names.ts`；`client/index.ts` 只引用常量 | `slot-names.spec.ts`；`client-index.spec.ts` | `docs/limits/git-worktree.md`、包 `README`、shared `README`、`docs/limits/plugin-shared.md` | 一致 |
| 槽条目身份（id / order / locale / inject 面） | `client/index.ts`（`worktree-arming-panel`/100、`worktree-manager-modal`/100） | `client-index.spec.ts`（meta 逐字段） | 包 `README`、`docs/limits/git-worktree.md` | 一致 |
| 动作生命周期 `run` 守卫 | `workspace-menu-contribution.ts`、`fork-entry-contribution.ts` 的 `run` 只判 `disposed`；`resolve` 才读 preparation signal | `fork-entry-contribution.spec.ts`、`workspace-menu-contribution.spec.ts` | `tasks.md` Implementation Notes + `task-back/debug-5.2.md` | 一致 |
| 分叉提示成功/失败分流 | `fork-entry-actions.ts`（`showNotice`/`showError` 经 `notify` 适配）；`forkInherit` 开启时 `forkSession` 经既有 `/activate` 补记 | `fork-entry-actions.spec.ts`、`fork-entry-contribution.spec.ts` | `docs/limits/git-worktree.md`、包 `README` | 一致（+5.2 4.1/4.2/8.1 实机） |
| 2.6 handler 级失败判定 | `client/index.ts` 的 `runWorktreeCommand` 读 `remote.commands` 完整回执；服务缺席回退 `session.command` | `client-index.spec.ts`（远程成功/失败文案/回退）；面板 catch→notice 测试保留 | `docs/limits/git-worktree.md`、`docs/standards/2-common-能力降级.md`（`git-worktree-remote.commands` 数据行） | 一致（+5.2 实机非法归属面板 title） |
| 版本 lockstep | 两包 `package.json`、`src/version.ts`、`README`、`docs/limits/*.md`、`tests/version.spec.ts` | `tests/version.spec.ts`；`check:repo` `R-2-CM-DEP-2` | 同左 | 一致：观测值 `0.17.0`；其它包维持 `0.16.0`/`0.17.0` 原值 |
| 能力降级登记数据行 | `client/index.ts:217` 可选读 `remote.commands`；`client/index.ts` 已有 `contextMenus`/`openInEditorMenu` 读取口 | 治理标记 `client-index.spec.ts`（含 `git-worktree-remote.commands`）、`manager-modal.spec.tsx` | `docs/standards/2-common-能力降级.md`（新增行在表尾，未改条款正文；`git-worktree-ui-workspace` 零命中） | 一致 |

### 4.1 口径说明（非缺陷）

- 需求 8.1 文字写「四个配置开关」，配置卡实现/测试/文档为五键；五键的键名、默认值、草稿/保存语义与关闭后果在迁移前后均未变，`showArmingPanel` 另有需求 2.1–2.2 定义并单独验证。本文件按行为核对判定通过，不改写已批准规格原文；若后续做文档口径整理，可将「四个」改成更明确的「既有配置开关」。

## 5. 设计端到端对齐核对

| design 组件（`design.md`） | design 契约 | 代码落点 | 测试落点 | 对齐 |
| --- | --- | --- | --- | --- |
| SharedSlotNames | 常量唯一来源，13 条，新增两条 | `shared/slot-names.ts` | `slot-names.spec.ts` | 是 |
| HeroArmingSlot | `HeroArmingSlotInjected.panelPropsOf` + 槽 `sessionId`/`t`；根 flex + `aria-hidden` 竖线；样式进 module.css | `panels/hero-arming-slot.tsx` + module.css | `hero-arming-slot.spec.tsx`、`client-index.spec.ts` | 是 |
| WorktreePanel（既有） | 控件/交互语义不变 | `panels/worktree-panel.tsx` | `panel.spec.tsx` | 是 |
| ManagerModalState | `getSnapshot`/`subscribe`/`open(path)`/`close()`，稳定 `null`，无 DOM/定时器 | `panels/manager-modal-state.ts` | `manager-modal-state.spec.ts` | 是 |
| ManagerModalHolder | 关闭态 `null`，打开态宿主 Modal，不改 Toast | `panels/manager-modal-holder.tsx` | `manager-modal.spec.tsx` | 是 |
| ForkEntryActions | 只走 rc.2（`openWorkspace` + `openSession`），失败经 `showError`；`forkInherit` 开启时以既有 `/activate` 补记 | `menu/fork-entry-actions.ts`、`menu/fork-entry-contribution.ts` | `fork-entry-actions.spec.ts`、`fork-entry-contribution.spec.ts` | 是 |
| PluginWiring | 槽注册/开关/生命周期/旧分支清理/弹窗入口/远程回执降级 | `client/index.ts` | `client-index.spec.ts` | 是 |
| DocsAndVersion | limits/README/版本 lockstep/降级登记数据行 | `docs/limits/git-worktree.md`、包 `README`、版本点位、`docs/standards/2-common-能力降级.md` | `tests/version.spec.ts`、`check:repo` | 是 |
| DegradeRegistry | 删旧退化项、校准行号，只改数据行；补 `git-worktree-remote.commands` | `docs/standards/2-common-能力降级.md` | 治理标记 + `check:standards` | 是 |

设计端到端无悬空组件：9 个组件在代码与测试中各有落点；2.6/forkInherit 的整改仅在既有组件职责内补充回退与继承补记，未改变 design 组件边界或宿主承载契约。

## 6. 残件、风险与承接

1. **未满足/部分项**：无。
2. **上游行为说明**：宿主普通 `sessions.fork` 的 `api-session/added` 摘要不携父会话，插件已在 client `forkSession` 的 `forkInherit` 分支以既有 `/activate` 补记实现真实宿主继承（host 侧链若未来补上父信息，已绑定记录按 `createdBy` 幂等不重复）。
3. **1.2 构造面**：宿主 `conversation.hero.options` 仅在存在 Session 时渲染；已用真实宿主非 hero 阶段与无 hero 行页面证明 0 面板/无报错，并以单测覆盖「开关关→零注册」。此为宿主门控，不是插件未实现。
4. **8.1 计数措辞**：需求原文「四个」与配置卡五键的差异已在 §4.1 说明；五键 schema/语义迁移前后未改，不影响判定。
5. **证据新鲜度**：`validate-full.log` 起跑于干净工作区 HEAD=`9fe77ceb`；此后仅修改本 spec 说明文档，产品源码/测试/配置未再改动。若后续再有代码改动，必须重跑 §7。
6. **日志耐久性**：`validate-full.log` 属 gitignore 的 `*.log`；其首行/末行关键读数已写入本文件与 `complete-assertion.md`，若日志被清理可按 §7 复跑。

## 7. 复跑方式

```bash
# 段 1：全量测试
pnpm --workspace-concurrency=1 -r test > /tmp/full.log 2>&1; echo RC=$?

# 段 2：八项门禁（不含 test）
for c in lint fmt:check check:repo check:standards check:gate check:git typecheck build; do
  pnpm "$c" || echo "FAILED=$c"
done
```

期望：两条 RC 均为 0；若代码在 `9fe77ceb` 之后有改动，先在干净工作区复跑再引用本文件。

## Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（读取 `task-back/validate-full.log` 段 1：RC=0，9/9 包 / 299 文件 / 5755 用例 / 失败 0；HEAD `9fe77ceb`，未重跑）
  - TBD/TODO grep: CLEAN（初验机械核对 + 本轮改动文件复扫零命中）
  - Secrets grep: CLEAN（初验机械核对 + 本轮改动文件复扫零命中）
  - Smoke boot: PASS（3081 既有实例 `0.2.2-rc.5-9c2670d`，`impl-5.2.md` 25/25 实机项通过）
- INTEGRATION:
  - Cross-task contracts: PASS（§4 七条契约实现/测试/文档一致，含 `run` 守卫、2.6 回执判定与 forkInherit 继承）
  - Shared state consistency: PASS（配置 5 键默认 true、槽名、版本 lockstep 一致；manifest 恢复 2 条基线；临时 fetch/DOM 改动已恢复/重载）
  - Boundary audit: PASS（未修改宿主代码；仅使用既有 `/activate` 与可选 `remote.commands` 读取并登记降级）
- COVERAGE:
  - Requirements mapped: 40/40 mapped；40 满足 / 0 部分 / 0 未满足
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无（9 个组件均有代码/测试落点；整改仅在既有职责内）
  - Dependency direction: 无违规
  - File Structure Plan vs actual: 一致
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无（`_Blocked:_` 0 处）
- REMEDIATION: 无（`2.6`、`4.2`、`1.2`、`1.4`、`4.3`、`4.4`、`8.1` 均已在 `9fe77ceb` 与实机复验关闭）
