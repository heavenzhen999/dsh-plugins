---
VERDICT: APPROVED
TASK: 8
RC: 0（open-in-app-menu 51/51、service-face 12/12、client-index 21/21；lint/fmt 0）
---

# 评审记录（控制器主上下文执行）

评审者：控制器（首个子代理启动即中断，按 `kiro-review` 协议在主上下文补评）。

## 机械检查

- Tests: PASS（`open-in-app-menu.spec` 51/51、`service-face.spec` 12/12、`client-index.spec` 21/21；包级 RC=1 仅剩 10.1 承接的两文件）
- TBD/TODO grep: CLEAN
- Secrets grep: CLEAN
- Static checks: PASS（lint RC=0、fmt:check RC=0）
- Boundary: WITHIN（`open-in-app-menu.tsx` / `run-api.ts`（删）/ `client/index.ts` / 三个 spec / `tests/stubs/ui-primitives.ts`）
- RED phase: VERIFIED（`impl-8.log`）

## 逐点核实（八点）

1. **悬空依赖已清**：`src` 与 `tests` 全仓 grep，`apps-api` / `run-api` / `listOpenInApps` / `openWithApp` / `openInAppIconUrl` / `runCustomCommand` / `loadBuiltinEditors` / `openBuiltinEditor` / `resetBuiltinEditorsCache` 均无**实际导入或调用**；命中项全为注释里的历史叙述（`mount.ts:104`、`rows.tsx:230`、`editors-api.ts:4`、两个 spec 的说明文字）与 `builtin-editors.spec.ts` 里「这些符号已不存在」的负向断言（`expect(...).not.toContain`），属正确用途。
2. **候选来源**：`EDITOR_ORDER.filter(present && !TERMINAL_FAMILY.includes)` → `mergeBuiltinEditors(roster, installed)`，剔除的确是终端族集合。
3. **图标**：全走 `EditorIcon`（行 441 `size: 18`、主按钮行 502 `size: 15`）；`onError` 隐藏分支与状态已删，残留的 `onError` 是菜单**错误回调 prop**（行 62/324/409），与本条无关。
4. **自定义命令面**：菜单内无 `custom:` / `cmd:` 任何分支与条目；`run-api.ts` 已删除，全仓无引用。
5. **默认态**：两个面用**同一字面量**键 `dsh.open-in-editor.openInApp.lastApp`（`rows.tsx:70` 与 `open-in-app-menu.tsx:158`）；规则为「记忆 ∈ 可见列表 ? 记忆 : 首个」；默认态沿用菜单选中态（`selection="fill"` + 行级 `data-selected`）。
6. **失败语义**：spec 断言失败保持菜单打开、行内本地化文案、不写记忆；在飞重复点击忽略（需求 2.5）。
7. **测试判定力**：`默认态落在记忆项` 断言「恰好一行 selected 且文本 = 记忆项（不是首个）」+ 主按钮同项；`记忆不可见 → 落首个` 用终端族 `ghostty` 作记忆（恒不可见）证回落；均非恒真。`service-face` / `client-index` 的改动为语义迁移，断言未被改弱（client-index S8a/S8f/S8g 已按 7.2 新语义记录）。
8. **`tests/stubs/ui-primitives.ts` 改动必要且最小**：新增 `MenuItem.icon` 槽（真实 `Menu` 有该字段，替身原样渲染进独立 `aria-hidden` span）、`Menu.selectedId` 落成行级 `data-selected`、`danger` 注释去掉「自定义命令」旧措辞。这三处正是「图标走本地图标面」与「默认态」可断言的前提；未改替身其它语义。

## FINDINGS

1. （Suggestion）`mount.ts:104`、`rows.tsx:230`、两个 spec 的注释仍引用已删符号名作为历史说明。不影响判定，但 9.2 的文档口径改写时可一并清理。
2. （FYI）`builtin-editors.spec.ts` 保留了「旧符号已不存在」的负向断言（`not.toContain`），属防止回退的有效守卫，建议保留。

## SUMMARY

会话头菜单与官方插件、自定义命令面的最后一条运行期依赖已切断，名册/图标/打开三件事全部自持，默认态与记忆回落均有判定力断言。
