RC=0 ｜ 失败清单：本 spec 文件面 = 无（0 项）；他 spec 中间态 = 无（0 项）

# 证据落盘与复核（任务 8.3）

- 复核对象：8.1 证据 `task-back/validate-full.md`、8.2 断言 `task-back/verify-completion.md`、逐任务评审 16 份（`review-1.1.md` … `review-8.2.md`）
- 判定结论：**同一份证据**成立。8.1 之后的全量门禁只产生过一份落盘证据（`/tmp/check-all-8.1.log`，mtime `12-31 21:43`，15 条 `ok`，尾行 `check:all 通过（15 项）`），8.2 与 `review-8.1` / `review-8.2` 均读该份，未各跑一次
- 复跑：`node scripts/check/r-docs/index.mjs` **RC=0**（`check:docs通过（扫描 12 项）`）；C1–C9 九条契约判据与需求 7.2/7.3 边界判据逐条复跑命中，与 `validate-full.md` 读数**逐项相符**
- 未重跑全量：12 个被改文档最晚 mtime `21:40`（`docs/todo/20261206-补漏清单.md`）早于证据 `21:43`；`git status --porcelain` 空；HEAD 由 `9484a57` 前进到 `e43e367` 只新增本 spec 的 `tasks.md` 与 `task-back/*.md`，文档面与代码面零改动

## 一、同一证据的归属链（谁跑、谁读）

| 证据 | 产生方与时刻 | 读者 | 是否重跑 |
| --- | --- | --- | --- |
| `/tmp/check-all-8.1.log` | 任务 8.1 跑一次，`21:43`（`RC=0`，`ok` 15 条，尾行 `check:all 通过（15 项）`） | 8.2（`verify-completion.md:21` 明示「不重复跑全量门禁」）、`review-8.1.md:14`（读该份，自跑仅 r-docs）、`review-8.2.md:11`（读该份） | 三者均**未重跑** |
| `validate-full.md`（末行 `exit code: 0`） | 任务 8.1 落盘 | 8.2 断言、`review-8.1`、`review-8.2` | 读同一份，无第二次落盘 |
| `/tmp/r-docs-8.1.log` → 本次 `/tmp/r-docs-8.3.log` | 8.1 / 8.3 各跑轻量文档门 | 三处读者 | 轻量门重复无害（秒级、非全量） |

归因说明（避免把任务级验收误记为「复核重跑」）：

- 全量门禁在 feature 生命周期内共 3 类可归因运行：任务 7.2 自跑一次（`/tmp/check-all-7.2.log`，`21:25`，任务验收口径，早于 8.1 证据）；8.1 主证据一次（`21:43`）；最近一次提交 `e43e367`（`21:51`，任务 8.2）的 pre-commit 钩子自动运行一次（`/tmp/auto-ae25c4e5-commit.log`：`check:all 通过（15 项）` 1 次、`ok` 15 条、`RC=0`），属钩子自动行为，非评审复核重跑。
- 逐任务评审 `review-1.1` … `review-7.2` 各自读取或自跑**本任务**验收命令（如 `/tmp/green-4.1.log` 为 4.1 的 `grep` 读数、`/tmp/check-all-7.2.log` 为 7.2 收口），属任务验收范围，不是对 8.1 证据的重复执行；8.1 之后无任何评审再跑全量。
- 结论：8.1、8.2 与 8.1 之后的两份评审读的是**同一份**落盘证据，满足任务 8.3 的「没有各跑一次」。

## 二、复跑命令与结果（本次实测）

