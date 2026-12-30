---
VERDICT: APPROVED
TASK: 3.6
RC: 0
EVIDENCE: 落盘验证证据 `task-back/impl-3.6.log` R2 段（L347-573 RED `Tests 2 failed | 2002 passed (2004)`、RC=1；L575-577 typecheck RC=0；L579-684 test `87 files / 2004 passed`、RC=0；L686-691 oxfmt RC=0；日志 mtime 20:44:15 晚于最后源码改动 20:43:50）；评审自读 `git diff`（3 文件，+79/−13）、`git status --porcelain`（HEAD `597e706`，本任务未提交）、`settings-card.module.css:5-18`、`settings-card.tsx:544-558`、`tests/.../settings.spec.tsx:1174-1222`；共享层 `dsh-plugin-shared/.../action-row.module.css:7-13`、`settings-field-row.module.css:23-34`、`host-field-classes.ts:17-24`、`settings-field-row.tsx:279-294`；07 正式屏 `~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html:154-176,814-821` 与共用层 `assets/settings-form.css:149-163,413-426`、`assets/components.css:1217-1225`
---

## 首评结论（已随 R2 关闭）

首评 REJECTED，两项必改：**F1** 间距算术把「字段行盒边到线」与「线到动作行内容」当同一参照系，实为 24 / 12（07 稿面 12 / 12），W8 ⑤ 量纲互抵恒绿；**F2** 为落线新增 `refreshBlock` 包裹层，`ActionRow` 由卡顶层降为二级节点，偏离 `design.md:202` / `:270` 的 DOM 契约（`Contracts: DOM [x]`），且存在零 JSX 等价解。其余机械项首评即已核实成立。

## 复评：F1–F2 逐条

- **F1 关闭（必改项已改）**：`settings-card.module.css:15-18` 现为 `.card > [data-action-row] { margin-top: calc(-1 * var(--dcp-sp-4)); border-top: 0.5px solid var(--dsw-alias-border-l2) }`，即 REMEDIATION 口径 (a)。量纲核对：字段壳下内衬 `settings-field-row.module.css:23-30` 12px ＋ 卡级 `gap: 4px`（`:5-8`，`git blame` 落首提交 `04444c3`，本 spec 前既有）− 负 4px = **线上 12**；动作行 `.row { padding: 12px 0 }`（`action-row.module.css:7-13`）= **线下 12**。与 07 屏 `assets/settings-form.css:149-163` `.cfg-field { padding: 12px 0 }` ＋ `:413-421` `.cfg-card { gap: 0 }`、`assets/components.css:1217-1225` `.cfg-action-row { padding: 12px 0 }` ＋ `.cfg-field + .cfg-action-row { border-top }` 的 12 / 12 一致；负外边距与 `gap: 4px` 净额为 0，线正落在字段行盒底，不重叠、不单向偏移。
- **F2 关闭（必改项已改）**：`settings-card.tsx:544-558` 的包裹 `<div>` 与 `data-refresh-block` 已删除，`ActionRow` 恢复为卡的第二顶层子节点，`[data-cost-panel-card] > [data-action-row]` 对实际树重新成立，与 `design.md:202` 选择器、`:270` 顶层子节点列举一致；`LAYOUT_CLASSES` 的 `refreshBlock` 条目同步撤销（全仓 `grep -rn "refreshBlock|data-refresh-block"` 零命中），无新 `data-*` 钩子、无新白名单条目。
- **W8 判据已按真实量纲重写（首评 F1 的测试侧整改）**：① 改为断言 `card.children[0]` 为字段行、`card.children[1]` 带 `data-action-row`、卡内动作行恰一个（`spec.tsx:1179-1184`）；② 复合块作为顶层兄弟（`:1185-1190`）；③ 模块唯一 `border-top` 且规则块取值正确（`:1197-1201`）；④ 属性选择器必须由模块哈希类限定、深色主题选择器为既有例外（`:1202-1207`）——与 3.4 F1 的判据原文一致，不再放大成「禁一切属性选择器」；⑤ `fieldInset(12) + cardGap(4) − cancel(4) = actionInset(12)`（`:1211-1219`），该式对首评实现的 24 / 12 与「不抵消卡级间距」的 16 / 12 都会转红，不再靠互抵自证。
- **RED 证据真实且针对新判据**：R2 段先改测试、实现仍是旧包裹层，`Tests 2 failed | 2002 passed (2004)`——失败 1 为 W8 `actionRow.hasAttribute('data-action-row')`（旧树 `children[1]` 是包裹层，`impl-3.6.log:519-538`），失败 2 为 P4 白名单与模块里仍声明的 `refreshBlock` 不一致（`:540-566`）。GREEN typecheck RC=0、test RC=0（87 files / 2004 passed）、oxfmt RC=0，日志与回执时间均晚于最后源码改动，证据新鲜。

