---
STATUS: READY_FOR_REVIEW
TASK: 4.3 证据落盘与复核
RC: 0（`pnpm check:all`；引用 3.4 同一份落盘证据，本票未执行任何全量命令）
EVIDENCE: task-back/validate-full.log（1145 行，sha256 `cbcce577…`；首行 `RC=0 失败清单=无`、正文 1139 行逐字复制 `impl-3.4.log`、末行 `0`）；task-back/impl-3.4.log（1139 行，sha256 `a0662117…`）；logs/ 九条（末行均 `# exit: 0`）；task-back/validate-full.md；task-back/complete-assertion.md
---

## 变更摘要

1. 落盘规范证据 `task-back/validate-full.log`（1145 行）：首行 `RC=0 失败清单=无`；第 2–5 行为 `# command: pnpm check:all`、`# started:`、来源说明与计数；第 6–1144 行为 `impl-3.4.log` 全文逐字复制（`diff` 零差异）；末行 `0`。
2. 未重跑 `pnpm check:all` 或任何全量测试；证据即 3.4 的同一次运行（`impl-3.4.log` mtime 21:32:20）。
3. 最小指针修订 2 处（各 +1 行）：`validate-full.md` §1 与 `complete-assertion.md` §2 的表格各加一行指向规范路径；`GO` / `VERIFIED` 结论与其余内容未改。
4. 同源复核成立：V1 / V2 与 `review-3.4` / `review-4.1` / `review-4.2` 均引同一份证据并明文注明未重跑；逐任务评审的任务级证据为各自 `impl-<task>.log`，属任务级证据层，与全量证据不冲突（11 份 `STATUS: APPROVED`）。
5. 复跑可复现：证据后无产品代码 / 测试改动（`find -newer impl-3.4.log` 零命中；`52ea507a..HEAD` 全为 `.kiro/**`），按 `pnpm check:all` 可复现退出码 `0`。
6. 未改 `tasks.md`、未创建提交；`validate-full.log` 属 `*.log`（根 `.gitignore:15`）本地执行材料，路径与 RC 由入库的 `validate-full.md` / `complete-assertion.md` / 本回执与 `tasks.md` 追加片段承接。

## 证据明细

### 1 规范证据文件形态与逐字校验

| 校验项 | 命令 | 实测 |
| --- | --- | --- |
| 总行数 | `wc -l validate-full.log` | `1145` = 1（首行 `RC` + 失败清单）+ 4（第 2–5 行头注）+ 1139（正文）+ 1（末行退出码） |
| 正文逐字无丢失 | `sed -n '6,1144p' validate-full.log \| diff - impl-3.4.log` | 无输出（零差异），退出码 `0`；另以 Python 按字节切片比对 `middle == source` 为 `True` |
| 来源指纹 | `shasum -a 256` | 源 `impl-3.4.log` = `a0662117d0565fc6022d4b6875a2cae9ebdbd5e67fc7d1f019746bc525d531d9`（1139 行）；本文件 = `cbcce57716e995490d03b8443d720e6c3cbb8516170a0d85728c7707ec569bdb` |
| 首行 | `sed -n 1p` | `RC=0 失败清单=无` |
| 末行 | `tail -n 1` | `0`（退出码；其上一行即源文件末行「check:all 通过（9 项）」） |
| 头注诚实性 | — | 源 `impl-3.4.log` 无 `# started:` 行，故该值取源文件 mtime 并就地括注「源文件无 started 行，此值取 impl-3.4.log mtime」，不伪造命令输出、不改写任何一行原文 |

头注另含 `# source:`（同一份证据被 V1 / V2 / 逐任务评审共用、未重跑）与 `# counts:`（段数 9、判定 9/9 `ok`、正文 1139 行），供阅读方在不解压正文的前提下核对规模。

### 2 逐段计数（源 `impl-3.4.log`，段头 `=== <step> ===`）

