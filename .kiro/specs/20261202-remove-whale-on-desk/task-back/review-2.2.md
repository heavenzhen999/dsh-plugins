---
STATUS: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2.log
---

## 变更摘要

- VERDICT: APPROVED（第 2 轮复评；第 1 轮 REJECTED 的唯一理由已消解）。
- 已通过：键已删、`:26` 与 `:63` 两处计数现均为 8、既有断言数据同步、新增键集断言非恒真、改动面停在两个文件内、共享包测试 17 文件/179 用例 RC=0、源文件 `whale-on-desk` GREP=0。
- 第 1 轮驳回点（`:26` 写「9 张卡注册于此」）已按整改改为「8 张卡注册于此」，整改仅此一行，见文末「复评记录」。

## 证据明细

### 1. 命令实测（自查重跑，未采信报告）

- `GREP=$(grep -c "whale-on-desk" .../plugins-settings-seat.ts)` → `0`
- `pnpm -C packages/dsh-plugin-shared test -- --maxWorkers=1` → `Test Files 17 passed (17)`、`Tests 179 passed (179)`、`TEST_RC=0`
- `pnpm -C packages/dsh-plugin-shared typecheck` → `TC_RC=0`（`tsc --noEmit` 无输出）
- 原始输出：`task-back/review-2.2.log`（`.md` 只留读数）

### 2. `git diff` 逐项核对

- `src/client/behaviors/plugins-settings-seat.ts`：只删 `'whale-on-desk': 50`；63 行注释「10 张卡」→「8 张卡」；其余 8 键取值未动（10/20/30/60/70/80/90/100），相对顺序与删键前快照一致，无静默重编号。
- `tests/.../plugins-settings-seat.spec.ts`：`toEqual` 映射删该条；用例标题「恰为 9 个」→「8 个」；`toHaveLength(9)`→`8`。断言的取值面与实现面同步，未出现只改计数不改数据或反之。
- 新增 `describe('常量表 · 座位键集与包目录一致')` 两条：①座位短名拼 `dsh-` 后 `sort()` 与 `packages/dsh-*` 排除 `dsh-plugin-shared` 的目录集 `sort()` 后 `toEqual`，并 `toHaveLength(8)`；②按 order 升序的相对顺序等于 8 项快照。口径与 tasks.md 2.2 第三行逐字对应（含「排除共享包」「归一前缀」「相对顺序与快照一致」三要素，不是只比条数）。
- `git diff --stat`：`packages/dsh-plugin-shared` 下只有上述 2 个文件；无其它包、无 `scripts/`、无判据实现被改动。

### 3. 判据可失败性（是否退化成恒真）

- 两侧来源相互独立：左侧取自常量表的键，右侧取自 `readdirSync(packages/)` 的真实目录。二者同源即恒真，此处不同源。
- 若 2.1 未删包目录而只删键：右侧仍含 `dsh-whale-on-desk`，断言必红——说明该断言确实能拦住「删键不删包」的漏删。
- 若漏写「排除 `dsh-plugin-shared`」：`packages/` 现有 9 个 `dsh-*` 目录（含 shared），右侧多 1 项，必红。
- 若归一前缀写错（不拼 `dsh-`）：左侧变短名，与右侧 `dsh-*` 全集不等，必红；若两侧都误用同一来源（如都用键集），才是恒真——实现里没有这种写法。
- 目录定位用 `import.meta.url` 上溯四级（= `packages/`），不依赖 cwd；实现者自述首跑因多上溯一级 `ENOENT` 转红后修正，与本次实测（8 = 9 − shared）吻合。
- 结论：断言非恒真，可被拆分点驱动失败，满足任务口径。

### 4. 边界与越界

- 改动面 = 任务点名的两个文件，停在 C2 内；未改 tasks.md、未改判据实现、未为让测试绿而调整其它包。
- `pnpm check:all` 此刻仍红属 2.3 / 2.4 承接面（根 README、共享 README、跨包注释），不计本任务缺陷。
- 无新增 `TBD/TODO/FIXME/HACK/XXX`，无密钥硬编码；本任务无新增行为，RED 阶段不适用（首跑 `ENOENT` 红一次已由实现者记录）。

### 5. 发现

1. **[第 1 轮 Important · 已消解]** **`src/client/behaviors/plugins-settings-seat.ts:26` 计数未随删键更新**：该行写「9 张卡注册于此」，删键后实际为 8，且与同文件 63 行「8 张卡的 order 常量表」直接矛盾——本任务把原本两处注释的既有不一致（26 行 9 正确 / 63 行 10 错误）改成新的一处不一致（26 行 9 错误 / 63 行 8 正确）。tasks.md 2.2 的「按删后实际条数修正注释计数」是通用口径，不只约束 63 行；历史提交 `2279ad01` 曾把两处同步写为 9，说明该计数属维护项。属验收标准覆盖不完整（判断检查 #8）。
2. **[Suggestion]** 新增的「相对顺序」断言与既有全表 `toEqual` 在取值面重合，仅顺序面独立；保留无害且为任务明文要求，不需改。
3. **[FYI]** 验收命令里的 `-- --maxWorkers=1` 被 `--` 截断，实际未限并发（17 文件 680ms 跑完）；不影响结论，记录备查。
4. **[FYI]** design.md「Modified Files」第一行只点名「10 张卡」，未覆盖 26 行计数，属 spec 侧覆盖缺口；整改时由控制器同步补正该行，避免下一轮同一处再被判漏。

### 6. 结论

主体改动真实、边界内、判据可失败，但任务明文要求的「注释计数按删后实际条数修正」只执行了一处，且新引入同文件内自相矛盾的计数。按协议判 REJECTED，整改成本为一行计数改动。

## 复评记录（整改轮 1）

- 复评结论：APPROVED。第 1 轮唯一驳回点已消解，未引入新问题。
- `git diff -U1 -- .../plugins-settings-seat.ts`：全文件只有三处改动——`:26` 的「9 张卡」→「8 张卡」、`:63` 的「10 张卡」→「8 张卡」、删 `'whale-on-desk': 50`。整改轮只新增 `:26` 这一行，无连带改动、无重排、无注释扩写。
- 逐行确认：`:26` =「8 张卡注册于此」、`:63` =「8 张卡的 order 常量表」，与表内 8 键一致；两处计数不再自相矛盾。
- 测试文件未在整改轮被触碰：`git diff --stat -- packages/dsh-plugin-shared` 仍为 2 个文件（src 5 行改动、spec 41 行改动），与第 1 轮核对过的形态一致。
- 复跑：`GREP=0`；`pnpm -C packages/dsh-plugin-shared test -- --maxWorkers=1` → `Test Files 17 passed (17)`、`Tests 179 passed (179)`、`TEST_RC=0`（日志 `task-back/review-2.2.log` 已覆盖为整改后读数）。
- 边界复查：整改未越出任务的两个文件，未碰 tasks.md、判据实现、其它包，无新增占位标记与密钥。
- 结论：任务级评审通过，可进入提交前收口；`pnpm check:all` 仍红仍属 2.3 / 2.4 承接面。
