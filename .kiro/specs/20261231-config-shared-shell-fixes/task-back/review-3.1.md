---
VERDICT: APPROVED
TASK: 3.1
RC: 1
EVIDENCE: task-back/impl-3.1.log
---

## 审查发现

> `RC: 1` 是本次独立复跑 `pnpm -C packages/dsh-plugin-shared test` 的退出码；两例红逐条核过，全部落在任务 3.2 的声明范围内（见下第 2 条），非本任务缺陷。

- **机械核实（独立复跑，不采信回执）**：`pnpm -C packages/dsh-plugin-shared test` RC=1，`Tests 2 failed | 323 passed (325)`、`Test Files 1 failed | 21 passed (22)`；`pnpm -C packages/dsh-session-notification test` RC=0，`457 passed (457)`；`pnpm -C packages/dsh-plugin-shared typecheck` RC=0（`tsc --noEmit` 无输出）。三项读数与 `impl-3.1.md` 逐项一致。
- **两例红确属 3.2 承接（逐条核对，不是「有人认领即放行」）**：`settings-field-row.spec.tsx:488-501` 用字典缺键的规格断言 `mustQuery('[data-settings-field-hint]').textContent === ''`，节点按需求 1.1（缺键与未声明 `hintKey` 判定等价）已不再创建，对应 tasks.md 3.2 第 1 条；`settings-field-row.spec.tsx:952-961` 用无 `hintKey` 的 `SLIDER_SPEC`（`:116-124` 确实无该键）断言提示位 `className === 'zzz_hint'`，对应 3.2 第 2 条「依赖空提示位节点的宿主类断言改用带提示文案的规格对象」。两例失败原因均为 `缺少节点：[data-settings-field-hint]`，无其它形态的回归失败。
- **实现与 design 对正**：`settings-field-row.tsx:301-314` 仅在 `hintText !== ''` 时建节点，`hintText = invalid ? labels.invalid : hint` 与「状态契约」一致；类归属 `invalid ? (host.invalid ?? host.hint) : host.hint` 与 `data-invalid` 原样保留，非法态 / 不可用态（`reasonTextOf`，`:377-378`）两条异常态路径未动（需求 1.3）；布尔形态 `title` 的既有非空条件 `hint === '' ? {} : { title: hint }`（`:240`）逐字未改，符合 design「System Flows」第二条「避免两处口径分叉」。
- **几何闭合路径成立**：`settings-field-row.module.css` 全文无任何选择器指向 `[data-settings-field-hint]`，间距只来自 `.fieldFallback` / 宿主 `.field` 的 `gap: 6px`，节点缺席即不再产生该层间距（需求 1.1 后半句）；该属性在 `packages/**` 的非测试消费面零引用，没有外部布局逻辑被静默打断。
- **边界（WITHIN）**：`git status --porcelain` 仅 ` M packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` 加未跟踪的 `task-back/impl-3.1.md`；`git diff HEAD` 单文件 16+/9-，无 CSS、无测试、无 `docs/**`、无 `tasks.md`；`TODO / FIXME / HACK / XXX / TBD` 零命中；无新增 import 与依赖；`.log` 未入库符合仓内约定（`git add -f` 未使用）。
- **RED→GREEN 证据（FYI，非阻塞）**：`impl-3.1.log` 含旧实现 `2 failed | 4 passed (6)`（仅两条「文案为空时节点是否存在」失败，另四条既有情形本就通过）与新实现 `6 passed (6)` 两段，临时用例随后删除、`git status` 已无残留。按 design「Modified Files」的改动面划分，1.1–1.3 的常驻断言由 3.2 落在 `settings-field-row.spec.tsx`，故 3.1 无入库测试属任务拆分预期；风险仅是「节点存在 ⇔ 文案非空」这条不变量要到 3.2 才有常驻守护。
- **Suggestion（非阻塞）**：`SettingsFieldRowLabels.invalid` 类型为必填 `string` 但不约束非空，若某调用方在 `invalid=true` 时传空串，改后不再渲染该位（改前渲染一个空节点）。仓内调用点均经字典键取词（如 `invalidLabelKey`），未见传空串者，且改前该位同样没有文案，故不构成行为回归；要彻底闭环，可在 3.2 补一条「非法态必带文案」的断言，不必在本任务动代码。
- **结论**：需求 1.1 / 1.2 / 1.3 的行为判据、类归属、两条异常态路径、布尔 `title` 条件与任务边界均与已批准的 requirements / design 一致；共享包两例红属任务拆分预期，且在 3.2 的声明范围内。
