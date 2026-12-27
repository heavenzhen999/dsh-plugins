---
STATUS: READY_FOR_REVIEW
TASK: 6.6
RC: 0
EVIDENCE: .kiro/specs/20261113-prompt-hub/task-back/impl-6.6.log / impl-6.6-red.log / impl-6.6-mut1.log / impl-6.6-mut2.log / impl-6.6-mut3.log
---

# 票 6.6 证据 · 条目维护表单

## 变更摘要

- 新增 `src/client/components/panels/entry-form.tsx` 与同名 `.module.css`：标题/正文/标签三字段、字段级就地提示、删除二次确认、`source` 只读行。
- 校验入口 `entryFormIssues(draft)`：存储层一半取 `validateDraft`（空正文、标签 ≤10 且每个 ≤24），标题必填由表单补一条；组件里零限值重写、零中文字面量（`t(KEY.*)` 取文案）。
- 保存：归一后的草稿交 `onSave`（`PromptFormDraft`），落库条目（含 `updatedAt`）经 `onSaved` 回传；表单不生成 `id`/时间戳、不排序、不持有条目集。
- 删除：编辑态才有入口；先就地展开确认条（文案「删除后不可恢复，也不会进入回收站，确认删除？」），取消只收起、不调回调。
- `source` 只读：有角色给「时间 · 角色」，缺角色只给时间；来源行内没有任何输入控件。
- 顺手清掉 6.5 评审项：`prompt-hub-panel.tsx` 在开合状态变 falsy 时复位 `notice` / `pendingOverwrite`。
- `i18n/index.ts` 同键改文案：`form.deleteConfirm` 中英文补「不进回收站」（无新增键，13 个 `form.*` 保持不变）。
- 用例：新增 `tests/client/components/panels/entry-form.spec.tsx`（18 例）；`prompt-hub-panel.spec.tsx` 加 1 例复位。

## 证据明细

### RED（断言级）

`impl-6.6-red.log`：`$ pnpm -C packages/dsh-prompt-hub test` → `RED_RC=1`，`Test Files 2 failed | 15 passed (17)`、`Tests 17 failed | 542 passed (559)`；其中 16 条是断言失败，第 17 条为 `ReferenceError: pressKey`（RED 阶段夹具缺工具函数，该用例随后改写，不计入断言级证据；见 `impl-6.6-red.log:318-321`）：

```text
 FAIL  tests/client/components/panels/entry-form.spec.tsx > 条目表单 · 保存禁用与就地提示 > 新建空表单：标题与正文的空值提示同时出现，保存按钮禁用且提交无动作
AssertionError: expected null not to be null
 ❯ mustByTestId tests/client/components/panels/entry-form.spec.tsx:74:23

 FAIL  tests/client/components/panels/entry-form.spec.tsx > 条目表单 · 表单校验入口复用共享真源 > 空标题与空正文各报一条，标签限值字段直接取自共享常量
AssertionError: expected [] to deeply equal [ { field: 'title', reason: 'empty' } ]

 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 条目插入与覆盖 > 关一次再开：上一次的回落提示与已展开的覆盖确认都不残留
AssertionError: expected null not to be null
```

RED 阶段实现面只放了导出桩（`EntryForm` 不渲染、`entryFormIssues` 恒空），面板复位尚未补。

### 变异自检（各 `MUTANT_RC=1` + 独立 `RESTORED_OK`）

| 日志 | 变异 | 结果 |
|---|---|---|
| `impl-6.6-mut1.log` | 允许空标题保存（`normalizeEntry(draft).title === ''` 改成 `=== '__mutant-never__'`） | `MUTANT_RC=1`（3 failed：空表单提示、只填正文、校验入口）；复原后 `RESTORED_RC=0` + `RESTORED_OK` |
| `impl-6.6-mut2.log` | 标签不去重（保存时 `tags: tagsText.split(/[\s,，]+/u).filter(…)` 取代 `normalized.tags`） | `MUTANT_RC=1`（2 failed：拆分/去重、空段丢弃）；`RESTORED_RC=0` + `RESTORED_OK` |
| `impl-6.6-mut3.log` | 删除不二次确认（`setPendingDelete(true)` 换成直接 `onDelete?.(entry)`） | `MUTANT_RC=1`（3 failed：确认条、确认回调、取消不删）；`RESTORED_RC=0` + `RESTORED_OK` |

