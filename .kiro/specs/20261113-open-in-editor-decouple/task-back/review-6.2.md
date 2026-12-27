---
VERDICT: APPROVED
TASK: 6.2
RC: 1（包级；本票两个 spec 全绿）
---

# 评审记录（控制器主上下文执行）

评审者：控制器（子代理连续 6 次启动即中断，已达重派上限，改按 `kiro-review` 协议在主上下文执行）。
无独立实现回执：本票由控制器实现，故同时承担实现与评审，结论按机械证据判定。

## 机械检查

- Tests: PASS（`pnpm -C packages/dsh-open-in-editor test`，RC=1；`tests/client/i18n/locales.spec.ts` 16/16 绿、`tests/client/components/settings/settings-card.spec.tsx` 13/13 绿；包级失败全为已知红点）
- TBD/TODO grep: CLEAN（改动四文件的 diff 零命中）
- Secrets grep: CLEAN
- Static checks: PASS（`pnpm check:repo` RC=0、`pnpm lint` RC=0、`pnpm fmt:check` RC=0）
- Boundary: WITHIN（四文件：`src/client/i18n/index.ts`、`src/client/components/settings/open-in-editor-settings-card.tsx`、`tests/client/i18n/locales.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`；后两者属文案键的直接后果，卡侧只改键名与 `desc` 接线）
- Boundary audit: CLEAN（未把 client 结构改造提前到本票；`register.ts` / `rows.tsx` / `open-in-app-menu.tsx` 的配置字段级引用未动，归 7.x / 8）
- RED phase: N/A→VERIFIED（移键前后的 RED 体现为 `locales.spec.ts` 键表断言失败与 `settings-card.spec.tsx` 标签断言失败）

## FINDINGS

1. （Important，已在本轮闭环）第三行 `ToggleRow` 初版只接 `label`，新增的 `showWorkspaceEditorRowsDescription` 成为无消费点的孤儿键——L1d 键集断言会通过，但用户看不到说明文案。已补 `desc={KEY.showWorkspaceEditorRowsDescription}` 并在 `settings-card.spec.tsx` 加对应断言。
2. （Important，已闭环）`showMenuItemsDescription` 原文含「宿主侧 /run 路由…自定义命令与 /open 命令始终可用」，在任务 3 下线后属失实陈述。已改写为「本开关与工作区菜单开关彼此独立」的现行语义（zh/en 同步）。
3. （Suggestion）`locales.spec.ts` 的 `WORKSPACE_MENU_KEYS` 从 12 键缩到 4 键后，用例标题里的历史版本号「v0.9.0」一并改成了中性描述——历史版本标注在这类用例标题里无判定力，去掉更稳。
4. （FYI）`tests/smoke.spec.ts:52` 与 `tests/behaviors/index.spec.ts` 仍断言 `Config({}).workspaceMenuItems` 等旧四键，属 10.1 承接点，本票按台账不碰。

## 逐点核实（七点）

1. `KEY.customCommands.*` / `KEY.workspaceMenuItems.*` 在 `src` 与 `tests` 全仓零命中。
2. 新两键在 KEY 表 + `zh` + `en` 三处齐全，文案为「注入编辑器行」/「在工作区菜单中注入本包的编辑器行（含 Qoder 行）；关闭后该菜单不出现任何编辑器行。」及英文等义。
3. 两条改写：`showMenuItemsDescription` 不再提 /run 与自定义命令；`showWorkspaceMenuDescription` 已去「要注入哪些条目在下方勾选」（zh/en）。
4. `menu.item.copyPath` zh「复制目录」、en「Copy directory」；`copyPath.failed` 未被误改（仍「复制失败」/「Copy failed」）。
5. `zh` / `en` 键集脚本比对：各 29 键，`zh - en == en - zh == ∅`。
6. `locales.spec.ts` 断言 zh/en 键集相等（L1d 全量比对）+ 不含被删键族（新增用例 `removed === []`）+ 复制行为「复制目录」（新增用例）。
7. 设置卡第三行改用 `KEY.showWorkspaceEditorRowsLabel` + `desc`，借位注释已删；`settings-card.spec.tsx` 断言同步到新键名并覆盖 desc。

## SUMMARY

文案键面按三键语义收敛彻底，被删键族全仓零残留，zh/en 键集相等且由全量断言锁死；一处孤儿 desc 键与一条失实描述已在本轮修正。
