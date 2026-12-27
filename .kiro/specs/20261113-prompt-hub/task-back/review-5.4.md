---
STATUS: DONE
TASK: 5.4
VERDICT: APPROVED
EVIDENCE: task-back/review-5.4.md
---

## 评审对象

- 票面：`tasks.md:154-161`（三行 = 模型行两段选择 / 「提示词」开关 / 「润色」开关；`_Boundary: client/settings_`；`_Requirements: 7.1, 7.5, 7.6, 7.7`）
- 必核：`requirements.md:90-96`（7.1 三项配置 / 7.5 模型改动实时写 / 7.6 默认态单一真源 / 7.7 双关仍可重开）、`design.md:513-518`（§SettingsCard）、`design.md:171-174`（§File Structure Plan 的 `client/settings/` 落点，含 `.module.css`）、`design.md:585`（组件用例要求）
- 改动：`src/client/components/settings/prompt-hub-settings-card.{tsx,module.css}`、`tests/client/components/settings/prompt-hub-settings-card.spec.tsx`（新增）、`package.json` + `pnpm-lock.yaml`（devDependencies 增 1 项）

## Review Verdict

- VERDICT: APPROVED
- TASK: 5.4
- MECHANICAL_RESULTS:
  - Tests: PASS（定向 `vitest run --maxWorkers=1 tests/client/components/settings/prompt-hub-settings-card.spec.tsx` → 1 file / 13 passed / RC=0，本评审实跑；全量读落盘证据 `impl-5.4.log:23-24` → 12 files / 470 passed / RC=0，log 落盘 04:45:42 晚于末次源改动 04:45:30）
  - TBD/TODO grep: CLEAN（`src/client/components/settings/` 与 `tests/client/components/settings/` 对 `TODO|FIXME|HACK|XXX|TBD` 零命中）
  - Secrets grep: CLEAN（新增文件全文已读，无密钥/凭据字面量）
  - Static checks: PASS（独复核 `oxfmt --check` RC=0 / `oxlint` 0 warnings 0 errors / `tsc -b packages/dsh-prompt-hub` RC=0）
  - Boundary: WITHIN（`package.json` / `pnpm-lock.yaml` 严格超出 `client/settings_` 字面边界，属依赖声明，见 FINDING 10）
  - Boundary audit: CLEAN（未触 scope 写方法、未发请求、未改共享壳/git 状态；`packages/dsh-plugin-shared` git 干净）
  - RED phase: VERIFIED（断言级；变异机制经本评审独立复现，见 FINDING 1）
