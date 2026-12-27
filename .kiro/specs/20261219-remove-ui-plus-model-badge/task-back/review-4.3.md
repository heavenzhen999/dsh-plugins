---
STATUS: APPROVED
TASK: 4.3 证据落盘与复核
RC: 0（引用 3.4 同一份落盘证据；本评审全程未执行 `pnpm check:all`，只做字节/diff/git/index 轻量核实）
EVIDENCE: task-back/validate-full.log（1145 行，sha256 cbcce577…；首行 `RC=0 失败清单=无`、正文逐字复制、末行 `0`）；task-back/impl-3.4.log；task-back/validate-full.md；task-back/complete-assertion.md；tasks.md §验证证据
---

## 变更摘要

1. **规范证据逐字成立**：`validate-full.log` 首行 `RC=0 失败清单=无`、末行 `0`（`od` 确认仅 `0\n`）；第 6–1144 行与 `impl-3.4.log` `diff` 零差异，且 **622（头 5 行）+ 119181（正文）+ 2（末行）= 119805 = 文件字节数**，无丢失、无夹带；头注所记源指纹 `a0662117…` 与实测一致，`# started:` 取 mtime 并就地括注，未伪造命令输出。
2. **指针修订仅 2 行、结论未动**：`git diff --stat` = `2 files changed, 2 insertions(+)`，两处均为表格 +1 行指向规范路径，零删除；`GO` / `VERIFIED` 未被改写。
3. **写回与复跑依据成立**：`tasks.md` 尾部新增 `## 验证证据`（+9 行，与 `impl-4.3.md` 提议块逐字相同），含路径、命令、复跑依据、覆盖矩阵、完成断言、引用方、结论；`git diff --name-only 52ea507a..HEAD` 7 文件全为 `.kiro/**`，工作区改动同样全在 `.kiro/**`，`find packages docs README*.md scripts -newer impl-3.4.log` 零命中 → 证据后无产品代码/测试改动。
4. **同源复核成立**：V1/V2 与 `review-3.4` / `-4.1` / `-4.2` 明文「未重跑」并指向同一份 `impl-3.4.log`；11 份 `review-*.md` 全为 `STATUS: APPROVED`；本票未执行任何全量命令。
5. **产物未越界**：仅 `validate-full.md`、`complete-assertion.md`（各 +1 行指针）、`tasks.md`（控制器追加）、新增 `impl-4.3.md`；`baseline.sha` 为 1 的前置材料；`*.log` 按根 `.gitignore` 与 kiro 覆盖层不入库，属预期。
6. 4 条非阻塞项（Suggestion ×2 / FYI ×2），见 `## 证据明细` §5。

## 证据明细

### 1 规范证据形态（机械核实）

| 检查 | 命令 | 实测 |
| --- | --- | --- |
| 行数 | `wc -l` | 1145（1 首行 + 4 头注 + 1139 正文 + 1 末行） |
| 正文逐字 | `sed -n '6,1144p' \| diff - impl-3.4.log` | 零输出，`RC=0` |
| 字节守恒 | `sed` 分段 `wc -c` | 622 + 119181 + 2 = 119805 = 文件字节数 |
| 首行 / 末行 | `sed -n 1p` / `od -c` | `RC=0 失败清单=无` / `0\n`（上一行 `check:all 通过（9 项）`） |
| 源指纹 | `shasum -a 256` | `a0662117d0565fc6022d4b6875a2cae9ebdbd5e67fc7d1f019746bc525d531d9`，与头注一致 |
| 自查指纹 | `shasum -a 256 validate-full.log` | `cbcce57716e995490d03b8443d720e6c3cbb8516170a0d85728c7707ec569bdb`，与 `impl-4.3.md` 一致 |

### 2 逐段计数复核（源行号口径，抽查 5 段）

