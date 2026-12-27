---
STATUS: READY_FOR_REVIEW
TASK: 5.5 设置卡挂载实例列表与新增入口（整改轮 S1/S2/S3）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-5.5.log
---

## 变更摘要

1. **S1 已改**：`add-provider-dialog.module.css` 的 `.sheet` 由 360 → **480**（`add-instance.html:13` 真值；360 抄自 `credential.html:13`，已删）。注释里「实测宽 360」改 480，引用行号换成真实值（`.sheet` :12-18、`.sheet-head` :20、标题 :21、`.sheet-body` :22、`.sheet-foot` :44、`app.css:78-92`）。
2. **S1 附带**：`.sheet-foot` 在 `add-instance.html` **确实存在**（:44 定义、:83 使用），故保留引用并按它的真值改写 `.foot`（右对齐 / 8 间隙 / `12 18` / 上边线 + `--dcp-bg`）；`.head` / `.body` / `.cancelButton` 一并对齐设计稿（`16 18 12`、`16 18 18` + 14 间隙、`.btn` 的 32 高 / 14 横内距 / 500 字重）。
3. **S2 已改**：props 改为 `{ providers?, kinds?, t, onConfirm?, onCancel }` —— design.md:165 的四字段全部按原名就位，`onClose` → `onCancel`（设置卡调用点同步改）；模块头写明「体部内容与 `onConfirm` 的接线由 6.1 填充」。三个未消费字段只声明形状、不用假数据填位；`t` 因 R-1-CL-I18N-3 必须保留，已在注释写明理由。
4. **S3 已做**：新增行接 `disabled={disabled}`（与删除 / 阈值控件同一判据），样式补 `.addRow:hover:not(:disabled)` 与 `.addRow:disabled`；新增 A4 用例（不可写时 disabled 为真且点不开弹窗；可写时同选择器可点、点了就开）。
5. 变异在上一轮 M1–M4 之外新增两项：M5（删 `disabled` → 仅 A4 红）、M6（标题误取 `instanceAdd` → 仅 A3 红），均 AssertionError，改完即还原。
6. 六条 RC 全 0（TEST 45 文件 / 1252 例通过）；边界仍只在 `src/client/components/settings/**` + `tests/client/components/settings/settings.spec.tsx`；`tasks.md` 未动、未提交。

## 证据明细

详见同目录 `impl-5.5.log`（S1 设计稿行号取真、S2 design 契约原文、S3 用例、M5/M6 变异、六条 RC、`git diff --stat` 与 `status -uall`）。

判别力未退化：A1 断条目**绝对 DOM 顺序**（0/1/3 三档 + `lastElementChild` 身份 + 文案逐字）、A2 断实例卡 0 张 + 空态文案逐字 + 序列仅两项、A3 三轮「开→关」且标题取 `instanceAddTitle`（带 `:title` 后缀替身区分同文两键）、A4 断禁用与反向自证。
