---
STATUS: APPROVED
TASK: 1.1
RC: 1
EVIDENCE: task-back/review-1.1c.md
---

## 核查摘要

第三轮判定：**前两轮的三条阻塞项全部闭环，四条不变量真实成立，本票通过**。

- 第 1 轮理由①（注释断言 ≠ 单测断言 ≠ `design.md:395`）：现三处同口径。`src/shared/editor-catalog.ts:9-11` 写「组归属的唯一真源是 `group: 'terminal'` 标记，`TERMINAL_FAMILY` 是它的另一种读取（单测守两集合相等）」；`tests/shared/editor-catalog.spec.ts:223-235` 断 `idsInGroup('terminal')` 与 `TERMINAL_FAMILY` 双向 `toEqual` + `Set` 相等；`design.md:395` 保留「相等」。实测两侧各 8 项且逐项相同，等式真实成立，跨票死锁解除（第 1 轮理由②的 1.5 边界死锁随之不存在）。
- 第 1 轮理由②（1.5 边界不含 EditorCatalog 死锁）：删行后 8 = 8，「相等」不再需要真子集退让，`tasks.md:36`（1.5）的「补集合不变量断言」已由本票落地，无残留死锁。
- 第 2 轮理由①（`spec.ts:14` 35 项）：已改 34，且同文件 `:5` 的「其余 31 项」与 `:155` 断言标题同数。两文件内 `grep -c '35'` = **0**。
- 第 2 轮理由②（`design.md:165` 称 `app-labels.ts` 不改）：已改为「改：再导出清单去掉已退役的 `TERMINAL_ROW_ID`」，且 `tasks.md:114` 显式点名该文件；其 TS2305 归 6.1。
- 第 2 轮理由③（7 处 src「35 项」注释无票承接）：`tasks.md:114` 逐处点名 7 个点位，`:117` 边界含「源码中 7 处『35 项』注释」。
- 前提二（`terminal` 二义消歧）已按裁决执行：`design.md:386/447/698`、`tasks.md:13`（1.2「Finder、Terminal」）跟 `.app` 路径、覆盖根、`app` 定位器挂钩，属 Terminal.app，**不判残留**（`tasks.md:115` + Implementation Notes 第 2 条已登记）。

## 证据明细

### 机械检查（本轮实测，非采信自报）

| 检查 | 命令 | 结果 |
|---|---|---|
| 全包测试 | `CI=true pnpm -C packages/dsh-open-in-editor test` | RC=1；`Test Files 14 failed \| 14 passed (28)` / `Tests 67 failed \| 444 passed (511)`，与实现者自报逐项一致 |
| 名册单测 | 同上 | `tests/shared/editor-catalog.spec.ts` **PASS 25/25** |
| typecheck | `CI=true pnpm -C packages/dsh-open-in-editor typecheck` | RC=2；26 条 = TS2339×20 + TS2305×5 + TS7006×1 |
| 格式门 | `npx oxfmt --check` 三文件 | RC=0 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 三文件 | CLEAN |
| 密钥 | `grep -rniE 'api[_-]?key\|secret\|password\|BEGIN (RSA\|OPENSSH)'` | CLEAN |
| RED | `task-back/impl-1.1.red.log` | VERIFIED：`Test Files 1 failed (1)` / `Tests 13 failed \| 12 passed (25)`，四条不变量在旧实现下全红 |
| 边界 | `git status --porcelain` | 代码 3 文件：`src/shared/editor-catalog.ts`、`tests/shared/editor-catalog.spec.ts`（EditorCatalog 内）；`tests/client/components/menu/app-labels.spec.ts`（边界外，C1 删常量后的编译连带，已登记） |

### 逐条核实（对回执要点 1–5）

1. **三处同口径**：成立，见上「核查摘要」第 1 条。
2. **名册实况**：`EDITOR_ORDER` 34 项、`Object.isFrozen` 真（`:137`）；`indexOf('vscode')===3`、`indexOf('cursor')===4`、`at(-1)==='qoder'`（`:141-144`、`:180-183`）；`EDITOR_SPEC_LIST` 34 个 `id:`、13 个 `group:`（5 `editor` + 8 `terminal`），无组 21 项，`grouped.size===13`（`:210`）与 `design.md:371-373` 三行表逐项相同；`TERMINAL_FAMILY` 8 项且与 `group:'terminal'` 逐项相等；`EDITOR_SPECS` 原型为 `null` 且有 `constructor/toString/__proto__` 用例（`:295-303`）。
   `TERMINAL_ROW_ID` 在**名册本体零残留**（无 `id: 'terminal'`、无该导出，`editorSpecOf('terminal')`/`groupOf('terminal')` 双 `undefined`，`:161-166`）；消费方残余（`app-labels.ts:15`、`visible-editors.ts:20,61`、三个菜单 spec）逐处有票：6.1（`tasks.md:110,114`）、6.3（`:126-132`）。
