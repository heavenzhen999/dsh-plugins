RC: 0（`pnpm check:docs`，本票唯一实测命令）｜ 失败清单：无 ｜ 全量 `test` 与 `check:all` 未重跑，读数沿用 `task-back/validate-full.md` 同一份证据（该文件结论现为 `GO`，由收口票按隔离实例实测回填）

# Verify — 任务 5.3 证据落盘与复核

- 规格：`.kiro/specs/20261231-ui-plus-selector-migration`
- 日期：2026-12-31
- worktree：本 spec 专属独立 worktree（`~/Workspaces/heaven_workspace/dsh-plugins` 下的 `.dsh/worktree/auto-5c358267`）
- 本票零实现面改动：`tasks.md` 末尾追加一行验证证据路径写回，另新增 `task-back/verify-5.3.md`、`task-back/impl-5.3.md`；源码 / 测试 / 正式文档 / spec 其它文件未动
- 票面 Requirements 行：`tasks.md` 5.3 无 `_Requirements:` 行，故本票不映射需求 ID（原编号无从引用，非漏记）

## 一、证据文件形态与计数复核（`task-back/validate-full.md`）

| 复核项 | 判据 | 实测 | 结论 |
| --- | --- | --- | --- |
| 首行 = `RC` + 失败清单 | 首行同时给出退出码与失败清单 | `RC: test=0 check:all=0 ｜ 失败清单：无（全量测试 9 包 / 307 文件 / 6267 用例 0 失败；check:all 15 项全通过、0 失败项）` | 符合 |
| 末行 = 总退出码 | 末行只报总退出码 | `总退出码：0`（末行；按小节名定位，不写死行号） | 符合 |
| 逐段计数自洽 | 首行的包数 / 文件数 / 用例数 / 门禁项数 = §二、§三 表内读数 | 9 包；307 文件（22+90+21+44+24+40+33+24+9）；6267 用例（325+2142+489+917+295+777+759+457+106）；`check:all` 15/15（列名逐项数 15） | 自洽 |
| 逐条款计数自洽 | §四 矩阵行数 = 需求条数；待人工行数 = §一 表 ID 列 = §四 末段汇总 | 矩阵 23 行（1.x 7 + 2.x 7 + 3.x 5 + 4.x 4，与 `requirements.md` 各组验收标准条数逐字相符）；「待人工验证」0 行、§一 表 ID 列无待人工项、§四 末段「未满足项汇总（0 条）」三处一致；满足 23 条（收口票已按隔离实例实测把原 5 条改判为满足） | 自洽 |
| §五 一致性项数 | 表内数据行 = 结论句「10 项」 | 10 行全「一致」，结论「0 处偏差」；两处仅属规格侧勘误并登记于 §八 | 自洽 |
| §八 勘误条数 | 表内数据行 = 3 | 3 条（规则/声明条数、S2 特异度、Modified Files 行号），均标「不影响实现契约」 | 自洽 |
| §十 证据清单 | 清单条目与实物证据文件对齐 | 9 条数据行，`baseline.md`、`verify-4.1.md`、`verify-b14-slot-occupants.md`、`verify-manual.md`、`verify-cross-doc.md`、本文件、`impl-*`/`review-*` 均在位 | 自洽 |

结论：形态与计数符合。`validate-full.md` 的结论已由收口票（`task-back/impl-closeout.md`）按隔离实例实测回填：`MANUAL_VERIFY_REQUIRED` → `GO`，覆盖矩阵改为 23 满足 / 0 待人工；本票复核的结构性形态（首行 `RC` + 失败清单、末行退出码、逐段计数自洽）不受该回填影响。

`validate-full.md` §八 已登记三条规格侧勘误（`design.md:216` 声明条数写 5、实为 7；`design.md` C1 与 `research.md` 的 S2 特异度写 (0,3,0)、实为 (0,3,1)；`design.md:129` 的「第 1–5 行」旧行号表述）。本票未改 spec 面（`design.md` / `research.md` 零改动），按「不影响实现契约」留在后续规格修订票处理——对应 `review-5.2.md` 的回填建议。

## 二、「同一份证据」核对表（全链只有一次全量取证）

