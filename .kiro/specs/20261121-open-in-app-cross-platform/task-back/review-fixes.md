---
VERDICT: APPROVED
TASK: S2+S12
ROUND: 4
---

# 评审回执 · S2 / S12 定点整改（第 4 轮，独立核实）

## 核查摘要

评审者在本 worktree（HEAD=`4a5203d7`，2026-11-22T22:31 起）**自跑全部命令**，不引用被评审方落盘的任何数字，只把实测与文档声称逐条对齐。

| 项 | 命令（自跑） | 实测 | 文档声称 | 一致 |
|---|---|---|---|---|
| 全量门禁 | `pnpm check:all` | RC=0，lint/fmt:check/check:repo/check:standards/check:gate/check:git/typecheck/test/build **9 项全 ok** | `verify-full.md:13-14` RC=0 / 9 项 | ✅ |
| 包级测试 | `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` | RC=0，`Test Files 31 passed (31)` / `Tests 636 passed (636)` | `verify-full.md:19` 31 / 636 | ✅ |
| typecheck（包） | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=0 | `verify-full.md:22` RC=0 | ✅ |
| typecheck（根） | `pnpm typecheck` | RC=0 | —（不声称） | ✅ |
| lint | `pnpm lint` | RC=0 | —（不声称） | ✅ |
| fmt:check | `pnpm fmt:check` | RC=0，**569 files** | `fix-s12.md:47` RC=0 / 569 files | ✅ |

**时间声明核实**：`git log -1 --format=%cI -- packages/` = `2026-11-22T22:21:01`（`8c1682b0`）；`252bfb7f` = `22:25:33`、`4a5203d7` = `22:30:41`，后两者只改文档（`--stat` 无 `packages/` 条目）；`git log 252bfb7f..HEAD -- packages/` 为空。故 `verify-full.md:15` 记的 22:25 **晚于**最后一次代码改动 22:21:01 —— 8.1 证据的新鲜性成立，第 3 轮 ① 的实质缺陷已消除（括注措辞另见 F1）。

### 对第 3 轮三项的逐条判定

**① `verify-full.md` 的 634 → 636** —— 结果行已为 `Tests 636 passed (636)`（`_19`），与实测逐字相同；时间 22:25 晚于 8c1682b0。**已落实**。

**② `fix-s12.md:45` 的归因** —— 用改动前后的两份全量实测对照：

| spec | 改动前（`impl-7.2.log`） | 本轮 HEAD 实测 | 差 |
|---|---|---|---|
| `tests/routes/icons.spec.ts` | 23 tests | 24 tests | +1（S12） |
| `tests/behaviors/locator.spec.ts` | 27 tests | 28 tests | +1（S2） |
| 包级合计 | `Tests 634` | `Tests 636` | +2 |

新文本「本票净增 1 例（`tests/routes/icons.spec.ts` 23 → 24）；全量自 634 起的另一例来自 S2 的 `tests/behaviors/locator.spec.ts`（27 → 28），合计 634 → 636」与上表**逐格一致**。旧文本（`4a5203d7` 前）把它全记为 icons 的 +2，确已改正。**已落实**。

**③ `fix-s2.md:22` 的 fmt 残句** —— `fix-s2.log` §5 原文：`oxfmt --check packages scripts` → 唯一命中 `packages/dsh-open-in-editor/tests/routes/icons.spec.ts`、569 files、`Command failed with exit code 1`；§6 为「仅本票四个文件 RC=0」。新文本把 RC=1 明确限定为「**在本票收口时刻**」、点名唯一命中文件、并给出「该并行改动（S12）收口后全仓复跑 RC=0」（本轮全仓 fmt:check RC=0 / 569 files 复证）。**已落实**。`635` 与 `fix-s2.log` §3「`Tests 635 passed (635)`」一致，且 `fix-s12.md:45` 已把 634→636 的增量拆解写明，不构成与最终 636 的口径冲突（635 处本身的时点限定见 F2）。

### 前几轮关键项抽验（仍成立）

