---
STATUS: DONE
TASK: 2.2
RC: targeted=0 typecheck=0 lint=0 fmt=0 repo=0 full-package=1 check-all=1
EVIDENCE: task-back/impl-2.2.log, task-back/impl-2.2-red.log
---

# 任务 2.2 评审回执

评审对象：`_Boundary: EditorMenuActionBuilder_`、`_Requirements: 1.1–1.7, 2.1–2.3, 2.7, 5.1–5.6_`、`_Depends: 1.3, 1.4, 1.5_`。改动集为 2 个新增（未跟踪）文件：`src/client/components/menu/editor-actions.ts`（164 行）、`tests/client/components/menu/editor-actions.spec.ts`（471 行 / 23 例）；其余未跟踪项均为 `.kiro/specs/**` 规格产物与 `task-back/*`。`git status` 交叉确认：无 tracked 文件被修改、无暂存、无提交（HEAD 仍为 `9ead169`），`tasks.md` 的 2.2 行为 `- [ ]`（按流程由控制器置勾）。本回执含第 1 轮 REJECTED（格式化 + 目录转发判别力）后的复评结果。

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.2
- MECHANICAL_RESULTS:
  - Tests: PASS（目标套件独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/editor-actions.spec.ts --maxWorkers=1` RC=0，`Test Files 1 passed (1)` / `Tests 23 passed (23)`；`pnpm -C packages/dsh-open-in-editor typecheck` RC=0，仅 `$ tsc --noEmit`。全包 `pnpm check:all` 内 test 项 RC=1：38 文件 / 3 失败、714 用例 / 707 通过，7 条红点与 2.1 基线逐条同集合——`session-menu-contribution.spec.ts` ×3（2.3 承接）、`open-in-editor-fields.spec.ts` ×3（3.2 / 3.3 承接）、`settings-card.spec.tsx` ×1（3.3 承接）；本票 23 例全部计入通过侧）
  - TBD/TODO grep: CLEAN（2 个新增文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 key / token / secret / 凭据字面量；改动只含菜单动作构造与夹具）
  - Static checks: PASS（本票面：`npx oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两文件 RC=0 无诊断；`npx oxfmt --check` 两文件 RC=0「All matched files use the correct format」；`pnpm check:repo` RC=0「扫描 6 项」；`check:test` / `check:client` / `check:docs` / `check:config` / `check:gov` / `check:rule-cases` 通过。全仓 `pnpm check:all` RC=1 = 4/15，四项均在本票边界外且皆前序任务面：`fmt:check` 4 条既有文件（`menu/editors-api.ts`、`host/behaviors/config.ts`、`tests/host/behaviors/index.spec.ts`、`tests/shared/editor-preferences.spec.ts`，本票两文件已不在清单内）、`check:code` 1 处（`src/shared/types/config.ts`）、`check:host` 1 处（`src/host/behaviors/config.ts:22`）、`test` 为本包 7 条下游红点）
  - Boundary: WITHIN（仅新增 `menu/editor-actions.ts` 与其同目录 spec；`session-menu-contribution.ts`、`workspace-menu-contribution.ts`、`context-menu-register.ts`、`editors-api.ts`、`src/shared/**`、`src/host/**`、`src/client/i18n/**`、设置域、`locale/**`、`docs/**`、`README*`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（构造器只做「纯构造 + 执行语义」，不读配置、不探测编辑器、不做路径解析；无新依赖、无 feature flag、无跨目标共享可变状态；`inFlight` 由调用方按贡献生命周期持有，未把 2.3 / 2.4 的接线或 3.x 的表格逻辑塞进本票）
  - RED phase: VERIFIED（`task-back/impl-2.2-red.log`：先落测试，同命令 RC=1，`Test Files 1 failed (1)` / `(0 test)`，`Failed to resolve import ".../menu/editor-actions.ts"`；与本 spec 1.3 新模块 RED 同形。记录：该 RED 为模块缺失签名，不含行为级失败）