| 环节 | 读的证据 | 实际执行的命令 | 是否重跑全量 |
| --- | --- | --- | --- |
| 5.1 实现（`impl-5.1.md` / `validate-full.md`） | 本次链路上唯一一次全量取证 | `pnpm -r --workspace-concurrency=1 test --maxWorkers=1`、`pnpm check:all`；日志 `/tmp/final-test.log`、`/tmp/final-check-all.log`，两份末行均 `RC=0` | 是（链路内仅此一次） |
| 5.2 完成断言（`verify-5.2.md`） | `validate-full.md` §二/§三/§四 + `verify-manual.md` §二/§三/§四 | 无命令型验收（`FEATURE_GO` 用例） | 否（首行即写「沿用同一份证据，本票未重跑」，末行 `N/A`）；收口后该票结论为 `VERIFIED` / `GO` |
| 收口补做（`impl-closeout.md`） | `/tmp/ui-plus-verify-measurements.md`（隔离实例原始读数） | 隔离实例构建 / 安装 / 启动 + 浏览器实测（由控制器执行），非全量门禁 | 否（运行时证据，不是全量重跑；`test` / `check:all` 仍读 5.1 那一次） |
| 5.1 评审（`review-5.1.md`） | `validate-full.md` §二/§三 + `/tmp/final-test.log` 落盘读数 | 定向核对：`pnpm check:docs`（`RC=0`，扫描 12 项）、`pnpm fmt:check`（`RC=0`，1111 files），均针对订正后最终状态，非全量 | 否（§一 标题即「落盘证据复核（读证据，不重跑全量）」，`VERDICT: APPROVED`） |
| 5.2 评审（`review-5.2.md`） | `validate-full.md` §二/§三/§四/§五 逐字对照 | 无（`Static checks: SPOT_CHECKED`：只读 `.oxfmtrc.json` 与 `scripts/check/r-docs/*.mjs` 的范围声明，确认 `.kiro/**` 不在 `fmt:check`／`check:docs` 覆盖面） | 否（`VERDICT: APPROVED`） |
| 逐任务实现 1.1–4.3（`impl-1.1`、`impl-1.2`、`impl-2.1`、`impl-2.2`、`impl-3.1`、`impl-3.2`、`impl-4.1`、`impl-4.2`、`impl-4.3`，9 份） | 各票自己的证据：`baseline.md`、`verify-b14-slot-occupants.md`、`verify-manual.md`、`verify-cross-doc.md`、`verify-4.1.md`、各 `impl-*.md` 内读数 | 只跑自己票面的包级命令（`pnpm -C packages/dsh-ui-plus test` / `typecheck`）；`impl-2.1.md` 的 `RC: 1` 是预期中间态（旧脚部文本断言按 spec 顺序由 2.2 退役），已在票内注明 | 否（无票跑全量套件） |
| 逐任务评审 1.1–4.3（`review-1.1`、`review-1.2`、`review-2.1`、`review-2.2`、`review-3.1`、`review-3.2`、`review-4.1`、`review-4.2`、`review-4.3`，9 份） | 对应 `impl-*.md` 与本票证据 | 只读证据 + 定点静态核对 | 否（9 份均 `STATUS: APPROVED` / `VERDICT: APPROVED`） |
| 5.3 本票 | 上表全部证据 | `pnpm check:docs` → `RC=0`（`check:docs通过（扫描 12 项）`，见 §三） | 否 |

- 取证口径：**在 5.1–5.3 的验证取证链路中，全量 `test` 与全量 `check:all` 仅在 5.1 主动执行 1 次**；5.2、两份收尾评审、逐任务 impl/review 均只读该次落盘证据。`check:all` 内含的 `test`/`build`/`typecheck` 是那一次运行的组成部分，不构成第二次全量测试。收口补做（隔离实例实测）另计为**运行时证据**，不是全量重跑，也不改变上述「1 次」。
- 区分口径：提交前钩子 `.githooks/pre-commit` 每次提交都会执行 `check:all`（含 `typecheck`/`test`/`build`）——那是交付门禁动作，不是取证重跑，故不计入上述「1 次」；与 §四 末条同口径。
- 5.3 本票唯一的命令是 `pnpm check:docs`（文档门禁定点核对），与 `review-5.1.md` 同类操作同量级，不是全量门禁重跑。
- 结论：5.1、5.2、两份收尾评审与逐任务评审读的是同一份证据，不存在「每个环节各跑一遍全量」。

## 三、路径写回 `tasks.md` 与文档门禁读数

追加位置：`tasks.md` 末尾（原 94 行 → 现 96 行，第 95 行为空行、第 96 行为写回行）。追加后末尾 5 行原文：

```text
92:   - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
93:   - 确认 5.1、5.2 与逐任务评审读的是同一份证据，没有各跑一次
94:   - 可观察完成：`task-back/validate-full.md` 路径写回 `spec.json` 或本文件末尾，且能按该路径复跑得到相同退出码
95:
96: 验证证据：`task-back/validate-full.md`（相对本 spec 目录；复跑命令见该文件第九节，预期 `test` 与 `check:all` 均 `RC=0`）
```

