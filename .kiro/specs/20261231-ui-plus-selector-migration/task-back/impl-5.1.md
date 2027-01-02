---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: test=0 check:all=0
EVIDENCE: task-back/validate-full.md
---

# Impl — 任务 5.1 全量套件与覆盖矩阵

## 变更摘要（≤10 行）

1. 跑全量测试 `pnpm -r --workspace-concurrency=1 test --maxWorkers=1`：`RC=0`，9 包 / 307 文件 / 6267 用例 0 失败；日志 `/tmp/final-test.log`。
2. 跑全量门禁 `pnpm check:all`：`RC=0`，15 项全通过；日志 `/tmp/final-check-all.log`。
3. 23 条需求逐条给出实现位（文件 + 行段/规则）与测试或证据位（用例或证据文件小节）：18 条满足。
4. 未满足 5 条：`1.1`、`1.4`、`1.5`、`1.6`、`3.4` —— 缺运行期冒烟启动与五项实机目视，非实现缺口。
5. 结论 `MANUAL_VERIFY_REQUIRED`（`GO` 为补做后目标，理由与改判条件写在证据文件第一节）。
6. 跨任务一致性 10 项全一致、0 偏差（样式表 / 测试 / 失效登记面 / 现状描述 / B-14 保留支）。
7. 设计对齐：C1–C5 与 S1/S2/S3 均有代码或文档落点；File Structure Plan 逐项相符。
8. 规格侧勘误 3 条（声明条数「5」实物 7；S2 特异度 (0,3,0) 实物 (0,3,1)；`design.md:129` 的 1–5 行号口径已过时）如实登记，未私改 spec 面。
9. 边界审计：本 spec 9 个提交共 28 文件，均在 Owns 面内；Out of Boundary 逐项未触碰，无越界。
10. 本票只新增 `task-back/validate-full.md` 与 `task-back/impl-5.1.md`，未改代码/测试/正式文档/tasks.md，未 commit。

## 证据明细

| 项 | 内容 |
| --- | --- |
| 命令 1 | `pnpm -r --workspace-concurrency=1 test --maxWorkers=1` → `RC=0`；9 处 `$ vitest run --maxWorkers=1` 证明参数正确下发；0 失败 |
| 命令 2 | `pnpm check:all` → `RC=0`；回显 `check:all 通过（15 项）`：lint / fmt:check / check:repo / check:pkg / check:code / check:docs / check:test / check:host / check:client / check:config / check:gov / check:rule-cases / typecheck / test / build |
| 日志 | `/tmp/final-test.log`、`/tmp/final-check-all.log`（均仓外临时目录，末行 `RC=0`） |
| 覆盖矩阵 | `task-back/validate-full.md` 第四节，23 行齐全，状态列只有「满足 / 待人工验证」 |
| 一致性核对 | 同文件第五节 10 项表；S1 全串在四处逐字比对 `True`，S2/S3 以依赖点表述（口径差异已在表中说明） |
| 设计对齐 | 同文件第六节 6.1（C1–C5）、6.2（S1/S2/S3 + 特异度）、6.3（File Structure Plan 11 项对照） |
| 边界审计 | 同文件第七节：改动面 28 文件明细、Boundary Commitments 逐项判定、跨 spec / 共享面声明 |
| 规格勘误 | 同文件第八节 3 条，标注「不影响实现契约」「按边界不私改」；第 3 条由 5.1 评审补充登记 |
| 复跑 | 同文件第九节给出从 worktree 根复跑的三条命令与预期读数 |
| 未做项承接 | `task-back/verify-manual.md` §五：五项目视归「串行收口」人工补做；全量套件与门禁届时按 5.2 新鲜证据口径重跑即可改判 `GO` |
