---
STATUS: READY_FOR_REVIEW
TASK: 8.1
RC: 1
EVIDENCE: task-back/validate-full.md
---

## 变更摘要

- 跑一次 `pnpm check:all`，原始输出落盘 `task-back/logs/impl-8.1-check-all.log`（1101 行）；结果 RC=1、8/9 项 ok，唯一失败 `check:repo` 1 处外部既有缺件（`20261215-config-page-form-revision/ui-design.md` 未生成）。本轮整改未改已跟踪文件，未重跑 `pnpm check:all`，复用同一份日志与退出码证据。
- 证据 `task-back/validate-full.md`：首行 `RC=1` 与失败清单，末行退出码 `1`；26 条验收标准逐条给出条款位与人工判定测试位，其中 25 条满足、1 条未满足（需求 `2.2`）。
- 未满足需求 `2.2` 依据：`-19`/`-20`/`-21`/`-22` 已按本 spec 改写/作废，但生效条款 `CFG-1:18`、`CFG-10:120`、`CFG-18:222,226,230`、`CFG-24:308` 仍残留旧状态段/徽章口径与「测试按钮与状态展示不同行」表述，两套口径并存；该 4 条不在本 spec 改写范围（其中 `-24` 按需求 6.1 冻结正文），与需求 2.2 存在已知矛盾，登记为后续项/待人工裁决。
- 外部既有红点单列；结论取 `NO-GO`（全量 `RC≠0` 且需求 2.2 未满足，不写 `GO`；缺件仍单列为外部项）。
- 跨任务一致性：受改条款（`S:238`/`S:250`/`S:252`/`S:254`/`S:278`/`S:280`/`S:282`/`S:272` + `R:47`）内部一致；但 MCP 状态口径存在上述已知残留矛盾（§四逐条列出），不作为「无矛盾」记录；设计对齐 C1–C10、V1–V4 全部有落点/通过。
- 只读核对：`git log -1` = `5b6c5972`；`git status --porcelain` 仅两个 `.kiro/specs/` 未跟踪目录；`git diff --name-only` 空；未改任何已跟踪文件、未改 `tasks.md`、未创建提交。

## 证据明细

- 全量套件：命令 `pnpm check:all`；RC=1；8/9 项 ok（`lint`、`fmt:check`、`check:standards`、`check:gate`、`check:git`、`typecheck`、`test`、`build`），失败项 `check:repo`（1 处：外部既有 `ui-design.md` 缺失）；结构门 `check:standards通过（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）`（日志第 16 行）。原始日志：`task-back/logs/impl-8.1-check-all.log`；退出码存 `task-back/logs/impl-8.1-check-all.rc`（`1`）。
- 覆盖矩阵：26 条需求（1.1–6.3）均有条款位与人工判定测试位；未满足 `2.2`（1 条），其余 25 条满足；外部项单列于 `validate-full.md` §二。
- 残留旧口径清单（`docs/standards/2-client-配置页形态.md`）：`CFG-1:18`（状态段仍列为一级内容）、`CFG-10:120`（状态段/连接状态徽章表述与 `-21` 引用）、`CFG-18:222,226,230`（标题「D 文案与状态段」、状态徽章与说明、由 `-21` 切出徽章与说明句）、`CFG-24:308`（「测试按钮与状态展示不同行」，按需求 6.1 冻结）。
- 只读核对日志：`task-back/logs/impl-8.1-verify.log`（提交文件面恰 3 个标准文档；`scripts/`、`packages/`、`docs/limits/`、`docs/standards/1-common-工程基线.md` 零改动；CFG-24 块哈希与 HEAD^ 同 `76f055ae7871…`；提交说明含 `docs/规范维护.md` §6.4 绕过原因与外部红点）。
- 结论与缺件：`validate-full.md` 结论 `NO-GO`；未满足需求 ID：`2.2`；缺件：`.kiro/specs/20261215-config-page-form-revision/ui-design.md`（承接方 `20261215-config-page-form-revision`）。
- 边界：本轮只修改未跟踪的 `task-back/validate-full.md` 与 `task-back/impl-8.1.md`；未改标准文档、`packages/`、`scripts/`、`tasks.md`，未创建/修改提交。
