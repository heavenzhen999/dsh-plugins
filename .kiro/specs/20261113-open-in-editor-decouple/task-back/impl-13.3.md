---
STATUS: DONE
TASK: 13.3
RC: 0
EVIDENCE: task-back/impl-13.3.md
---

## 变更摘要

1. `validate-full.md` 末尾（退出码行之前）新增「证据自洽核对（13.3，只读，未重跑）」节，记录同源判定、mtime 时序与局部自跑归属；`RC` 与失败清单在标题下第 2 行（`:3`，`:2` 为空行）、末行退出码保持原位。
2. `verify-completion.md` 第 31 行「工作区为空」改为「撰写前为空、落盘后自身即未提交改动（代码面零改动）」。
3. `verify-completion.md` 第 40 行补全 smoke 日志 5 行（含 `$ node scripts/smoke.mjs`、`要求 dsh >=0.1.5-rc.1`）。
4. `verify-completion.md` 末尾补「本文件为断言记录，不对应单一退出码」并列出引用证据 `RC`（0 / 0 / 1），末行给出退出码。
5. `spec.json`：`phase` → `implementation-complete`，`updated_at` → `2026-11-20T10:19:57Z`，新增 `evidence`（两条相对路径）；其余字段未动。
6. `tasks.md` 的 `## 验证证据` 段改写为本轮实际结论 `MANUAL_VERIFY_REQUIRED` + 证据路径 + 三条缺件；顺带修正「13.1 覆盖 `verify-full.md`」的旧表述（实际由 `validate-full.md` 取代）。

未改代码、测试、`requirements.md`、`design.md`；未重跑 `pnpm test` / `pnpm check:all`；未创建提交。

## 证据明细

同一批日志、mtime 时序与「是否各跑一次」的逐条核对，已就地写入 `task-back/validate-full.md` 的「证据自洽核对（13.3）」节（该节为唯一真源），本文件不复制。

- 路径写回两处：`spec.json` 的 `evidence` 字段（`task-back/validate-full.md`、`task-back/verify-completion.md`）+ `tasks.md` 的 `## 验证证据` 段（证据路径与三条缺件）。
- 「各跑一次」：**未发现**——`/tmp/verify-13.1-test.log`（RC=0）/ `-gate.log`（RC=0）/ `-smoke.log`（RC=1）各只生成一次，13.1 / 13.2 / 13.3 与两票评审件全部读这一份；任务级评审的局部自跑已在 `validate-full.md` 该节标注归属。
- 复跑判据：`pnpm -C packages/dsh-open-in-editor test` → 0（27 文件 / 488 用例）、`pnpm check:all` → 0（9 段）、`pnpm smoke` → 1（`dsh` CLI ENOENT，环境缺件）。