| 判据 | 命令 | 期望 | 实测读数 | 判定 |
| --- | --- | --- | --- | --- |
| 文档门禁 | `node scripts/check/r-docs/index.mjs > /tmp/r-docs-8.3.log 2>&1; echo RC=$?` | `RC=0`、扫描 12 项 | `RC=0`；尾行 `check:docs通过（扫描 12 项）` | PASS |
| 改动面文件数（需求 7.2） | `git -c core.quotepath=false diff --name-only 6df4c53..HEAD \| grep -vc '^\.kiro/specs/20261231-docs-ledger-corrections/'` | 12 | **12** | PASS |
| 敏感面交集（需求 7.2） | 同上 `diff --name-only` 后 `grep -cE '^(docs/standards/\|scripts/\|packages/\|docs/projects/internal-contracts/)'` | 0 | **0** | PASS |
| 无新增/删除文件 | `git diff --name-status 6df4c53..HEAD` 非本 spec 项的状态分布 | 全为 `M` | **12 × M**（无 `A` / `D`） | PASS |
| 就地改写体量（需求 7.3） | `git diff --numstat 6df4c53..HEAD` 剔除本 spec 前缀后求和 | 增删近似对称 | `insert=54 delete=59` | PASS |
| 工作区洁净 | `git status --porcelain` | 空 | 空 | PASS |
| 全量门禁（读，不重跑） | `tail -n 2 /tmp/check-all-8.1.log`；`grep -c '^ok  '` | `check:all 通过（15 项）` | 尾行命中、`ok` **15** 条 | PASS |

## 三、逐契约计数（C1–C9 与需求 7.3 回归形态，本次复跑读数）

| 契约 | 判据 | 本次实测 | 与 `validate-full.md` |
| --- | --- | --- | --- |
| C1 | 六份文件 `Settings 页签、Components 之前` 计数之和 | **8**（1+2+1+2+1+1） | 一致 |
| C1 | 旧落位句 `描述与行列表之间\|简介与行列表之间` 六份合计（改前 → 改后） | 各 1/2/1/2/1/1 → **0/0/0/0/0/0** | 一致（改前存在 → 改后归零） |
| C2 | `order 0` / `该槽只有本包一个条目` / `order 12`（`prompt-hub.md`） | **1 / 0 / 2** | 一致 |
| C3 | `workspace.edit` / `workspace.rename`（`open-in-editor.md`） | **1 / 1** | 一致 |
| C4 | `dsh-mcp-manager/server`（figma / open-design） | **1 / 1** | 一致 |
| C4 | `mcpManager.register` / `plugins.bundle.settings` | **1/3** / **0/0** | 一致 |
| C5 | `主动取舍`（`figma-mcp.md`） | **1** | 一致 |
| C6 | `已被 20261211-config-page-basics 撤回`（20261126 / 20261205 / 20261206 / 汇总） | **9 / 3 / 4 / 2** | 一致 |
| C6 | `须另立 spec`（同四文件） | **9 / 3 / 4 / 1** | 一致 |
| C7 | `2026-12-08` / `绿档` / `未实测，待 S13`（`figma-mcp.md`） | **1 / 1 / 0** | 一致 |
| C8 | `width: 100%` / `max-width:100%`（`cost-panel.md`） | **1 / 0** | 一致 |
| C9 | `该锚点已失效`（20261126 / 20261205 / 20261206 / 汇总） | **9 / 1 / 1 / 1** | 一致 |
| C9 | `20261203/ui-design.md` 含 `20261211-config-page-basics/design.md` 的行数 | **3**（:17-19） | 一致 |
| 7.3 | 「不修的理由」六份 base→HEAD（cost/figma/git-worktree/open-design/open-in-editor/prompt-hub） | **17/7/7/3/1/0 全部不变** | 一致 |
| 7.3 | 「后果」同六份 base→HEAD | 仅 figma `18→19`、open-design `9→10`（+1 落在 U4 新增 Connectors 条目自身） | 一致 |

## 四、可观察完成

- **证据路径写回**：`tasks.md` 末尾新增 `## 验证证据` 小节，逐条列出 `task-back/validate-full.md`（全量门禁与覆盖矩阵，`RC=0`）、`task-back/verify-completion.md`（`FEATURE_GO` 完成断言）、`task-back/verify-8.3.md`（本文件），以及复跑命令 `node scripts/check/r-docs/index.mjs` 与 `pnpm check:all`（期望 `RC=0`）。
- **按该路径复跑得同一退出码**：`node scripts/check/r-docs/index.mjs` → `RC=0`（与 `validate-full.md`「A′ 文档门禁」`RC=0` / 12 项同读数）；`pnpm check:all` 以 `RC=0` / 15 项读自 `21:43` 落盘证据，未重复跑全量（代码与文档面自证据产生后无变更）。
- **8.3 勾选**：留待控制器在收口时翻勾，本任务不改 `tasks.md` 的勾选状态。

exit code: 0
