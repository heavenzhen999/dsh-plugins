# 特性全量校验：20261216-ui-context-menus

- 校验日期：2026-12-18；验证基线 `17cf5f76` + 本次修复（工作区菜单动作 `run` 不再以选择前已中止的准备信号拦截执行）
- 证据日志：`task-back/validate-full.log`（首行 `RC=0 失败清单=无`，末行 `0`；`pnpm test` 全仓 9 包 5747 例输出全文，842 行）
- 门禁：`pnpm check:all` RC=0，9/9 项通过（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
- 结论：**GO**（真实宿主 8.4 全部核对通过，见 `task-back/impl-6.5.md`）
- 未满足需求 ID：无

## 机械化检查

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 全量测试套件 `pnpm test` | PASS（RC=0；9 包 5747 例全过） | `task-back/validate-full.log`：shared 23/329、open-in-editor 34/592、git-worktree 45/913、open-design-mcp 25/296、figma-mcp 21/489、prompt-hub 30/638、cost-panel 88/2005、ui-plus 14/209、session-notification 19/276 |
| 仓库门禁 `pnpm check:all` | PASS（RC=0；9/9 项） | 本次修复后复跑：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 全部 ok |
| 全仓构建 `pnpm build`（含于 check:all） | PASS（RC=0） | 本次修复后 `pnpm check:all` 内 build 全包通过；两包 `pnpm -C packages/... build` 亦单独 RC=0 |
| 真实宿主逐项核对（3081 实例） | PASS（交互层全部确认） | `task-back/impl-6.5.md`：3081 实例（`0.2.2-rc.5`）浏览器内逐项核对工作区菜单/分叉/开关/自建按钮/停用无残留/失败提示均通过；页面无旧注入节点，控制台无 error；临时 manifest 绑定记录已清理 |
| 占位标记 / 密钥 | CLEAN（本特性 task-back 新增产物与 6.4 评审口径） | 各任务评审与 6.4/6.5 产物扫描均无 `TBD/TODO/FIXME/HACK/XXX`、无硬编码密钥（6.5 日志 token 已脱敏） |
| 任务完成状态 | 1–7.x 见 `tasks.md`；1–6.5 全部 `[x]`，无 `_Blocked:_` | `tasks.md` |

## 需求覆盖矩阵（实现位 / 测试位）

