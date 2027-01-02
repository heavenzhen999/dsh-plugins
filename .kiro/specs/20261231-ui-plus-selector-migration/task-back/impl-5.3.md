---
STATUS: READY_FOR_REVIEW
TASK: 5.3
RC: 0
EVIDENCE: task-back/verify-5.3.md
---

# Impl — 任务 5.3 证据落盘与复核

## 变更摘要（≤10 行）

1. `tasks.md` 末尾追加验证证据路径写回行（第 96 行）：`task-back/validate-full.md` + 复跑命令位置与预期读数；未动其它任务文本与复选框，`spec.json` 未改。
2. 复核 `validate-full.md` 首行（`RC` + 失败清单）、末行（`总退出码：0`）与逐段/逐条款计数：4 项计数三处互洽（23 条需求矩阵、5 条待人工、15 项门禁、9/307/6267 读数），无事实错误，未做订正。
3. 新增 `task-back/verify-5.3.md`：七个环节（含本票）的「同一份证据」核对表（5.1 / 5.2 / review-5.1 / review-5.2 / 逐任务 impl 9 份 / 逐任务 review 9 份 / 5.3）+ 可复跑性 + 边界记录。
4. 实测唯一命令：`pnpm check:docs` → exit code `0`（日志 `/tmp/final-check-docs-5.3.log` 末行为 `RC=0`，倒数第二行为 `check:docs通过（扫描 12 项）`；`RC` 由 `echo "RC=$?"` 追加进日志）。该门禁范围不含 `.kiro/**`，故其 `RC=0` 是仓内文档读数，不对 `tasks.md` 写回行构成校验。

## 证据明细

| 核对 | 结果 | 取证位置 |
| --- | --- | --- |
| 证据文件首行/末行形态 | 符合（`RC: test=0 check:all=0 ｜ 失败清单：无` / `总退出码：0`） | `validate-full.md:1`、`:230` |
| 逐段计数自洽 | 9 包、307 文件（22+90+21+44+24+40+33+24+9）、6267 用例（加总复算一致）、`check:all` 15/15 | `validate-full.md:30-54` |
| 逐条款计数自洽 | 矩阵 23 行 = `requirements.md` 验收标准 7+7+5+4；待人工 5 行 = §一 表 ID 列 = §四 末段汇总 | `validate-full.md:64-90`、`requirements.md:15-64` |
| 一致性项数 | §五 10 行全「一致」、0 处偏差；§八 3 条规格侧勘误 | `validate-full.md:96-109`、`:188-196` |
| 全链只一次全量 | 全量 `test` 与 `check:all` 仅由 5.1 执行；5.2 与两份收尾评审、逐任务 impl/review 均读同一份证据 | `/tmp/final-test.log`、`/tmp/final-check-all.log` 末行 `RC=0`；`verify-5.2.md:1`、`review-5.1.md:34`、`review-5.2.md:12-13` |
| 路径写回 | `tasks.md` 96 行（原 94 行 + 空行 + 写回行）；`pnpm check:docs` `RC=0` | `tasks.md:95-96`、`verify-5.3.md` §三 |
| 可复跑 | 路径存在（230 行）；命令见 `validate-full.md` §九；`git diff --stat a93f3c7..HEAD` 仅 `tasks.md` + `task-back/**`，无源码/测试/正式文档 → 复跑应得同一退出码（本票未实际重跑） | `validate-full.md:198-212`、`git diff --stat a93f3c7..HEAD` |

## 口径与边界

- `tasks.md` 5.3 无 `_Requirements:` 行，本票不映射需求 ID。
- 未重跑全量测试 / 全量 `check:all` / 包级测试 / `typecheck`；未改 `validate-full.md`；未改源码、测试、正式文档、spec 其它文件；未勾 5.3；未 `git commit`。
- 提交前钩子在最终状态会再跑一次 `pnpm check:all`（交付门禁，非本票重跑）。
- 残留：`1.1`、`1.4`、`1.5`、`1.6`、`3.4` 五条仍待实机目视，5.2 结论维持 `MANUAL_VERIFY_REQUIRED`。
