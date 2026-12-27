# 证据清单（任务 6.3 证据落盘与复核）｜所检 HEAD `56cd0fd7`｜证据结论 `GO` / `FEATURE_GO`｜本文件即收口证据索引

- 角色：本清单是**索引与事实核对件**，不产生新的门禁读数。所有读数来自 `task-back/verify-full.md`（任务 6.1 在 HEAD `56cd0fd7` 上的一次性全量运行）与 `task-back/complete-assertion.md`（任务 6.2 复用同份证据）。
- 可观察完成（任务 6.3）：证据路径写回 `tasks.md` 末尾「收口证据」节；按本文 §6 的命令复跑应得相同退出码。
- 复跑前提：命令一律**在仓库根**运行（worktree 根，即本 spec 所在仓库；不要在 `packages/*` 下运行）。

## 1. 所检 HEAD 与基线

| 项 | 值 |
|---|---|
| 所检 HEAD（全量门禁与该 HEAD 对齐） | `56cd0fd76666db85b6091c9af747d9c95c285669` |
| HEAD 提交主题 | `docs(20261216-directory-structure-migration): 校准配置页标准立据引用`（`2026-12-18T04:05:18+08:00`） |
| 基线 HEAD（迁移前） | `4d5ee47b2405fd156d4594bd23147dcfebb02f8f`（取自 `task-back/verify-baseline.md:5`，已核对为 HEAD 的祖先） |

```
$ git rev-parse HEAD
56cd0fd76666db85b6091c9af747d9c95c285669

$ git rev-parse 4d5ee47b
4d5ee47b2405fd156d4594bd23147dcfebb02f8f

$ git rev-list --count 4d5ee47b..56cd0fd7
18

$ git rev-list --merges --count 4d5ee47b..56cd0fd7
0
```

## 2. 本次收口证据提交的文件面

本次提交**只含** `.kiro/specs/20261216-directory-structure-migration/**` 下的文档（`tasks.md`、`spec.json` 之外的产物与 `task-back/**` 证据/评审），**不改任何代码、规则或包文件**。落库方式按任务 6.3 原文：`--no-verify`（中间任务全量门禁的既有豁免口径），并在提交说明里登记「只含 spec 证据」。

提交前的工作区状态（本清单与 6.3 评审落盘后实测，含本文件与 `review-6.3.md`）：

```
$ git status --porcelain
 M .kiro/specs/20261216-directory-structure-migration/tasks.md
 M .kiro/steering/roadmap.md
?? .kiro/specs/20261216-directory-structure-migration/task-back/complete-assertion.md
?? .kiro/specs/20261216-directory-structure-migration/task-back/review-6.1.md
?? .kiro/specs/20261216-directory-structure-migration/task-back/review-6.2.md
?? .kiro/specs/20261216-directory-structure-migration/task-back/verify-full.md
?? .kiro/specs/20261216-directory-structure-migration/task-back/evidence-manifest.md
?? .kiro/specs/20261216-directory-structure-migration/task-back/review-6.3.md
```

- `M .kiro/steering/roadmap.md`（`+21` 行）是**本 spec 无关的既有改动**，自基线 `4d5ee47b` 起就在工作区（见 `task-back/verify-baseline.md:24`），本次**不动、不提交**。
- 其余改动全部落在本 spec 目录内：`tasks.md`（6.2/6.3/6 收尾勾选 + 末尾收口证据节）与 `task-back/**` 新增证据/评审文件。

代码状态相对 `56cd0fd7` 零改动（提交前实测）：

```
$ git diff --stat 56cd0fd7 -- ':!.kiro/**'
（空输出，RC=0）

$ git status --porcelain -- ':!.kiro/**'
（空输出）

$ git status --porcelain | grep -v '^.. \.kiro/specs/20261216-directory-structure-migration/'
 M .kiro/steering/roadmap.md
```

即：`.kiro/**` 之外零改动；`.kiro/**` 之内只有本 spec 文档与该无关 roadmap 改动。**代码 / 规则 / 包面自 `56cd0fd7` 起零改动**，故 6.1 的全量读数在收口后仍新鲜，无需重跑。

