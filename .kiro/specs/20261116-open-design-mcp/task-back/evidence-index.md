# 证据索引与复核（任务 5.3）

- feature：`20261116-open-design-mcp`
- 复核日：2026-11-18
- 定位：本文件是 `task-back/validate-full.md` 的**复核附页**，不重述其结论；只回答「证据在哪、怎么复跑、V1/V2/逐任务评审是否共用同一份」。
- 边界：未改代码 / 测试 / 设计稿、未提交、未重跑 `pnpm check:all`、未改 `tasks.md` 任务行。

## 一、证据路径（写回 `spec.json` 的那一条）

`spec.json` 新增 `verification_evidence` = `task-back/validate-full.md`（相对 spec 目录）。

| 层 | 路径 | 是否入库 | 关键位 |
|---|---|---|---|
| 报告（写回值） | `task-back/validate-full.md`（167 行） | 是（`3b66231` 引入） | `:1`（RC）、`:167`（退出码）、`:16`（日志指针） |
| 原始输出 | `task-back/logs/validate-full.log`（772 行，sha256 `6c56fa03…f6b96`，mtime 2026-11-18 19:00:17） | **否**（`.git/info/exclude:11` 的 `logs/` 规则排除） | 九项判定行 `:762–770`、末行 `:772` = `check:all 通过（9 项）` |
| 本索引 | `task-back/evidence-index.md` | 是（随 5.3 提交） | 复跑命令与共用证据核对 |

**为什么写回报告而不是日志**：① 票面要求「首行给 `RC` 与失败清单、末行为退出码」，只有报告同时满足（`:1` / `:167`）；日志内无字面 `RC=` 行（`rg -c 'RC=' <log>` 零命中、exit 1），RC 由「9 行 ok + 末行通过（9 项）」闭合，此属 `completion-assertion.md:35` 已记录的已知事实，不新增 RC 行。② 报告被 git 跟踪，日志被 `logs/` 规则排除——把 clone 后不存在的路径写成权威记录会失真。③ 日志路径由报告 `:16` 指向，链路完整。

日志归属：提交 `f4cc1fe`（2026-11-18 18:59:45）的 pre-commit `pnpm check:all`；日志 mtime `19:00:17` 紧随该提交时刻。

## 二、可复跑性（登记命令，不执行）

```bash
cd ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968
pnpm check:all > /tmp/validate-full.rerun.log 2>&1; echo RC=$?; tail -n 12 /tmp/validate-full.rerun.log
```

- `check:all` 定义（仓根 `package.json`）：`node scripts/check-all.mjs`。
- **预期退出码 `RC=0`**，日志末段为 `:762–770` 九行 `ok` + 末行 `check:all 通过（9 项）`；任一项非 ok 时脚本以非零退出。
- 复跑即执行该命令（工作目录必须是仓根，否则 `scripts/check-all.mjs` 找不到）。
- 路径可读性实测：`test -r` 对报告与日志两条均通过。

**此刻不重跑的理由**：`git log --oneline f4cc1fe..HEAD` = `3b66231`、`79c8adf`；`git diff --name-only f4cc1fe..HEAD` 的 9 个文件全为 `.md`（唯一 `packages/` 面是 `packages/dsh-open-design-mcp/README.md`），`src/` / `tests/` / `scripts/` / `.ts|.tsx|.mjs|.json|.yml|.css` 零命中。`git status --porcelain -uall` 的输出**全部落在 `.kiro/specs/20261116-open-design-mcp/` 内**（本票 md 与 `spec.json` 字段），`packages/` / `src/` / `tests/` / `scripts/` 与配置文件零命中——**代码与测试面零改动**（该输出随提交与评审推进而变，故只给判据、不写项数）。证据之后重跑只会复现同一结论，且本仓口径为「一个 feature 生命周期只跑一次全量」。

## 三、V1 / V2 / 逐任务评审共用同一份证据的核对