- FINDINGS:
  1. **同值不发写的判据确在共享壳 —— 独立复现签名与回执一致（非缺陷，属预期形态）。** 卡内 `onChange` 一律直交 `commit(field, next)`，无第二条判据（`prompt-hub-settings-card.tsx:119-121,129-131,144-146,160-162`）；判据在 `settings-card-shell.tsx:280-281`（`isDifferentLeaf` 过滤 + `dispatched.length === 0` 早返回），该文件在 HEAD 中即为现状（`git status packages/dsh-plugin-shared` 空）。共享 `Select` 对当前项不会内部去重（`select.tsx:125-128` 无条件 `props.onChange(id)`），故用例「重选当前 provider」确有一次同值回调抵达壳。本评审**独立复跑同一变异**（把 `:280` 的 filter 替换为 `ops`）：`Tests 2 failed | 11 passed (13)` / RC=1，红的两条正是「同值不发写」与「同值之后改另一值仍写一次」；还原后 sha 与变异前逐字节一致，`git status` 干净，随后同文件 RC=0 / 13 passed。→ 该用例断言的是「写入次数 0」而非「新值」，且变异只有落在共享壳才红，属约定形态。
  2. **写入恰好一次成立。** 四个字段（`provider` / `model` / `promptButtonEnabled` / `polishButtonEnabled`，`shared/config.ts:26-33`）全是扁平标量，`commit` 每次只包 1 条 `set` op 交 `runOps`（`settings-card-shell.tsx:326-332`）；卡内无 `commitPath` / `commitOps` 需求，与 design `:517` 的「单段 `commit`、嵌套才 `commitPath`、同一交互多处写才 `commitOps`」一致。用例侧以 `toEqual([...])` 精确钉「一条」，非「至少一条」（`spec:251,260,269,278`），不会因每行各写一次全量而假绿。
  3. **文案零自创。** 三行取键：`settingsRowModel`（行）= `settings.rowModel`、provider 段 `settingsProviderLabel`、model 段 `settingsModelLabel`、两段占位 `settingsModelUnset`、`settingsRowPromptButton`、`settingsRowPolishButton`，六个键均在 `src/client/i18n/index.ts:98-103` 定义且 zh/en 成对（`:210-215` / `:292-297`），无键错位（开关行没有误用 `settings.rowModel`）。`src/client/components/settings/` 下中文零命中（`rg -c` 无输出）。行内 `saved`/`error` 取共享 `SHELL_KEY.updated` / `updateFailed`：与 `dsh-cost-panel`（3 处）、`dsh-figma-mcp`（3 处）、`dsh-open-in-editor`（5 处）、`dsh-git-worktree`（4 处）同一约定，不属自创文案；`t` 的恒等兜底与 `cost-panel-settings-card.tsx:227` 逐字同形。
  4. **不越界取数。** 卡只接 `providers?: readonly PromptHubProviderOption[]`（`:52-59,66`），选项由入参保序映射（`:97-99`），卡内无 fetch、无缓存、无 provider 命名表；空/缺省数组时两段选择显示 `settings.modelUnset`（有用例 `spec:201-206` 钉住）。默认态唯一来源 `initialDraft={CONFIG_DEFAULTS}`（`:188`），卡内无默认值字面量。
  5. **`.module.css` 与新增依赖均成立。** design `:171-174` 明文把 `prompt-hub-settings-card.module.css` 列入文件结构；该文件只有三行竖排容器（`flex column` + gap/margin，无自造色值），行线与行内反馈仍归共享件，符合 design `:513-518` 的职责划分。依赖侧 `@deepseek-ai/dsh-client-ui-primitives` **早已**列在 `package.json:72-80` 的 `dsh.client.inject`（宿主运行时注入），本票只补 devDependencies 供 `Switch` 类型解析（`:43`），lock 仅同步该 importer；与仓内 8 个包同形（devDependencies + `dsh.client.inject`），**未引入新的运行时值依赖**。
  6. **9.1 可直装、不返工。** 导出面 = `PromptHubSettingsCard` + `PromptHubSettingsCardProps` + `PromptHubProviderOption` / `PromptHubModelOption`；props 全可选、缺 `scope` 时 `return null` fail-open（`:180`），与 `dsh-figma-mcp/src/client/components/settings/register.ts:45-60` 的 Seat 形态（`{ t, scope }`）对齐——9.1 只需 `h(PromptHubSettingsCard, { t, scope, providers })`，`providers` 由宿主 `listConfigurableProviders()` 取数后转交，无需改本卡。未建 `settings/register.ts` 属票面允许（装配票 9.1）。
  7. **[Suggestion] RED 与变异只有回执内联片段，缺独立 `.log`。** `task-back/` 下只有 `impl-5.4.log`（42 行，全是 GREEN 门禁），无 `impl-5.4-red.log` / `impl-5.4-mutation.log`，而 5.1/5.2/5.3 三个同批票都有对应 `.log`。回执内联的 `expected null not to be null` 与 `mountCard` 的 `expect(header).not.toBeNull()`（`spec:120-121`）互证，且断言级形态成立（占位组件 `return null` 时先红在该守卫，不是 import 解析失败），本评审亦已独立复现变异①——实质已获证，只是 provenance 与既有约定不一致。建议后续同批票把 RED/变异原始输出落 `.log`、回执只给路径。
  8. **[Suggestion] 需求 7.7 无用例。** 7.7 要求「两个按钮开关都被关闭时仍可在设置卡中重新打开」。结构上成立（卡恒渲染三行，不读开关值来决定是否渲染），但 13 条用例无一条以「两开关皆关」的快照渲染断言三行仍在且可操作。建议补 1 条 `mountCard({ ...CONFIG_DEFAULTS, promptButtonEnabled: false, polishButtonEnabled: false })` 的渲染 + 拨动用例，把 7.7 也钉成可观察行为。
  9. **[FYI] provider 变更不联动清理 model。** 切到不含当前 model 的 provider（如 `deepseek/chat` → `mock`）后，`value.model` 保留 `chat`，model 段选项变为 `['from mock']` 而不含当前值。requirements/design 均未要求联动重置，故不判违约；润色侧按 6.4 的 `model-unavailable` 降级已覆盖。留给 9.1 或在 8.x 追加条目跟进。
  10. **[FYI] 依赖两文件严格在 `client/settings_` 字面边界之外。** 属同包内的类型解析必需项（ticket 未列），横向先例充分，不作为边界违规计入。
  11. **[FYI] spec 目录多出未跟踪 `handoff.md`。** 非本票产物，未计入边界；由控制器决定去留。
- REMEDIATION: 无（判 APPROVED；FINDING 7、8 为建议项，可并入后续票，不阻塞接受）
- SUMMARY: 三行卡按票面形态落地且全程走共享壳与共享件，同值不写这条判据确实由 `runOps` 持有（变异独立复现、只有壳内改动才红），文案/默认值/取数三处均守界，门禁四条独复核全绿，可接受。
