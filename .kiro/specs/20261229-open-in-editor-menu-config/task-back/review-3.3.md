---
STATUS: DONE
TASK: 3.3
RC: targeted=0 typecheck=0 lint=0 fmt=0 full-package=1
EVIDENCE: task-back/impl-3.3.log, task-back/impl-3.3-red.log
---

# 任务 3.3 评审回执

评审对象：`_Boundary: SettingsCard_`、`_Requirements: 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 4.6_`、`_Depends: 1.1, 3.1, 3.2_`、`_UI: SC-1_`。改动集为 5 个 tracked 文件、零暂存零提交（HEAD 仍为 `37e5be0`，`tasks.md` 的 3.3 行仍为 `- [ ]`）：`settings/fields.ts`（+11/−1，第三布尔字段 `showCopyDirectory` 与 `EDITOR_PREFERENCES_KEY`）、`settings/register.ts`（+16/−7，`bindSettingsCard` 注入同一草稿控制、`EDITOR_PREFERENCES_PATH` 收成常量）、`settings/settings-card.tsx`（+88/−5，三布尔行 + 表格接线 + 草稿桥 + 探测三态）、`tests/.../open-in-editor-fields.spec.ts`（+39/−15，字段面从「全部配置键」改为「布尔子集」）、`tests/.../settings-card.spec.tsx`（+424/−77，22 例）。

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.3
- MECHANICAL_RESULTS:
  - Tests: PASS（本票范围：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/settings/settings-card.spec.tsx tests/client/components/settings/open-in-editor-fields.spec.ts --maxWorkers=1` → RC=0，`Test Files 2 passed (2)` / `Tests 37 passed (37)`；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0，仅 `$ tsc --noEmit`。全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`3 failed | 37 passed (40)` / `10 failed | 764 passed (774)`，10 条红点逐条核实为基线既有，见发现 5）
  - TBD/TODO grep: CLEAN（5 个改动文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 key / token / secret / 密码字面量；新增内容只有字段表项、探测状态与草稿断言）
  - Static checks: PASS（`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 5 文件 RC=0、0 诊断；`pnpm exec oxfmt --check` 5 文件 RC=0。运行时敏感面抽查：`register.ts` 用 `import type` 取 `SettingsFormScope`、`settings-card.tsx` 对 `BuiltinEditorStatus` / `EditorPreference` / `EditorPreferencesDraftControl` 全为 `import type`，`refreshInstalledEditors` 与 `EditorPreferencesTable` 为值导入且均已存在；`createElement` / `ComponentType` / `ReactElement` 从 `react` 取，未新增运行时依赖）
  - Boundary: WITHIN（5 个文件。其中 `fields.ts` 与 `register.ts` 在字面 boundary 之外，属任务文本自身要求的最小接线：三布尔行只能由 `FIELDS` 提供，草稿控制只能由注册点注入；注册调用形状与 3.2 一致，未改共享包、`editor-preferences-table.tsx`、`editor-preferences-draft.ts`、`src/client/index.ts`、菜单贡献、`docs/**`、`README*`、`tasks.md`）
  - Boundary audit: CLEAN（卡只消费 `EditorsApi` 与 `EditorPreferencesDraftControl` 两个 design 声明的入向；草稿语义、数组写入与标记字段过滤全部留在 3.2 的桥层，未把表格排序或偏好解析推入上游；未制造跨边界共享所有权；`EDITOR_PREFERENCES_KEY` 收成 `fields.ts` 单出处，删掉 `register.ts` 的重复常量，属收敛而非新增耦合）
  - RED phase: VERIFIED（`task-back/impl-3.3-red.log` 两段，均用最终用例、各只退化一处实现，判别力落在行为面而非模块缺失：①`fields.ts` 退回 HEAD（第 397–398 行 `18 failed | 19 passed (37)`，字段表红在长度 2 ≠ 3、键序缺 `showCopyDirectory`、`EDITOR_PREFERENCES_KEY` 未定义）；②`settings-card.tsx` 退回 HEAD（第 3962–3963 行 `14 failed | 23 passed (37)`，卡面红在 `Unable to find the role "table"`、`Unable to find role="switch" and name "显示 VS Code"`、加载/空/错误文案缺失、`signal.aborted` 为 undefined；同期 `open-in-editor-fields.spec.ts` 15 例全绿）。两段后按临时快照恢复，`impl-3.3.log` 第 598–614 行以 `sha256` 复核恢复一致并重跑目标用例 37/37）
