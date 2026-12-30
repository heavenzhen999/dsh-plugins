---
VERDICT: APPROVED
TASK: 3.5
RC: 0
EVIDENCE: 落盘验证证据 `task-back/impl-3.5.log`（首轮 RED L1-194：`Tests 3 failed | 274 passed (277)`、RC=1；收口 RED L455-573：撤线后 `Tests 2 failed | 275 passed (277)`、RC=1；收口 GREEN L575-618：`Test Files 18 passed`、`Tests 277 passed`、RC=0，typecheck RC=0，oxfmt RC=0）；回执 `task-back/impl-3.5.md`；评审实读 `git diff`（2 文件，+75/-2）、`git status --porcelain`（仅两处改动 + 未跟踪 `impl-3.5.md`）；共享层 `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css:17-41`、`settings-field-row.tsx:289-297`；03 正式屏 `~/Workspaces/open-design-workspace/dsh-plugins/03-session-notification.html:156-208,475-484` 与 `assets/settings-form.css:149-159,413-426`；`design.md:201,256-283,325-340`；`ui-design.md:60-74`
---

## 首评结论

实现与 spec 的落点、作用域、线形态与组内保护逐项成立，验证证据真实且新鲜，无阻断项。三条线只落在 `.rows` 的后续顶层子块（音量行居首，故首项之前无线；末组之后无节点；保存行由宿主 footer 渲染在 `.rows` 之外），组内只有一个字段行，共享字段行的 `[data-settings-field-row] + [data-settings-field-row]` 相邻规则在组内无可命中项，因此「组内无线」在结构上成立。唯一需要带出本任务的是第一条线（音量→完成）的两侧间距：组首/组尾的 12/12 成立，但该线上侧属于共享字段行的收尾，实测口径为 18/12（F1），该 6px 落在 `_Boundary: 声音提醒配置卡样式_` 之外。

## 机械检查

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | 本包全量 `test --maxWorkers=1` RC=0，18 files / 277 tests（log L575-611）；既有 272 例全数保留（diff 仅新增） |
| 证据新鲜度 | PASS | 改动文件 mtime 20:17:11 / 20:16:28，早于收口 GREEN 的 `Start at 20:17:17`；其后无代码改动 |
| 占位标记 | CLEAN | 两文件 `TBD|TODO|FIXME|HACK|XXX` 0 命中 |
| 硬编码密钥 | CLEAN | 两文件 0 命中 |
| 静态检查 | PASS | `tsc --noEmit` RC=0、`oxfmt --check` RC=0（log L613-618）；未重跑全仓门禁 |
| 边界遵守 | WITHIN | 仅 `settings-card.module.css`、`settings.spec.tsx`；`settings-card.tsx` 零改动 |
| 边界审计 | CLEAN | 无新依赖、选择器为模块局部类、未把跨包行为推入共享层 |
| RED 阶段 | VERIFIED | 首轮 3 红（缺规则 / `padding: 4px 0` / 缺尾缝）、收口撤线 2 红（`border-top` 计数 0、规则体空） |

## FINDINGS

- **F1（Suggestion，须带入任务 4.2 观感核对）第一条线两侧并非 12/12，实为 18/12。** 组侧 12/12 成立（`.rowHead` `padding-top: 12px`、`.fieldActions` `gap: 6px` + 空 `p[role="status"]` 0 高 + 新增 `padding-bottom: 6px`，见 `settings-card.module.css:8-27`、`settings-field-row.module.css:17-21`）。但「音量→完成」这条线的上侧是共享字段行的收尾，不是分组收尾：共享字段行在控件之后恒渲染空 `p[data-settings-field-hint]`（`settings-field-row.tsx:289-297`），字段壳 `gap: 6px` + `padding: 12px 0`（`settings-field-row.module.css:24-30`），空提示行与控件之间仍有 6px 间距，故音量行可见尾距 = 12 + 6 = 18px；线下方为下一组行首 12px。两条线据此成为「18/12、12/12、12/12」，而 03 稿三条线均为 12/12（稿面字段无提示行，`assets/settings-form.css:154-159`）。回执 `impl-3.5.md:12` 的「线两侧同为 12px」对后两条成立、对第一条不成立。该 6px 属共享字段行 / 宿主字段壳（`design.md:157-167` 把 `settings-field-row.module.css` 列为不改文件），卡内只能用负向单侧 margin 硬压，而任务本身把单向 margin 当反模式，故不作为本任务的阻断项；若要求三条线严格 12/12，需控制器裁决是否放开共享层，否则应在 4.2 按观感确认「首条线略高于后两条」可接受。
- **F2（Suggestion）等距断言漏掉单侧内衬形态。** `settings.spec.tsx:528-531` 只拦 `padding: <非零>` 简写与 `margin`；把 `.eventGroup` 改成 `padding-top: 4px` 或 `padding-bottom: 4px` 不会变红，而用例标题宣称「组自身不留纵向内衬」。建议改断言为「`padding` 只出现零值简写」并加 `not.toMatch(/padding-(top|bottom)/)`。
- **F3（Suggestion）一处自证断言。** `settings.spec.tsx:511` 的 `uploadButtonOf(kind).closest('[role="group"]')` 在用 `within(groupOf(kind))` 取按钮的前提下恒真（取不到会先抛错），不增信息；建议删去，或改为断言按钮与字段行同处一个动作容器（例如两者同为该组 `[role="status"]` 的兄弟上下文）。
- **F4（Suggestion）两条全模块禁则过宽。** `settings.spec.tsx:524` 禁掉本模块一切属性选择器，而共享层自身就以 `[data-settings-field-row] + [data-settings-field-row]` 落线（`settings-field-row.module.css:32`）；`settings.spec.tsx:533` 的 `not.toMatch(/margin-bottom/)` 会误伤未来合法的 `margin-bottom`。建议收窄为「顶层分隔规则不得用属性选择器」「`eventGroup` / `fieldActions` 不得有单侧间距」两条定向断言。
- **F5（FYI）CSS 规则与卡根之间缺一条绑定断言。** `cardRoot()` 由 `fieldRows()[0].parentElement` 推导（`settings.spec.tsx:481-482`），不校验该节点是否真挂 `.rows`；CSS 侧只断言规则文本。若 TSX 把 `css['rows']` 改名，5 例仍全绿而线消失。本次 TSX 零改动、`settings-card.tsx:196` 与 CSS 的 `.rows` 同源，实际成立；后续动卡根时应补绑定断言。
- **F6（FYI）错误态尾距变为 30px。** 有错误行时组尾 = `gap 6` + 18 + 尾缝 6（改前 4 + 6 + 18 = 28），等距只在空状态行成立；错误行位置与文案不变，`5.3` 的「状态呈现不变」不受影响，仅记录。
- **F7（FYI）design 的路径漂移。** `design.md:126-132,150,166,332` 写 `src/client/settings/notifications-section.module.css` / `notifications-section.tsx`，仓内实际为 `src/client/components/settings/settings-card.module.css` / `settings-card.tsx`；实现按实际文件落地并在回执 CONCERNS ③ 记录，文档更正另案，不并入本任务提交。