每份日志首行是变异描述，随后是 `MUTANT_APPLIED`、变异体用例输出、`MUTANT_RC=`、`RESTORED`、复原后用例输出、`RESTORED_RC=`、`RESTORED_OK`。

### 三类标签拒绝各自断言

- **超 10 个**：`标签超量被拒：给出上限提示、保存禁用，边界内仍可保存` —— 11 个时命中 `[data-field="tags"][data-reason="too-many"]`、文案 `KEY.formErrorTagLimit`、保存按钮 `disabled`、直接提交不调 `onSave`；退到 10 个提示消失且可保存（边界由共享常量 `PROMPT_TAGS_MAX_COUNT` 构造，不写死 10）。
- **单标签超 24**：`单个标签超长被拒…` —— 25 字符命中 `tag-too-long` / `KEY.formErrorTagLength` 且禁用保存；24 字符放行（边界取 `PROMPT_TAG_MAX_LENGTH`）。
- **空标签**：`空段只被丢弃：不留空标签、不报错，重复项去重` —— `' a,,   ,a , b '` 归一为 `['a','b']`，零字段提示、保存可用。判据依据共享真源的 `normalizeTags`：空段是**丢弃**而非错误，`PromptFieldError` 也只有 `too-many` / `tag-too-long` 两支，故不新增文案键、不引入第三种拒绝（新增会成为对需求 4.5 的加码）。
- 另有一条纯函数用例钉死「限值不重写」：`entryFormIssues` 回的 `limit` 字段等于 `PROMPT_TAGS_MAX_COUNT` / `PROMPT_TAG_MAX_LENGTH`。

### `source` 只读

- `有角色时展示「采集时间 + 角色」，且来源行里没有任何可编辑控件`：来源行文本等于「`{time}` 模板替换后的时间 · 角色文案」；来源元素内 `input, textarea, select, [contenteditable]` 数量为 0；全表可编辑控件恰为 3 个，且没有任何控件的 `value` 含采集时间串。
- `缺角色时只展示采集时间`：文本等于时间模板，且不含两个角色文案。
- `新建态不渲染来源行`。

### 排序归属结论

本票**不**实现「保存后排到首位」，只钉住回传契约：`保存成功…` 断言 `onSaved` 收到落库条目且 `entry.updatedAt === '2026-11-14T05:00:00.000Z'`（用例注入的上层时间戳，表单不生成）。排序的位置在服务层：`PromptService.list()` 走 `sortByUpdatedAtDesc`（同为 `updatedAt` 降序、同毫秒靠稳定排序保持插入序），表单侧无条目集合、无可排序对象。装配点（6.7 取数 / 9.1 装配）把 `onSave` 接到 `service.create/update`、把 `onSaved` 的结果写回列表后即自然置顶。

## 裁决与偏差登记（需控制器知悉）

1. **标题必填只能由表单补**：需求 4.1 要求表单里标题为空即禁存，而存储层允许空标题（需求 4.6 的显示兜底另有其实现），`PromptFieldError` 因此没有标题项。故 `entryFormIssues` 在 `validateDraft` 之外补一条 `{ field: 'title', reason: 'empty' }`，修剪值取同一次 `normalizeEntry`（不新增「空串」判定、不动共享契约）。
2. **「编辑中的条目由 panel-state 持有」未落地**：本票不改 `panel-state.ts`（不在 boundary 内），编辑目标以 `entry` prop 注入，`PanelStateSnapshot` 保持「开合 + 筛选」两项。若装配票需要跨组件共享「正在编辑哪一条」，请在 6.7 / 9.1 一并决定并同步 `panel-state` 契约。
3. **`form.deleteConfirm` 是改文案不是新键**：需求 4.4 要求确认文案说明「不可恢复、不进回收站」，原文案只有前半句，故在中英两侧同键改写；`locales.spec.ts` 的键集/真翻译/占位断言全绿。
