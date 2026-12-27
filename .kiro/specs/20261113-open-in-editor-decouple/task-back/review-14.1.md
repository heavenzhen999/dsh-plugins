---
STATUS: DONE
TASK: 14.1
RC: 0
EVIDENCE: task-back/review-14.1.md
---

## 变更摘要

- VERDICT: APPROVED（0 Critical / 0 Important / 0 Suggestion / 2 FYI）。
- 判据落点符合 design.md `AppRoster`（`:570`）：`visible-editors.ts:56-65` 内 `terminalHit = installed.some(∈TERMINAL_FAMILY)` → `!(terminalHit && id === TERMINAL_ROW_ID)`，在名册 × 已装之后、`mergeBuiltinEditors` 之前结算；泛化行仍受 `present.has(id)` 门约束（1.9 前提成立）。
- 唯一真源成立：`app-labels.ts` 只 `export { TERMINAL_FAMILY, TERMINAL_ROW_ID }`，`rows.tsx` 只读 `resolveVisibleEditors`；`grep -rn 'TERMINAL_FAMILY\|TERMINAL_ROW_ID' src/client` 仅命中这两处再导出与 `visible-editors.ts:20,59,61`，无第二处自算。
- 四处旧口径措辞全部就地改写（`visible-editors.ts:9`、`:44`、`app-labels.ts:10`、`rows.tsx:5`）；`grep -rn '终端族剔除\|整族剔除' src/` 零命中（残余命中只在 14.2 承接的三份测试副本）。`editor-catalog.ts:32` 未改，核对为不含「整族」表述。
- 边界：改动 3 个生产文件（AppRoster / visibleEditorIds / WorkspaceMenuRows）+ 新增 `tests/client/components/menu/visible-editors.spec.ts`，未触 14.2 的三份副本与 `OpenInAppMenu` / `service.ts`。
- 验证：单文件 RC=0（15/15）；typecheck RC=0；全包 RC=1（15 failed / 488 passed，28 文件）。
- 15 条红逐条核对成因均为「旧期望值不再成立」，无一条源于判据写错：actual 恒为「终端族成员出现、`terminal` 不出现」。

## 证据明细

### 机械检查

- Tests：`pnpm -C packages/dsh-open-in-editor test` → RC=1，`Test Files 3 failed | 25 passed (28)`、`Tests 15 failed | 488 passed (503)`；日志 `/tmp/rv141-full.log`。
- 单文件：`pnpm exec vitest run tests/client/components/menu/visible-editors.spec.ts --maxWorkers=1` → RC=0，`15 passed (15)`；日志 `/tmp/rv141-single.log`。
- Typecheck：`pnpm typecheck`（`tsc --noEmit`）→ RC=0；日志 `/tmp/rv141-tc.log`。
- TBD/TODO/FIXME/HACK/XXX grep（4 个改动文件）→ CLEAN。
- Secrets grep → CLEAN（改动只含 `TERMINAL_FAMILY` / `TERMINAL_ROW_ID` 常量引用，无凭据）。
- Boundary → WITHIN（实际改动 `< _Boundary: AppRoster, visibleEditorIds, WorkspaceMenuRows >`；新增单测为实现「可观察完成」所需，非溢出）。
- RED phase → VERIFIED（`impl-14.1.md:17`：RED RC=1 `11 failed | 4 passed`，通过项恰为 1.9 与门约束类，旧实现本已满足）。

### 15 条失败的成因分类（逐条，非仅计数）

| 文件 | 条数 | 断言实测差异 |
|---|---|---|
| `tests/client/components/menu/open-in-app-menu.spec.tsx` | 9 | `['Cursor','Ghostty']` vs 旧期望 `['Cursor']`（8 条逐个成员）；组断言 actual `['Cursor','Ghostty','iTerm2']` vs 旧期望 `['Cursor','终端']` |
| `tests/client/components/menu/service-face.spec.tsx` | 5 | id 集合 actual `['cursor','qoder','zed','ghostty']` vs 旧期望 `['cursor','qoder','zed']`（4 条）；行数 actual 5 vs 旧期望 4（1 条）；行集合 actual `['Finder','Zed','Ghostty', …]` vs 旧期望 `['Finder','Zed','Copy directory']`（同一组 5 条含此条，见日志 `:1274`） |
| `tests/client/components/menu/workspace-menu.spec.tsx` | 1 | id 集合 actual 含 `ghostty`，旧期望不含 |

- 判读：全部为「终端族成员从「不出现」反转为「成行」」，即需求 1.8 的目标行为；没有任何一条的 actual 呈现「终端族命中却仍出现 `terminal`」或「family 成员缺失」。`terminal` 行在 family 命中的场景一律不出现（`['Cursor','Ghostty','iTerm2']` 内无 `终端`）。
- 结论：15 条红确属 14.2 承接的旧期望值，不属于本票生产行为被改坏。

### 需求与设计一致性

- 需求 1.8（`requirements.md:28`）：成员成行 + 泛化行不出现 —— 由 `visible-editors.spec.ts:24-42`（含 `it.each(TERMINAL_FAMILY)` 8 项与整族）守护。
- 需求 1.9（`requirements.md:29`）：仅装 `terminal` 或 `terminal` 存在且族无交集时保留 —— `:44-52` 守护；`terminal` 未装时不出现（`:54-62`），符合票面「泛化行仍受名册 × 已装门约束」。
- design.md `:570` 规定的顺序（名册 × 已装 → 条件剔除 → 位置替代合并）与 `:565` Intent 一致；实现未把判据下推给渲染层（design `:570` 明令「判据不得复制到渲染层或各菜单」）。
- design.md `:659`（WorkspaceMenuRows 只读结算）未被破坏：`rows.tsx` 仅改 docstring 一个字面。
- 测试有效性（反向验证）：若回退为整族剔除，`:24-42` 全红；若改为「恒保留 terminal」，`:24-42` 红；若去掉 `present.has` 门（terminal 常驻），`:54-62` 红 —— 三向均可区分。

### FYI（不阻塞）

1. `editor-catalog.ts:32` 的 `TERMINAL_ROW_ID` 定义注释仍写「终端系列任一命中时**仅在渲染阶段**剔除该行」，未提「否则保留」的回退语义；票面明定该处「已是新口径，只核对不改」，故不作为驳回依据，后续若修订措辞可补「否则该行作为回退形态保留」。
2. `impl-14.1.md:4` 的 `EVIDENCE` 写成了仓库根相对路径（`.kiro/specs/.../task-back/impl-14.1.log`），而本仓约定为相对 `{spec}/` 的 `task-back/impl-14.1.log`；仅影响按路径拼接取证的便利性，内容与 RC 均已由本次复跑独立证实。
