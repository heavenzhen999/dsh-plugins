---
VERDICT: APPROVED
TASK: 6.1
ROUND: 2
---

# 评审 6.1 第 2 轮 · 组内去重取代终端族剔除

## 核查摘要

机械核查（worktree `auto-44ad1e42`，基线 HEAD=`0af0c257`，评审对象 = 未提交工作区）：

- Tests: **FAIL-as-expected**，`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，**24 failed / 607 passed / 631 tests**，全部落在三处菜单面：`open-in-app-menu.spec.tsx` 8 / `service-face.spec.tsx` 7 / `workspace-menu.spec.tsx` 9 —— 与控制器预期（24 / 631 / 8-7-9）逐数吻合，菜单面外零失败。
- Static checks: **PASS**，`typecheck` RC=0（零输出）；`pnpm fmt:check` RC=0。
- TBD/TODO grep: **CLEAN**（15 个改动文件零命中；`PENDING_6_3` 属具名占位、有票面理由）。
- Secrets grep: **CLEAN**（全量 diff 目视，无密钥/凭据）。
- Boundary: **WITHIN** —— `git status --porcelain` = 13 改 + 2 删，逐文件落在 `_Boundary:_`（VisibleEditors / 位置替代退役 / app-labels 再导出面 / 四处基数断言 / 源码 7 处「35 项」注释）；另有 `task-back/*.md` 未跟踪交付物。`EditorCatalog` 本身未动（`TERMINAL_ROW_ID` 早在 `67cdd97d` 删除，本票只清引用）。
- Boundary audit: **CLEAN** —— 无新增跨边界依赖；`TERMINAL_FAMILY` 在 `src/` 只有 catalog 定义 + `app-labels.ts` 再导出，无第二套剔除判据。
- RED phase: **VERIFIED**（变异证据见下「测试有效性」）。

### 上一轮两条 Important 的独立复核

**① `app-labels.spec.ts`（已修，且可证伪）**
- `OFFICIAL_IDS` 第 4/5 项实测为 `cursor`,`vscode`，与官方真源 `ui-open-in-app/src/client/applications.ts:9-10` 原序一致（官方 34 项含 `app.terminal`，删后 33 项）；注释三处自洽（「逐字镜像官方原序」+「本包实现层把 vscode 前置，本副本不跟随实现序」），上一轮的自相矛盾已消失。
- 首例按 `tasks.md:174` 的**单测侧 31 项**口径（34 − `vscode`/`cursor`/`qoder`），不是换数改绿；新增用例钉「仅一处例外」。
- 可证伪性我自己做了三次变异（只改 `src/shared/editor-catalog.ts` 的 `EDITOR_ORDER`，每次跑完即还原，`diff` 逐字节一致）：
  - 交换 `vscode`/`cursor` → `app-labels.spec.ts` **2 failed**，含「顺序例外仅一处」`expected 4 to be less than 3`；
  - 交换非例外对 `windsurf`/`zed` → **3 failed**，含「余 31 项与官方原序逐项相等」；
  - 还原后 **11 passed**。

**② 两份菜单 spec（按控制器裁决判定，符合）**
- `workspace-menu.spec.tsx`：`rowsFor()` 的期望算法已回退为删除已删符号分支后的最小式 `editors.length + 1`，注释明写「期望值**未**按组内去重重算（票面把菜单断言归 6.3）」；同组多装三处改引用具名占位 `ROWS_CURSOR_QODER_PENDING_6_3 = 3`——**值仍是旧口径原值 3，断言未被改写**，只换名字。
- 该占位**真的显式红**：包级日志里 4 条 `AssertionError: … to have a length of 3 but got 2`（零注入门 / 内置编辑器呈现 ×2 / 打开接线）；`grep "\.skip|\.todo|xit("` 三文件零命中，非 skip、非注释、非恒真。
- 与票面「中间态可红、6.3 恢复」一致；6.3 待办在常量注释与 `impl-6.1.md` 两处登记。
- `open-in-app-menu.spec.tsx`：diff 只删 `TERMINAL_ROW_ID` 的 import、两处 `queryByText(tOf(TERMINAL_ROW_ID))` 断言、以及整例「已装泛化「终端」行且终端族无成员 → 该行保留」（该行为已退役）；其余期望一字未动 —— 纯编译面清理 + 退役用例。

**③ 基线** `impl-6.1.head-baseline.log` 实测 **25 failed / 616 passed / 641 tests**；与用例数算术自洽（631 − 11 现 `app-labels` + 10 HEAD `app-labels` + 11 已删 `builtin-editors.spec` = 641）。成立。

**④ 留 `vscode`** `requirements.md:90` 与名册序（`vscode`#3 < `cursor`#4）一致；`visible-editors.spec.ts:30`（Cursor 与 VS Code 同装 → 只留 VS Code）实测通过。票面括注写反，实现正确。

**⑤ `icon-paths.ts:182`** 的 `terminal` 线稿条目本票未动（`git status` 无该文件），已在 `impl-6.1.md:117` 登记给 6.3 / 8.1。

### 测试有效性（防自证）
删掉 `visible-editors.ts` 的 `claimed.has/claimed.add` 两行 → `visible-editors.spec.ts` **7/16 红**；还原 → 16 全绿。判据测试确实钉住行为。

### 抽验通过项
判据只在 `visible-editors.ts:52-67`；三签名与 `design.md:630-636` 逐字一致（含既有默认参数 `remembered: string | null = null`）；需求 7.1–7.7 由该 spec 16 例逐条承载（7.2 / 7.3 / 7.4×3 / 7.5×2 / 7.6×2 / 7.7×2 + 空表 + 默认项）；位置替代退役为整文件删除（`builtin-editors.ts` 55 行、`builtin-editors.spec.ts` 162 行），非空壳；「35 项」在 `src`/`tests` 零命中（仅 README.md:6,54，归 7.2）。

## FINDINGS

1. **[Suggestion]** `tests/client/components/menu/open-in-app-menu.spec.tsx` 的 describe 标题与部分用例名仍是「终端条件剔除（需求 1.8 / 1.9）」，而实现已改为组内去重；本轮 diff 只删断言、未改名，同一文件里「剔除」与「去重」两种口径并存。6.3 重算该文件时一并改名即可。
2. **[Suggestion]** `ROWS_CURSOR_QODER_PENDING_6_3` 只登记在 `impl-6.1.md` 与常量注释，`tasks.md` 的 6.3 票面未点名该常量。建议控制器在 6.3 的派发文本里带一句「按常量名搜到即替换为 2」，避免 6.3 只按「行集合」理解而漏掉「同组多装三处期望 3→2」。
3. **[FYI]** `tests/client/i18n/locales.spec.ts` 的官方镜像表删掉了 `app.terminal`：官方名册（`applications.ts:35`）仍有该键，故「逐字镜像官方」在字面上已窄化为「按本包名册裁剪后的官方值」；文件内注释（:4-6、:77-79）已说明，不属于弱化断言。
4. **[FYI]** `src/client/components/workspace-menu/rows.tsx` 仅 3 处注释（判据描述由「终端条件剔除」改为「组内去重」），无行为改动。

## SUMMARY

上一轮两条 Important 均已按要求整改并可机械证伪（变异实测红/还原绿），基线数、留 `vscode`、`icon-paths` 遗留登记全部核对成立，改动面 13 改 + 2 删全在票面边界内，仅剩两条 Suggestion 交 6.3 收口。