- FINDINGS:
  1. （Suggestion，不阻断）保存中把「只读」语义借给了 `disabled`：`settings-card.tsx:50` 的 `editable = state.writable && !state.saving`，`:128` 原样传给表格；表格用 `disabled ? t(editorPreferencesReadOnly) : t(editorPreferencesDescription)` 取说明（`editor-preferences-table.tsx:86`），因此保存进行中表格块说明会短暂变成「当前配置为只读，无法调整编辑器显示与顺序。」——此时配置并非只读。3.1 回执的 NEXT 已明写「`disabled` 建议只表达只读，若把『保存中』也传进来会造成只读文案闪现」，本票未采纳。规格面没有禁止（`design.md:509-517` 表格只有 `disabled` 一个布尔），故按非阻断记录；若要修，取「`disabled={!state.writable}`」需同时确认保存中改表是否允许，取不了就在 4.3 的 SC-1 文案核对里显式接受该闪现。
  2. （Suggestion，不阻断）`savedPreferencesOf`（`settings-card.tsx:37-40`）的注释写「缺省或形状不合法时按默认空数组处理（fail-open）」，实现只判 `Array.isArray`；元素形状不合法（如 `[null]`）会原样进入 `resolveEditorPreferences` 的 `for (const { id, visible } of preferences)` 解构（`src/shared/editor-preferences.ts:36`），在渲染期抛 TypeError。正常路径有宿主 schema 兜底，风险只在被改坏的配置文件或历史脏值；建议要么按 `{ id: string, visible: boolean }` 过滤元素，要么把注释收窄成「非数组按空数组处理」。
  3. （Suggestion，规格域，不阻断）`ui-design.md:29` / `:32` 的 SC-1 核对要点把三个开关行写作「会话菜单打开方式」「工作区菜单打开行」「复制目录」，与本期字典实际文案「会话菜单打开入口」「工作区菜单打开入口」「复制目录行」（`src/client/i18n/index.ts:144,147,150`，由 1.x 提交 `9ead169` 从旧文案改来）不一致。需求 4.6 要求标签准确反映新职责，实现与字典满足该条（本票用例 `settings-card.spec.tsx:307` 逐字锁定新文案）；不一致在 ui-design 文本一侧，属 4.3 的 SC-1 核对口径或规格修订范畴，不应由本票改字典去迁就旧名。
  4. （FYI）宿主「放弃修改」（`SettingsFormActions.discard`）只清宿主字段草稿，本卡不感知，表格草稿会保留并在下次保存时写入。需求 3.x / 4.6 未覆盖该交互，实现者已在回执显式留档；须由 4.1 / 4.3 承接，不得在卡内加启发式重播种（会与「草稿与宿主字段草稿分离」的不变量打架）。
  5. （FYI）10 条全包红点的归属已独立核实：`tests/client-index.spec.ts` ×1（会话贡献 `observe` 暴露源）、`tests/client/components/menu/menu-service-integration.spec.tsx` ×7（失败断言为 `expected [ 'openWith', 'copy-path' ] to deeply equal [...]`，即菜单动作集仍是旧口径）、`tests/locale-meta.spec.ts` ×2（locale 描述期望串仍是 4.2 改文案前的旧值）。构造性依据：本票只改卡/字段表/注册注入，这 3 个 spec 无一断言本票行为；事件性依据：`impl-3.3.log` 第 333–596 行把本票 3 个源文件退回 HEAD 后同跑这 3 个 spec 得同样的 `10 failed | 26 passed (36)`；数量账也对得上（3.1/3.2 基线 14 条 − 本票转绿的 fields 3 条 − settings-card 1 条 = 10）。承接方 4.1 / 4.3。
  6. （FYI）本票吃掉了 3.2 评审的两条建议：发现 1 的「恢复默认为 `[]`」缺桥层护栏已由 `settings-card.spec.tsx:484-521` 补上（`pending()` 为 `[]` → `wrapSettingsScope` 只写一条 `{ op:'set', path:['editorPreferences'], value: [] }`）；发现 2 的双表收敛口径按「卡继续绑 `FIELDS` + 保留 `kind === 'boolean'` 筛选」落地，并补了「行数 = 布尔字段数」的断言（`:209-210`），标记字段不会被渲染成假配置行（`:220`）。
  7. （FYI）边界承接约束给 4.1：草稿控制的创建与注入都已在 `register.ts` 内闭合（`bindSettingsCard`），4.1 只需在既有 `ctx.effect(() => registerSettingsCard(ctx), ...)` 调用点改挂载门，**不得**再包一层或重复调用 `registerSettingsCard`（包装后的 ctx 是新对象，3.2 发现 4 的去重键失效风险仍在）。
  8. （FYI）表格行操作产出的是「本次已安装条目的完整数组」（`design.md:521` 的表格契约），因此已保存但当前未安装的编辑器偏好，会在下一次表格编辑后被丢弃、重装后按名册顺序追加。这是 3.1 已批准契约的后果、非本票引入；需求 3.2 只要求「忽略」这类条目，未要求保留，留特性级校验（4.3 / `kiro-validate-impl`）判断是否需要规格澄清。
