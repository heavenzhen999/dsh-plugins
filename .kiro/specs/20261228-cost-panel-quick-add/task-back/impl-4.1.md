---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 变更摘要

- 只做校验与文档收口：未改源码、测试、`tasks.md`、`design.md`、`ui-design.md`；未提交。
- 文档收口（`check:all` 之前完成）：`packages/dsh-cost-panel/README.md`、`README.en.md`（逐句镜像）、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md`；`docs/项目结构.md`、`.repo-lint.yaml` 经核对无需改动。
- 收口口径：`/state` 的 `quickAddSuggestions` = 可选键（`StateResponse`）/ host 恒下发（空差集 `[]`）/ client 归一 `[]` / 只含 `providerId`+`label`+`kind` / 顺序 = 候选表顺序；设置卡「快速添加」入口与手动入口并存、先重读再开窗、按候选顺序逐条创建、部分失败留窗重试、全部失败列表不变。
- 全量证据：`pnpm check:all` **RC=0**，15/15 项，290 文件 / 5797 例全过（本包 90 文件 / 2142 例），落盘 `task-back/validate-full.log`（首行 `RC=0 ｜ 失败清单=无 ｜ HEAD=280ce93 ｜ 完成于 2026-12-28T17:28:21Z`，末行 `# exit: 0`）。
- 结论：**MANUAL_VERIFY_REQUIRED**（LOCAL）。唯一未满足项 = 需求 4.4 的**运行时**「部分失败」路径（隔离宿主仅 1 条候选，3.2 已登记阻断；实现位与组件测试位齐全）。
- 已登记 `docs/todo/20261229-cost-panel-quick-add收口遗留项.md`：2.1 运行时未覆盖（阻断）、2.2 弹窗宽 380 vs 稿面 480（观感，评审判非缺陷）、2.3 `design.md:145` 必填归属漂移、2.4 `design.md:409` DOM 顺序措辞、2.5 `ui-design.md:16` 行号漂移、2.6 中文文案未运行时渲染。
- 27 条需求逐条实现位 / 测试位与三处对齐明细见 `task-back/validate-full.md`（§2 覆盖矩阵、§4 UI 三处对齐、§5 跨任务一致性、§6 设计落点）。

## 结论

`MANUAL_VERIFY_REQUIRED`。判据：全量门禁无失败（非 `NO-GO`）；27/27 需求有实现位与测试位、UI 门三处对齐无差异；但 4.4 的运行时路径未覆盖，不满足 `tasks.md` 3.2 的可观察完成与 `kiro-validate-impl`「所有集成检查都通过才 GO」，故不给 `GO`。差异已登记 todo，关闭判据见该档第 2.1 条与第 4 节。

## 证据明细

- 全量门禁：`task-back/validate-full.log`（924 行）。首行 `RC=0 ｜ 失败清单=无 ｜ 命令=pnpm check:all ｜ HEAD=280ce93 ｜ 完成于 2026-12-28T17:28:21Z`；第 907–921 行 15 项 `ok`；第 92–674 行各包 `Test Files` / `Tests` 汇总；末行 `# exit: 0`。
- 文档门禁：`check:docs` / `check:repo` / `check:gov` 在收口后单独复跑均为 `RC=0`；其余静态门禁（`check:code` / `pkg` / `config` / `host` / `client`）同批 `RC=0`；随后才跑全量，未重复跑测试套件。
- 收口前基线：工作树 `pnpm install --frozen-lockfile` `RC=0`；`git diff` 确认本任务只碰上述文档、todo 与 `task-back` 回执。
- 引用（未重跑）：`task-back/impl-3.2.md` 的运行时记录（6 条路径 5 条通过）、`task-back/impl-3.1.log` 的包级 RC。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4.1
- TASK_BRIEF: 先按 design.md 文件结构清单收口受影响包文档与 limits（实现 / 测试 / 文档三处口径一致），再跑一次全量 `pnpm check:all` 落盘为验证证据；随后只读核对 27 条需求的实现位与测试位、UI 门 SC-1 / SC-2 三处对齐、跨任务一致性与设计端到端落点
- FILES_CHANGED: packages/dsh-cost-panel/README.md、packages/dsh-cost-panel/README.en.md、docs/limits/cost-panel.md、docs/projects/internal-contracts/cost-panel.md、docs/todo/20261229-cost-panel-quick-add收口遗留项.md、.kiro/specs/20261228-cost-panel-quick-add/task-back/validate-full.md（+ 本地 validate-full.log，不提交）
- REQUIREMENTS_CHECKED: 1.1–1.4、2.1–2.7、3.1–3.6、4.1–4.6、5.1–5.4（27/27 实现位 + 测试位）
- UNMET: 4.4（运行时「部分失败重试」未覆盖；测试位 Q4/Q6 已有）
- MECHANICAL: check:all RC=0（15/15、290 文件 / 5797 例）；证据 task-back/validate-full.log 首行 RC=0 ｜ 失败清单=无 ｜ HEAD=280ce93 ｜ 完成于 2026-12-28T17:28:21Z，末行 # exit: 0
- DOC_CLOSING: 四个 design 指定文件均已就地改写（无新旧并存）；中英 README 逐句镜像（R-DOCS-BILINGUAL 通过）；项目结构 / .repo-lint.yaml 无需改动
- UI_THREE_WAY: SC-1 / SC-2 × `_UI:` 4 处（2.4 / 3.1 / 3.2 / 4.1）× 实现文件一致；矩阵 27 条全覆盖，无对齐差异
- CROSS_TASK: `quickAddSuggestions` 契约链（protocol → state → api → store → dialog）与测试、文档逐条一致；`QuickAddFailure` 设计只点名未定形，与实现 { added, failed[] } 无矛盾；匹配规则仅 host 一处
- DESIGN_ALIGNMENT: File Structure Plan 逐项落点，唯 `shared/types/domain.ts` 的必填归属表述漂移（登记 2.3）；`instance-collection.ts` / `add-provider-dialog.tsx` 未动，边界无越界
- RUNTIME: 引用 3.2 同一份记录（5/6 路径过，部分失败阻断），未重跑、未重新装载
- REGISTERED: docs/todo/20261229-cost-panel-quick-add收口遗留项.md（2.1–2.6）
- DECISION: MANUAL_VERIFY_REQUIRED（LOCAL）
- PENDING: 4.4 运行时证据须在 ≥2 候选环境补；四项规格文档表述漂移待控制器收口
- EVIDENCE: task-back/validate-full.log、task-back/validate-full.md
```

派发信息：显式派发 model=deepseek-v4.1-flash，reasoning_effort=high。