3. **基数自洽**：两文件内 `35` 零命中；`src` 三处（`:5` 34 / `:91` 34 = 余 33 + `qoder` / `:156` 34）互相一致；`spec` 四处 34（`:16/:32/:72/:137`）与两处 31（`:6/:155`）一致（31 = 34 − vscode − cursor − qoder，与 `:155` 的 `strip` 断言同数）。
4. **`app-labels.spec.ts`**：只做编译层最小改动——删 `TERMINAL_ROW_ID` 的 import / 别名 / 引用 / 一例断言，`not.toContain(TERMINAL_ROW_ID)` 换字面量 `'terminal'`，文件头同步；`OFFICIAL_IDS`（`:17-52`）与 35 项期望未动（仍红，Implementation Notes 第 3 条归 6.1/6.3）。
5. **四条不变量**：顺序例外（`:141-149` 精确顺序 + `:155-159` 31 项保序）、Qoder 末位、组只在同组成员上（双向 + 越界 + 交叠）、无位置替代标记（`hasOwnProperty` 全覆盖 + `/replac/i` 兜底 + `RETIRED_CONSTANTS` 导出面零命中 + 扁平字段退役）全部真实且能在实现缺失时失败（RED 已证）。

### 失败面承接核对（67 例）

6.1 四文件（`locales` / `protocol` / `editors-api` / `icon`）＋ 6.3 五文件（三份菜单 spec、`service-face`、`visible-editors.spec`、`app-labels.spec`）＋ 5.1/5.2 三份路由 spec ＋ 2.x–4.x 两文件（`editors-core`、`icons.spec`）。26 条 TS 错误同分布：`editors.ts`/`icons.ts` → 4.1/4.2；`app-labels.ts`/`visible-editors.ts` → 6.1；其余测试 → 6.3/4.x。**无跨票死锁，无无票红点**，符合 `tasks.md:38` 与 1.5 的中间态约定。

### FINDINGS

1. **FYI** — `requirements.md:12`「对 `vscode` 与 `cursor` 两项作例外……其余 33 项顺序不变」：C1 后名册 34 项，扣除两项应为 32（`design.md:64`、`tasks.md:7` 的同一句式可按「只移动 `vscode` 一项、其余 33 项保相对序」读通，故仅 `requirements.md:12` 的算式略有歧义）。行为由 `spec.ts:141-159` 精确钉住，无执行歧义，不阻塞。
2. **FYI** — `EDITOR_SPECS` 键类型 `Readonly<Record<string, EditorSpec>>` 宽于 `design.md:350` 的 `Record<EditorId, EditorSpec>`；属 `20261113` 沿袭，已由 `tasks.md` Implementation Notes 第 1 条登记，本票不改。
3. **FYI** — `tests/client/components/menu/app-labels.spec.ts` 的改动溢出 `_Boundary: EditorCatalog_`，理由是 C1 删常量后的编译连带（否则该文件连编译都不过），且未偷改任何期望语义（`OFFICIAL_IDS` 与 35 项断言原样保留待 6.3）。

4. **FYI** — `tasks.md` 的 `## Implementation Notes` 落在 `:165`，**插在 8.2（`:158-163`）与 8.3（`:171-175`）之间**，把收尾任务列表截成两段；同文件行数 166 → 175，`read-index.md:48` 登记的行数与 8.3 行区间也随之失真。属控制器文档结构问题，不影响任何判据。

### REMEDIATION

无阻塞项。可选（均不属本票，归控制器）：① `requirements.md:12` 的「其余 33 项」在 C1 后建议改为「其余 32 项」，或写成「`vscode` 单项前置、其余 33 项相对序不变」，由控制器在 6.1/8.1 改文档时顺带统一；② 把 `tasks.md` 的 `## Implementation Notes` 移到文件末尾（8.3 之后），并同步 `read-index.md:48` 的行数。
