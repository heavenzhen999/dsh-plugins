RC=0；失败清单：无

# 任务 1 基线：依赖安装、门禁与现状重扫

实现时点：2027-01-01（worktree 分支 `worktree/auto-a86b2ea3`）。本文件记录改动任何受版本控制文件之前的读数；后续审计与验证以本文件为起点，并注明实现时点重扫结果。原始日志由父控制器留存于临时目录（不入库），此处只记摘要与仓内路径。

## 开工状态与依赖安装

| 项 | 读数 |
| --- | --- |
| 初始 HEAD | `13a125b9637dc132cb0c25db322af385b73144a9`（`docs(specs): 提交规则 03 复核字段与规格证据规格与任务计划`） |
| 分支 | `worktree/auto-a86b2ea3` |
| 开工时 `git status --porcelain` | 空（无未提交、无未跟踪文件） |
| 依赖安装 | `pnpm install --frozen-lockfile` RC=0；日志末尾 `Done in 2.8s using pnpm v12.18.0`，无 error/failed 行 |

## 改动前基线门禁

- 命令：`pnpm check:all`（改动任何受版本控制文件之前运行一次）
- 退出码：RC=0；结果 `check:all 通过（15 项）`
- 失败清单：无（空）
- 15 项：lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build

## 实现时点重扫（只读）

重扫口径：

- 规格：列举 `.kiro/specs/*/` 下含 `spec.json` 的目录，解析 `spec.json` 与 `tasks.md`；审计对象排除本规格 `20270101-rule-review-spec-evidence` 自身。
- 可执行任务：顶层项同时识别 `N.` 与存量写法 `N `（`20261116-session-notification-frame-scope` 的 5 个顶层项即后者，该份已纳入：可执行 9/9、未勾容器 3），有同号 `N.M` 子项即容器标题、不计数；无子任务的顶层项与全部叶子 `N.M` 是可执行任务；`[x]` / `[X]` 计入完成。容器标题未勾单列，不计为未完成。
- 人工判定条款：调用 `scripts/base/ast/standards.mjs` 的 `readStandardStructure()` 扫描 `docs/standards/`（`01`–`10`，不含 `README.md`），取 `type === '人工'` 的条款，按 `negativeStatus` 统计 `已复核` / `未复核` / `缺失`。

### 规格与任务

| 读数 | 值 |
| --- | --- |
| `.kiro/specs/` 下含 `spec.json` 的目录 | 71（含本规格自身） |
| 审计对象（排除本规格自身） | 70 |
| `phase=implementation-complete` | 58 |
| `phase=tasks-generated` | 12 |
| 可执行任务完成 / 总数 | 1286 / 1287 |
| 未勾可执行任务 | 1：`20261211-config-page-basics-rules` 的 `tasks.md:60` 顶层任务 8「门禁、文本回归与提交」 |
| 未勾容器标题 | 92（不计数） |
| 本规格自身 `phase` | `tasks-generated`（不计入上述 58 / 12） |

### validation 摘要

| 读数 | 值 |
| --- | --- |
| 有 `validation` | 29（其中 28 份含规范三字段 `final_verdict` / `final_closed_at` / `final_closeout`） |
| 无 `validation` | 41 |
| 旧键记录 | 1：`20261111-figma-tools-context-slim` 仅 `result` / `evidence` / `assert` / `audit`（`result: GO`） |
| 额外键 | `20261110-qoder-builtin` 在规范三字段之外另含 7 个额外键：`full_suite_evidence` / `validation_report` / `assertion_report` / `requirements_covered` / `verdict` / `pending_manual_checks` / `previous_verdict` |

29 + 41 = 70（审计对象）；若计入本规格自身，则无 `validation` 为 42。

### 人工判定条款

| 读数 | 值 |
| --- | --- |
| 人工判定条款总数 | 38 |
| `**负例复验**`：已复核 | 4 |
| `**负例复验**`：未复核 | 33 |
| `**负例复验**`：缺失字段 | 1 |

按 `docs/standards/` 文件分布：

- `05-测试与能力降级.md`：2 条（已复核 2）
- `07-客户端运行时与界面.md`：1 条（缺 `**负例复验**` 字段 1：`R-CLIENT-DEPENDENCY-FAILOPEN`）
- `08-配置页.md`：28 条（已复核 2、未复核 26）
- `09-设计稿.md`：7 条（未复核 7）

未复核缺口口径：按任务 2 的基线口径为 34 条 = 33 条已标 `未复核——` + 1 条缺字段待补 `未复核——`。4 条已复核记录中有 2 条使用旧格式 `已复核（日期）。`（位于 `docs/standards/08-配置页.md`），属任务 2 归一范围，本任务不改条款。

### 与 2027-01-01 计划基线的对照

- 计划基线（`design.md` C6，`worktree/auto-b1203fc3@2bdd946`）：70 份审计对象、`implementation-complete` 58 / `tasks-generated` 12、1 个未勾可执行任务（`20261211-config-page-basics-rules` 第 8 项）；本次实现时重扫一致。
- `validation`：`design.md` C6 基线表述为 28 份有 / 42 份无；本次在实现时树与 `2bdd946` 上分别实测均为 29 份有 / 41 份无（29 = 28 份规范三字段 + 1 份旧键记录；若计入本规格自身，无 `validation` 为 42）。两份树的对象集合一致，无新增或删除规格。后续审计以实现时重扫的 29 / 41 为准，并在台账注明该差异。
- 人工判定条款：38 条（已复核 4、未复核 33、缺字段 1），与 `research.md` 的 4 / 33 / 1 及任务 2「38 条：4 条已复核、34 条已知未复核」口径一致（34 = 33 + 1 缺字段）。

### 整改复核（只读重扫）

- 按修正口径（顶层识别 `N.` 与 `N `，有同号 `N.M` 子项判容器）重跑只读 Node 脚本，RC=0。
- 规格 71 / 审计对象 70；`implementation-complete` 58 / `tasks-generated` 12。
- 可执行任务 1286 / 1287；未勾可执行任务 1（仍为 `20261211-config-page-basics-rules` 的 `tasks.md:60` 顶层任务 8）；未勾容器 92。
- `20261116-session-notification-frame-scope`：可执行 9/9（顶层任务 1、4 与 7 个 `N.M` 叶子），未勾容器 3（顶层任务 2、3、5）。
- validation 29 / 41（28 份含规范三字段；`20261110-qoder-builtin` 另含 7 个额外键；旧键 1 份）。
- 人工判定条款 38：已复核 4 / 未复核 33 / 缺失 1。

重扫由一次性只读 Node 脚本完成，脚本与临时输出不写入仓库，未修改任何受版本控制文件。

退出码：0
