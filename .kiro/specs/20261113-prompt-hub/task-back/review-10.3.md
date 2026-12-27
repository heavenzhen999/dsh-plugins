---
STATUS: APPROVED
TASK: 10.3
RC: 0
EVIDENCE: task-back/review-10.3.md
---

## 裁决

APPROVED。证据链闭合、可独立复核：路径写回真实、数字经独立复算一致、「同一份证据」的溯源论据成立、越界为零；「未真跑」按能力义满足票面（见 §5）。

## 机械检查

- 单项抽样：`pnpm -C packages/dsh-prompt-hub typecheck` → **RC=0**（`tsc --noEmit`）；按票**未**跑 `check:all` / 整仓 test。
- `git status --porcelain -uall`：仅 2 条 —— `M tasks.md`、`?? task-back/impl-10.3.md`（+ 本文件）。**未动** `src/**`、`tests/**`、`design.md`、`requirements.md`、`spec.json`、`decisions.md`。
- 新增内容占位符 / 密钥 grep：CLEAN（`tasks.md` 新增行与 `impl-10.3.md` 均无 TBD/TODO/FIXME/HACK/XXX/凭据模式）。
- 裸坐标：本票未新增 `describe`/`it` 或源码注释，无新增坐标可报（md 内坐标核对见 F2/F3）。
- `.log` 归档形态：`git check-ignore -v` 命中 `.gitignore:15:*.log`，与「`.log` 按纪律不入库」一致。

## 逐项核实

### 1. 追加的纯性与路径
`git diff -- tasks.md` 只有一个 hunk `@@ -370,3 +370,12 @@`，**+9 行全部位于 373–381**，无删改、无其他 hunk：`## 验证证据`（:374）、空行（:375）、6 条 bullet（:376–381）。五个引用路径全部存在：`verify-full.md`（58 行）、`verify-full.log`（883 行 / 108,830 B）、`validate-full.md`、`verify-feature.md`、`manual-verify.md`。

### 2. 数字与形态一致性
- `verify-full.md`：首段 `:2` = `RC: 0`；正文首行 `:8` = 「`RC=0`；失败清单：无。」；末行 `:58` = `RC=0`；逐项计数齐（9 步表 + 10 包分项表 + 4148 出处说明）。
- `verify-full.log`：883 行；首行 `$ node scripts/check-all.mjs`；末行 `RC=0`——与 `tasks.md:376` 的自述逐字相符。
- 独立复算：表内 10 行相加 = 939+739+710+484+455+316+203+161+86+55 = **4148**；文件数 15+18+28+26+23+12+15+7+22+40 = **206**；本包 710 / 23 与 `verify-full.log:525-526` 一致。`verify-full.md:44` 引的 `validate-full.md:35/117/216` 三处行号实测均落在「过期 / 新鲜度 / 不得据此报 FEATURE_GO」原文上。

### 3. 同一证据溯源（结论属实）
- `grep -lE 'verify-full' review-*.md` → 恰 **3 份**（`review-9.3` / `review-10.1` / `review-10.2`）；`review-*.md` 共 **30 份** → 其余 **27 份不引全量**，与 `tasks.md:380` 相符。
- V1 = `validate-full.md`：`:14` 读 4147 / 本包 709，`:35`/`:117`/`:216` 自判「早于本轮测试改动、已过期」；V2 = `verify-feature.md`：`:23`/`:33`/`:34`/`:35` 读 4148 / 710 / 883 行 / 末行 `RC=0`。二者与 `review-10.2`（独立 grep 求和复算）指向同一路径 `task-back/verify-full.*`，无第二份全量文件（`task-back/` 下 `verify-*` 仅 `verify-feature.md` / `verify-full.md` / `verify-full.log` / `verify-smoke.log`）。

### 4. 「历史快照 vs 当前证据」
成立。10.1 提交 `9c59987`（18:58:31）才把 keydown 用例写入 `tests/client/components/panels/polish-action.spec.tsx`（+36/−1，新增恰 1 个 `it(`）；前版 4147 证据在 `9c59987` 的重写中自述「`git status` 为空、`HEAD=2a39e81`（9.3，18:18:12）」→ **确早于该测试改动**。读数差 4148−4147 = 1、710−709 = 1，增量被该用例完全解释；`verify-full.md:49` 的「全量共 3 次」与 `git log` 对该文件的 3 次提交（`2a39e81`/`9c59987`/`99cb962`）一致 —— 是「证据过期→按判重跑」三次，不是 V1/V2/评审各跑一次。

