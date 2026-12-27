---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.md
---

# 6.1 第 1 轮整改（评审 REJECTED → 整改）

## 变更摘要

- **①** `tests/client/components/menu/app-labels.spec.ts`：`OFFICIAL_IDS` 第 4/5 项还原为官方原序 **`cursor, vscode`**
  （真源 `DSH/packages/client/ui-open-in-app/src/client/applications.ts:9-10`）；注释改为「逐字镜像官方**原序**」，
  并注明「本包在实现层把 `vscode` 前置，见 `src/shared/editor-catalog.ts` 的 `EDITOR_ORDER` 第 4/5 项」。
- **①** 首条用例按 `tasks.md:174` 单测口径重写：`EDITOR_ORDER` 剔除 `vscode` / `cursor` / `qoder` 后的 **31 项**
  与「官方原序剔除同三项」的 31 项逐项相等。
- **①** 新增独立用例「顺序例外仅一处」：`EDITOR_ORDER.indexOf('vscode') < indexOf('cursor')`；官方副本仍为
  `cursor` 在前（未被实现序污染）；把这一对调回官方序后与 `[...OFFICIAL_IDS, 'qoder']` 逐项相等——
  故「仅一处例外」可证伪。
- **②** `workspace-menu.spec.tsx`：保留 `TERMINAL_ROW_ID` 的编译面清理，但**撤掉**上一轮的期望算法重算
  （`rowsFor()` 不再被当作去重后的导出式）；改为「旧口径残形 + 6.3 待重算」的显式标记（形态见下「遗留」）。
- **②** `open-in-app-menu.spec.tsx` 维持上一轮形态：删 import、删两处引用已删符号的断言、删整例
  「已装泛化「终端」行且终端族无成员 → 该行保留（需求 1.9）」——纯编译面清理 + 退役用例，属 `tasks.md:114` 授权。
- **③** 基线更正：HEAD（`0af0c257`）实测 **25 failed / 616 passed / 641 tests**，`app-labels.spec.ts` 在 HEAD 版
  **原本就红 5 例**；故「25」成立，上一轮回执把它拆成「13 菜单 + 11 builtin + 1 protocol」是错的（见证据）。
- **④** 实现与名册序、`requirements.md:90` 一致：`cursor` + `vscode` 同装时**留 `vscode`**；票面括注未改。
- **⑤** `src/client/components/menu/icon-paths.ts:182` 的 `terminal` 源条目不可达，登记边界外遗留，本票不动。

## 证据明细

### HEAD 基线（本轮新测，临时 detached worktree @ `0af0c257`，已删除）

`npx vitest run --maxWorkers=1`（全包）= **25 failed / 616 passed / 641 tests**，分布：

| 文件 | 红 |
|---|---|
| `app-labels.spec.ts` | 5 |
| `locales.spec.ts` | 2 |
| `editors-api.spec.ts` / `icon.spec.tsx` / `protocol.spec.ts` | 各 1 |
| `open-in-app-menu.spec.tsx` | 4 |
| `service-face.spec.tsx` | 6 |
| `visible-editors.spec.ts` | 2 |
| `workspace-menu.spec.tsx` | 3 |

日志：`task-back/impl-6.1.head-baseline.log`（单项复核 `impl-6.1.head-baseline.app-labels.log`：5 failed / 5 passed）。
`builtin-editors.spec.ts` 在 HEAD **零红**——上一轮回执的「25 = 13 菜单 + 11 builtin + 1 protocol」拆解不成立，
基线数量本身（25，与 `tasks.md:191` 一致）没错。

### 本轮验证（fresh，改后一次跑全量）