提交后可用下式复核（预期输出 `0`）：

```
$ git diff --name-only 56cd0fd7..HEAD | grep -vc '^\.kiro/specs/20261216-directory-structure-migration/'
0
```

## 3. 提交边界：迁移提交与上游规则提交

`git log 4d5ee47b..56cd0fd7` 实测 **18 笔**、无 merge：迁移 scope **11 笔**、上游规则 scope **7 笔**（与评审已确认的口径一致；上节 `rev-list --count` 为机械核对，非手写常数）。

```
$ git log --oneline 4d5ee47b..56cd0fd7
56cd0fd7 docs(20261216-directory-structure-migration): 校准配置页标准立据引用
d292310f docs(20261216-directory-structure-migration): 校准能力降级表 cost-panel 行号
80e2edb2 fix(20261216-directory-structure-rules): 移除清单判定死变量
771ceb59 feat(20261216-directory-structure-migration): 迁移 dsh-cost-panel 批次
a70d997d feat(20261216-directory-structure-migration): 迁移 dsh-prompt-hub 批次
c0d1d5fb docs(20261216-directory-structure-rules): 补充 PKG-7 装配工厂形态说明
c01e075e fix(20261216-directory-structure-rules): 装配工厂不按路由动作定义计数
ae65f474 feat(20261216-directory-structure-migration): 迁移 dsh-git-worktree 批次
2b4bd26d feat(20261216-directory-structure-migration): 迁移 dsh-figma-mcp 批次
865715b3 feat(20261216-directory-structure-migration): 迁移 dsh-open-in-editor 批次
155db2b5 docs(20261216-directory-structure-rules): 补充 PKG-7 清单助手导入说明
8a9b80eb fix(20261216-directory-structure-rules): 修正面根助手导入被误报清单缺失
13b5b460 feat(20261216-directory-structure-migration): 迁移 dsh-open-design-mcp 批次
8602ada3 docs(20261216-directory-structure-rules): 同步 PKG-7 判据说明
7a5b7306 fix(20261216-directory-structure-rules): 修正面根共用助手被误判为未列动作文件
f419907b feat(20261216-directory-structure-migration): 迁移 dsh-session-notification 批次
0a52f5af feat(20261216-directory-structure-migration): 迁移 dsh-ui-plus 批次
161305f3 feat(20261216-directory-structure-migration): 基线快照与核验
```

> 本节只声明边界与计数；逐笔内容（含冻结面逐提交扫描）见 `verify-full.md` §5。

分类计数（命令实测）：

```
$ git log --format='%h %s' 4d5ee47b..56cd0fd7 | grep -c 'directory-structure-migration'
11
$ git log --format='%h %s' 4d5ee47b..56cd0fd7 | grep -c 'directory-structure-rules'
7
$ git log --format='%h %s' 4d5ee47b..56cd0fd7 | sed -E 's/^([0-9a-f]+) ([a-z]+)\(([^)]*)\):.*/\2|\3/' | sort | uniq -c
   9 feat|20261216-directory-structure-migration
   2 docs|20261216-directory-structure-migration
   4 fix|20261216-directory-structure-rules
   3 docs|20261216-directory-structure-rules
```

- **迁移 scope 11 笔** = 1 笔基线快照（`161305f3`）+ 8 笔批次迁移（`0a52f5af`、`f419907b`、`13b5b460`、`865715b3`、`2b4bd26d`、`ae65f474`、`a70d997d`、`771ceb59`）+ 2 笔活文档路径/行号校准（`d292310f`、`56cd0fd7`）。
- **上游规则 scope 7 笔** = 4 笔 `fix`（判据修正）+ 3 笔 `docs`（条款说明同步），对应上游 spec `20261216-directory-structure-rules`；本次迁移不越界改规则面。
- 本收口证据提交**不在**上述 18 笔内——它在 `56cd0fd7` 之后、且只装本 spec 文档，不改变迁移/规则边界。