| 需求 ID | 验收点摘要 | 实现位 | 测试位 |
| --- | --- | --- | --- |
| 1.1 | 可见编辑器行按名册顺序、同组去重，「复制目录」末尾；文案齐备 | `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts`（`resolve`）、`editor-failure.ts` | `tests/client/components/menu/workspace-menu-contribution.spec.ts`「按名册顺序、同组去重生成编辑器动作，末尾追加复制目录动作」 |
| 1.2 | 默认编辑器按记忆/回落计算，默认态可辨认 | `workspace-menu-contribution.ts`（默认项计算 + 默认图标 key）、`editor-menu-icon.tsx`（`variant='default'` 附加对勾） | `workspace-menu-contribution.spec.ts`「记忆不在可见列表内时默认项回落到可见列表首个」「默认态只通过图标 key 变体表达，不改变行文案」；`context-menu-icons.spec.tsx` 默认变体两例 |
| 1.3 | 选择编辑器行打开并仅成功后记忆 | `workspace-menu-contribution.ts`（编辑器动作 `run` + `writeRememberedApp`） | `workspace-menu-contribution.spec.ts`「打开成功后写入记忆并正常结束」「打开成功后下次解析按新记忆计算默认项，旧默认项恢复普通图标」 |
| 1.4 | 打开失败经宿主 notify 呈本地化文案，无未处理异常 | `workspace-menu-contribution.ts`（失败映射 + `notify`）、`editor-failure.ts` | `workspace-menu-contribution.spec.ts`「打开失败经 notify 呈现映射后的本地化错误文案，正常结束且不写记忆」「打开失败映射英文错误文案，失败后可再次执行」 |
| 1.5 | 复制目录写入工作区绝对路径 | `workspace-menu-contribution.ts`（复制动作 `run` + 剪贴板写入） | `workspace-menu-contribution.spec.ts`「写入工作区绝对路径到剪贴板并成功结束」 |
| 1.6 | 复制失败以 failureLabel 拒绝 | `workspace-menu-contribution.ts`（`failureLabel` 键映射） | `workspace-menu-contribution.spec.ts`「writeClipboard 返回 false 时以拒绝结束，并带 failureLabel」「writeClipboard 抛错时以拒绝结束，英文 failureLabel 齐备」 |
| 1.7 | 探测失败/空表仍仅产复制目录行 | `workspace-menu-contribution.ts`（失败/空表分支） | `workspace-menu-contribution.spec.ts`「探测失败时只产出复制目录动作且不抛错」「已装编辑器为空表时只产出复制目录动作」「探测器失败时复制行仍可写入路径」 |
| 1.8 | 每编辑器行带对应图标，取不到仍可用条目 | `src/client/components/menu/context-menu-register.ts`（`editorMenuIconKey`、`registerContextMenuIcons`）、`editor-menu-icon.tsx`、`copy-path-menu-icon.tsx`、`editor-menu-icon.module.css` | `context-menu-register.spec.ts`（一次 inject、key 集合、按 key 渲染、disposer）；`context-menu-icons.spec.tsx`（图像优先、失败回落线稿、默认对勾、复制图标） |
| 2.1 | 工作区菜单双开关任一关闭不提供 | `src/client/components/menu/register.ts`（`readWorkspaceMenuConfig`）、`src/client/index.ts`（effect 双开关门控） | `tests/client/client-index.spec.ts`「双开关任一关闭先注销旧贡献且不再注册，重开后按新状态重新注册」 |
| 2.2 | 开关重开后新状态提供，无需重启 | `src/client/index.ts`（`scope.subscribe` 重挂 effect） | `client-index.spec.ts`「开关连续切换与无关设置变化重挂贡献时不触发重复 id 抛错，活动贡献始终与双开关一致」 |
| 2.3 | 缺 contextMenus 服务 fail-open、不注入 DOM | `src/client/index.ts`（可选 `ctx.get('contextMenus')` + 判空）、`packages/dsh-plugin-shared/src/client/contracts/context-menu.ts` | `client-index.spec.ts`「服务缺失：跳过菜单贡献与图标槽，自建菜单槽/设置卡/服务出口照常」「服务残缺（非对象或缺少 register/notify）：视为缺失不抛错，其它注册照常」「· 上下文菜单服务降级」`// degrade: open-in-editor-context-menus` 用例 |
| 2.4 | 卸载/关闭摘除且无残留 | `src/client/index.ts`（effect 清理幂等、disposer） | `client-index.spec.ts`「插件卸载：全部 effect 清理回收工作区贡献与图标槽注入，重复清理不抛错且后续设置变化不再重挂」「自建菜单开关变化先注销旧贡献并按双开关重挂；effect 清理停止订阅并幂等注销」 |
| 3.1 | 工作区菜单「Worktree 管理」行（文案、文件夹图标） | `packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts`、`workspace-manage-menu-icon.tsx`、`context-menu-register.ts`（`WORKSPACE_MANAGE_MENU_ICON_KEY`） | `tests/client/components/menu/workspace-menu-contribution.spec.ts`「resolve 返回单个「Worktree 管理」动作，带文件夹图标 key」「英文词典下文案为 Worktree Manager」；`context-menu-icons.spec.tsx` 工作区管理图标 |
| 3.2 | 选择该行打开对应工作区管理弹窗 | `packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts`（run → `onManage`）、`src/client/index.ts`（接线 onManage） | `workspace-menu-contribution.spec.ts`「run 以捕获的 workspaceId、path、displayTitle 调 onManage，且不派发 Escape 键盘事件」「onManage 抛出异常时 run 以拒绝结束，交给宿主反馈」；`client-index.spec.ts`「工作区贡献动作经 apply 打开对应工作区路径的管理弹窗」 |
| 3.3 | 开关关闭不提供该行 | `packages/dsh-git-worktree/src/client/index.ts`（`showWorkspaceMenuRow` 门控） | `client-index.spec.ts`「工作区贡献开关：关闭不注册、重开关按新状态注册、卸载清理且重复注销幂等」 |
| 3.4 | 开关重开后新状态提供 | 同上（订阅重挂） | 同上 |
| 3.5 | 缺服务 fail-open、不注入 DOM，其它入口/命令照常 | `src/client/index.ts`（可选读取 + 判空） | `client-index.spec.ts`「服务缺失或残缺：跳过菜单贡献与图标槽，其余注册照常」「contextMenus 缺失：apply 不抛错、不注册菜单贡献与图标槽、不注入菜单 DOM，设置卡/徽章/hero 武装/服务出口照常」`// degrade: git-worktree-context-menus` 用例 |
| 3.6 | 卸载/关闭摘除且无残留 | `src/client/index.ts`（effect 清理） | `client-index.spec.ts`「开关连续切换重挂不触发重复 id 抛错（严格宿主），清理后订阅已回收且不再重挂」等 |
| 4.1 | 归属会话的「⋯」菜单两行分叉入口有序、文案、分叉图标 | `packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts`、`fork-entry-menu-icon.tsx`、`context-menu-register.ts`（`FORK_ENTRY_MENU_ICON_KEY`） | `tests/client/components/menu/fork-entry-contribution.spec.ts`「命中时返回两行动作，顺序为分叉新会话在前、分叉会话在后，带词典文案与分叉图标 key」「英文词典下两行动作文案与异常兜底文案齐备」；`context-menu-icons.spec.tsx` 分叉图标 |
| 4.2 | 无归属会话不提供两行 | `fork-entry-contribution.ts`（查询未命中返回空） | `fork-entry-contribution.spec.ts`「会话没有 worktree 归属（查询返回 null）时返回空动作列表」「查询失败（拒绝）时返回空动作列表且不抛出未捕获异常」 |
| 4.3 | 分叉新会话执行既有流程并经 notify 成功/失败提示 | `fork-entry-contribution.ts`、`fork-entry-actions.ts`、`behaviors/session-lookup.ts` | `fork-entry-contribution.spec.ts`「分叉新会话调用既有流程…并经 notify 成功提示」「英文语言下成功提示经 notify(text, true)…」「分叉新会话失败（绑定失败）时经 notify 呈现既有失败文案且不报成功」 |
| 4.4 | 分叉会话 fork 子会话并打开；失败经 notify | `fork-entry-contribution.ts`、`fork-entry-actions.ts` | `fork-entry-contribution.spec.ts`「分叉会话调用既有流程：fork 子会话并打开它，成功不通知」「分叉会话失败时经 notify 呈现既有失败文案且不打开子会话」 |
| 4.5 | 「会话头分叉入口」开关关闭不提供两行 | `src/client/index.ts`（`showForkEntries` 门控） | `client-index.spec.ts`「关掉 showForkEntries → 分叉贡献不注册；重开 → 注册（订阅重挂）」「分叉贡献开关：关闭不注册、重开关按新状态注册、卸载清理且重复注销幂等」 |
| 4.6 | 开关重开后新状态提供 | 同上（订阅重挂） | 同上 |
| 4.7 | 卸载/关闭摘除且无残留 | `src/client/index.ts`（effect 清理） | `client-index.spec.ts`「分叉贡献开关…卸载清理且重复注销幂等」「开关连续切换重挂不触发重复 id 抛错…清理后订阅已回收且不再重挂」 |
| 5.1 | 多贡献并存、各自内部顺序保持 | `workspace-menu-contribution.ts`（order 400/500）、`fork-entry-contribution.ts`（order 600） | `fork-entry-contribution.spec.ts`「注册 id 固定、目标为 sessionHeader、order 位于工作区管理贡献之后」；`workspace-menu-contribution.spec.ts`（gwt）「动作运行不影响其它插件贡献」 |
| 5.2 | 关闭/注销/卸载取消未完成准备 | `workspace-menu-contribution.ts`（`AbortSignal` + `throwIfAborted`）、`fork-entry-contribution.ts`（`throwIfAborted`）、`session-lookup.ts`（透传取消） | `workspace-menu-contribution.spec.ts`（oie）「abort 后的信号不产出动作：resolve 以 AbortError 拒绝」「等待探测期间 abort：过期解析被拒绝，不产出动作」；`fork-entry-contribution.spec.ts`「注销后尚未完成的会话归属查询被取消：异步结果返回后不产出动作」「等待后检查取消信号…」；`session-lookup.spec.ts` S12–S15 |
| 5.3 | 异步准备只呈现最新一次结果 | `workspace-menu-contribution.ts`、`fork-entry-contribution.ts`（每次 resolve 独立信号） | `workspace-menu-contribution.spec.ts`（oie）「同一工作区重新打开只呈现最新一次解析：旧信号被取消，新解析正常返回动作」；`session-lookup.spec.ts` S13–S15 |
| 5.4 | 摘除后旧条目不可执行 | 两贡献的注销守卫（`disposed`；动作 `run` 不以准备阶段 signal 拦截） | `workspace-menu-contribution.spec.ts`（oie）「注销后旧动作不再执行」「宿主在选择动作前中止准备信号时，动作仍应执行（信号只管准备阶段）」；`workspace-menu-contribution.spec.ts`（gwt）「注销后旧动作不再执行；宿主选择前中止准备信号时动作仍执行」；`fork-entry-contribution.spec.ts`「注销后旧动作不再执行；宿主选择前中止准备信号时动作仍执行」 |
| 5.5 | 重复注销/卸载幂等 | 两贡献 disposer 幂等 + `ctx.effect` | `workspace-menu-contribution.spec.ts`（oie）「返回的注销函数幂等，重复调用只触发一次宿主 disposer」；（gwt）「注销后贡献不再可解析，重复注销幂等只调用一次宿主 disposer」；`fork-entry-contribution.spec.ts` 同名用例；`client-index.spec.ts`「重复清理不抛错」 |
| 6.1 | 共享包不再导出 menu-cell 三项与伪槽常量 | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`（删 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`、增 `CONTEXT_MENU_ICON_SLOT`）、`src/client/index.ts`（删旧导出）、删 `src/client/behaviors/menu-cell.ts` | `tests/client/contracts/slot-names.spec.ts`「CONTEXT_MENU_ICON_SLOT = contextMenu.icon」「槽名模块只导出这 10 条常量」；`tests/client/contracts/client-entry.spec.ts`「client 入口只导出当前 10 条槽名常量」「client 入口不再导出宿主菜单 cell 类名借用工具」 |
| 6.2 | 两消费包无 DOM 注入/观察者/反查/文案判别/类名借用 | 删除 `packages/dsh-open-in-editor/src/client/components/workspace-menu/**`、`packages/dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.*`、`src/client/components/menu/fork-entry-menu.*`；两包 `src/client/index.ts` 改注册式接线 | 旧注入测试/夹具删除（3.3、4.4、5.1 提交）；新增贡献/图标/接线测试；6.4 残留检索零命中（`task-back/impl-6.4.log`） |
| 6.3 | 全仓无已删除导出残留引用 | `slot-names.ts`、`src/client/index.ts` 与消费包清理收口 | 6.4 残留检索（五名称与旧注入 marker 当前产品面零命中）；5.1/6.4 评审复核 |
| 6.4 | 宿主改文案/布局/类名不影响贡献 | 贡献仅依赖 target 与 `ContextMenusLike` 窄契约（`packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`） | 各 fake contextMenus 测试（不依赖 DOM 文案/类名）；`client-entry.spec.ts` 类型承载用例 |
| 6.5 | 测试验证注册/解析/动作行为，不再以 DOM 夹具驱动 | 两包贡献/图标/接线测试 | `workspace-menu-contribution.spec.ts`（oie/gwt）、`fork-entry-contribution.spec.ts`、`context-menu-icons.spec.tsx`、`context-menu-register.spec.ts`、`client-index.spec.ts`、`manager-modal.spec.tsx` |
| 7.1 | 保留会话头自建「打开方式」按钮外观与行为 | `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx`、`open-in-app-menu-seat.tsx`、`src/client/index.ts`（utilities 槽保留） | `tests/client/components/menu/open-in-app-menu.spec.tsx`、`tests/client/components/menu/service-face.spec.tsx`、`tests/client/client-index.spec.ts`「· 头部自建打开菜单槽位注册（S2-S5）」 |
| 7.2 | `showMenuItems` 开关控制自建按钮显隐、与工作区菜单独立 | `src/client/index.ts`、`src/client/components/menu/register.ts`（`readShowMenuItems`） | `client-index.spec.ts`「设置变更 → 菜单槽位 dispose（旧注册回收）+ 重新 inject/register」「S3b: showMenuItems === undefined / 非 ready → 视为开启（注册）」；`· 上下文菜单服务接线` 双开关用例 |
| 7.3 | 三包配置开关名称/默认值/保存语义与跨插件打开菜单一致不变 | `packages/dsh-open-in-editor/src/shared/config.ts`、`src/behaviors/config.ts`、`packages/dsh-git-worktree/src/behaviors/config.ts`、共享菜单服务 `src/client/components/menu/service.ts` | `tests/behaviors/config.spec.ts`（两包）、`tests/client/components/menu/service.spec.ts`、`service-face.spec.tsx`、`tests/client/components/settings/*` |
| 7.4 | 三份 limits 条目改写为迁移后事实 | `docs/limits/open-in-editor.md`、`docs/limits/git-worktree.md`、`docs/limits/plugin-shared.md` | 6.2 评审与 `node scripts/check-repo.mjs docs limits` RC=0；当前 `check-repo` 全段 RC=0 |
| 8.1 | 三包 README 与 limits 反映迁移后接入方式 | 根 `README.md`、三包 `README.md`、三份 limits | 6.2 提交与评审（`task-back/impl-6.2.md`、`review-6.2.md`） |
| 8.2 | 三包版本 lockstep 同步提升并更新全部点位 | 两插件包各 5 处点位、共享包 4 处点位（`src/version.ts` 为版本工厂不改） | 三包 `tests/version.spec.ts`、`node scripts/check-repo.mjs deps` RC=0（6.3 评审）；当前点位均 `0.17.0`，其它六包保持 `0.16.0` |
| 8.3 | 三包类型检查/测试与相关门禁通过 | 本特性三包改动 | `task-back/validate-full.log`：`pnpm test` RC=0；三包 typecheck/构建（6.4）；`check-repo` RC=0 |
| 8.4 | 真实宿主中确认条目/顺序/图标/开关与操作并记录 | 真实宿主 3081（`0.2.2-rc.5`）逐项核对；见 `task-back/impl-6.5.md` | 工作区菜单条目/顺序/图标、打开/复制/管理弹窗、分叉会话两行与两条分叉操作、三个菜单开关即时显隐、自建「打开方式」按钮、停用两插件后无残留/无旧注入节点、复制失败提示可见且控制台无 error，全部核对通过；证据见 `task-back/impl-6.5.md` |
| 8.5 | 不保留旧 DOM 静默回退路径、不改宿主代码与行为预期 | 两包删除清单与接线；`dsh.client.inject` 增 `@deepseek-ai/dsh-client-ui-context-menu`；未改宿主/依赖版本条目 | 6.4 残留检索零命中、`git diff --name-only` 范围核对（仅三包、README、limits、降级登记表、spec 目录）；两包 `package.json` 核对 |

