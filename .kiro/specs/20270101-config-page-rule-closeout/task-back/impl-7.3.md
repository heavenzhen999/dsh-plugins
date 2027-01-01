---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/closeout-evidence.md
---

## 变更摘要

- **最终证据已落盘**：新建 `task-back/closeout-evidence.md`，首行 `RC=0 ｜ 失败清单=无`、末行裸 `0`；正文含四条门禁读数与时间戳、V1/V2/逐任务评审的同源核对、需求 29/29 与任务/评审计数、10 条提交列表、复跑命令与预期。
- **一次性纪律成立**：`pnpm check:all`（RC=0，15 项，307 文件 / 6284 用例）与 `pnpm smoke`（RC=0，8 插件真 boot、零未激活、HTTP 303）取任务 7.1 的既有日志**未重跑**；`pnpm check:docs` 按文档门禁纪律共复跑三次（均 RC=0，`扫描 12 项`：收尾轮 13:45:18 `/tmp/task-7.3-check-docs.log`、评审 7.3 第 1 轮整改 13:51:10 `/tmp/task-7.3-check-docs2.log`、复审整改 13:54:02 `/tmp/task-7.3-check-docs3.log`），另跑一次非全量 `pnpm check:gov`（RC=0，152 条规则，因本轮改了 `08-配置页.md`）。
- **同一份证据已核对**：`check:all` 日志 mtime 13:27:22、`smoke` 13:28:31，均早于 `review-7.1` / `review-7.2` 与本任务；全量日志中 `check:all 通过（15 项）` 只出现一次；`/tmp` 下无 `task-7.2-*` / `task-7.3-*` 的 check-all 或 smoke 日志。
- **文档收口 6 项**（不改代码 / 测试 / 条款判定语义）：`verify-full.md` 的 `GAPS: 无` + 三条非阻断移入 `NOTES` + 台账 §8「3 删 5 增」订正；`validate-full.md` 证据清单补 `/tmp/task-7.1-check-docs-final2.log`；台账 §4.6「收尾回填」→「已完成回填，结论 `GO`」并补 closeout 指针、命中区取证句澄清；`08-配置页.md:312`「全仓零命中」→「包内源码零命中」；`n04-audit.md` §3 证据列标为审计时读数并写准登记后行号。
- `tasks.md` 末尾追加 `## 验证证据` 节（其余任务行与勾选状态未动，7.3 勾选留给父控制器）；新增本文件。未提交 git。
- **不阻断遗留**：`review-6` Finding 4① 裸相对路径属既有惯例、③ `impl-6.md` 措辞属历史回执（按「历史回执不回写」保留）；② 的「结口」错字已在整改轮按控制器裁决修正。

## 证据明细

| 项 | 命令 / 核对 | 读数 | 证据位 |
| --- | --- | --- | --- |
| 最终证据格式 | `read` 首末行 | 首行 `RC=0 ｜ 失败清单=无`；末行 `0` | `closeout-evidence.md` |
| 全量门禁（复用） | `pnpm check:all`（7.1 产生） | RC=0；`check:all 通过（15 项）`；307 / 6284 / failed 0 | `/tmp/task-7.1-check-all.log:836-852`（15 项 / 通过行）、`:91-683`（9 处逐包汇总行） |
| 冒烟（复用） | `PATH=… pnpm smoke`（7.1 产生） | RC=0；6 步全过、8 包真 boot、零未激活、根路径 303 | `/tmp/task-7.1-smoke.log`（605 B） |
| 文档门禁（本轮） | `pnpm check:docs > /tmp/task-7.3-check-docs.log 2>&1; echo RC=$?` | **RC=0**；`check:docs通过（扫描 12 项）` | `/tmp/task-7.3-check-docs.log`（13:45:18） |
| 治理门禁（本轮，非全量） | `pnpm check:gov > /tmp/task-7.3-check-gov.log 2>&1; echo RC=$?` | **RC=0**；`check:gov通过（152 条规则）` | `/tmp/task-7.3-check-gov.log`（13:45:18） |
| 未重跑反证 | `stat` 日志 mtime + `ls /tmp/task-7.{2,3}-*` | check-all 13:27:22、smoke 13:28:31 未变；无 `task-7.2-*` / `task-7.3-*` 全量日志 | `closeout-evidence.md` §2 |
| 需求计数 | `requirements.md` 编号 + `validate-full.md:65-128` | 29 条、满足 29 / 未满足 0；`:128`「未满足项：无」 | `closeout-evidence.md` §3.1 |
| 任务计数 | `grep '^- \[' tasks.md` | 13 行，已勾选 11，未勾选 2（父级任务 7 + 本任务 7.3）；`_Blocked:_` = 0 | `closeout-evidence.md` §3.2 |
| 评审计数 | `grep -m1 VERDICT task-back/review-*.md` | 11 / 11 `APPROVED`（含 `review-7.3`） | `closeout-evidence.md` §3.3 |
| 变更面 | `git diff --name-only 8b2ab05..HEAD \| wc -l` | 45 个已跟踪文件（spec 25 + docs 6 + figma 6 + open-design 8）；本任务改 10 个文件（`git status` 实测 6 改 + 4 新增，含复审整改轮） | `closeout-evidence.md` §3.5 |
| 边界 | `git status --porcelain` | 仅本轮允许清单内的 6 个已跟踪文件 + 2 个新增证据文件；无代码 / 测试 / 共享包 / `package.json` / lockfile | `closeout-evidence.md` §5 |