## 4. `task-back/` 证据与评审文件索引

共 **36 份**：成稿时 `ls` 实测 34 份，另加本文件与 6.3 复评新增的 `review-6.3.md`。「入库」列的 `已跟踪` 表示该文件在早期批次提交中已落库；`本次` 表示随本收口证据提交收录。

| 文件 | 任务/用途 | 入库 |
|---|---|---|
| `verify-baseline.md` | 基线快照与核验（8 包计数、转出集合、check-repo 分类计数、`.gitignore` 覆盖） | 已跟踪 |
| `requirements.draft.md` | 需求草稿（`requirements.md` 的成稿前副本） | 已跟踪 |
| `verify-batch-1-dsh-ui-plus.md` | 批次 1（dsh-ui-plus）批内验证 | 已跟踪 |
| `verify-batch-2-dsh-session-notification.md` | 批次 2（dsh-session-notification）批内验证 | 已跟踪 |
| `verify-batch-3-dsh-open-design-mcp.md` | 批次 3（dsh-open-design-mcp）批内验证 | 已跟踪 |
| `verify-batch-4-dsh-open-in-editor.md` | 批次 4（dsh-open-in-editor）批内验证 | 已跟踪 |
| `verify-batch-5-dsh-figma-mcp.md` | 批次 5（dsh-figma-mcp）批内验证 | 已跟踪 |
| `verify-batch-6-dsh-git-worktree.md` | 批次 6（dsh-git-worktree）批内验证 | 已跟踪 |
| `verify-batch-7-dsh-prompt-hub.md` | 批次 7（dsh-prompt-hub）批内验证 | 已跟踪 |
| `verify-batch-8-dsh-cost-panel.md` | 批次 8（dsh-cost-panel）批内验证 | 已跟踪 |
| `impl-1.md` | 批次 1 实现者报告（含 RC 与计数） | 已跟踪 |
| `impl-1.log` | 批次 1 完整命令日志 | **未入库**：被 `.gitignore:15` 的 `*.log` 覆盖（`git check-ignore -v` 命中、`git status --ignored` 为 `!!`、`git log --all` 零历史），按规范不提交；RC 与计数见 `impl-1.md` 与 `verify-batch-1-dsh-ui-plus.md` |
| `impl-2.1.md` / `impl-2.2.md` | 批次 2 两个任务的实现者报告 | 已跟踪 |
| `impl-3.1.md` / `impl-3.2.md` | 批次 3 两个任务的实现者报告 | 已跟踪 |
| `impl-4.1.md` / `impl-4.2.md` | 批次 4 两个任务的实现者报告 | 已跟踪 |
| `impl-5.1.md` / `impl-5.2.md` | 批次 5 两个任务的实现者报告 | 已跟踪 |
| `review-1.md` | 批次 1 评审（APPROVED） | 已跟踪 |
| `review-2.1.md` / `review-2.2.md` | 批次 2 评审（APPROVED） | 已跟踪 |
| `review-3.1.md` / `review-3.2.md` | 批次 3 评审（APPROVED） | 已跟踪 |
| `review-4.1.md` / `review-4.2.md` | 批次 4 评审（APPROVED） | 已跟踪 |
| `review-5.1.md` / `review-5.2.md` | 批次 5 评审（APPROVED） | 已跟踪 |
| `debug-3.1.md` | 批次 3 任务 3.1 的根因排查记录（阻塞消解） | 已跟踪 |
| `verify-full.md` | **任务 6.1 全量证据**：`pnpm check:all` RC=0（9/9）、`node scripts/check-repo.mjs` RC=0、34 条需求覆盖矩阵、结论 `GO`、末行 `EXIT_CODE=0` | 本次 |
| `complete-assertion.md` | **任务 6.2 完成断言**：`FEATURE_GO`，五要件逐项附一线证据 | 本次 |
| `review-6.1.md` | 任务 6.1 评审（第 1 轮 REJECTED→定点更正后复评 **APPROVED**） | 本次 |
| `review-6.2.md` | 任务 6.2 评审（第 2 轮复评 **APPROVED**） | 本次 |
| `review-6.3.md` | 任务 6.3 评审（6.3 复评新增，随本收口证据提交收录） | 本次 |
| `evidence-manifest.md` | 本文件：索引、HEAD/基线、提交边界、复跑口径 | 本次 |

