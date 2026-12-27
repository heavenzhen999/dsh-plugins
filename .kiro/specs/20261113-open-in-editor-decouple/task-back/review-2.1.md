---
VERDICT: APPROVED
TASK: 2.1
RC: 1
EVIDENCE: task-back/review-2.1.md
---

## 机械检查（本轮独立实测）

| 检查 | 结果 |
|---|---|
| Tests | 包级 **RC=1**：`Test Files 2 failed \| 27 passed (29)`、`Tests 24 failed \| 484 passed (508)`。本票三文件全绿：`editors-core 18/18`、`routes/index 7/7`、`editor-catalog 13/13`。红点全在 `settings-card.spec.tsx`（23）与 `smoke.spec.ts:52`（1），归 6.1 / 10.1 |
| Typecheck | **RC=2 / 31 条**，聚合仍为 `settings-card.spec.tsx` 18、`open-in-editor-settings-card.tsx` 10、`src/index.ts` 2、`tests/behaviors/index.spec.ts` 1；本票 5 文件零 TS 错 |
| Lint（`pnpm lint`） | **PASS，RC=0**（上轮 Critical 已消） |
| Format（`pnpm fmt:check`） | PASS，RC=0，571 文件 |
| `check:repo` | PASS，RC=0（18 段 / 9 包） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN — 5 文件各 0 |
| 硬编码密钥 | CLEAN — 命中仅为 `PATH_TOKEN` 标识符，非凭据 |
| Boundary | WITHIN（`EditorRuntime`）；`editor-catalog.ts` 由 `tasks.md:209`「2.1 可顺手项」授权，1 行字符串 + 2 行注释 |
| `protocol.ts` 是否被越界改 | **未改** — `git status --porcelain` 无该文件 |
| RED 阶段 | **VERIFIED** — `task-back/impl-2.1.log`（77 行原始 vitest 输出，09:43:20），含 P2/P3 两条真实断言差异 |

## 五项 REMEDIATION 逐条核验（独立复核，不采信自述）

1. **删 `candidatesOf`** — 已删（`tests/routes/index.spec.ts` 现无该符号）；`pnpm lint` 实测 **RC=0**。`FIRST_CANDIDATES` / `ALL_CANDIDATES` / `ALL_RESOLVED` / `expandedArgsOf` 均有用例消费，无新僵尸。
2. **`expandTemplate` 函数式替换** — `editors.ts:87` = `arg.replaceAll(PATH_TOKEN, () => cwd)`；`editors-core.spec.ts:252`（P2 `$&`）、`:258`（P3 `$$`）**用字面量断言**而非重算。**反向变异实测**：临时改回 `replaceAll(PATH_TOKEN, cwd)` → `2 failed | 16 passed`，恰是 P2/P3 两条同时红；还原后 shasum 逐字节相同。断言是真断言。
3. **RED 证据** — `task-back/impl-2.1.log` 为未加工的 vitest 输出，含 `expected [ '--working-directory=/ws/a$b' ] to deeply equal [ '--working-directory=/ws/a$$b' ]` 这类原始差异，非事后补写。
4. **首段 RC 改真值** — `impl-2.1.md:4` 现为 `RC: 1`；`:23` 明写「回执首段的 RC 取本行，不取子集口径」，三文件子集口径移入 `## 证据明细` 并标注「子集口径，非包级」。失真已消。
5. **`asWireId` 注释指向 2.2** — `editors.ts:55-63` 明列「扩到名册全量 id 值域（更名 `EditorId`，旧名留别名）不在本任务边界，由 `tasks.md` 的 2.2 承接」且指出该票 `_Boundary_` 含 `protocol.ts`。与修订后的 `tasks.md:35,37` 逐字对得上。
6. **`protocol.ts` 的 `name` 注释** — 未越界改动（正确），改在 `displayNameOf` 注释（`editors.ts:66-73`）里点明「`BuiltinEditorStatus.name` 字段注释仍写『host 侧给定显示名』，与『恒等于 id』相反，修正归 2.2」，不留误导。

## 2.2 边界修订是否足以承载（lead 问）

