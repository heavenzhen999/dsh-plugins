---
VERDICT: APPROVED
TASK: 1.1
---

## Review Verdict

**改动面**：`git diff --stat` → `tasks.md` +69 行（未提交），另有未跟踪 `task-back/impl-T01.md`。`packages/**` 有 6 个文件改动，但经核**不是本任务产出**（见 F3），不计入 1.1 越界。

**判据 1 · A–H 八段齐备且可照抄 —— 成立**。`read` tasks.md:13-35：A（13-16，三段骨架 + render prop 面 + 写入口选择）、B（18）、C（20，三条纪律）、D（22）、E（24 + 补充一/二）、F（28，`makeScope` 签名与 `mutate` 要求）、G（30）、H（32 + 33-35 逐包形状）。每段给到具体符号名、类型形态与判据，非泛述。

**判据 2 · H 节逐包路径形状 —— 成立**。tasks.md:33-35：多段三包点名 `cost-panel`（3 段）、`session-notification`（2 段）；单段三包逐一点名（figma-mcp / git-worktree / open-in-editor），并写明 open-in-editor `workspaceMenuItems` 是整数组单段写。

**判据 3 · 8 条 `_Boundary` 并集一致、两两无交集 —— 我独立复跑成立**。`rg -n '_Boundary' tasks.md` 得 8 条（行 134/146/157/178/191/202/224/235），每包同一组 5 处。自写脚本（未照抄文档脚本）解析后：`行数=8 唯一包=8 每包5处=True 交集=[] 并集=40`；40 条路径逐个 `Path.exists()` → `不存在的路径=0`。文档声称的陷阱亦实测成立：不补 `packages/<pkg>/` 前缀时两两交集 **28 对**（假阳性）。

**判据 4 · `dsh-plugin-shared` / `dsh-ui-plus` 命中语境 —— 成立**。12 处命中（3/18/40/41/76/105/108/162/242/259/269/270/271）全为「零改动 / 基线不动 / `--glob` 排除基线 / 禁止回退」语境，无一处把基线当迁移对象。

**判据 5 · `rowStatusTextOf` 与 `makeScope` 都不上提 shared 的判据 —— 成立**。tasks.md:37-41 给三条判据：① 两者依赖各包自己的 `t` 签名与 `ConfigValues` 形态；② 上提会新增 shared 导出面，改动基线公开契约；③ 违反 shared 零改动边界（需求 1.10 / 5.3）。落到「就地复制」动作与两处落点（模板 B / 模板 F）。

**重点核 2 · 五条实测差异逐条独立验证 —— 全部成立**

| # | 登记内容 | 我的证据 |
|---|---|---|
| 1 | 三件旧兜底常量只覆盖 3 包 | `rg INITIAL_DRAFT` → 仅 `figma-mcp:73`；`rg UNAVAILABLE_SNAPSHOT` → 仅 `figma-mcp:76`；`rg makeFallbackScope` → 仅 `git-worktree:73`（调用 `:100`）；`DRAFT_*` 余四包 `rg` 零输出 |
| 2 | 默认值真源不在 `src/shared/config.ts` | `rg 'WORKTREE_SWITCH_DEFAULTS'` → `dsh-git-worktree/src/shared/worktree-switches.ts:31`；该包 `src/shared/config.ts` 内 `DEFAULTS` 零定义 |
| 4 | open-in-editor `workspaceMenuItems` 单段整数组 | `open-in-editor-settings-card.tsx:445` `path: ['workspaceMenuItems'], value: [...kept, ...added]` |
| 5 | cost-panel 无 `const DEFAULTS` | `rg 'const DEFAULTS'` 零命中；`useMemo` 于 `cost-panel-settings-card.tsx:213/:219/:224` 现造，`:224` 即 `initialDraft` |

**重点核 3 · 与 17 条任务是否冲突 —— 无实质矛盾**。逐包任务 2.1/2.2/2.3/3.1/3.2/3.3/4.1/4.2 的 `_Boundary` 与文件面清单逐字一致；「要删」项与差异清单逐行对齐（`git-worktree:139` 删 `makeFallbackScope`+`readDraft`、`figma-mcp:152`、`cost-panel:184-185`、`open-in-editor:229-230`）；可观察完成的四符号零命中判据与清单不冲突。唯一内部不一致是数字 157（F1），非任务边界冲突。

