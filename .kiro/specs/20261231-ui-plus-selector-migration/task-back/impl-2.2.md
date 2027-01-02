---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- 文本断言：脚部一条改断言完整新形态 `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)`（常量 `FOOTER_SLOT_SELECTOR` 存去掉 `.armed ` 的形态，断言时拼回前缀）；五条声明断言、S2／S3 完整字符串断言、`.armed ` 前缀恰 3 处、禁 `!important`／硬编码 hash 全部保留。
- 新增反向断言一条：样式表不再出现 `footArea` 与 `[class*='footerActions']` 两个局部类名（二者只作为「不得出现」的被检查字符串存在）。
- 退役旧脚部断言：删除 `FOOTER_ACTIONS_SELECTOR` 常量（含 `[class*='footArea']… > [class*='footerActions']` 全串）与两名以它为被测对象的探针（脚部槽命中、提问框反例）；折叠态脚部探针随旧断言一并退役（设计 Testing Strategy 明定，折叠态排除由 S1 文本断言 + 实机目视覆盖）。
- 补齐等价形态探针（jsdom 可解析）：`FOOTER_EQUIVALENT_SELECTOR = "div:has([data-slot='sidebar.footer.action'])"` 命中容器后，用 `container.firstElementChild.getAttribute('data-slot')` 断言锚点是容器**直接子元素**，补回 `>` 语义；因 `:has()` 无 `>` 时祖先同样命中，探针取最深命中节点当容器。提问框反例改用同一等价形态，断言不含槽锚点的同名按钮排容器不命中。
- 支持探测拆成两个布尔：`COMPLEX_NOT_SUPPORTED` 仍只由 `LOGO_ROW_SELECTOR` + `NEW_SESSION_SELECTOR` 决定（等价形态未并入，既有探针不会被整体跳过）；脚部另设 `FOOTER_EQUIVALENT_SUPPORTED`，两条脚部探针按它 `skipIf`。
- 保留：开关接线 4 组用例、激活类名契约、always-on 探针、logo 行展开／折叠与 New Session 命中按钮不命中文案、折叠态 New Session 三条探针。
- 未改 CSS、其它源码、文档、`tasks.md`，未提交。

## 证据明细

| 项 | 值 |
| --- | --- |
| 改动文件 | `packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts`（相对 `HEAD`：`32 insertions(+), 21 deletions(-)`；源码面仅该文件变更） |
| RED 命令 | `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1`（改动前，2.1 后的中间态） |
| RED RC | `1` |
| RED 读数 | `Test Files 1 failed \| 8 passed (9)`、`Tests 1 failed \| 104 passed (105)` |
| RED 用例名 | `tests/client/behaviors/styles.spec.ts > 静态样式表文本契约（源文件直读） > carries the footer-action stacking rule (07 · 一插件一排 · 行距 4px)` |
| RED 原因 | `AssertionError: expected <样式表全文> to contain '[class*=\'footArea\']:not([class*=\'c...`，即唯一残留的旧脚部选择器文本断言，本任务承接 |
| 测试命令 | `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1`（单 CPU 串行） |
| 测试 RC | `0` |
| 测试计数 | `Test Files 9 passed (9)`、`Tests 106 passed (106)`，无 skipped 行；`styles.spec.ts` 20 tests（旧文件 19 → 退役 2 条探针、新增 2 条等价／反例探针 + 1 条反向文本断言） |
| 类型检查命令 | `pnpm -C packages/dsh-ui-plus typecheck` |
| 类型检查 RC | `0`（除命令回显 `$ tsc --noEmit` 外无诊断） |
| 日志 | `/tmp/t22/red.log`、`/tmp/t22/test.log`、`/tmp/t22/typecheck.log`、`/tmp/t22/fmt-check.log`（系统临时目录，不入仓） |
| 现场核对 | 测试文件内 `FOOTER_ACTIONS_SELECTOR` = `0` 处；`footArea` = `1` 处、`[class*='footerActions']` = `1` 处，均位于反向断言的被检查字符串；无指向已不存在选择器的命中探针 |
| 探针未跳过取证 | 结尾摘要无 `skipped` 计数行，且 `Tests 106 passed` 含两条脚部探针（若 `skipIf` 生效会记为 skipped 而非 passed） |

## 整改记录（控制器门禁回执）

| 项 | 值 |
| --- | --- |
| 门禁失败 ① | `oxlint --deny-warnings`：`styles.spec.ts:161:6` 文本包含变更史或计划期坐标，改为只描述当前形态（`R-DOCS-TEXT-CURRENT`） |
| 整改 ① | 用例标题 `carries the five declarations and the retained selectors (S2 / S3)` → `carries the five declarations and the logo row / New Session selectors`；同批把反向断言标题 `no longer depends on … (reverse assertion)` → `carries no footer region or action-row class name`、常量注释里的 `S1` 记号改为「脚部规则」，一并去掉变更史与计划期记号 |
| 门禁失败 ② | `oxfmt --check`：文件有格式问题 |
| 整改 ② | `pnpm exec oxfmt --write packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts`，仅把超长的 `it.skipIf(...)` 调用按行宽换行，断言内容与用例数未变 |
| oxlint 复核 | `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <file>` → `LINT_RC=0`，无 problem 输出 |
| fmt 复核 | `pnpm exec oxfmt --check <file>` → `FMT_CHECK_RC=0`（`All matched files use the correct format.`） |
| 测试复核 | `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → `TEST_RC=0`，`Test Files 9 passed (9)`、`Tests 106 passed (106)`，无 skipped 行 |
| 类型检查复核 | `pnpm -C packages/dsh-ui-plus typecheck` → `TYPECHECK_RC=0` |
| 暂存区状态 | 控制器已把本任务改动 `git add` 进 index（含本回执、`review-2.2.md`、`tasks.md`、测试文件）；本子代理未 `git reset`、未 `git commit`，index 未触碰 |

## 边界与偏差

- 文件面：仅上述一个测试文件 + 本回执文件，未越界；CSS、其它源码、`docs/**`、`tasks.md` 均未触碰。
- 一处就地修正：文本契约用例标题由 `carries the four declarations…` 改为 `carries the five declarations and the logo row / New Session selectors`，与实际五条声明一致（原题「four」与断言条数不符），并按 `R-DOCS-TEXT-CURRENT` 只描述当前形态。
- 无其它偏差：等价形态、直接子元素断言、两个支持探测布尔、逆断言范围均照设计 Testing Strategy 与票面原文实现。
- 未跑 `pnpm check:all`：按设计 Testing Strategy「提交前 `pnpm check:all`（本轮不实施）」与派发约束执行。
