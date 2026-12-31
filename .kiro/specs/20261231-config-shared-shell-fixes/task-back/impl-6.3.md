---
STATUS: READY_FOR_REVIEW
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.log
---

## 变更摘要

1. 本任务是文档收口类（登记档就地改写），**无 TDD 红阶段**：没有新增或修改任何测试 / 源码文件，`RED_PHASE_OUTPUT` 记为「不适用」；改动面只有 `docs/todo/20261228-配置页面板收口遗留项.md` 一份。
2. 按用户「就地改写」偏好改写同一处事实，不留新旧并存：文首标题 `已裁决` → `已关闭`、状态行改为「2026-12-31：2.1 由 `20261231-config-shared-shell-fixes` 收口，第 2 节六项全数关闭」，§1 末段补 2026-12-31 收口子句，2.1 标题由「开放；2026-12-29 转全仓共享壳宏观调整」改为「已关闭 2026-12-31」，§4 判据三行重写为「证据落该条 + 全量门禁归承接 spec 收尾任务」，旧的「保持开放 / 维持 `MANUAL_VERIFY_REQUIRED`」状态句已就地替换。
3. 2.1 新增三条：**收口（2026-12-31）** 写实测读数与 6.1 / 6.2 证据路径——「音量」行 U = L = **12.00 / 12.00**（改动前 18.00 / 12.00，D 位点 A 18.00→12.00、B 17.25 不变），其余七页抽测行 ΔA = ΔB = **0.00**、提示位高不变，对应需求 1.4、1.5 与 SC-3 的 12 / 12；路径为 `.kiro/specs/20261231-config-shared-shell-fixes/task-back/verify-geometry.md` 与 `.../task-back/verify-geometry-7pages.md`。**跨 spec 边界** 写明 `20261219-config-page-panel-refine` 的 `task-back/validate-full.md` 对应行由其维护方回填（本 spec 需求 4.2 要求不改该 spec 任何文件）。**旧口径留痕** 记 2026-12-16 事件的处置结论「保留现状」并附依据，原登记句按原文整句保留。
4. 旧口径依据（需求 4.1）：实现 `packages/dsh-session-notification/src/client/components/settings/settings-card.tsx:407-421` 在 `uploadedName` 存在时同排渲染「已上传」标记与「清除」按钮（文案取自 `src/client/i18n/index.ts:118` 的 `KEY.uploaded` / `KEY.clear`），该包 `README.md:64` 亦把「清除」写作既有行为（「点「清除」即回内置语音」）——实现与该包 README 对上传 / 清除链路的说法一致、无行为回退；「已上传」是同一上传成功态的标记、README 未逐字列举，属文字颗粒度差而非口径冲突，故按 design.md Decisions 的「4.1 保留现状」裁决保留列举范围（SC-3 核对要点 4 与需求 4.5 仍只列「试听」「上传」），需求 4.2、4.3 以「未触达」形态满足。
5. 保留的历史依据未删：2.1 的**差异**、**位置与证据**、**承接方**、**全仓共享壳待办清单** 1–5、**关闭判据**，以及 §2.2–2.6、§3 已知外置项均按原文留存；未新增「五种可编辑形态」「兼容既有调用方」字样（检索计数 0）。
6. 未跑全量 `pnpm check:all`：按 `tasks.md` 7.1 的共享资源约定，全量门禁在 feature 生命周期内单次运行，本任务只跑文档面与仓面自检（见下）；未改 `tasks.md`，未创建提交，未触碰 `20261215-config-page-form-revision` / `20261219-config-page-panel-refine` 与其它任何文件。

## 证据明细

| 项 | 位置 |
| --- | --- |
| 收口结论、实际读数与 6.1 / 6.2 证据路径、跨 spec 边界、旧口径保留依据 | `docs/todo/20261228-配置页面板收口遗留项.md` 2.1（`**收口（2026-12-31）**` / `**跨 spec 边界（2026-12-31）**` / `**旧口径留痕（2026-12-16 登记，2026-12-31 裁决保留现状）**` 三条） |
| 文首状态行与标题 | 同文件第 1、3 行（`已关闭`） |
| §4 收口判据 | 同文件 §4 三条（含 2026-12-31 六项全数关闭结论） |
| 主位点读数（U / L = 12.00 / 12.00、线宽 1.00、公式与截图路径） | `task-back/verify-geometry.md` §1、§3 |
| 七页回归抽测（ΔA = ΔB = 0.00、提示位高 18 / 36 不变、`hintPresent: true`） | `task-back/verify-geometry-7pages.md` §1 |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` → `check:docs通过（扫描 12 项）`，RC=0 |
| 仓面门禁 | `node scripts/check/r-repo/index.mjs` → `check:repo通过（扫描 6 项）`，RC=0 |
| 改动面核对 | `git status --porcelain` 只列 `docs/todo/20261228-配置页面板收口遗留项.md`（` M`），跨 spec 零改动 |
| 命令原文与读数 | `task-back/impl-6.3.log`（`*.log` 属忽略规则、不入库） |
