---
VERDICT: REJECTED
TASK: 6.1
RC: 1
EVIDENCE: task-back/impl-6.1.log
---

## 机械检查

| 项 | 结果 |
|---|---|
| 包测试 | `pnpm -C packages/dsh-open-in-editor test` → RC=1；`Test Files 8 failed \| 17 passed (25)`，`Tests 240 passed`；`settings-card.spec.tsx` **12/12 绿** |
| 失败面归属 | 8 个失败文件全为基线红（HEAD 已删 `menu/apps-api.ts`、`commands/open.ts`，而 HEAD 的 `open-in-app-menu.tsx:28` / `smoke.spec.ts:45` 仍 import 它们）：点名 5 个 + 传导 3 个（`client-index.spec.ts`、`behaviors/session-path.spec.ts`、`menu/service.spec.ts`，根因同为 `open-in-app-menu.tsx` 悬空 import），无本票引入 |
| typecheck | RC=2，`error TS` **27 条**，全落在登录红点：`open-in-app-menu.tsx`5 / `service-face.spec.tsx`4 / `open-in-app-menu.spec.tsx`4 / `behaviors/index.spec.ts`4 / `workspace-menu.spec.tsx`3 / `smoke.spec.ts`2 / `rows.tsx`2 / `mount.ts`2 / `run-api.ts`1。**零条指向本票两文件** |
| lint | `pnpm lint` RC=0 |
| TBD/TODO 等 | CLEAN（两文件零命中） |
| 硬编码密钥 | CLEAN |
| 边界 | `git status --porcelain -uall` = 2 M + `task-back/impl-6.1.md`；`smoke.spec.ts` / `behaviors/index.spec.ts` 零改动 |
| RED 证据 | VERIFIED（`impl-6.1.log:602` 记 `12 tests \| 11 failed`，临时垫片跑完即删、未入库） |

## 八点判定

1. **只三个开关 — 部分通过**：卡体恰三行 `ToggleRow`（`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`），勾选区三组与 `CustomCommandsTable`、`commandsSection`、`SectionStatus`、`CheckItem`、探测与缓冲逻辑全部删净，DOM 层无残留、无 `TBD`。**但样式面残留**：`src/client/components/settings/open-in-editor-settings-card.module.css`（260 行 / 22 个顶层类）在本票后成为孤儿——`grep` 全包零 import、全仓零类名引用，文件头仍写着「本包自有视觉（自定义命令表格输入/图标按钮）」。
2. **从属禁用 — 通过**：`editorRowsDisabled = disabled || !value.showWorkspaceMenu`（卡 141 行），读数取壳下发 `value` 而非本地草稿；从属对象是「工作区菜单」（第二行），**没有搞反**成会话头；会话头行只读 `disabled`，与另两行无耦合（需求 3.7 满足）。
3. **三行各自单键写入 — 通过**：三处 `commit('<field>', next)` 各写自己一个布尔键，无整组写、无跨键、无本地缓冲；无保存/放弃按钮（测试断言 `保存` / `放弃修改` 均不存在）。
4. **版本渲染断言 — 保留且绿**：原 477/479 行的 `expect(screen.getByText('v0.10.0'))` 与 `header.textContent` 含 `（OpenInEditor）v0.10.0` 移至今 297/299 行，同处「卡头文案与三行文案全走 t」用例内，该 it 通过。**未被删**，版本 lockstep 的「改版本必红」机制成立。
5. **新测试三件事 — 通过**：`卡内只有三个开关…` 断言 `switches()` 恰 3、默认 `['true','true','true']`、`queryAllByRole('checkbox')` 0、无 `group` / `table` / `textbox`；`三行各自单键写入…` 逐行点检 `setCalls` 顺序与字段名并断言 `every(typeof value === 'boolean')`；`从属关系：工作区菜单开关关闭 → 注入编辑器行开关禁用；重开 → 恢复可切换` 覆盖从属+独立性；另加 `注入编辑器行开关关闭后自身仍可切换`（从属不跟自身取值）钉住语义。**实时写入**由「无保存按钮 + 拨动即写 + 行内已更新」三处共同覆盖。
6. **文案键处理 — 有严重语义问题**：① `src/client/i18n/index.ts` **零 diff**（`git diff --stat` 空），22 个旧键未删，符合「6.1 不得删键」。② 借位不是中性的：第三行显示的是「要注入的条目 / Entries to inject」，语义指向「条目清单」，与被删的勾选区同义；更糟的是第二行 desc 仍为「在工作区行的「…」菜单末尾注入打开行；**要注入哪些条目在下方勾选**」——下方已无任何勾选控件，用户看到的是**指向不存在控件的指令**。这是 6.1 造成的用户可见错误文案，按 Important 记，整改位在 6.2。
7. **typecheck 27 条 — 全在点名红点内**：按文件计数 5/4/4/4/3/2/2/2/1，9 个文件全部命中已知清单，**无一条指向** `open-in-editor-settings-card.tsx` 或 `settings-card.spec.tsx`。
8. **越界 — 未越界**：仅两文件 M + 回执；`src/client/index.ts`、`shared/config.ts`、`behaviors/config.ts`、`locales.ts`、`i18n/index.ts` 均零 diff；`smoke.spec.ts` / `behaviors/index.spec.ts` 归 10.1，零改动。