## 整改记录（评审 7.3 §5，控制器裁决两条）

| 建议 | 处置 | 落点 |
| --- | --- | --- |
| §5.1 两份证据文件评审计数不一致 | 已订正为 **11 份**（逐份枚举 `review-1`、`2.1`、`2.2`、`2.3`、`3`、`4`、`5`、`6`、`7.1`、`7.2`、`7.3`，11/11 APPROVED） | `verify-full.md:14`（d 段）、`:45`（要件表 11/11）、`:56`（证据文件索引逐份枚举）；本文件 §3.3 同步；NOTES 增「计数订正」条并注明**门禁证据仍未重跑** |
| §5.2 规则面新鲜度补判据 | 按控制器裁决**不改标准正文**：`08-配置页.md:312` 保持上一轮已授权的措辞校正、本轮未动；判据句落在 NOTES | `verify-full.md` NOTES「新鲜度判据」条；`closeout-evidence.md` §1「门禁新鲜度」条 |
| §5.3 「结口」错字 | 已修正（本 feature `8a36227` 引入的 one-char 错字） | `docs/todo/20261203-配置页迁移差异.md:63`：结口 → 收口，其余字句未动 |

- 复跑：整改落盘后按文档门禁纪律复跑 `pnpm check:docs` → **RC=0**（`check:docs通过（扫描 12 项）`，`/tmp/task-7.3-check-docs2.log`，13:51:10）；复审整改落盘后再复跑一次 → **RC=0**（`/tmp/task-7.3-check-docs3.log`，13:54:02）。合计三次（含收尾轮 13:45:18），`check:all` / `smoke` **未重跑**（日志 mtime 仍为 13:27:22 / 13:28:31）。
- 边界：整改轮仅动 `verify-full.md`（`.kiro`）、`closeout-evidence.md`（`.kiro`）、`impl-7.3.md`（`.kiro`）、`tasks.md` 复跑口径一行（`.kiro`）与 `docs/todo/20261203-配置页迁移差异.md` 一个错字；无代码 / 测试 / 共享包 / 条款判定语义改动，未提交 git。

### 复审整改（评审 7.3 第 2 轮 REJECTED，仅证据文档自相矛盾）

| 发现 | 处置 | 落点 |
| --- | --- | --- |
| F1 `check:docs` 次数一处写一次、他处写两次/六次 | 就地统一为「收尾轮 13:45:18 + 两次整改复跑（13:51:10、13:54:02），**共三次**」，并保留「`check:all` / `smoke` 未重跑」 | `closeout-evidence.md:5`（导语）、§1 表第 3/5/6 行、§1「整改轮复跑（两轮）」条、§4 复跑表；本文件「变更摘要」第 2 条与本节复跑条 |
| F2 `tasks.md` 复跑口径未覆盖最终态 | 补两次（收尾 + 整改）日志（复审后随次数统一扩为三次，含 `docs3`，均 RC=0），指向 `closeout-evidence.md` 的唯一一次全量读数 | `tasks.md`「复跑口径」行（`## 验证证据` 节内） |
| F3 §2 日志枚举漏 `docs2` | 枚举改为通配 `task-7.3-check-docs{,2,3}.log`（结构性修法：不按文件名逐一点名，后续复跑不再让该行失效） | `closeout-evidence.md` §2 反证第 2 条 |
| F4 改动面少 1（`git status` 实为 10 项） | 9 → **10**，并写明 `task-back/review-7.3.md` 为评审记录、按实测计入、不另设排除口径 | `closeout-evidence.md` §3.5 |
| F5〔FYI〕`verify-full.md`「门禁原始日志」行未含 7.3 三份日志 | 按 FYI 保留未改：该表是任务 7.2 自身的证据索引，7.3 的日志已在 `closeout-evidence.md` §1 与 §2 索引 | 说明记于此 |

- 复审整改后复跑：`pnpm check:docs` → **RC=0**（`/tmp/task-7.3-check-docs3.log`，13:54:02）；`check:all` / `smoke` 仍未重跑。

### 复审整改（第 3 轮评审，仅证据文档硬读数与自述不符；无需再跑门禁）

| 项 | 处置 |
| --- | --- |
| `closeout-evidence.md:37` §2 日志枚举 | 改为通配 `task-7.3-check-docs{,2,3}.log`（结构性修法，此后同类复跑不必再改这行） |
| `closeout-evidence.md:107` 与本节 F3 行 | 自述与写法对齐：写「改为通配 `check-docs{,2,3}.log`」，不再声称「已补 `docs3`」而正文未补 |
| `closeout-evidence.md:82` 改动面 | 「6 改 + 4 新增」→「**7 改 + 3 新增**」（`git status --porcelain` 实测 7 `M` + 3 `??`） |
| `closeout-evidence.md:16` §1 行 | 该行的「§1 日志枚举」→「§2 日志枚举」（日志枚举实际在 §2） |

- 门禁：按 `review-7.3` §3 第 5 条与本文件 §1 新鲜度条，本轮改动全部落在 `.kiro/specs/**`（`check:docs` 扫描面外），**未再跑** `check:docs`，也未重跑 `check:all` / `smoke`；三次既有 `check:docs` 读数（13:45:18 / 13:51:10 / 13:54:02，均 RC=0）不变。