## 跨任务一致性核对

- **共享契约**：`packages/dsh-plugin-shared/src/client/contracts/context-menu.ts` 的 `WorkspaceMenuTarget { workspaceId, path, displayTitle }`、`SessionHeaderMenuTarget { sessionId }`、`ContextMenuAction` / `ContextMenuContribution` / `ContextMenusLike` 与 design.md 一致；两消费包仅经共享包 client 入口 `import type` 使用，不新增运行时值导出。
- **槽名**：10 条槽名常量唯一来源 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`；`client-entry.spec.ts` 断言入口恰导出这 10 条；两包图标注册助手均为单次 `slots.inject(CONTEXT_MENU_ICON_SLOT, …)` 循环内唯一 `slots.register` 调用点；`check-repo slots` RC=0。
- **图标 key**：`dsh-open-in-editor.editor.<id>` / `dsh-open-in-editor.editor.default.<id>` / `dsh-open-in-editor.copy-path`、`dsh-git-worktree.workspace-manage`、`dsh-git-worktree.fork` 在实现常量、贡献动作与测试中一致；共享包 README 使用方清单与两包实际导入一致（`check-repo shared` RC=0）。
- **开关语义**：`showMenuItems`、`showWorkspaceMenu`、`showWorkspaceEditorRows`、`showWorkspaceMenuRow`、`showForkEntries` 名称/默认值/volatile 语义与迁移前一致；工作区菜单双开关（`readWorkspaceMenuConfig`）与会话头自建菜单开关（`readShowMenuItems`）互不耦合。
- **版本**：三包全部版本点位同值 `0.17.0`（两插件包各 5 处、共享包 4 处，共享 `src/version.ts` 为版本工厂未改）；其它六包保持 `0.16.0`。
- **降级登记**：`docs/standards/2-common-能力降级.md` 新增 `git-worktree-context-menus`（读取口 `packages/dsh-git-worktree/src/client/index.ts:157`，标记用例在其 `tests/client/client-index.spec.ts`）与 `open-in-editor-context-menus`（`packages/dsh-open-in-editor/src/client/index.ts:157`，对应 `tests/client/client-index.spec.ts`）两行；行号与用例标记一致，`check-repo degrade` RC=0。6.1 评审记录的其它既有登记行行号过期属基线存量漂移，不在本 spec 登记面，本特性门禁不依赖行号判定。
- **文档**：README / limits / 降级登记 / 需求与设计对「上下文菜单注册式接入、失败经宿主 notify、holder 仅持 Modal」口径一致；旧 DOM 注入、伪槽与类名借用表述仅存于历史文件（`docs/plans`、`docs/todo`、既存规格材料）及允许的负向断言，不构成当前产品面矛盾。

## 设计端到端对齐（design.md 组件 → 代码落点）

| 设计组件 / 契约 | 代码落点 |
| --- | --- |
| SharedContextMenuContract | `packages/dsh-plugin-shared/src/client/contracts/context-menu.ts`；经 `src/client/index.ts` 导出；`client-entry.spec.ts` 类型承载用例 |
| SharedSlotNames / `CONTEXT_MENU_ICON_SLOT` | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`（10 条常量，含 `CONTEXT_MENU_ICON_SLOT = 'contextMenu.icon'`）；`src/client/index.ts` 导出 |
| OpenEditorIcons | `packages/dsh-open-in-editor/src/client/components/menu/editor-menu-icon.tsx`、`editor-menu-icon.module.css`、`copy-path-menu-icon.tsx` |
| OpenEditorIconRegister | `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`（`registerContextMenuIcons`、`editorMenuIconKey`、`COPY_PATH_MENU_ICON_KEY`） |
| OpenEditorWorkspaceContribution | `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts`、`editor-failure.ts`（`registerWorkspaceMenuContribution`，id `dsh-open-in-editor.workspace`，order 400） |
| GitWorktreeIcons | `packages/dsh-git-worktree/src/client/components/menu/workspace-manage-menu-icon.tsx`、`fork-entry-menu-icon.tsx` |
| GitWorktreeIconRegister | `packages/dsh-git-worktree/src/client/components/menu/context-menu-register.ts`（`WORKSPACE_MANAGE_MENU_ICON_KEY`、`FORK_ENTRY_MENU_ICON_KEY`、`registerContextMenuIcons`） |
| GitWorktreeWorkspaceContribution | `packages/dsh-git-worktree/src/client/components/menu/workspace-menu-contribution.ts`（`registerWorkspaceMenuContribution`，id `dsh-git-worktree.workspace-manage`，order 500） |
| GitWorktreeForkContribution | `packages/dsh-git-worktree/src/client/components/menu/fork-entry-contribution.ts`（id `dsh-git-worktree.fork-entry`，order 600）、`fork-entry-actions.ts`、`behaviors/session-lookup.ts` 取消支持 |
| PluginWiring（两包） | 两包 `src/client/index.ts`：可选 `ctx.get('contextMenus')` 读取判空、三/两个 effect（图标槽 + 贡献按开关先注销再注册）、清理幂等；`package.json` 的 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu` |
| DegradeRegistry | `docs/standards/2-common-能力降级.md` 两条 `context-menus` 登记行；两包 `tests/client/client-index.spec.ts` 带 `// degrade:` 标记用例 |
| DocsAndVersion | 根 README、三包 README、三份 `docs/limits/*.md`、三包版本点位（`0.17.0`） |

