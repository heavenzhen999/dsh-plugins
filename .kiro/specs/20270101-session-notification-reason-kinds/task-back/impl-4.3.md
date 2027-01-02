---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.md
---

# 4.3 证据落盘与复核（V3 收口）

## 变更摘要

- `spec.json`：`phase` `tasks-generated` → `implementation-complete`；`updated_at` → `2027-01-02T00:31:41+08:00`；新增 `validation`（`final_verdict: GO`、`final_closed_at: 2027-01-02`、`final_closeout: task-back/validate-full.md`）；其余键与嵌套结构原样保留。
- 证据件格式复核通过：`validate-full.md` L1 `RC=0；失败清单：无`、L123（末行）`exit=0`；该件仅在 `9b09698` 提交一次，工作区 `git status` / `git diff` 对三份证据件均为空。
- 同一份证据成立：V1（4.1）、V2（4.2）、`review-4.1`、`review-4.2` 均只读 `task-back/validate-full.log` + `validate-full.md` + `smoke-4.1.log`，未各自重跑；全量与冒烟各只有一份落盘日志。
- 逐任务评审（1、2.1–2.5、3.1、3.2）读的是各自 `impl-<task>.log` 的任务级 `vitest run` / `tsc --noEmit`，8 份对 `validate-full` 命中均为 0，未跑 feature 级 `check:all`，故不存在多次全量。pre-commit 自动跑 `check:all` 属钩子行为，不计入 V1/V2 证据。
- 回执与裁决：impl 回执 11 份（含本任务）、review 10 份全 `STATUS: APPROVED`，无非 APPROVED 行；本任务待评审。
- 复跑性：`validate-full.md` L15 已记复跑方法 `pnpm check:all`，`exit=0` 与 `final_verdict=GO` 一致；本任务未重跑全量、未重跑冒烟。
- 门禁：`pnpm check:docs` RC=0（扫描 12 项），本任务唯一一次门禁调用。

## 证据明细

### 1. 同一证据核对表

| 消费方 | 读取的落盘证据 | 是否重跑全量 / 冒烟 |
| --- | --- | --- |
| V1（4.1） | `validate-full.log`（5 处引用，L645–L647 包级读数、L838–L852 十五项、L854 汇总）、`smoke-4.1.log`（4 处引用） | 否，本身即唯一生产者 |
| V2（4.2，`feature-go.md`） | `validate-full.md`（9 处）、`validate-full.log`（3 处）、`smoke-4.1.log`（2 处） | 否（`feature-go.md` L7 明写不重跑） |
| `review-4.1.md` | `validate-full.md`（5 处）、`validate-full.log`（3 处，L838–L852 / L854 / L646–L647） | 否（L10、L22 明写复用未重跑） |
| `review-4.2.md` | `validate-full.md`（4 处）、`validate-full.log`（1 处）、`smoke-4.1.log`（1 处，逐行核对 9 行） | 否（L19、L20、L39 明写复用） |
| 逐任务评审 1、2.1–2.5、3.1、3.2 | 各自 `task-back/impl-<task>.log` + `impl-<task>-focused.log` / `impl-<task>-typecheck.log` | 否，且从未运行 feature 级 `check:all`（`validate-full` 命中 8/8 = 0） |

- 证据唯一性：`validate-full.md` 提交历史 `commits=1`（`9b09698`）；`validate-full.log`、`smoke-4.1.log` 为 `.gitignore` 覆盖的本地落盘件（`commits=0`），磁盘上各一份，`task-back/` 下无第二份全量或第二份冒烟日志。
- 逐任务评审的实际命令形态（`impl-1.log` / `impl-2.1.log` / `impl-3.1.log` 抽样）：`pnpm -C packages/dsh-session-notification exec vitest run tests/... --maxWorkers=1`、`vitest run`、`tsc --noEmit`——任务级聚焦验证，非全量。

### 2. 回执与评审计数

| 项 | 读数 |
| --- | --- |
| `impl-*.md` | 11（1、2.1–2.5、3.1、3.2、4.1、4.2、4.3） |
| `review-*.md` | 10（1、2.1–2.5、3.1、3.2、4.1、4.2） |
| `STATUS: APPROVED` | 10 / 10，非 APPROVED 行 0 |
| `impl-*.log` / `review-*.log` | 24（含本任务 `impl-4.3.log`）/ 9（4.1、4.2 两任务的证据即 `validate-full.*`，无需另立日志） |

### 3. `spec.json` 读回验证（`node` 解析，全文见 `impl-4.3.log` §6）

- `JSON.parse` OK；2 空格缩进、无 tab、末尾单换行；顶层键序 `feature_name > created_at > updated_at > language > phase > approvals > ready_for_implementation > validation`（既有键全部保留）。
- `phase` = `implementation-complete`（仅表实现进度，不作为验收证据）；`approvals` 四项与 `ready_for_implementation` 未改。
- `validation.final_verdict` = `GO`（∈ GO / NO-GO / MANUAL_VERIFY_REQUIRED）；`validation.final_closed_at` = `2027-01-02`（真实收口日，`YYYY-MM-DD`）；`validation.final_closeout` = `task-back/validate-full.md`。
- `updated_at` = `2027-01-02T00:31:41+08:00`，符合 ISO8601 带 `+08:00`。

### 4. `final_closeout` 存在性与可复跑性

- 相对路径、非绝对、无 `..` 逃逸，位于 `task-back/` 下：是。
- 解析为 `<spec>/task-back/validate-full.md`，存在且为普通文件：是；首行 `RC=0；失败清单：无`、末非空行 `exit=0`。
- 复跑方法已在证据件内记录（L15：`pnpm check:all > .../validate-full.log 2>&1; echo RC=$?; tail -n 30 ...`），最后一次运行 `exit=0` 与 `final_verdict=GO` 语义一致；本任务只对读、未实际重跑。

### 5. 门禁读数

- `pnpm check:docs` → `check:docs通过（扫描 12 项）`，`CHECK_DOCS_RC=0`。
- 未运行 `pnpm check:all`、`pnpm smoke`（同一 feature 生命周期各一份，已在 `9b09698` 落盘）。
- 边界：被跟踪文件改动仅 `spec.json`；`task-back/impl-4.3.md`、`task-back/impl-4.3.log` 为未跟踪证据，未提交。
