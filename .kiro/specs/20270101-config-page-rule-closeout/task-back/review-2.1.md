---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.md
---

## 评审结论

任务 2.1「让 Figma 配置页的启用字段说明随草稿切换」在边界内成立，批准。实现与 design.md 的 `FigmaEnabledHint` 契约逐条对齐，五条引用需求全部有可观察行为与测试位；未发现范围溢出、隐藏耦合或测试削弱。

**契约对齐（design.md `FigmaEnabledHint`）**

- 键位：`KEY.hintEnabledOff = 'settings.field.enabled.offHint'`，与 design 指定值一致；中英文各一句，与 design 逐字相同（zh 含「未注册给模型」+「打开启用字段并保存」；en 含 `not registered with the model` + `save to restore`）。
- 纯函数：`fields.ts` 导出 `enabledFieldSpecFor(draft: string): ConfigFieldSpec`，`draft.trim() === 'false'` 返回只换 `hintKey` 的假态规格，其余返回 `ENABLED_FIELD`；`labelKey` / `kind` / `field` / `defaultValue` 经对象展开保持不变，与 design 后置条件一致。
- 接线：`settings-card.tsx` 由 `enabledDraft.text` 调用该 helper（原为固定 `ENABLED_FIELD`），即说明位按草稿选、不读已保存值，正对 requirements 1.3 与 design 标注的风险项。
- 未动常量：`ENABLED_FIELD`、`FIELDS` 仍导出供注册点使用；未改共享字段行、配置写入口、默认值、禁用条件、段结构。

**需求落地**

- 1.1：草稿为假 → 假态说明含后果句与恢复动作；zh/en 双侧断言。
- 1.2：草稿为真 → 仍为常态说明，且常态句不含关闭态恢复动作。
- 1.3：三组用例区分「按草稿」与「按已保存值」——已保存真/草稿假、已保存假/草稿真、拨开关后保存前即时切换（并断言 `calls.saves === 0`）。若选择改基于 `state.value`，三条用例皆红，故该风险被真实覆盖。
- 1.4：本任务范围内 figma 的 zh/en 两侧成立；open-design 与 ui-plus 由 2.2 及收尾回归承接（见 FYI）。
- 2.5：`integration-save.spec.tsx` 仅把假态断言由常态键改为假态键并加 `not.toContain` 反向断言（增强而非削弱）；说明位结构断言（`[data-settings-field-hint]` 在字段行内、位于开关之后）保留；保存入参与两面互不覆盖用例未改。

**边界与测试质量**

- 改动面 6 个已跟踪文件 + 未跟踪 `task-back/impl-2.1.md`，全部落在 `_Boundary: FigmaEnabledHint_` 与 design「Modified Files」给定清单内；共享包、open-design、ui-plus、规则文档、`tasks.md` 零改动，`git diff --check` 无空白问题。
- 新增有状态草稿替身 `LiveDraftCard` 是测试脚手架而非生产代码，未引入生产期替身或桩；测试断言逐字对比字典值，破坏实现（改为常返常态规格、改为按已保存值、去掉 trim）均会失败。
- 边界审计：未把下游（open-design 行关优先级）行为推入 figma；未新增跨包 import；`enabledFieldSpecFor` 同名函数出现在两包属 design 明示范围，不构成隐藏共享。
- 错误处理：空串与带空白草稿均按常态说明处理、不抛错、不写配置，与 design `Error Handling` 一致，并有专项用例。

**FYI（不阻塞，供后续任务承接）**

1. requirements 1.4 要求三包同时成立：本任务仅落 figma，open-design 待 2.2、ui-plus 回归待收尾；在 2.2 完成前 1.4 不得在特性级判为满足。
2. requirements 2.x（负例注入与 `R-CONFIG-ENABLE-GATES` 的立据回填）待任务 3 与 5；`docs/standards/08-配置页.md` 现行立据仍写着「该文案不随取值变化…记未核过」，与本次实现已不符，须由任务 5 改写为现行事实（本任务按边界不得改规则文档，处理正确）。
3. `impl-2.1.md` 的 `EVIDENCE` 指回自身、命令原始输出在 `/tmp`，不入库符合 `kiro-heaven-custom`（`.log` 不跟踪）；建议后续任务把关键读数写进 `.md` 层，避免 `/tmp` 清理后不可追溯。

## 证据

**机械检查（本次实跑，均在 `/Users/heaven/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-a86dc23c`）**

- `pnpm -C packages/dsh-figma-mcp test > /tmp/r21-test.log 2>&1` → `RC=0`；`Test Files 21 passed (21)`、`Tests 494 passed (494)`。
- `pnpm -C packages/dsh-figma-mcp typecheck > /tmp/r21-tsc.log 2>&1` → `RC=0`（`tsc --noEmit`，覆盖 `satisfies ConfigFieldSpec` 与 `KEY` 键联合）。
- 占位标记 `TBD|TODO|FIXME|HACK|XXX`：六个改动文件零命中。
- 硬编码密钥：零命中（改动仅字典句、规格常量选择与测试断言）。
- `git diff --check` → `RC=0`。
- 边界：`git status --porcelain` 为 3 源 + 3 测（`M`）与 `task-back/impl-2.1.md`（`??`），无越界文件。

**RED 证据（核实到原始日志，非仅采信报告）**

- `/tmp/task-2.1-test-red.log` 存在，读数 `Test Files 3 failed | 18 passed (21)`、`Tests 7 failed | 487 passed (494)`，与 `impl-2.1.md` 列出的 7 条用例一一对应（含 `locales.spec.ts` 新键用例、`settings-card.spec.tsx` 四条假态/草稿用例、`integration-save.spec.tsx` 假态断言、en 侧文案面）。

**代码读数**

- `packages/dsh-figma-mcp/src/client/components/settings/fields.ts`：`ENABLED_FIELD_OFF` 展开 `ENABLED_FIELD` 仅覆写 `hintKey`；`enabledFieldSpecFor` 单行三元，无副作用。
- `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`：`state.field('enabled') → enabledFieldSpecFor(enabledDraft.text)`；`actions.edit('enabled', …)`、`controlsDisabled`、`booleanOnlyFieldRowLabels` 未改。
- `packages/dsh-figma-mcp/src/client/i18n/index.ts`：`KEY.hintEnabledOff` 与 zh/en 两句，位置紧随 `hintEnabled`，字典类型仍由既有 `satisfies` 锁定。
- `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx`：说明位结构断言（字段行内 + 开关之后）保留；新增 trim、双向偏离、即时切换、en 正/假两态用例。
- `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`：假态断言改为 `hintEnabledOff` + `not.toContain(hintEnabled)`。
- `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts`：断言两键都有、语义子串命中、且假态句与常态句不相同。

**引用**

- requirements.md 需求 1.1–1.4、2.5；design.md `Boundary Commitments`、`Components and Interfaces > Client UI > FigmaEnabledHint`、`Error Handling`、`Testing Strategy`；tasks.md 任务 2.1。