- FINDINGS:
  1. （Important，已整改）`tests/client/components/menu/editor-actions.spec.ts` 首轮未过格式化门，使全仓 `fmt:check` 清单由 4 条增至 5 条。复评实测该文件与 `editor-actions.ts` 均 `oxfmt --check` RC=0，`check:all` 的 fmt 失败清单回到 4 条既有项，本票零新增门禁红点。
  2. （Important，已整改）打开成功用例首轮只断言调用次数，`stubFetch` 不读 request init，把目录改传 `''` 仍绿。复评核实：`stubFetch` 现按 `init?.body` 记录请求体并暴露 `openEditorBodies()`（`editor-actions.spec.ts:135-158`），用例改名为「打开成功时把调用方目录转发给打开路由且无通知」并断言 `toEqual([{ editorId: 'vscode', cwd: DIRECTORY }])`（同文件 378-388 行）。该断言同时锁住 `editorId` 与 `cwd` 两个字段，需求 1.5 的目录转发具备「传错即红」的判别力；`init?.body` 缺失时会 `JSON.parse('undefined')` 抛错走失败分支，不会静默通过。
  3. （Suggestion，未采纳，不阻断）分隔线仍只覆盖「父项因开关关闭而缺席」：`editor-actions.spec.ts:325-334` 同时给 `installed: []` 与 `openEntry: false`；「`openEntry: true` + 无可见编辑器 + `copyEntry: true` + `separator.parent: true`」这条 5.1 的另一分支没有独立用例（`editor-actions.ts:160` 的 `parent === null` 覆盖两种缺席，代码正确，仅测试面不足）。
  4. （Suggestion，移交 2.3 / 2.4）`MenuTranslate`（`editor-actions.ts:16`）与既有 `SessionMenuTranslate`（`session-menu-contribution.ts:36`）、`WorkspaceMenuTranslate`（`workspace-menu-contribution.ts:21`）三处同形重复；接线时宜收敛到 `MenuTranslate`，避免第四份副本。
  5. （FYI）契约面多出一个导出：design「EditorMenuActionBuilder · Contracts」把分隔线写成内联 `{ readonly parent: boolean; readonly copy: boolean }`，实现抽为具名 `EditorMenuSeparatorOptions`（`editor-actions.ts:19-24`）。结构等价、不改变调用面，仅记录。
  6. （FYI）复制失败文案在构造时捕获一次，同时用于 `failureLabel` 与抛错（`editor-actions.ts:128,139`），既有两个贡献是在抛错时重新 `t()`（`session-menu-contribution.ts:74`、`workspace-menu-contribution.ts:87`）。新写法让 `failureLabel` 与实际消息恒等，属改进。
  7. （FYI）需求覆盖逐条核实：1.1 父项 `t('menu.toggle')` + `OPEN_WITH_MENU_ICON_KEY`（用例 186-202）；1.2 生效顺序（263-276）与默认态变体图标（357-376）；1.3 / 2.7 无可见编辑器不产父项、复制行照常（231-249）；1.5 打开语义与目录转发（378-439）；1.6 失败经 `notify` 且中英双语文案（390-407）；1.7 在飞去重与 finally 释放（409-426）；2.1 复制行顶层且 `children` 不含复制行（186-202、211-217）；2.2 写入调用方目录（443-450）；2.3 失败抛 `failureLabel` 同文案（452-461）；5.1 / 5.2 工作区两种口径（305-315、336-342）；5.3 / 5.4 会话与会话头复制行（317-323）；5.5 相邻行缺席不产生多余标记（344-353）；5.6 分隔线为入参布尔、非配置项。1.4（工作区折叠落地）与宿主侧呈现归 2.4，本票只提供结构，未越界。
  8. （FYI）`impl-2.2.md` 已补「整改轮」段，回执的静态口径从「oxlint + `check:repo`」改为含 `oxfmt --check` 与 `pnpm check:all` 的实测项，并逐条点名 4 项边界外红点的归属；`impl-2.2.log` 同步含 CMD 4（oxfmt）与 CMD 6（check:all）。首轮漏检 fmt 的口径问题已关闭。
  9. （FYI）继承红点仍无任务承接：`fmt:check` 的 4 个既有文件属 1.2 / 1.3 / 1.4 / 1.6，`check:code` / `check:host` 各 1 处属 1.2 / 1.4，7 条测试红点属 2.3 / 3.2 / 3.3——5.1 的 `check:all` 在这批清掉前仍会红，控制器需指派（沿用 2.1 评审发现 7）。