- `design.md:481` `appPathViews(): Promise<readonly ReadonlyMap<string, string>[]>` 与 `windows-registry.ts:94` 声明一致；`locator.ts:326` 按序 `for (const paths of await registry().appPathViews())` 遍历，与 S2 的「有序回退」设计一致；`windows-registry.ts:249` 返回固定两项 `[用户级, 系统级]`。
- 「S12」字样：`packages/**`、`docs/limits/**`、根 `README.md`、`design.md` / `requirements.md` / `tasks.md` **零命中**（仅 `历史计划归档`、`历史计划归档` 两份历史计划文档含同名字样，与本次票号无关）。
- 死字段：`isInstalled` 在 `packages/dsh-open-in-editor/src/` 零命中；`IconsRouteDeps` 无 `editorRuntime`（`routes/icons.ts:40` 的 `makeIconStore(editorRuntime)` 是对 `iconStore` 字段的来源说明，`src/index.ts:84` 实为 `makeIconStore(editorRuntime)`，注释属实）；`RouteDeps.editorRuntime` 仍被 `routes/index.ts:35` / `:38` 传给 `makeEditorsRoute` / `makeOpenEditorRoute`，非死字段。
- `git status --porcelain` 仅 `?? .kiro/specs/…/task-back/review-fixes.md`；`git log --oneline -6` 含 `4a5203d7` / `252bfb7f` / `8c1682b0`。
- 改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；无硬编码密钥模式（`api_key|secret|password|token` 赋值形态零命中）。
- RED 证据在位：`fix-s2.log` §1（`1 failed | 27 passed (28)`，失败形状展示了 HKCU 覆盖 HKLM）；`fix-s12.log` RED（`4 failed | 20 passed (24)`，四条均为「探测轮次 = 2」）。
- 边界：`8c1682b0` 的代码面仅 `behaviors/core/locator.ts`、`behaviors/core/windows-registry.ts`、`routes/icons.ts`、`routes/index.ts` 与三份 spec，未溢出 S2/S12 声明的文件面；未新增跨边界耦合。

## FINDINGS

1. **[Suggestion] `verify-full.md:15` 的时间括注把 git 顺序说反。** 原文「2026-11-22T22:25（`252bfb7f` 之后的最后一次代码改动之后；…）」——实测 `252bfb7f`（22:25:33）**晚于**最后一次代码改动 `8c1682b0`（22:21:01），`252bfb7f..HEAD` 内 `packages/` 零改动，因此「252bfb7f 之后的最后一次代码改动」这个指称**没有对应事件**。不阻塞：判据本身（证据晚于最后一次代码改动）已由本轮回执的自跑证据独立证成（22:31 起的全量重跑仍得 636 / RC=0 / 9 项），缺陷只在措辞指向，不影响任何裁决。
2. **[Suggestion] `fix-s2.md` 的 635 缺少显式时点限定。** 「在本票收口时刻」当前只挂在同一句的 `fmt:check` 从句上；`_14` 的「净增 1 条测试，634 → 635」与 `_19` 的「包级全量 635/635 全绿」均为无限定陈述。不阻塞：`fix-s12.md:45` 已给出 634 → 636 的拆分，`verify-full.md` 给出最终 636，且本仓逐票回执本就记录各自收口时刻的计数（20+ 份 `impl-*.md` 同例），下游无「最终 = 635」的误读入口。
3. **[FYI] `tasks.md:199`（634/634）与 `validate-integration.md:7`（「控制器已给 634/634」）保留 634 不需改。** 前者是 6.3 的票面契约、后者明写为「控制器给的输入」且该文档自述「未跑任何测试」，均属时点记录，不承担最终状态断言。

## SUMMARY

第 3 轮三项全部落实且数字与实测逐格吻合（636/31、634→636 的 +1/+1 归因、fmt:check 569 files RC=1 的时点限定）；独立复跑 `check:all` RC=0（9 项）、包级 636 passed、根与包 typecheck RC=0、lint RC=0、fmt:check RC=0，rest 两条为措辞级 Suggestion，不阻塞。