## FINDINGS

- **Important-1（阻断）残留死代码**：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.module.css` 全文 260 行、22 个顶层类（`.commandsSection` / `.commandsHead` / `.table*` / `.tdInput` / `.iconBtn` / `.addBtn` / `.wsToggleBlock` / `.wsItemsInline` / `.itemList` / `.itemGroup*` / `.item*`）在本票删除对应 UI 后**零引用**，且 `tasks.md` / `design.md` 全文未出现 `css` 字样——**无任何后续票承接**。文件头注释仍在描述已删除的自定义命令表格，会误导后续维护者。判据：任务 6.1 要求「删除逐项勾选区与自定义命令表区块」，`_Boundary: SettingsCard_` 涵盖该卡的样式面。
- **Important-2（整改位在 6.2）用户可见文案错误**：第二行 desc 的「要注入哪些条目在下方勾选」指向已被删除的控件；第三行借 `workspaceMenuItems.title`（「要注入的条目」）表达「注入编辑器行」，与实际含义不符。**6.2 必须补的正确键义**（供控制器派票，勿再借用）
  - 新增 `settings.showWorkspaceEditorRows.label`：zh「注入编辑器行」/ en 「Inject editor rows」
  - 新增 `settings.showWorkspaceEditorRows.description`：zh「在工作区行的「…」菜单内注入编辑器行（含 Qoder 行）；需上方「工作区菜单打开行」开启」/ en 「Inject editor rows (including Qoder) into the workspace row "…" menu; requires the workspace menu row above」
  - 改写 `settings.showWorkspaceMenu.description`：zh「在工作区行的「…」菜单末尾注入打开行」——**删去后半句「要注入哪些条目在下方勾选」**；en 同步删 `; pick entries below`
  - 删除 `settings.workspaceMenuItems.*` 全族（title / group* / unavailable / probing / probeFailed / empty）后，第三行不得再引用 `workspaceMenuItemsTitle`
  - 同步改 `tests/client/components/settings/settings-card.spec.tsx:298` 的 `expect(screen.getByText('settings.workspaceMenuItems.title'))`（该行把中间态固化成了断言）
- **FYI**：卡头注释把三行结构标注为「需求 3.1、3.2、3.7」，3.2（默认开启）由 `CONFIG_DEFAULTS` 承担，注释引用可精简；`ToggleRow.desc` 改可选属必要放宽，无副作用。

## REMEDIATION

1. 删除 `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.module.css`（本票边界内收尾，全仓零引用，`scripts/` 与 `docs/` 均未登记该路径，删除不影响 `check:repo` 的 css 段，因为该段只校验 `src/shared/**` 禁 css 与 `:global(.dsh-plugin-shared-*)` 复制）。
2. 文案面整改交 6.2，按上文四条键义落地；控制器须在 6.2 收口前不以 6.1 中间态对外发版。
3. 重跑 `pnpm -C packages/dsh-open-in-editor test`（预期仍 8 文件基线红、`settings-card` 12/12 绿）与 `pnpm -C packages/dsh-open-in-editor typecheck`（预期 27 条、无新增），附回执。

**SUMMARY**：三开关结构、从属语义、单键实时写入与版本断言钉子全部达标，但样式面留下 260 行零引用的孤儿 `.module.css`，且两处用户可见文案指向已被删除的控件，故不通过。