`tasks.md:35` 新增「`shared/protocol.ts` 的 `BuiltinEditorId` 扩到名册全量 id 值域（更名 `EditorId`，旧名留作别名），并修正 `BuiltinEditorStatus.name` 的注释口径」+ `:37` `_Boundary_` 加 `protocol.ts` —— **代码面已足**，`asWireId` 有归属。

**仍有一处同链缺口（Important，不影响 2.1 放行）**：`tests/shared/protocol.spec.ts:214` 钉 `expectTypeOf<BuiltinEditorId>().toEqualTypeOf<'qoder'>()`（另 `:221`、`:249` 用该类型做结构断言）。2.2 改 `protocol.ts` 后此文件必红，而 `tasks.md` 里 `protocol.spec.ts` 只在 `:152` 的版本 lockstep 语境被顺带提到，**2.2 的 `_Boundary_` 不含它，列举「受影响断言」的 10.1 也未点名它**。与 1.2 评审同一形态（红点靠 10.1 的宽口径 `_Boundary: 包内测试面_` 兜底）。修法：`tasks.md:36` 的可观察完成追加「`tests/shared/protocol.spec.ts` 的 `BuiltinEditorId` 类型钉点同步更新」，或 10.1 的迁移列举加点名。**改 tasks.md 即可，不动 2.1 代码。**

## 整改是否引入新问题

- `tests/routes/index.spec.ts:127-129` 的 `expandedArgsOf` 改为函数式替换，与运行时同口径。**这是独立期望值构造，不是同义反复**——实测变异：把 `args: expandTemplate(spec.args, cwd)` 改成 `[...spec.args]` → `index.spec` 红（`1 failed | 6 passed`），证明断言仍在钉「模板确实被展开」这一行为。**Suggestion**：qoder 的 `args` 只有 `['{path}']`，该处可直接写字面量 `[WORKSPACE]`，彻底断开测试与实现的算法共享。
- 无新占位标记、无新 import 越界、无越界改 `protocol.ts`；`editor-catalog.ts` 与 `editor-catalog.spec.ts` 的改动与上轮逐字相同，未夹带。

## 遗留（不阻断本票）

1. **FYI — 探测负载**：单次 `detect()` 由 1 次 probe 变为 35 项 × ≤3 候选（全败时 102 次）。client 侧 `loadBuiltinEditors` 有模块级记忆化，每会话一次；`routes/index.spec.ts` 已把「每请求现探」钉成精确序列，性能与语义均在可接受范围。
2. **FYI — `tried` 语义扩张**：全败时 `detail.tried` 为完整候选序列而非单项，类型 `string[]` 与键名未动、`detail` 不进用户文案；建议把任务卡「各自的码与 detail 不变」就地改写为「码与 detail 形状不变，`tried` 为该 id 的完整候选序列」。
3. **FYI — `editors.ts:114-115`** `editorSpecOf(id) === undefined` 时静默按「未装」跳过。1.1 已用单测守键集相等，此分支把「名册/规格表不一致」吞掉；不改，仅记录。

## 结论

六条整改（含 lead 指示的第 6 条）全部真落地，无新增 Critical/Important 于本票边界内；`RC=1` 与 `typecheck RC=2` 的残留项与其承接声明逐项吻合。**APPROVED。** 2.2 边界修订足以承载代码面归属，`protocol.spec.ts` 类型钉点请在 2.2 或 10.1 补点名。

## 过程事故记录（保留，供纪律沉淀）

**第一次（已闭合）**：2026-11-19 00:xx 做反向变异验证时，对 `editors.ts` 打临时补丁后用 `git checkout --` 还原，**误清了实现者未提交的改动**。随即按当时 `git diff` 全文重建补丁并 `git apply` 还原：还原前后 shasum 均为 `e8f54918b8a70c7630fe340a9d6e452aa7ba646c`、`git diff --stat` 与事故前一致、三文件复跑 `RC=0`。lead 已独立核实。

**第二次（本轮，零损失）**：两次变异验证均改用「先 `cp` 到 `/tmp` 备份 → 变异 → 跑测试 → `cp` 回 → `shasum` 逐字节比对」流程，未使用任何破坏性 git 命令。实测 `RESTORED_IDENTICAL` 两次。

**纪律**：对未提交的实现改动做变异验证，一律先复制到工作区外备份，禁止用 `git checkout --` / `git restore` 当还原手段；看旧版本用 `git show HEAD:<path>`。