| 命令 | RC | 结果 |
|---|---|---|
| `pnpm -C packages/dsh-open-in-editor typecheck` | **0** | `tsc --noEmit` 零输出 |
| `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | 1 | **24 failed / 607 passed / 631 tests** |
| `pnpm fmt:check` | **0** | 先 `pnpm fmt` 修了 `app-labels.spec.ts` 的 printWidth=120 断行 |

失败分布：`open-in-app-menu.spec.tsx` 8 / `service-face.spec.tsx` 7 / `workspace-menu.spec.tsx` 9 —— **24 条全在三处
菜单面**（归 6.3），菜单面外零回归。测试数 630 → 631 的唯一来源是 ① 新增的独立用例（11 例全绿）。
原始输出：`task-back/impl-6.1.log`。

### ①「仅一处例外」现在可证伪（逐条对应 REMEDIATION 1）

- 官方副本未受实现序污染：`OFFICIAL_IDS.indexOf('cursor') < indexOf('vscode')`。
- 名册侧：`EDITOR_ORDER.indexOf('vscode') < indexOf('cursor')`。
- 剔除三项后 31 ≡ 31 → 其余项相对顺序无漂移（任一官方序变名册序、或名册多一处换位即红）。
- 调回这一对后 ≡ `[...OFFICIAL_IDS, 'qoder']` → 除这一对外无其它换位（绝对位序被钉住）。

### 四条结算单测核实（判据本轮未动，沿用上一轮）

| 票面要求 | 用例 |
|---|---|
| 编辑器组 Qoder vs VS Code | `7.2：Qoder 与 VS Code 同装 → 只留名册靠前的 VS Code，Qoder 不出行` → `['vscode']` |
| 编辑器组 Cursor vs VS Code | `7.3：Cursor 与 VS Code 同装 → 只留名册靠前的 VS Code，Cursor 不出行` → `['vscode']`（另有「组内全装只留 vscode」「组内只有 Qoder 已装 → Qoder 自成一行」） |
| 命令行组多终端 | `7.5：装了多个具体终端 → 只留名册靠前的那个，输入顺序不影响结果`（`iterm,ghostty` → `ghostty`；`konsole,gitbash` → `gitbash`） |
| 命令行组全未装 | `7.6：一个具体终端都未装 → 该组零行`、`7.6：已退役的泛化「终端」id 即便出现在探测结果里也不成行` |
| 组内全未装 | `组内全未装（需求 7.4）` 三例 |
| 无组 | `7.7：无组行各自按名册顺序出现，彼此不互相隐藏`、`无组行与组内行互不隐藏`、空表 / 名册外 id |

签名保持（`design.md:630-636`）：`visibleEditorIds` / `resolveVisibleEditors` / `defaultEditorId` 三签名逐字未改。
需求 7.1–7.7 的实现位与本票承接面与本轮未变，见 `visible-editors.spec.ts`（16 例全绿）。

### 遗留（供 6.3 复核，与控制器裁决 ② 逐条对齐）

**改动行与必要性**

1. `tests/client/components/menu/open-in-app-menu.spec.tsx`
   - `:27` import 去掉 `TERMINAL_ROW_ID`（`TERMINAL_FAMILY` 保留）；
   - `:318-328`（「装了终端族成员」用例）与 `:330-339`（`it.each(TERMINAL_FAMILY)` 用例）各删一处
     `queryByText(tOf(TERMINAL_ROW_ID))` 断言；
   - 删除整例「已装泛化「终端」行且终端族无成员 → 该行保留（需求 1.9）」。
   - 必要性：`TERMINAL_ROW_ID` 已从名册删除，任何引用必然编译失败（`tasks.md:114` 授权本票承接 5 条 typecheck）；
     该整例断言的正是已退役的泛化行（需求 1.9 随 7.6 退役），保留即无法成立。
2. `tests/client/components/menu/workspace-menu.spec.tsx`
   - `:30` import 删 `TERMINAL_FAMILY, TERMINAL_ROW_ID`（`TERMINAL_FAMILY` 仅被 `rowsFor` 的旧分支使用，
     分支删除后成未用导入）；
   - `:138-149` `rowsFor()`：删除「终端族命中则减 1」分支，注释写明「期望值**未**按组内去重重算，票面把菜单断言归 6.3」；
   - 新增 `:151-158` 具名占位常量 `ROWS_CURSOR_QODER_PENDING_6_3 = 3`，注释含「**6.3 待重算**」；
   - `:524`、`:1053`、`:1262`（原 `rowsFor([CURSOR, QODER_FIXTURE])` 三处）改引用该占位常量。

**本票选择的形态（两种允许口径都用了，各司其职）**

- `rowsFor()`：采用「保留原式计算并在注释指明 6.3 重算」——原式减去已删符号分支后只能落成「条数 + 1」，
  本票**不**把它当去重口径的闭式，注释显式声明未重算。
- 同组多装（`[CURSOR, QODER_FIXTURE]`）的期望：采用「直接引用一个待 6.3 替换的具名常量」——
  值仍为旧口径的 3，用例以 `expected … to have a length of 3 but got 2` **显式失败**，不静默变绿
  （实证见 `task-back/impl-6.1.log` 中「已装集合变化在下次装配生效」用例）。

**6.3 需要做的**

- 把 `ROWS_CURSOR_QODER_PENDING_6_3` 替换为去重口径的 **2**（1 编辑器行 + 1 复制行），并将同批用例里
  「Qoder 行在 / VSCode 行被位置替代隐藏 / 泛化终端行让位」类断言改写为需求 7.1 / 7.3 的去重口径；
- 决定 `rowsFor()` 是否改为按去重结果推导（若改，须独立于装配输出，避免自证）；
- 复核上面两份菜单 spec 的全部改动行。

### 边界外遗留（本票不动，登记给 6.3 / 8.1）

- `src/client/components/menu/icon-paths.ts:182` 仍有 `terminal` 线稿条目；`ICON_TABLE` 由 `EDITOR_ORDER` 重建，该条目不可达。
- `src/behaviors/core/editors.ts:4,82` 与 `src/routes/open-editor.ts:14` 已无「35 项」口径（前票已改），本票未做空改动。
- `tests/behaviors/locator.spec.ts` 与 `design.md` 的 macOS Terminal.app 口径未改。

### 代码路径清单（本票累计，含本轮整改）

- 改（src）：`src/client/components/menu/visible-editors.ts`（判据 + 注释）、`src/client/components/menu/app-labels.ts`（去 `TERMINAL_ROW_ID`
  再导出、34 项口径）、`src/shared/protocol.ts:30`、`src/client/i18n/index.ts`（17/91 注释、删 `appTerminal` 键与 zh/en 值）、
  `src/client/components/workspace-menu/rows.tsx`（3 处判据注释）。
- 删（src）：`src/client/components/menu/builtin-editors.ts`。
- 改（tests，本轮）：`tests/client/components/menu/app-labels.spec.ts`（①②）、`tests/client/components/menu/workspace-menu.spec.tsx`（②）。
- 改（tests，上一轮保留）：`tests/client/components/menu/visible-editors.spec.ts`（重写 16 例）、`tests/client/i18n/locales.spec.ts`、
  `tests/shared/protocol.spec.ts`、`tests/client/components/menu/editors-api.spec.ts`、`tests/client/components/menu/icon.spec.tsx`、
  `tests/client/components/menu/open-in-app-menu.spec.tsx`（仅编译面清理 + 退役用例）。
- 删（tests）：`tests/client/components/menu/builtin-editors.spec.ts`。
