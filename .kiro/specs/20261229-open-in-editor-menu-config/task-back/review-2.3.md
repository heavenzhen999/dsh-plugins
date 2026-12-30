---
STATUS: DONE
TASK: 2.3
RC: targeted=0 typecheck=0 lint=0 fmt=0 repo=0 full-package=1
EVIDENCE: task-back/impl-2.3.log, task-back/impl-2.3-red.log
---

# 任务 2.3 评审回执

评审对象：`_Boundary: SessionMenuContribution_`、`_Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 4.3, 4.5, 5.3, 5.4, 5.5, 5.6_`、`_Depends: 2.1, 2.2_`。改动集为 2 个 tracked 文件（`git status --porcelain`：2 个 `M`，其余未跟踪项全为 `.kiro/specs/**` 规格产物与 `task-back/*`）：`src/client/components/menu/session-menu-contribution.ts`（+62/−49，157 行）、`tests/client/components/menu/session-menu-contribution.spec.ts`（+178/−49，844 行 / 32 例）。无暂存、无提交（HEAD 仍为 `ca82bc4`，即 2.2 的提交），`tasks.md` 的 2.3 行为 `- [ ]`（按流程由控制器置勾）。

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.3
- MECHANICAL_RESULTS:
  - Tests: PASS（本票面独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/session-menu-contribution.spec.ts --maxWorkers=1` RC=0，`Test Files 1 passed (1)` / `Tests 32 passed (32)`；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0，仅 `$ tsc --noEmit`）。全包取落盘证据 `task-back/impl-2.3.log` CMD 5：RC=1，38 文件 / 722 用例，713 通过、9 条红点——4 条前序既有（`open-in-editor-fields.spec.ts` ×3、`settings-card.spec.tsx` ×1，与 `review-2.2.md` 记录的同一批逐条同集合，归 3.2 / 3.3），5 条由本票行为变更引出的旧形状集成断言（`tests/client-index.spec.ts` ×1、`tests/client/components/menu/menu-service-integration.spec.tsx` ×4，归 4.1 / 4.3，见发现 2）。证据新鲜度已核：日志 21:09 > 两个改动文件最后修改 21:07:21 / 21:07:53。
  - TBD/TODO grep: CLEAN（两改动文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 key / token / secret / 密码 / 私钥字面量；新增内容只有设置夹具与分隔线常量）
  - Static checks: PASS（`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两文件 RC=0、0 条诊断；`pnpm exec oxfmt --check` 两文件 RC=0「All matched files use the correct format」；`pnpm check:repo` RC=0「扫描 6 项」。运行时敏感面抽查：新增导入中 `BuiltinEditorStatus` / `EditorPreference` 均为 `import type`，`buildEditorMenuActions` 为值导入且导出于 `editor-actions.ts:150`，无「type import 当值用」或未解析全局）
  - Boundary: WITHIN（仅 `session-menu-contribution.ts` 与其同目录 spec；`workspace-menu-contribution.ts`、`editor-actions.ts`、`context-menu-register.ts`、`editors-api.ts`、`register.ts`、`src/client/index.ts`、`src/shared/**`、`src/host/**`、设置域、`docs/**`、`README*`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（未把下游行为推入上游：构造器的父项/子项/复制行/分隔线/失败/去重全部留在 `editor-actions.ts`，本文件只做「读设置 → 门判定 → 路径解析 → 探测 → 交构造器」；未新增对 2.4 / 4.1 文件的隐藏依赖；`readSettings` / `settingsSource` 为可选依赖字段，签名与 design「SessionMenuContribution · Contracts」逐字一致，未见静默替换 design 强制选项）
  - RED phase: VERIFIED（`task-back/impl-2.3-red.log`：同命令 RC=1，`Test Files 1 failed (1)` / `Tests 17 failed | 15 passed (32)`，失败均与任务验收相关且是行为级而非模块缺失——`expected '在应用中打开' to be '打开方式'`、`expected [ 'openWith' ] to deeply equal [ 'openWith', 'copy-path' ]`、observe 源 2 项 vs 3 项）