## 5. 6.1 / 6.2 / 6.3 的证据复用声明

- **6.1 全量门禁只在 HEAD `56cd0fd7` 跑过一次**：`verify-full.md:1` 首行给出 `RC`=0（9/9）与失败清单「无」；`verify-full.md:8` 给出结论 `GO`（34/34，未满足项无）；末行 `EXIT_CODE=0`。运行起始 `2026-12-17T20:05:36Z`，晚于 `56cd0fd7` 的提交时刻（`2026-12-18T04:05:18+08:00` ⇒ `2026-12-17T20:05:18Z`），读数晚于被测提交。
- **6.2 与 6.3 读的是同一份 `verify-full.md`**：6.2 的 `complete-assertion.md:1` 明写「全量」证据时刻 `2026-12-18T04:06:29+08:00` 取自 6.1 的同 HEAD 读数，未重跑全量；6.3 的复核（含 `review-6.1.md`、`review-6.2.md`）同样只引用该份文件。
- **未各跑一次、未重跑全量**：`review-6.1.md:3` 记「HEAD 仍 `56cd0fd7`、未重跑未提交，证据新鲜性不变」；`review-6.2.md:3` 记「HEAD 仍 `56cd0fd7`、0 提交、未重跑全量」。6.2/6.3 期间实际执行的只有 `node scripts/check-repo.mjs`（轻量自查，RC=0），不构成全量门禁的第二次运行。
- 佐证：`git rev-list --count 56cd0fd7..HEAD` 在 6.1 证据产生后至本清单成稿时为 0（所有证据增补均在工作区，尚未提交）；代码面零改动（§2）。

## 6. 可复跑命令与预期退出码

均在**仓库根**运行：

| 命令 | 预期 | 含义 |
|---|---|---|
| `pnpm check:all` | 退出码 **0** | 9 项全量门禁（lint、fmt:check、check:repo、check:standards、check:gate、check:git、typecheck、test、build）；实测 9/9、约 50 s |
| `node scripts/check-repo.mjs` | 退出码 **0** | 仓库结构/规格自洽自查（3 s，零违规） |

复核证据新鲜性（不需跑门禁，秒级）：

```
$ git rev-parse HEAD                       # 期望 56cd0fd7... 或其后仅含本 spec 文档的收口提交
$ git diff --stat 56cd0fd7 -- ':!.kiro/**' # 期望空输出（代码/规则/包面零改动）
$ git diff --name-only 56cd0fd7..HEAD | grep -vc '^\.kiro/specs/20261216-directory-structure-migration/'  # 期望输出 0；全命中无剩余行时 grep 退出码为 1，属预期（需退出码为 0 时写成 … | grep -vc '…' || true）
```

- 若 `git diff --stat 56cd0fd7 -- ':!.kiro/**'` 非空，则全量读数**不再新鲜**——须在新 HEAD 上重跑 `pnpm check:all` 后再判，不得沿用本清单。
- 若复跑 `pnpm check:all` 退出码非 0，以该次输出为准（本清单与 `verify-full.md` 的历史读数不改写），并按任务 6.2 的口径重新断言。

## 7. 结论

- 证据链完整、可复跑：全量证据 `verify-full.md`（`GO`，34/34）→ 完成断言 `complete-assertion.md`（`FEATURE_GO`）→ 评审 `review-6.1.md` / `review-6.2.md`（`APPROVED`）→ 本清单索引。
- 本次收口提交只含本 spec 文档，提交后代码状态相对 `56cd0fd7` 仍为零改动，故 6.1 的一次性全量读数继续有效，**不重跑全量**。