检索范围（口径与时点，缺一不可复现）：`.kiro` 是隐藏目录——从仓根裸跑 `rg` 会整体跳过、命中 0，故一律带 `--hidden`、以 `task-back` 为相对路径（在 spec 目录下照抄即得同数）；本轮评审的 `review-5.3.md` 正文随评审轮次改写（是否含 `.log` 字面不稳定），故用 `-g '!review-5.3.md'` 把它排除在计数口径之外：

- `rg --hidden -l 'validate-full\.log' task-back -g '!review-5.3.md'` → **6 处**：`validate-full.md`、`completion-assertion.md`、`impl-5.1.md`、`impl-5.2.md`、`evidence-index.md`、`impl-5.3.md`。
- `rg --hidden -l 'validate-full' task-back -g '!review-5.3.md'` → **8 处**：上列 6 处之外另有 `review-5.1.md`、`review-5.2.md`。

拆口径对账：`8 = 下表 6 行 + 本票 2 个 md`（`evidence-index.md`、`impl-5.3.md`）；`6 = 下表含 `.log` 字面的 4 行（`validate-full.md`、`completion-assertion.md`、`impl-5.1.md`、`impl-5.2.md`）+ 同样这 2 个 md`——表内 `review-5.1.md` / `review-5.2.md` 两行只写 `validate-full`、不带 `.log`，故不进 6。含 `review-5.3.md` 的裸计数随评审轮次变化，不作口径。

时点与差值：HEAD 为 **4 / 6**（`git grep -l 'validate-full\.log' HEAD -- <spec 目录>` = 4；只算 `task-back/` 的纯 `validate-full` 为 6，含 `tasks.md` 为 7）；当前工作区与 HEAD 的差值只来自本票落盘的 2 个 md，不含任何一次新的运行。逐处记录：

| 引用处 | 谁读 | 读的是哪份 | 有无另起一份 |
|---|---|---|---|
| `task-back/validate-full.md:16`（日志 772 行指针）、`:24`（引日志 `:289–292`） | 5.1 报告本体（V1 全量校验） | `task-back/logs/validate-full.log`（772 行） | 无 |
| `task-back/impl-5.1.md:18`、`:24` | 5.1 实现回执 | 同一份；明写「未重跑 `pnpm check:all`」，另补跑 `fmt:check` / `check:repo` / `check:standards` / 本包 `test` | 无全量；补跑属最小面，日志在 `logs/impl-5.1-*.log` |
| `task-back/completion-assertion.md:21`、`:33–36` | 5.2 完成断言（V2） | 同一份（自述「772 行」与实测一致） | 无 |
| `task-back/impl-5.2.md:11`、`:18` | 5.2 实现回执 | 同一份 | 无 |
| `task-back/review-5.1.md:10`、`:14`、`:50` | 5.1 逐任务评审 | 同一份：`:10` 只判 `validate-full.md:21`、`:50` 比对「仍 167 行 / 末行仍 `退出码：0`」、`:14` 明写「未重跑 `check:all`，其 9/9 只背书 `f4cc1fe`」 | 无 |
| `task-back/review-5.2.md:38` | 5.2 逐任务评审 | 同一份（要求「与上一轮逐字相同」，未动） | 无 |

唯一性旁证：`rg -l 'check:all 通过' task-back/logs/*.log` 与 `rg -l '^ok   lint' task-back/logs/*.log` 均**只命中** `validate-full.log` —— 整条 feature 链只有一次全量门禁运行、一份落盘日志。

结论：V1（5.1 报告）、V2（5.2 断言）与两次逐任务评审（`review-5.1.md` / `review-5.2.md`）读的是同一份 `task-back/logs/validate-full.log`，均以 `task-back/validate-full.md` 为索引；无第二次全量运行。5.1 期因 md 变更补跑的四项是最小面补充，不构成独立证据链。

## 四、未决项（不属本票，留待裁决）

要件 2（3.1 运行期冒烟装不进宿主）与要件 5（设计对齐 7 条）仍为 `MANUAL_VERIFY_REQUIRED`，详见 `task-back/completion-assertion.md`；`spec.json` 的 `phase` / `approvals` 未动。
