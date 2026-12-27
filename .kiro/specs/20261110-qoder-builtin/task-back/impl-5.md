---
STATUS: READY_FOR_REVIEW
TASK: 5
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-5.log
---

# impl-5 · 版本收口与门禁：lockstep 到 v0.10.0

## 变更摘要

点位清单（文件:行 → 旧值/新值）：

1. `packages/dsh-open-in-editor/package.json:3` → `0.9.1` / `0.10.0`
2. `packages/dsh-open-in-editor/src/version.ts:13` → `'0.9.1'` / `'0.10.0'`
3. `packages/dsh-open-in-editor/tests/version.spec.ts:27` → `'0.9.1'` / `'0.10.0'`
4. `packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx:477` → `v0.9.1` / `v0.10.0`
5. `packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx:479` → `v0.9.1` / `v0.10.0`
6. `packages/dsh-open-in-editor/README.md:3` → `**v0.9.1**` / `**v0.10.0**`
7. `packages/dsh-open-in-editor/README.md:136` → `v0.9.1 配置片段` / `v0.10.0 配置片段`
8. `docs/limits/open-in-editor.md:3` → `**v0.9.1**` / `**v0.10.0**`

合计 6 文件 / 8 行，纯版本字面量 lockstep，无功能代码改动、无新增、未改 `tasks.md`。

### 判断不改的命中（沿革 / 非当前版本）

- `packages/dsh-open-in-editor/README.md:49` `v0.9.0 实测` —— 测试矩阵历史实测记录位，不断言当前版本。
- `packages/dsh-open-in-editor/README.md:151` `v0.9.0 起` —— 「起」字沿革叙述。
- `docs/limits/open-in-editor.md:24` `v0.9.2 起` —— 「起」字沿革标注，非当前版本断言。语义上疑为笔误（当前 0.10.0 下不存在 0.9.2），但按边界不改沿革句，留待后续独立任务裁量。
- `历史计划归档`（如 `plugins-polish/tasks/S2-merge.md`、`08-report.md`）—— 历史计划文档，命中属正常。
- 根 `README.md` —— 包清单表无版本列，`0.9.x` 零命中，无需改；根 `README.md:136-139` 的 `v0.7.2` 是卡头格式示例（他包），非本包版本。

## 证据明细

- RED（先改断言、实现仍旧值）：`pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`Tests 2 failed | 476 passed (478)`
  - `FAIL tests/version.spec.ts > … > 版本字面量回归（防误升/误降）`：`AssertionError: expected '0.9.1' to be '0.10.0'`
  - `FAIL tests/client/components/settings/settings-card.spec.tsx > · 卡壳接线与视觉锚点 > 卡头文案全走 t；标题行含插件展示名与版本号（折叠态即可见）`
- GREEN（实现侧升版后同命令）：`RC=0`，`Test Files 28 passed (28)`，`Tests 478 passed (478)`，含 `tests/version.spec.ts` 与 `tests/client/components/settings/settings-card.spec.tsx (24 tests)` 全绿。
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`。
- 格式：`pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → `RC=0`（67 files）。
- 残留：`grep -rn '0\.9\.1' src tests package.json 包README docs/limits/open-in-editor.md 根README` → 零命中。
- lockstep 互等：`package.json.version` = `PLUGIN_VERSION.version`（`src/version.ts:13`）= 包 README blockquote = `docs/limits` blockquote = `0.10.0`，由 `tests/version.spec.ts:17-20` 的显式双断言 + `assertVersionMatchesPackageJson` 咬住。
- 原始输出全量：`.kiro/specs/20261110-qoder-builtin/task-back/impl-5.log`。