| 段 | 源行区间 | 判定 |
| --- | --- | --- |
| 命令头 `$ node scripts/check-all.mjs` | 1–2 | — |
| `lint` | 3–4 | `ok`（第 1129 行汇总） |
| `fmt:check` | 5–10 | `ok`（1130） |
| `check:repo` | 11–13 | `ok`（1131）；`check:repo通过（扫描 22 段 / 9 包）` |
| `check:standards` | 14–16 | `ok`（1132） |
| `check:gate` | 17–19 | `ok`（1133） |
| `check:git` | 20–22 | `ok`（1134） |
| `typecheck` | 23–42 | `ok`（1135） |
| `test` | 43–837 | `ok`（1136） |
| `build` | 838–1128 | `ok`（1137） |
| 汇总 | 1129–1139 | 9 条 `ok <step>` + 末行「check:all 通过（9 项）」 |

### 3 逐条款计数

- 需求条款 **22 条**（1.1–1.4 共 4 / 2.1–2.5 共 5 / 3.1–3.4 共 4 / 4.1–4.4 共 4 / 5.1–5.5 共 5）；`validate-full.md` §3 矩阵 22 行，结论「满足」22 条、未满足 **0** 条。
- 包级测试：`logs/test.log:712-713` → `Test Files 10 passed (10)`、`Tests 105 passed (105)`。
- 仓库面：`check:repo` 扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1）。
- 评审：11 份 `review-*.md` 首段 `STATUS: APPROVED`（1、2.1、2.2、2.3、2.4、3.1、3.2、3.3、3.4、4.1、4.2），无驳回未闭环项。

### 4 复用纪律（同一份证据，没有各跑一次）

| 引用方 | 证据指针 | 是否重跑 |
| --- | --- | --- |
| V1 `validate-full.md` | §1 表格（新增规范路径行）+ `impl-3.4.log` + `logs/` 九条；§2「故**未重跑**全量套件」 | 否 |
| V2 `complete-assertion.md` | §2 表格（新增规范路径行）+ `impl-3.4.log` + `logs/` 九条；§2「按纪律**不重跑**」 | 否（仅自跑一次 HEAD 重建 `BUILD_RC=0` 作运行时冒烟，非全量门禁） |
| `review-3.4.md` | §1「读 `task-back/impl-3.4.log`，未重跑全量」、§3「轻量抽查，未重跑全量门禁」 | 否 |
| `review-4.1.md` | §2「测试：未重跑」，读 `logs/test.log` 与九条 `# exit: 0` | 否 |
| `review-4.2.md` | §2.1「未重跑正确」，MECHANICAL「Tests: PASS（复用…未重跑）」 | 否 |
| 逐任务评审 `review-1` … `review-3.3` | 各自任务级证据 `task-back/impl-<task>.log`（票面命令），按任务边界独立复核 | 否（只跑各自票面命令，非全量） |
| 本票 4.3 | 只读落盘产物，未执行 `pnpm check:all` / 任何全量测试 | 否 |

`logs/` 是会被每次门禁覆盖的本地工作目录（根 `.gitignore:15` `*.log` 忽略）：当前九条 mtime 为 21:59:59–22:00:26（`test.log` 头 `# started: 2026-12-19T13:59:59.564Z`），晚于 HEAD 提交 21:59:50，属 HEAD 之后的一次同命令运行且 9/9 `# exit: 0`（该次非本票发起）；而 `review-4.2` 所引的 21:50:47 那份已被覆盖。这正是本次要落一份不可变规范证据 `validate-full.log` 的原因：内容逐字取自 3.4 那次运行，路径与退出码可长期引用。

### 5 可复跑性