- FINDINGS:
  1. （Suggestion，不阻断）`DEFAULT_SETTINGS` 把两开关默认值写成字面量 `true`（`session-menu-contribution.ts:70-74`），与 `src/shared/config.ts:16` 的 `CONFIG_DEFAULTS` 构成第二份默认值真源。本仓既有口径是同源引用而非另立常量（`src/client/components/settings/fields.ts:17,24` 与 `src/host/behaviors/config.ts:18-20` 均 import `CONFIG_DEFAULTS`；`open-in-editor-fields.spec.ts` 的用例标题即「与 `CONFIG_DEFAULTS` 同源（不另立常量）」）。今日两值同为 `true`，行为无差；但 schema 默认值一旦变化，贡献层的缺省会静默分叉（该分支只在 4.1 漏传 `readSettings` 时生效，正是最难被测试发现的一条路径）。建议改为 `openEntry: CONFIG_DEFAULTS.showMenuItems`、`copyEntry: CONFIG_DEFAULTS.showCopyDirectory`。
  2. （FYI）5 条新增红点归属已逐条核实为「旧形状断言、非本票缺陷」：失败文本均为 `expected [ 'openWith', 'copy-path' ] to deeply equal [ 'openWith' ]`（`tests/client-index.spec.ts:727`、`tests/client/components/menu/menu-service-integration.spec.tsx:644` 及同文件另 3 例），断言的是 2.3 有意改变的「会话顶层只有父项、复制行在子菜单内」。处置面属 4.1（`_Boundary: ClientCompositionRoot_`，其可观察完成含「组合根测试」）与 4.3（`_Boundary: dsh-open-in-editor tests_`，可观察完成含「包测试 RC=0」），且 2.4 将扰动同一集成文件的 workspace 断言，本票不改是合理的并行隔离。附加条件：4.1 / 4.3 必须把这 5 条改写为新形状而非删除；5.1 的全量证据仍未绿，符合需求 6.7 的收口要求。
  3. （FYI）已采纳 `review-2.2.md` 发现 4 的收敛建议：`SessionMenuTranslate` 现为 `MenuTranslate` 的别名（`session-menu-contribution.ts:36`），本文件不再有第二份翻译座副本；`WorkspaceMenuTranslate` 的收敛留给 2.4。
  4. （FYI）需求 1.4（工作区菜单折叠）不在本边界：2.3 只落会话双目标，折叠由 2.4 承载；本票改动未触及工作区贡献，与 2.2 评审对 1.4 的归属判断一致。
  5. （FYI）需求覆盖逐条核实（行号取当前工作区文件）：1.1 父项 `t('menu.toggle')` + `{ key: 'dsh-open-in-editor.open-with' }`（spec 471-472；英文 `Open in` 564）；1.2 生效顺序（465、477）与默认态变体 + 内联 `src`（514-538）；1.3 无可见编辑器不产父项（822-836）；1.5 打开语义与路径（416、573）；1.6 失败提示 zh/en（595、613）；1.7 在飞去重（625）；2.1 复制行顶层且 `children` 不含复制行（469、479、488-493、757）；2.2 写入会话工作区路径（446、641）；2.3 复制失败文案（650）；2.4 / 2.5 开关独立与设置变化后重解析（761-789、791-805）；2.6 两开关互不控制（761、773、782）；2.7 无编辑器仍有复制行（434-451）；4.1 / 4.3 `showMenuItems` 收窄为只控入口（761、773）；4.5 缺省按默认值（838）；5.3 / 5.4 分隔线两目标口径（497-512：header 父项与复制行各一条；469 / 492：session 复制行；443 / 450：父项缺席时由复制行承接）；5.5 不产生多余或重复分隔线（822-836 全隐藏、782-789 两关返空）；5.6 分隔线为入参布尔、schema 零改动。
  6. （FYI）测试质量判别力抽查：断言锁定的是可观察输出而非搭架子——`parent.run` 显式断言不存在（473-474）、子项 id 唯一（478）、`openEditorCalls` 为 0 证明关入口不探测（494、768、788）、关闭项不出现在子项（819）、`observe` 用 `toContain(settings.source)` 锁观察源并入。删除的 3 条旧用例标题（observe 源、无编辑器复制行、父项+子项结构）均在同名新用例中被更强断言取代，无覆盖丢失。
  7. （FYI）规格产物洁净：`task-back/impl-2.3.md` 与两份日志无本机绝对路径（`grep -rln "/Users/" .kiro/specs/...` 0 命中），符合仓库对 `.kiro/specs/**` 的路径要求。
