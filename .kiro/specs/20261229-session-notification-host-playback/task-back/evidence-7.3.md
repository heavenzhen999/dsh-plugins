RC=0 失败清单=无

STATUS: DONE
TASK: 7.3
EVIDENCE: task-back/validate-full.md、task-back/feat-go.md、task-back/smoke-7.2.log、task-back/review-*.md（本文件是复核回执，未产生新的门禁运行）

## 1 复核前提

- 复核基线 `HEAD = a760217`；最后一次改动代码的提交 = `e466ddb`（2026-12-30 02:53:18 +0800）。
- `git diff --stat e466ddb..HEAD` = 4 个文件（`task-back/feat-go.md`、`task-back/review-7.1.md`、`task-back/validate-full.md`、`tasks.md`），源码 / 测试 / 脚本 / 锁文件零改动。
- 本次按要求**未执行** `pnpm check:all`；下列 `RC` 全部取自落盘原件，不新增运行。

## 2 逐项复核表

| # | 复核项 | 判据与取法 | 结果 |
| --- | --- | --- | --- |
| 1 | 证据首行含 `RC` 与失败清单 | `validate-full.md:1` = `RC=0 失败清单=无` | 通过 |
| 2 | 末行为退出码 | `validate-full.md:148` = `RC=0` | 通过 |
| 3 | 报告与日志原件一致 | `validate-full.log:916` = `check:all 通过（15 项）`；`grep -c FAIL` = 1，落在 log:113 的否定用例标题 | 通过 |
| 4 | 全量门禁逐项 | 15 个 gate 逐项 `ok`（`validate-full.md:11`） | 通过 |
| 5 | 套件计数 | 9 包 / 295 文件 / 5858 用例，本包 24 文件 / 452 用例（`validate-full.log:711-712`） | 通过 |
| 6 | 运行时冒烟 | `smoke-7.2.log:8` = `验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无`；`smoke-7.2-canonical.log` 末行 `[ELIFECYCLE] Command failed with exit code 1` | 通过（附注 A1） |
| 7 | 完成断言结论 | `feat-go.md:2` `STATUS: MANUAL_VERIFY_REQUIRED`；§4 列五项人工交互面，§5 声明不得以测试通过替代 | 通过（不得升级为 `GO`） |
| 8 | 需求覆盖计数 | `validate-full.md` §2 表格 45 行 = `requirements.md` 的 45 条验收 ID（无缺无多） | 通过 |
| 9 | 评审回执计数 | `task-back/review-*.md` 共 22 份，`STATUS` 全部 `APPROVED` | 通过 |
| 10 | 落盘回写 | `tasks.md` 末尾已追加 `## 验证证据`（1 个标题 + 6 条要点）；任务清单复选框与任务正文未改 | 通过 |

## 3 证据引用一致性

| 报告 | 引用的证据 | 是否自行跑全量 |
| --- | --- | --- |
| `task-back/validate-full.md`（V1） | 自跑一次，`validate-full.log` 为原件 | 是（V1 唯一一次运行） |
| `task-back/feat-go.md`（V2） | `validate-full.md:11-13` 及 §2–§4、`validate-full.log:900-914`、`commit-7.1.log:907`、`smoke-7.2.log`、`smoke-7.2-canonical.log` | 否（§1 明写「未重跑第二遍」） |
| `task-back/review-7.1.md` | 同 `validate-full.log`；`review-7.1.log` 首行记「未重跑 `pnpm check:all`」 | 否 |
| `task-back/review-1.1.md` … `review-6.4.md`（21 份） | 各自 `impl-<任务号>.log` / `review-<任务号>.log`，**无一引用 `validate-full.*`**（该文件 03:00 才产生，21 份回执均早于它） | 见 A2（6.4 一例自跑） |

结论：V1 → V2 → 逐任务评审的引用链指向同一份 `validate-full.log`；V2 与 `review-7.1` 都只读不跑，未出现「各跑一次」。

## 4 附注（如实记录，均不改变上述结论）

- **A1（证据形态）**：`smoke-7.2.log` 的 `RC=0` 由冒烟脚本自身打印的判据行承载，没有独立的 `echo RC=$?`；判别力来自 6/6 步骤与第 5 步「零未激活条目」（`smoke.mjs:40` 的降级正则）。`smoke-7.2-canonical.log` 的标准命令 `RC=1` 成因在 `scripts/base/install/shared.mjs:32` 的 `REPO_ROOT` 少一级，master 同源同写法，非本特性引入。
- **A2（全量门禁重跑账）**：命令层面本生命周期落盘 8 次 `pnpm check:all`，与「一个 feature 生命周期只跑一次全量」的规则不符。`commit-1.1.log` 是任务 1.1 提交钩子的**红**运行（末行 `check:all 失败（2/15 项）`，中间任务必红窗口；该日志无提交行，说明钩子拦截后提交未落）。4 次是钩子绿运行：`commit-6.4.log` → `ac2fb24`、`commit-7.1-fix.log` → `e466ddb`、`commit-7.1.log` → `b74551b`、`commit-7.2.log` → `a760217`。2 次是任务 6.4 的实现与评审各自自跑（`impl-6.4-check-all.log` 02:29、`review-6.4.log` 02:34，均早于 03:00 落盘的 V1）。1 次是 V1 本体（`validate-full.log` 02:57）。7 次绿运行结论一致（`check:all 通过（15 项）`）。**验证三环节未各跑**成立，**全量命令只跑一次**不成立；重复部分不改变任何结论（绿运行全部 15/15、`RC=0`）。
- **A3（落盘链缺口，本次补齐）**：`feat-go.md` 此前未被任何报告或 `tasks.md` 以路径引用（`tasks.md:171` 只要求「断言结论落盘」），路径直到本次才写回 `tasks.md` 的 `## 验证证据`。
- **A4（跨任务回写）**：`impl-3.2.md` / `review-3.2.md` 由 `e466ddb` 回写并引用 `validate-full.md` 的 F1 阻断项，属 7.1 整改回填，与 `review-7.1.md` FY2 记录一致，未见矛盾。

## 5 结论

- **证据落盘完成**：V1、V2、冒烟、22 份评审均可按 `task-back/` 路径复取，路径与关键 `RC` 已写回 `tasks.md` 末尾。
- **特性断言仍为 `MANUAL_VERIFY_REQUIRED`**：缺 `feat-go.md` §4 的五条人工可观测交互面；本次复核不提升该结论，也不以「15/15 + 冒烟 `RC=0`」替代。
- **复跑命令**：`pnpm check:all` → `RC=0`（15/15，与 `validate-full.log:916` 一致）。

RC=0