## 边界审计

- **改动面**：`git diff --name-only df09e04d..278d063c` 仅涉及 `packages/dsh-open-in-editor/**`（26 文件）、`packages/dsh-git-worktree/**`（28 文件）、`packages/dsh-plugin-shared/**`（10 文件）、根 `README.md`、`docs/limits/*`（3 份）、`docs/standards/2-common-能力降级.md`、本 spec 目录（含 `tasks.md`）；无宿主源码、其它六包、`scripts/**`、根 `package.json`/`pnpm-lock.yaml` 变更。
- **依赖方向**：共享包只提供类型与槽名常量，不反向导入消费包；两包不依赖宿主私有 DOM；`contextMenus` 未写入客户端必需 `inject`，仅 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu` 模块声明，未新增依赖版本条目。
- **隐藏依赖 / 越界**：各任务评审（3.3、3.4、4.4、4.5、5.1、6.1–6.4）均记录边界内；跨包共享写面（共享 README 使用方清单、降级登记表）按设计由对应任务与阶段收口承接，无越界补丁。
- **上游归属**：无 `UPSTREAM` 问题。6.4 记录的 git-worktree `lib/index.js` 动态 import 缺 `@deepseek-ai/dsh-scope` 属开发环境既有缺件（同仓多包同错、本特性未改依赖版本条目），不属本特性缺陷。

## 未满足项与下一步

- 无未满足需求 ID；需求 8.4 的真实宿主交互核对已在 3081 实例完成并记录于 `task-back/impl-6.5.md`。
- 本次缺陷修复：工作区菜单动作 `run` 不再以 `resolve` 的准备阶段 `signal` 判断取消；宿主在选择动作前会先中止该信号，旧守卫会导致所有菜单动作静默不执行。改为仅以贡献注销守卫（`disposed`）防止摘除后执行，并新增“宿主选择前中止准备信号时动作仍执行”用例守护该宿主契约；open-in-editor / git-worktree 两包测试全绿。
- 下一步：可交付。

## Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm test` RC=0，9 包 / 5747 例；`task-back/validate-full.log`）
  - check:all: PASS（RC=0，9/9 项：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Smoke boot: PASS（3081 真实宿主 `0.2.2-rc.5` 启动；浏览器内逐项核对通过，`task-back/impl-6.5.md`）
- INTEGRATION:
  - Cross-task contracts: PASS（共享窄契约、槽名、图标 key、开关语义、降级登记、版本 lockstep 一致；设计文档的动作生命周期表述已与宿主选择前中止准备信号的契约对齐）
  - Shared state consistency: PASS（无持久化数据迁移；配置命名空间与开关语义保持；验证用临时 manifest 绑定记录已清理）
  - Boundary audit: PASS（改动仅三包 + README/limits/降级登记 + spec 目录）
- COVERAGE:
  - Requirements mapped: 44/44 条验收标准有实现位与测试位；确认满足 44/44
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无
  - Dependency direction: 无违规（共享包仅类型/常量，不反导消费包；两包不依赖宿主私有 DOM）
  - File Structure Plan vs actual: 一致（组件/文件落点见「设计端到端对齐」表）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无
- REMEDIATION: 无。