### 5. 「能按该路径复跑」的满足度（RERUN_RULING）
**满足（能力性要求）**。票面写的是「能按该路径复跑得到相同退出码」，判据是「路径+命令+代码面」三者能否支撑同一退出码，而非本票内必须产生一次新执行：
- 命令逐字一致：`tasks.md:381` 的 `pnpm check:all` = `verify-full.md` 的 `COMMAND`（9 项聚合） = `:54` 复跑块；
- 代码面同源：证据产生于干净工作区 `HEAD=9c59987`，其后唯一提交 `99cb962` 经 `git show --stat` 核实只改 5 个 `.md`（`impl-10.2`/`review-10.2`/`verify-feature`/`verify-full`/`tasks.md`），**无 `src/**`、`tests/**`**；本票亦只追加 `tasks.md` 与新增 task-back 文档；
- 期望值与证据一致：均为 `RC=0`。
按本仓新鲜判据「重跑成立的唯一条件是代码在证据产生之后有改动」，此刻真跑反而不成立（无改动纯重跑属违规）。且未真跑被**如实声明**（`impl-10.3.md:32`「未真跑（如实声明）」、`tasks.md:381` 用「期望 `RC=0`」），未伪装成已复跑。

### 6. 规范
无新增源码/测试标题坐标；`RC=` 行与计数自洽（见 §2）。`tasks.md` 未新增 `RC=` 断言行。

## 发现

1. **Suggestion — 主证据文件里的复核命令失效**：`verify-full.md:40` 写「逐行 `grep -E '^\s*Tests\s'`」，我实测命中 **0 行**（行首带包名前缀）；可用形态 `grep -E 'Tests\s+[0-9]+ passed'` 命中 **10 行**，该形态只落在 `verify-feature.md:35`。`review-10.2.md:51` 曾以 Suggestion 记此项，但只改了 `verify-feature.md`。**数字本身不受影响**（我已独立求和 4148 / 206 / 710 / 23）。建议：在后续任一 task-back 可编辑回合把 `verify-full.md:40` 的命令换成实测形态，或删去 `awk '/Test Files/ ...'` 占位式写法。
2. **Suggestion — 溯源论据的谓词选错**：`impl-10.3.md:24` 用 `rg 'check:all'` 作为「27 份未引全量」的机械证据，该谓词实测只命中 2 份（9.3 / 10.1），并不表达「引用全量证据」；正确谓词 `rg 'verify-full'` 命中 3 份（9.3 / 10.1 / 10.2），**结论仍成立**。建议把该单元格的依据改为 `verify-full` 谓词，避免后续复核者照抄得到 2 份而误判。
3. **FYI — 行数口径**：`impl-10.3.md:10` 记「共 7 行」，`git diff` 实为 **+9 物理行**（2 空行 + 标题 + 6 条 bullet），内容行恰 7 行；属口径差异，不影响事实，无需整改。
4. **FYI — 历史行号漂移**：`review-9.3.md:34` 的「末行为退出码 `:49`」是就地覆盖前的旧行号（现行 `:58`），`impl-10.3.md:26` 已如实标注，且旧版可由 `git show 2a39e81:...verify-full.md` 取回，不构成断链。
5. **FYI — 首段字段**：`verify-full.md` 首段为 `RC/SCOPE/COMMAND/TAIL`，未含 `kiro-heaven-custom` 回执四行里的 `STATUS`/`EVIDENCE`；票面只要求「首段给 `RC` 与失败清单」，已满足，属模板口径差异，不阻塞。

## 整改

无强制整改项（APPROVED）。上述 1、2 为非阻塞建议，可在特性收尾的任一次 task-back 编辑中顺带修掉；若控制器选择先在「10.3 收口」处跑一次带明确目的的全量门禁（例如收尾复核），则按纪律应**同时**完成该次重跑并就地覆盖 `verify-full.*`，不新增第二份文件。