## 已核实成立

- **3.1 / 3.2 落点**：`.rows > * + *` 只命中音量行之后的三个 `.eventGroup`（`settings-card.tsx:196-293`，四子块：字段行 + 三个 `role="group"`），首项前、末项后与保存行前均无线；`.rows` 在本包只此一处使用（`grep 'css\['rows'\]'` 仅 `settings-card.tsx:196`），CSS Modules 局部类，不外溢（模块内无属性选择器）。
- **3.5 组内保护**：每组内只有一个 `[data-settings-field-row]`，`试听 / 已上传 / 清除 / 上传 / 上传中 / 失败提示` 全在同一 `.fieldActions` 内，与字段同组；`settings-card.tsx` 零改动，试听 / 上传 / 清除 / 保存链路与状态呈现不变（既有 272 例全数保持通过）。
- **3.8 形态一致**：`0.5px` + `var(--dsw-alias-border-l2)` 与 `dsh-figma-mcp`、`dsh-open-design-mcp`、共享字段行同值，无新 token；`border-top` 只此一条，无 `border-bottom/left/right`。
- **设计口径**：选择器形态与 `design.md:201` 逐字一致；`design.md:263-271` 要求「不进入复合块或卡片外」，已满足；`ui-design.md:69-74` 核对要点 2–6 均有对应措施。
- **测试分工合理**：首轮 3 红全部落在「线存在 / 取值 / 组尾缝」三条上，说明前两例（DOM 落点）锁的是「线落在哪」，第三、四例锁「线存在」，撤线复证即红；既有分组、试听、上传中 / 失败用例未被改写。
- **判定补充**：`0.5px` + 宿主 alias token 与稿面 `.cfg-div { border-top: 0.5px solid var(--line-soft) }` 语义对齐，属共享层既有承接方式，无新 token 引入。

## REMEDIATION

无阻断项，本任务可接受。建议项按成本排序，可在本任务内顺手收紧，也可留待后续：F2（补单侧 `padding` 禁则）、F3（删恒真断言）、F4（收窄全模块禁则）为纯测试文本改动；F1 与 F7 属上报项，分别交 4.2 观感核对与文档另案。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.5
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-session-notification test --maxWorkers=1` RC=0，18 files / 277 tests，log L575-611；证据新鲜：改动 mtime 20:17:11 / 20:16:28 早于该轮 `Start at 20:17:17`）
  - TBD/TODO grep: CLEAN（0）
  - Secrets grep: CLEAN（0）
  - Static checks: PASS（typecheck RC=0、oxfmt RC=0；未重跑全仓门禁）
  - Boundary: WITHIN（仅 `settings-card.module.css`、`settings.spec.tsx`）
  - Boundary audit: CLEAN（TSX 零改动，无新依赖，选择器为模块局部类）
  - RED phase: VERIFIED（首轮 3 红、收口撤线 2 红）
- FINDINGS:
  1. F1 第一条线两侧实为 18/12（共享字段行尾部空提示行的 6px 间距），回执「同为 12px」仅对后两条成立；属边界外几何，交 4.2 观感核对。
  2. F2 等距断言漏掉 `padding-top/bottom` 单侧形态。
  3. F3 `closest('[role="group"]')` 断言恒真。
  4. F4 全模块禁则 `/\[\s*data-/` 与 `/margin-bottom/` 过宽。
  5. F5 卡根与 `.rows` 之间无绑定断言（TSX 零改动，实际成立）。
  6. F6 错误态组尾 28 → 30。
  7. F7 design 的 `notifications-section.*` 路径漂移。
- REMEDIATION: 无阻断项；F2–F4 为可选测试收紧，F1 / F7 上报。
- SUMMARY: 三条线落点、作用域、线形态与组内无线均与 spec 及 03 稿一致，RED / GREEN 证据真实且新鲜；仅第一条线上侧因共享字段行尾部 6px 间距呈 18/12，属边界外几何并已上报。