- REMEDIATION: 无（本票通过）。发现 1 为可选改进，可在 4.1 接线时一并处理或按控制器裁决留作后续；发现 2 的 5 条红点须由 4.1 / 4.3 承接改写。
- SUMMARY: 会话双目标已按 design 的四个契约面接上共用构造器，双开关独立、复制行顶层化、分隔线两口径、设置重解析与既有取消/注销/丢弃语义逐条有可观察承载，边界未溢出、无新增门禁红点，可置勾。

## 证据明细

- 独立复跑命令与 RC：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/session-menu-contribution.spec.ts --maxWorkers=1` → RC=0（1 文件 / 32 用例）；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（仅 `$ tsc --noEmit`）；`pnpm exec oxlint ... --deny-warnings <2 文件>` → RC=0（0 诊断）；`pnpm exec oxfmt --check <2 文件>` → RC=0；`pnpm check:repo` → RC=0。全包 test 未重复跑，按 `kiro-heaven-custom`「验收命令」节读 `task-back/impl-2.3.log` CMD 5 的同一份证据（RC=1，9 条红点，逐条已在日志 118-313 行列出）。
- 契约逐字核对：`SessionMenuContributionDeps` 新增 `readSettings?: () => SessionMenuSettings`、`settingsSource?: ContextMenuObservableSnapshot<unknown>`（`session-menu-contribution.ts:59,61`）与 design「Contracts」一致；`SessionMenuSettings` 三字段（`openEntry` / `copyEntry` / `preferences`）对应 `showMenuItems` / `showCopyDirectory` / `editorPreferences`；`SEPARATOR_BY_TARGET` 为 `session: { parent: false, copy: true }`、`sessionHeader: { parent: true, copy: true }`（同文件 77-81），与 design「EditorMenuActionBuilder · 分隔线」-「会话头目标父项 `separatorBefore: true`」+「三个目标的复制行 `separatorBefore: true`」及需求 5.4 一致。
- 语义保持对照（旧实现 → 现实现）：路径解析顺序（显式 `path` → worktree → 会话 cwd）未动，仍由 `resolveWorkspacePath` 承担；每次 `await` 后 `disposed` 复检与 `signal.throwIfAborted()` 逐条保留（同文件 102-130，`throwIfAborted` 见 108、113、118）；`inFlight` 仍由贡献生命周期持有并交给构造器（同文件 122）；幂等注销与双目标回收未变（同文件 147-156）。原先内联的 `writeClipboard` / `openEditor` / 图标 key / `editorMenuIconKey` 直接引用已从本文件消失（diff 可见三处 import 移除），失败提示改由构造器的 `notify(openEditorFailureText(...))` 出口承担。
- 红点归属核对（`impl-2.3.log` 118-313 行）：`tests/client-index.spec.ts:727`、`tests/client/components/menu/menu-service-integration.spec.tsx:644`（另 3 例同文件「配置门控集成」「会话入口集成」describe）全部因顶层 id 序列 `['openWith']` 变为 `['openWith','copy-path']` 而红；`open-in-editor-fields.spec.ts` ×3 为字段表 2 键 vs 4 键（1.2 扩键遗留，3.2/3.3 承接）；`settings-card.spec.tsx` ×1 为旧「打开方式」文案与旧口径（3.3 承接）。本票自管 spec 由 2.2 记录时的 3 条红点转为 32/32 全绿。