- REMEDIATION: 无（本票通过）。边界外待控制器处置：`fmt:check` 4 文件、`check:code`（`src/shared/types/config.ts`）、`check:host`（`src/host/behaviors/config.ts:22`）与 7 条下游测试红点的承接任务；建议 2.3 / 2.4 接线时收敛 `MenuTranslate` 与补 5.1 的另一条分隔线分支。
- SUMMARY: 共用构造器按 design 的四个契约面逐字落地，需求 1.x / 2.x / 5.x 均有可观察承载，整改轮已关闭格式化门与目录转发判别力两项，边界未溢出、无新增门禁红点，可置勾。

## 证据明细

- 复评独立复跑命令与 RC：`vitest run tests/client/components/menu/editor-actions.spec.ts --maxWorkers=1` → RC=0（1 文件 / 23 用例）；`pnpm typecheck` → RC=0（仅 `$ tsc --noEmit`）；`npx oxlint ... --deny-warnings <2 文件>` → RC=0（0 条诊断）；`npx oxfmt --check <2 文件>` → RC=0；`pnpm check:repo` → RC=0；`pnpm check:all` → RC=1（4/15，失败项 fmt:check / check:code / check:host / test，均不含本票文件）。
- 整改前后对照：整改前 `oxfmt --check` 命中 `editor-actions.spec.ts`（差异仅 `build(makeHarness(), optionsOf(...))` 折行），整改后两文件 RC=0；`stubFetch` 由「只计调用次数」改为记录 `init?.body`，`FetchStub` 增加 `openEditorBodies()`，`editor-actions.spec.ts` 由 470 行增至 471 行、用例数不变（23）。
- 语义未漂移核对：整改后 `editor-actions.ts` 仍 164 行，关键语句行号与首轮一致——`openEditor(editorId, options.directory)`（94）、`if (!options.openEntry) return null`（110）、`...separatorPatch(separatorOn)`（117、133）、`buildEditorMenuActions`（150）、`if (deps.isDisposed()) return []`（154）、`const leadsBlock = parent === null && options.separator.parent`（160）；构造器本体未在整改中改变行为。
- 语义保持对照（旧实现 → 构造器）：编辑器子项 icon 的 `src` 仅在 `entry.icon !== null` 时注入（`session-menu-contribution.ts:100-103` ↔ `editor-actions.ts:86-89`）；`run` 的 `isDisposed` 短路、`inFlight` 去重、`notify(openEditorFailureText(...))`、`finally` 释放逐项同形（`session-menu-contribution.ts:104-114` ↔ `editor-actions.ts:90-100`）；复制行 `id` / 图标 key / `failureLabel` / 抛出文案同形（`session-menu-contribution.ts:64-76` ↔ `editor-actions.ts:129-140`），并额外补了 `writeClipboard` 之后的注销短路口（`editor-actions.ts:138`）。
- 契约逐字核对：`buildEditorMenuActions(deps, options): readonly ContextMenuAction[]`、`EditorMenuActionOptions` 七字段、`EditorMenuActionDeps` 四字段与 design:389-409 一致；后置条件「父项（可选）→ 顶层复制行（可选）」见 `editor-actions.ts:156-162`；不变量「两开关互不控制」「复制行不进子菜单」由 204-229、186-202 用例守护。
