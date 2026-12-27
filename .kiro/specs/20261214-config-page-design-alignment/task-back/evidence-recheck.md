---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/evidence-recheck.md
---

# 7.3 证据复核（复跑）

## 复核结论

- 证据形态合规：`task-back/validate-full.log` 首行为 `RC=0 | failure-list: none | full-suite: pnpm -r --workspace-concurrency=1 test RC=0 failure-list=none`，末行为 `exit code: 0`。
- 同一份证据：V1（`task-back/validate-full.md` 第 20 行）与 V2（`task-back/complete-assertion.md` 第 19、29 行）引用的都是同一份 `task-back/validate-full.log`（mtime 2026-12-15T12:15:48+08:00）；二者未各自另跑一次全量测试。V2 的运行期冒烟证据是独立文件 `task-back/measure-refresh.md`，复核的是运行期读数，不是全量测试的重复执行。
- 引用计数：V1 覆盖矩阵需求 11/12 章节、37/40 子项（未满足 12.1–12.3）；V2 五项要件中四项满足/部分满足（设计对齐仅需求 12 延后项无落点），结论 `FEATURE_GO` 不成立 / `NOT_VERIFIED`。

## 按证据路径复跑

- 基线：HEAD `0bf8791e`，工作区干净；复跑时刻 2026-12-15T12:32:27+08:00。
- `pnpm -r --workspace-concurrency=1 test` → **RC=0**；9 包 275 文件 5507 用例全过（shared 305、cost-panel 1865、figma-mcp 476、git-worktree 890、open-design-mcp 308、open-in-editor 631、prompt-hub 561、session-notification 267、ui-plus 204）。
- `pnpm check:all` → **RC=0**，9/9 全过（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）。

复跑退出码与 `task-back/validate-full.log` 记录的 `RC=0` / `exit code: 0` 一致。

## 落盘与清理

- 证据路径已写回 `spec.json` 的 `evidence` 字段（`validateFull` / `validateLog` / `completeAssertion` / `measureRefresh` / `recheck`，路径相对仓库根）。
- `task-back/impl-7.1.md` 已就地改写为当前 r3 结果，移除上一轮 `check:all RC=1` / `check:git` 失败的过时段落。
- 约束遵守：未改源码、未改 `tasks.md` 勾选、未建提交、未执行 `git stash pop`。