- **命令**：仓根 `pnpm check:all`（= `node scripts/check-all.mjs`，9 项：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）；**证据路径**：`task-back/validate-full.log`；预期退出码 `0`、末行「check:all 通过（9 项）」。
- **证据后无产品代码 / 测试改动**（实测）：
  - `git diff --name-only 52ea507a..HEAD` = 7 个文件，全部在 `.kiro/specs/20261219-remove-ui-plus-model-badge/` 下（`validate-full.md`、`complete-assertion.md`、`impl-4.1.md`、`impl-4.2.md`、`review-4.1.md`、`review-4.2.md`、`tasks.md`），非 `.kiro/` 文件 **0** 个。
  - `find packages docs README.md README.en.md scripts -type f -newer task-back/impl-3.4.log`（排除 `node_modules`、`lib`）= **0 命中**。
  - `git status --porcelain` 仅 `?? task-back/baseline.sha`（`*.log` 按忽略规则不显示）。
- **钩子**：`.githooks/pre-commit` 内容为 `exec node scripts/check-all.mjs`，`core.hooksPath=.githooks`——4.1 / 4.2 的提交只要走常规 `git commit` 即跑全量门禁；但 git 不记录钩子是否被执行，**无法从产物直接核实**这两次提交各自的钩子跑动，故不据此下断言。可核实的替代事实是 §4 末尾所述「HEAD 之后的一次同命令运行 9/9 `# exit: 0`」，即当前树按该命令得到相同退出码 `0`。
- 本票**未实际重跑**全量（遵守「同一验证命令一个 feature 只跑一次」）。

### 6 边界与未做的事

- 未改 `tasks.md`（4.3 勾选与文末追加由控制器执行）、未创建提交、未改产品代码 / 测试 / 文档 / 规则面。
- 修订仅 2 行指针：`git diff --stat` = `2 files changed, 2 insertions(+)`。
- `validate-full.md:22`「`logs/` 九条为同一内容在 pre-commit 全量门禁下的重跑记录」一句被 `review-4.1` §4-1 指出实为「提交后同内容复跑」，`complete-assertion.md` §7-3 已如实记录；该句属内容表述、不属本次授权的指针修订范围，本票**未改**，保留待控制器裁决。

## tasks.md 追加片段（交给控制器追加到文末，本票未写入）

```markdown
## 验证证据

- **证据文件**：`task-back/validate-full.log`（1145 行；首行 `RC=0 失败清单=无`，第 6–1144 行为 `task-back/impl-3.4.log` 全文 1139 行逐字复制，末行 `0`）。
- **命令与复跑**：仓根 `pnpm check:all`（9 项），预期退出码 `0`、末行「check:all 通过（9 项）」。全量证据只跑一次（2026-12-19 21:32，对应提交 `52ea507a`）；证据后无产品代码 / 测试改动（`find packages docs README*.md scripts -newer task-back/impl-3.4.log` 排除 `node_modules`/`lib` 零命中；`git diff --name-only 52ea507a..HEAD` 全为 `.kiro/**`），HEAD `16539849` 之后的一次同命令运行亦为 9/9 `# exit: 0`（`logs/` mtime 21:59:59–22:00:26），故按该命令复跑可得到相同退出码 `0`。
- **覆盖矩阵**：`task-back/validate-full.md` §3 逐条列 22 条需求 ID（1.1–1.4 / 2.1–2.5 / 3.1–3.4 / 4.1–4.4 / 5.1–5.5）的实现位与测试位，22/22「满足」，未满足项无；`logs/test.log` 显示 dsh-ui-plus 10 文件 / 105 用例全通过。
- **完成断言**：`task-back/complete-assertion.md` §8 → `STATUS: VERIFIED` / `CLAIM_TYPE: FEATURE_GO` / `GAPS: 无缺件`；三项残余限制见 `validate-full.md` §7，均不构成未满足需求。
- **同一份证据的引用方**：`validate-full.md`（V1）、`complete-assertion.md`（V2）、`review-3.4` / `review-4.1` / `review-4.2` 均引 `task-back/impl-3.4.log` 与 `logs/` 九条并注明未重跑；逐任务评审的任务级证据为各自 `task-back/impl-<task>.log`，与全量证据分层，不冲突。
- **结论**：GO / VERIFIED；11 份任务评审（1、2.1–2.4、3.1–3.4、4.1、4.2）全部 `APPROVED`。
```