- REMEDIATION: 无（本票通过）。发现 1 / 2 / 3 为可选加固与规格域事项，均不阻断置勾；发现 4 / 5 / 7 为 4.1 / 4.3 的承接约束。
- SUMMARY: 三布尔行按 `FIELDS` 键序渲染、表格接线（强制探测三态、卸载中止、草稿只 stage 标记、恢复默认空数组）与 design 的 `SettingsCardProps.draftControl` 契约逐字一致，七个需求点均有可观察断言承载，未溢出边界、未新增红点，可置勾。

## 证据明细

- 独立复跑命令与 RC：`vitest run tests/client/components/settings/settings-card.spec.tsx tests/client/components/settings/open-in-editor-fields.spec.ts --maxWorkers=1` → RC=0（2 文件 / 37 用例）；`typecheck` → RC=0；全包 `test -- --maxWorkers=1` → RC=1（`10 failed | 764 passed`，红点清单见发现 5）；`oxlint --deny-warnings` 5 文件 → RC=0；`oxfmt --check` 5 文件 → RC=0。
- 证据新鲜度：5 个改动文件 mtime 00:03:00–00:06:16，`impl-3.3-red.log` 00:04:58（RED 后退回、源文件 00:06:16 定稿），`impl-3.3.log` 00:07:21，本次评审复跑在 00:10–00:14 之后 → 复跑证据产生于最后一次代码改动之后，有效。
- 契约逐字核对：`SettingsCardProps extends ConfigCardProps { readonly draftControl?: EditorPreferencesDraftControl }`（`settings-card.tsx:33-35`）与 `design.md:594-596` 一致；`design.md:581-584` 四条职责逐条落点——布尔行按 `FIELDS` 顺序（`:101-123`）、已保存值取 `state.value[EDITOR_PREFERENCES_KEY]` 并维护本地草稿（`:54-55,127`）、挂载 `refreshInstalledEditors` + 三态 + 卸载中止（`:60-77`）、`draftControl.setPending(pending)` 且无变化返回 `undefined`（`:79-91`）；`EditorsApi` 的 `refreshInstalledEditors` 签名与 `design.md:623-628` 一致（`editors-api.ts:94-102`）。
- 需求逐条落点：3.4（只列已安装 → `:349-360` 断言表格开关名只有 cursor / vscode 且总数 5 = 3 行 + 2 行）；3.5（行开关 → `:413-431` 只 stage 标记、`pending()` 交出 `visible:false`）；3.6（排序 → `:433-452` 下移后 `pending()` 顺序反转；首末行禁用属 3.1 表格用例）；3.7（开卡即按生效顺序 + 重开取最新 → `:433-452` 已保存顺序、`:330-335` 挂载绕过缓存强制探测一次且带 `AbortSignal`）；3.8（探测失败 → `:371-384` 错误态下三开关与字段行恢复默认仍可用）；3.9（空态 → `:362-369`）；3.10（保存成功/失败/恢复默认 → `:454-467` 成功回 `undefined`、`:469-482` 失败保留草稿且已保存值不动、`:484-521` 恢复默认经桥写 `[]`）；4.6（四个配置项文案与逐项恢复默认 → `:204-254` 三行标签/说明逐位对齐字段表 + 各带恢复默认，`:484` 表格块恢复默认）。
- 判别力抽查：`没有表格变更时 pending() 返回 undefined`（`:401-411`）同时锁「布尔草稿不进表格草稿」与「不调 save」；`关闭表格行显示只 stage 标记字段`（`:413-431`）同时锁「`edit` 只调一次且为标记字段」与「数组不落宿主字段」；`恢复默认…` （`:484-521`）把卡面草稿与 3.2 的桥串成一次端到端断言——三例都在实现被语义替换（例如改调 `actions.edit(EDITOR_PREFERENCES_KEY, …)`、去掉标记字段、把 `[]` 当无变更）时必然变红。
- 边界核对：`git status --porcelain` 只有上述 5 个 `M` 与 `.kiro/specs/**` 的未跟踪文件；`tasks.md` 未改、无提交、无暂存。
