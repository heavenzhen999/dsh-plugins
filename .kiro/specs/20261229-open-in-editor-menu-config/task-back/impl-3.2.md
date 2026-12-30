---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: typecheck=0 target-test=0 full-test=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.2.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.2-red.log
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-draft.ts`：`EditorPreferencesDraftControl`（`setPending(source | null)` / `pending()`）与其工厂 `createEditorPreferencesDraftControl()`。`pending()` 未绑定读取器或读取器返回 `undefined` 时即为「无草稿变更」，保存桥据此不写数组。
- `packages/dsh-open-in-editor/src/client/components/settings/fields.ts`：新增 `EDITOR_PREFERENCES_DRAFT_FIELD = '__editorPreferencesDraft'` 隐藏标记字段，并新增 `SETTINGS_FIELDS = [...FIELDS, 标记字段]`。标记字段取 `number`（默认 `0`、值域 `0..1`）而非布尔，卡面「只收布尔形态」的行筛选不会把它渲染成配置行；`FIELDS` 保持「一字段一配置键」不变，注册点改传 `SETTINGS_FIELDS`。
- `packages/dsh-open-in-editor/src/client/components/settings/register.ts`：新增 `wrapSettingsScope(scope, draftControl)`（即 `SettingsScopeBridge`）——op 路径首段等于标记字段时过滤该 op，取 `draftControl.pending()`；有草稿则把 `{ op: 'set', path: ['editorPreferences'], value }` 追加到其余 op 后**只调用一次**原 `mutate(ops, revision)`（同一 revision），无草稿则只写其余 op、连其余 op 都没有时直接 `true`；无标记 op 原样转发。底层拒绝时原样返回 `false`，不会出现数组或布尔字段的单边落库。`registerSettingsCard` 注册期创建草稿控制并包装 `ctx.configForms.get(NS)`，缺失 `configForms` 的 fail-open 行为不变。
- 新增 `packages/dsh-open-in-editor/tests/client/components/settings/editor-preferences-draft.spec.ts`（11 例）：草稿控制绑定/解绑/无变更；保存桥无标记时不读草稿且原样转发、底层失败回 `false`；标记 op 被过滤且数组与其余字段合并为一次写入（同一 revision、单次调用）、纯标记且无草稿不写盘、标记 + 无草稿只写其余字段、纯标记 + 有草稿单次写数组、底层拒绝时无第二次写入、快照/订阅面透传。
- `packages/dsh-open-in-editor/tests/client/components/settings/open-in-editor-fields.spec.ts`：仅做字段表同步——导入 `SETTINGS_FIELDS` / `EDITOR_PREFERENCES_DRAFT_FIELD`，新增「表格草稿标记字段」3 条断言（注册表 = 配置字段表 + 末尾标记、标记不是配置键、标记非布尔形态）。
- 边界：未改 `.kiro/specs/**/tasks.md`，未创建提交，未改共享包，未引入 feature flag；未实现表格组件与设置卡三布尔行/表格接线（3.1、3.3 承接），也未改动 `settings-card.tsx`。卡片绑定 `draftControl.setPending` 与注册点向卡注入 `draftControl` 留给 3.3 / 4.1。

## 证据明细

- TDD RED 原始输出：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-3.2-red.log`。两段：①先写用例、实现文件尚不存在 → `Cannot find module .../editor-preferences-draft.ts`，RC=1；②补上草稿控制后把保存桥临时退化为纯转发（`mutate: (ops, revision) => scope.mutate(ops, revision)`）→ 5 条合并/过滤用例逐条变红、6 条草稿控制与透传用例仍绿，RC=1；随后按临时快照 `diff` 校验逐字节恢复实现（`IDENTICAL`）。
- TDD GREEN：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/settings/editor-preferences-draft.spec.ts --maxWorkers=1` → 11/11 通过，RC=0。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；35/39 文件、734/746 用例通过。12 条红点为基线既有：改动前同一命令（回退本票三个被改文件到 HEAD、`--exclude` 本票新用例）为 12 failed / 720 passed，失败文件与用例逐条相同（`client-index.spec.ts` 1 条、`open-in-editor-fields.spec.ts` 3 条、`settings-card.spec.tsx` 1 条、`menu-service-integration.spec.tsx` 7 条），故本票未引入新红点。其中 `open-in-editor-fields.spec.ts` 的 3 条断言是 `FIELDS` 仍缺 `showCopyDirectory` / `editorPreferences` 行所致，文案键与三布尔行接线属 3.3 承接；本票在该文件新增的 3 条标记字段断言全绿。
- `pnpm exec oxfmt --check`（5 个改动文件）：RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（同 5 文件）：RC=0。
- 可观察完成：保存桥测试通过；保存时数组与其余字段只发起一次 `scope.mutate`（同一 revision），底层拒绝时返回 `false` 且没有第二次写入，标记字段不进宿主写入。
- 与 design 的一处从紧实现：design「`pending()` 返回 `undefined` 且无其余 op 则直接返回 `true`，否则追加数组 op」按字面会在「有其余 op 但无草稿」时写入 `value: undefined`（等于清空数组）。本实现改为「无草稿一律不追加数组 op」，与「无表格变更不产生写操作」的不变量一致，用例「有标记 op 但无草稿变更时只写其余字段，不写数组」锁定该口径。