段头在规范文件中相对正文偏移 +5：`lint` 8→源 3、`fmt:check` 10→5、`test` 48→43、`build` 843→838、汇总 `ok lint` 1134→源 1129。`impl-4.3.md` §2 表所列源区间（3–4 / 5–10 / 11–13 / 14–16 / 17–19 / 20–22 / 23–42 / 43–837 / 838–1128 / 1129–1139）与实测一致；`validate-full.log:1134-1142` 九条 `ok` 齐全、`1144` 为「check:all 通过（9 项）」。

### 3 写回与可复跑性（未实际重跑全量）

- `tasks.md` 追加块 `## 验证证据` 存在且与 `impl-4.3.md` 建议块逐字相同（脚本 `block in tasks` = `True`）；同文件 4.3 复选框与任务行文本未被改动（diff 仅一处 hunk `@@ -114,3 +114,12 @@`）。
- 证据新鲜度：`git diff --name-only 52ea507a..HEAD` = 7 个 `.kiro/**` 文件、非 `.kiro` 文件 0 个；`git status --porcelain` = `M` 三份（两份指针 + `tasks.md`）+ `?? baseline.sha`、`?? impl-4.3.md`；`find packages docs README.md README.en.md scripts -type f -newer impl-3.4.log`（排除 `node_modules`/`lib`）= 0 命中。
- 旁证（比推断更强）：`logs/` 现为提交 `16539849`（21:59:50）**之后**的一次同命令运行（`lint` 21:59:52 … `build` 22:00:26，`logs/test.log` 头 `# started: 2026-12-19T13:59:59Z`），九条末行均 `# exit: 0`，`logs/test.log:712-713` 仍为 `Test Files 10 passed (10)` / `Tests 105 passed (105)`。即当前树按 `pnpm check:all` 得到退出码 `0`。

### 4 requirements / design 一致性

- 需求 5.4 与设计「证据一次性、三处复用」口径：`validate-full.log` 使门禁证据从可被覆盖的 `logs/` 升为不可变规范件，符合 `kiro-heaven-custom`「同一验证命令一个 feature 只跑一次 + 三环节读同一份落盘证据」；`.log` 不入库、由入库 `.md` 指针承接，与该覆盖层一致。
- 边界：本票只写 `.kiro/specs/**`，未触产品代码、测试、文档、规则面，`_Boundary:_` 无诉讼（4.3 自身无 `_Boundary:_`，按 4.1/4.2 同层取证口径执行）。

### 5 非阻塞发现

1. **Suggestion｜tasks.md 次数表述自相矛盾**：同一 bullet 先写「全量证据只跑一次（21:32）」，又举「HEAD 之后的一次同命令运行」为复跑依据。实测该 feature 在提交面上另有三次提交后同命令运行：21:38:14–21:38:53（`review-4.1` §4-1 记录）、~21:50:47（`review-4.2` §1 记录）、21:59:52–22:00:26（现存 `logs/`）。建议改为「规范证据=21:32 唯一一次首跑；其后三次为提交后同内容复跑，内容等价（九条 `# exit: 0`、ui-plus 10 文件/105 用例）」，避免读者误判总次数。不改变结论。
2. **Suggestion｜头注 `# source:` 措辞过宽**：写「used by V1 / V2 and per-task reviews」，而 `review-1`…`review-3.3` 读的是各自 `impl-<task>.log`（`tasks.md:124` 已正确分层）。建议收敛为「V1/V2 与 `review-3.4` / `-4.1` / `-4.2`」。
3. **FYI｜遗留表述待裁决**：`validate-full.md:22`「pre-commit 全量门禁下的重跑记录」仍与实测（提交后复跑）不符，`review-4.1` §4-1 已指出；本票按「仅 +1 行指针」的授权边界未改，属控制器裁决项，不影响本票结论。
4. **FYI｜回执快照时点**：`impl-4.3.md` §5 记 `git status --porcelain` 仅 `?? baseline.sha`，为编辑前取数；现为 3 `M` + 2 `??`。建议注明取数时点，不影响结论。