## FINDINGS

- **F1（已关闭）** 线位 12 / 12 且与 07 屏一致；原先 24 / 12 的偏置与恒绿断言均已消除（Important → RESOLVED）。
- **F2（已关闭）** 包裹层撤销，落线回到 design 指定的顶层 `ActionRow` 上边界，选择器由 `.card` 哈希类限定，不外溢（Important → RESOLVED）。
- **FYI（无问题）** 机械与边界项成立：模块内 `border-top` 全文仅 1 处（`settings-card.module.css:17`），`0.5px + var(--dsw-alias-border-l2)` 与共享 `settings-field-row.module.css:33` 同形同色、无新 token；实例卡（`border: 0.5px solid var(--dcp-line)`）、`.instanceFields`、空态、列表说明、`route-panel` 的 `.panel` 与头脚线零改动（W7 与 `:1168-1171` 断言原样通过）；改动仅 3 文件，未改其它包、未改 `tasks.md`（3.6 仍 `[ ]`）、未提交（HEAD `597e706`）；无 `TBD/TODO/FIXME/HACK/XXX`；密钥扫描命中项为既有 i18n 键名（`settingsSecret*`），非凭据。
- **FYI-1（提示）** 测试 ③ 断言整模块只有一条 `border-top`，对将来合法的新边线是文件级硬约束；当前与 design「仅一条」一致，可接受。
- **FYI-2（提示）** 测试 ⑤ 的 `cancel` 只匹配 `calc(-1 * var(--dcp-sp-N))` 形态，改写为 `-4px` 字面量会因取不到数而转红（错误方向安全，但会误拦等价写法）；④ 的 `toContain('.card > [data-action-row]')` 对空白与选择器书写形态敏感。
- **FYI-3（提示）** 样式断言沿 `process.cwd()` 定位源文件（`spec.tsx:1192-1195`、`:1211-1214`），换 cwd 运行会在用例内显式抛错（3.4 已登记同类提示），不阻塞。
- **FYI-4（提示）** 交接方声称的 `oxlint RC=0` 在 `impl-3.6.log` 无对应段落（日志只有 RED / typecheck / test / oxfmt 四段/轮）；任务卡只要求本包全量测试与类型检查，故不阻塞，但该条属未落盘证据，复述时不应计为已验证。

## REMEDIATION

无阻断项。仅作提示：若将来需要更稳的量纲断言，可把「字段壳内衬」改为从共享模块读出的常量并入断言消息；`oxlint` 若被后续任务当作门禁，需按命令输出门落盘再引用。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.6
- MECHANICAL_RESULTS:
  - Tests: PASS（读 `task-back/impl-3.6.log` R2：typecheck RC=0；test RC=0，`87 files / 2004 passed`；R2 RED RC=1、`2 failed | 2002 passed (2004)` 属实；未重跑全仓门禁）
  - TBD/TODO grep: CLEAN（3 个改动文件 0 命中）
  - Secrets grep: CLEAN（命中项为既有 i18n 键名，非凭据）
  - Static checks: PASS（typecheck RC=0 取自 R2 证据；oxfmt RC=0 取自 R2 证据；`oxlint` 无落盘段落，按 FYI-4 记未验证、任务卡未要求）
  - Boundary: WITHIN（`settings-card.tsx` / `settings-card.module.css` / `settings.spec.tsx`；未改其它包、未改 `tasks.md`、未提交，HEAD `597e706`）
  - Boundary audit: CLEAN（落线回到 design.md:202/:270 的顶层 `ActionRow` 上边界，选择器由 `.card` 哈希类限定，无跨卡外溢、无跨包依赖、无新 `data-*` 钩子）
  - RED phase: VERIFIED（`impl-3.6.log:519-566`，失败点为 W8 顶层子节点断言与 P4 白名单，均为新判据驱动）
- FINDINGS: F1 已关闭（12 / 12、与 07 屏一致、断言改为真实量纲）；F2 已关闭（包裹层撤销、DOM 契约恢复）；FYI-1–FYI-4 为提示，无阻断
- REMEDIATION: 无阻断项
- SUMMARY: 落线改回 design 指定的顶层 `ActionRow` 上边界、间距 12 / 12 与 07 正式屏一致，复合块零改动、W7 与 2002 例保持、RED 与 GREEN 证据真实新鲜，任务 3.6 通过。
