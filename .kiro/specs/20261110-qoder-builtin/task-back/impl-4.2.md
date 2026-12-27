---
STATUS: READY_FOR_REVIEW
TASK: 4.2 集成任务：名册与文案同步（AppLabels + LocaleDict）
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-4.2.log
---

## 变更摘要

- `src/client/components/menu/app-labels.ts`：名册 `APP_LABEL_KEY_IDS` 由 34 → 35 项，官方 34 项 id 与顺序一字不动，`qoder` 追加在末位（注释标明位置替代归合并层）；`TERMINAL_FAMILY` 8 项未动。
- `src/client/i18n/index.ts`：`KEY` 新增 `appQoder: 'app.qoder'`；`APP_PRODUCT_NAMES` 加 `[KEY.appQoder]: 'Qoder'`，该表被 zh/en 两字典同时展开，故 zh/en 成对且品牌名不翻译（一处真源）。
- `tests/client/components/menu/app-labels.spec.ts`：名册断言改为「官方 34 项占前 34 位且逐项保序」+「名册总 35 项、qoder 末位」+「zh/en 双侧键存在」。
- `tests/client/i18n/locales.spec.ts`：L1d 期望键集纳入本包追加项，L1e 名册键位 34 → 35，新增 L1f（35 项键锁 + zh/en 成对 + 品牌名不翻译）、L1g（语言切换 zh→en→zh 即时解析、不回落键原文）、L1h（失败/SSH 复用既有错误键、error.* 仍为 10 键）。
- 未新增任何 `error.*` 键：SSH 拒绝与启动失败共用 `error.launch-failed`，失败提示沿用 `open.error` / `open.workspaceError`。
- 未触碰 React 组件、槽注册、host、`builtin-editors.ts`、`tasks.md`；未建提交。

## 证据明细

**RED（实现前，仅测试已改）** — `pnpm -C packages/dsh-open-in-editor test`：

```
RC=1
 Test Files  2 failed | 26 passed (28)
      Tests  8 failed | 435 passed (443)
FAIL  tests/client/components/menu/app-labels.spec.ts > 名册共 35 项，qoder 追加在末位
FAIL  tests/client/components/menu/app-labels.spec.ts > 每项键名为 app.<id>
FAIL  tests/client/components/menu/app-labels.spec.ts > appLabelKeyOf(qoder) = app.qoder（官方 34 项之外仍属「可命名」集）
FAIL  tests/client/components/menu/app-labels.spec.ts > 键名在本包字典中真实存在（zh/en 双侧；…）
FAIL  tests/client/i18n/locales.spec.ts > L1d: 键集终态 == 既有表 + 设置卡键 + 01 新增（3 键 + 35 项 app.*）
FAIL  tests/client/i18n/locales.spec.ts > L1e: app-labels 的 35 项键位全部在本包字典内
FAIL  tests/client/i18n/locales.spec.ts > L1f: app.* 共 35 项——本包追加 `app.qoder`，zh/en 成对且品牌名不翻译（需求 2.1）
FAIL  tests/client/i18n/locales.spec.ts > L1g: 语言切换后 Qoder 行文案即时更新——两张 locale 表都命中同一键，永不回落键原文（需求 2.4）
```

L1h（复用错误键）在 RED 与 GREEN 均绿：它断言的是「既有键已足够、不得新增 SSH/Qoder 专属错误键」，属回归锁而非新行为。

**GREEN（实现后）** — `pnpm -C packages/dsh-open-in-editor test`：

```
RC=0
 Test Files  28 passed (28)
      Tests  443 passed (443)
```

基线 438 → 443（+5 = app-labels 2 条 + locales 3 条）。

**typecheck** — `pnpm -C packages/dsh-open-in-editor typecheck`：`RC=0`（`tsc --noEmit` 无输出）。

**格式化**：`pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` 已跑（67 files）。

**边界核查**：`git status --porcelain` 仅 4 个文件——2 个实现（`app-labels.ts`、`i18n/index.ts`）+ 2 个测试；无 React/host/`builtin-editors.ts`/`tasks.md` 改动。

**需求对照**：需求 2.1（`app.qoder` 键存在且名册命名 → 行可渲染）由 L1f + app-labels 名册断言覆盖；需求 2.4（语言切换即时生效）由 L1g 覆盖；需求 3.3（失败提示以当前语言显示）与 3.4（SSH 拒绝提示）由 L1h 证明复用既有错误键、无需扩键。