- 写回形态选择：票面允许「`spec.json` 或本文件末尾」，本票取 `tasks.md` 末尾，`spec.json` 未改动。
- 未动其它任务文本与复选框（含 5.3 自身未勾，由控制器提交前处理）。
- 文档门禁读数（如实）：`pnpm check:docs > /tmp/final-check-docs-5.3.log 2>&1; echo "RC=$?" >> /tmp/final-check-docs-5.3.log` → exit code `0`；日志末两行为 `check:docs通过（扫描 12 项）` 与 `RC=0`（末行即退出码，`RC` 由 `echo` 追加进日志，不是从门禁输出里读到的）。
- 覆盖范围（实测，避免与上一行互相矛盾）：12 条 R-DOCS 规则的范围声明为 `docs/**/*.md`、`README*.md`、`packages/*/README*.md`、`**/*.md` + `!.kiro/**`、`packages/*/src/**/*.{css,scss}` 等，均**不含** `.kiro/**`；`fmt:check` 的 `.oxfmtrc.json` `ignorePatterns` 也含 `.kiro/**`。因此该 `RC=0` 是文档门禁对**仓内文档**的读数，**不代表** `tasks.md` 的路径写回行被该门禁校验过。
- 写回行自身的核对方式：只按「如实存在且可读」核对——`tasks.md` 现 96 行，第 96 行原文见上方代码块，`git diff` 为 2 行新增、无其它改动。

## 四、可复跑性（按写回的路径复跑应得相同退出码）

- 路径存在：`.kiro/specs/20261231-ui-plus-selector-migration/task-back/validate-full.md`（约 30 KB；按小节名定位，不写死行号；首行 `RC`、末行 `总退出码：0`）。
- 可复跑命令（引 `validate-full.md` §九，从本 worktree 根执行）：

```bash
pnpm -r --workspace-concurrency=1 test --maxWorkers=1   # 预期 9 包 / 307 文件 / 6267 用例 / RC=0
pnpm check:all                                          # 预期 check:all 通过（15 项） / RC=0
pnpm -C packages/dsh-ui-plus test --maxWorkers=1         # 预期 9 文件 / 106 用例 / RC=0
pnpm -C packages/dsh-ui-plus typecheck                   # 预期 0 条诊断 / RC=0
```

- 预期读数与证据一致：`test=0`（9 包 / 307 文件 / 6267 用例）、`check:all=0`（15 项全通过）、包级 9 文件 / 106 用例，与 §二 表首行同源。
- 代码状态自证据后无改动：证据提交 `a93f3c7`（5.1，含 `validate-full.md`）之后的提交为 `ccd78f1`（5.2 三份文档 + `tasks.md` 勾选）、`9f3d261`（5.3 文档 + `tasks.md` 写回行）、`927dff9`（勾选分组标题）；`git diff --stat a93f3c7..HEAD` 只含 `task-back/**.md` 与 `tasks.md`，无源码 / 测试 / 配置 / 正式文档改动；本票与收口票的改动同样只在 `task-back/**`（收口另回填了 `validate-full.md` / `verify-5.2.md` / 本文件的事实层）。
- 因此复跑应得同一退出码；本票按要求**不实际重跑**（无代码改动时的纯重跑属重复计费）。
- 提交前钩子在最终状态会再跑一次 `pnpm check:all`（交付门禁动作，不是本票重跑，也不改变本节的可复跑结论）。

## 五、边界与残留

- 未重跑全量测试 / 全量 `check:all`；未重跑包级测试与 `typecheck`（读 `verify-4.1.md` 与 `validate-full.md` 同一份证据）。
- 本票内未改 `validate-full.md`（收口票 `impl-closeout.md` 按授权回填了它的结论与覆盖矩阵）；未改 `spec.json`；未改源码 / 测试 / 正式文档 / spec 其它文件；未勾 5.3 复选框；未 `git commit`。
- 本票内未安装插件、未构建或覆盖共享构建产物、未重启宿主；收口补做的安装与启动只发生在隔离 `DSH_HOME`（`/tmp/dsh-uiplus-verify-home`）内。
- 残留（收口后）：**无待人工项** —— 五项实机目视已在隔离 DSH 实例补做并全部通过（`verify-manual.md` §二 / §四），`validate-full.md` 结论为 `GO`、`verify-5.2.md` 为 `VERIFIED`。唯一残余是提问框那一项未自然触发真实 Agent 提问流程，已以真实宿主类反例 + S1 全页命中集合验证，不阻塞结论。
- 全文不含本机绝对路径：worktree 以 `~/…` 表述；`/tmp/*.log` 为仓外临时日志，按既有证据口径照记（不入仓）。

总退出码：0