**额外核 · 157 vs 132**。我自跑 `pnpm -C packages/dsh-plugin-shared test` → `Test Files 15 passed` / `Tests 157 passed` / `RC=0`（另 `settings-card-shell.spec.tsx` 17 条，与需求 6.5 相符）。新增内容用的是 **157**（未复制错误数字），但见 F1。

## 发现

**F1 [CONCERNS / Important]** 位置 `tasks.md:40`。问题：以引号引述「需求 5.3『shared 既有 **157** 条用例全绿不动』」，而 requirements.md:115（需求 5.3）原文是「既有 **132** 条用例应当全绿」，且无「不动」字样。后果：数值对（实测 157）但**冒作需求原文**，与同文件 `:114` / `:115` / `:259` / `:262` 的 132 并列，产生同文件内自相矛盾，后续 5.3 收口无法判断基准。补救：把该处改为「需求 5.3 记的 132 为旧数字，实测 157 条 / 15 files」，并同步 `:114` / `:115` 的基线读数（或至少在 1.2 处注明差异）；需求侧修订不在本任务范围，可留 NOTE。按派发口径此条不判 REJECTED。

**F2 [CONCERNS / Important]** 位置 `tasks.md:26`。问题：新增内容把需求 4.3 的「引用各自 `src/shared/config.ts` 现有的默认值来源」**重解释**为「引用本包现有的默认值真源」。实测需求原文对 git-worktree 不成立（该包 `src/shared/config.ts` 内无默认值定义）。后果：属对已批准需求的适用范围调整，虽已在差异清单第 2 条与 E 补充二透明登记，但未上报需求侧，后续 4.3 的验收会与需求字面冲突。补救：在 tasks 或 `spec.json` 记一条「需求 4.3 措辞待修」，或在实现提交说明里上报；不要只留在正文里的「读作」句。

**F3 [CONCERNS / 提交纪律，非本任务缺陷]** `git diff --stat` 显示 `packages/**` 6 个文件改动（cost-panel / open-in-editor / session-notification 的 `src/behaviors/config.ts` + `src/shared/config.ts`）。我判为**并行任务 1.3 的产物**，依据三条：① mtime 19:08:48 晚于 tasks.md（19:07:17）与 `impl-T01.md`（19:08:05）；② 恰是 1.3 的独占文件面（`tasks.md:121`）；③ 同目录 `impl-T01-3.md` 首段为 `TASK: 1.3`、`RC: 2`；④ 改动内容即把卡内默认值上提为 `CONFIG_DEFAULTS`。故不构成 1.1 越界，但后果明确：实现者「`git status --porcelain` 仅 tasks.md」的声明在复核时已不成立，1.1 提交若用目录级暂存会误吞 1.3 的半成品（1.3 当前 RC=2）。补救：1.1 提交必须显式只暂存 `tasks.md` + `task-back/impl-T01.md`。若父代理坚持「`packages/**` 有改动即 REJECTED」的字面判据，请以本条为据自行改判——本评审按实证判为非越界。

**F4 [Suggestion]** 位置 `tasks.md` 差异清单（`:113` 段，实测差异 1–5）。问题：漏登记第 6 条——design.md:348（逐包改造面操作表）与 design.md:456（特殊点 2）写 `makeFallbackScope()` 有「**两处**调用（`:69` / `:100`）」，实测唯一调用点是 `:100`，`:69` 是 `readDraft` 内伪造快照的 `getSnapshot` 构造。tasks 2.2（`:139`）与差异清单已按实测写「唯一调用 `:100`」（更正确），但与 design 字面冲突未登记。后果：执行者按 design 比对会以为漏删一处。补救：补为实测差异第 6 条。

**F5 [Suggestion]** 位置 `tasks.md` 实测差异第 1 条（`:113` 段）。问题：标题「三件旧兜底常量只覆盖**三包**」与正文「其余**四包**对**四符号**是纯零命中」共用 8 包分母却换了口径（三件覆盖 3 包 → 余 5 包；四符号含 `DRAFT_*` 覆盖 4 包 → 余 4 包）。两个数字各自自洽，但同段并列易被读成前者推论。补救：在「其余四包」后加括号注明「（按四符号口径）」。

**F6 [FYI]** `task-back/` 下 `impl-T01.md`（TASK 1.1）与 `impl-T01-3.md`（TASK 1.3、RC=2）并存，后者命名把任务号粘成 `-3` 后缀，与本仓「重派覆盖同名文件、不加后缀」的约定不符。后果：父代理按 `impl-T01.md` 读会漏掉 1.3 的失败状态（RC=2）与工作区半成品。建议为 1.3 建立正确命名的回执再收口。
