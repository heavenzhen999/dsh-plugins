---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/logs/impl-5.2-test.log
---

## 变更摘要

- **删 4 个聚合面测试文件**（删前逐个 `realpath` 核验，四个路径均解析到本 worktree 的 `packages/dsh-plugin-shared/tests/` 内）：
  1. `tests/client/behaviors/plugins-settings-seat.spec.ts`
  2. `tests/client/components/settings/settings-card-shell.spec.tsx`
  3. `tests/client/components/settings/settings-card-shell-path.spec.tsx`
  4. `tests/client/components/plugins-settings-tab.spec.tsx`
- **`tests/client/shell-css-consistency.spec.ts`**：
  - `SHARED_MODULES` 由三份收敛为一份（`client/components/setting-row.module.css` ↔ `classes.ts` 的 `rowCss` 导出）；删除两张读已删 CSS 的 describe（「共享卡壳真源几何口径」「聚合 Tab 容器真源口径」）及其专用的 `REQUIRED` 几何清单。
  - 键集双向断言保持「两侧实测取集、双向差集」的做法，不硬编码键名或数量：当前实测 CSS 顶层类名 8 个、`classes.ts` 的 `rowCss` 导出 8 个（`git` 侧计数见下）。改名守卫正则同步收窄为只认 `rowCss`。
  - 把随 `plugins-settings-tab.spec.tsx` 一起消失的「shared/src 下 CSS 只有 N 份」现状守卫搬进本文件：新增断言 `packages/dsh-plugin-shared/src` 下 `.css` 清单恰为 `['client/components/setting-row.module.css']`（多一份即游离视觉来源，与 D-04 将来新增第二份时的显式名单同步节奏一致）。
  - 头注释由「三份真源」改写为「一份真源 + 两条契约（真源唯一 / 键集双向）」。
- **`tests/client/contracts/slot-names.spec.ts`**：删 `PLUGINS_SETTINGS_ITEM_SLOT` / `SETTINGS_PLUGINS_TAB_SLOT` 的 import 与两条取值断言；互异计数用例改名为「10 个槽名两两不同」、期望值 `12 → 10`（推导见下节）。
- **评审裁决 D2（仅注释改动，函数体与类型面零改）**：
  - `src/client/contracts/config-scope.ts`：`SettingsPathTarget` 的 JSDoc 删去 `normalizeTarget` / `pathKey` / `statusOf` 引用，改为「单段字段名与单元素路径数组指向同一位置」的自洽表述；`SettingsScopeFace` 的 JSDoc 删去 `Partial<PathWriterFace>` 引用，改为「`write` 是实现层私有通路、不在契约面上，故本类型只声明 `set` / `mutate` / `unset` 三个可选入口」，并把「壳不得把它读成成功」改为「调用方不得把它读成成功」；「只有 `true` 是成功 / `false` = 拒绝 / `undefined` = 无成功信号」语义原样保留。
  - `src/client/components/base/setting-row.tsx`：`rowStatusTextOf` 的 `@param t` 由「键集须覆盖壳 chrome 的 {@link SHELL_KEY}」改为「键集须覆盖 {@link SHELL_KEY} 的「已更新」与「更新失败」两键」。
- 未动其它包任何文件、未动 `tasks.md`、未 `git add` / 未提交；prompt-hub / ui-plus 的前序工作树改动保持原样。

## 四类命令读数（最终态重跑，原始输出已落日志）

**1. `pnpm -C packages/dsh-plugin-shared test` → RC=0**（`task-back/logs/impl-5.2-test.log`）

```
 ✓ tests/client/contracts/slot-names.spec.ts (11 tests) 2ms
 ✓ tests/client/shell-css-consistency.spec.ts (4 tests) 18ms
 ...
 Test Files  19 passed (19)
      Tests  240 passed (240)
RC=0
```

**2. `pnpm -C packages/dsh-plugin-shared typecheck` → RC=0**（`task-back/logs/impl-5.2-typecheck.log`）

```
$ pnpm -C packages/dsh-plugin-shared typecheck
$ tsc --noEmit
RC=0
```

**3. oxfmt / oxlint → RC=0**（`task-back/logs/impl-5.2-fmt.log`、`task-back/logs/impl-5.2-lint.log`）

```
$ pnpm -C packages/dsh-plugin-shared exec oxfmt --check src tests
Checking formatting...
All matched files use the correct format.
Finished in 4ms on 45 files using 12 threads.
RC=0

$ pnpm -C packages/dsh-plugin-shared exec oxlint src tests
Found 0 warnings and 0 errors.
Finished in 109ms on 43 files with 119 rules using 12 threads.
RC=0
```

**4. 旧子槽名 / 旧模块路径零命中 → 0 行**（`task-back/logs/impl-5.2-grep.log`）

```
$ grep -rn 'heaven\.plugins\.settings\.item\|settings\.plugins\.tab\|PLUGINS_SETTINGS_ITEM_SLOT\|SETTINGS_PLUGINS_TAB_SLOT' packages/dsh-plugin-shared/tests
grep RC=1   # 0 行
旧模块路径（plugins-settings-seat / settings-card-shell / plugins-settings-tab）同样 0 行，RC=1
```

另核：`config-scope.ts` 内 `normalizeTarget|pathKey|statusOf|PathWriterFace|壳` 0 行；两张改写后的 spec 内 `三份|shellCss|tabCss|settings-card-shell|plugins-settings-tab|卡壳|12 个` 0 行。

## 「10 条常量去重 = 10」的推导（回应 5.1 红读 `expected 11 to be 12`）

红读的成因是**旧 spec 仍列 12 项、而常量表已删到 10 条**：两个已删常量在运行期解析为 `undefined`，于是 12 项数组 = 10 个真实槽名 + 1 个去重后的 `undefined` = **11** 个唯一值，正是 `expected 11 to be 12`。删掉这两项后，10 条常量实测两两不同：`impl-5.2-slot-derivation.log` 打印 `实测常量条数: 10 | 去重值: 10`、`旧 12 项数组…: 12 | 去重值: 11`；`slot-names.ts` 内 10 个引号字面量各出现 1 次。故期望值是 **10**（不是 11，也不是照抄票面的数）。

用例计数的同向核对：5.1 时 `slot-names.spec` 是 13 tests（12 条常量 + 1 条互异）、`shell-css-consistency.spec` 因读已删 CSS 在收集期失败计 0 tests、被删 4 文件同为收集期失败计 0 tests；现在 `slot-names` 11 tests、`shell-css` 4 tests，`238 − 13 + 11 + 4 = 240`，与 5.1 的 238 对得上。

## 边界与疑点

- **边界**：改动只落在 `packages/dsh-plugin-shared/tests/**`、`src/client/contracts/config-scope.ts`（仅注释）、`src/client/components/base/setting-row.tsx`（仅注释）、`task-back/**`；未改其它包任何文件、未改 `tasks.md`、未 `git add` / 未 `git commit`。
- **疑点 1（守卫搬迁）**：`plugins-settings-tab.spec.tsx` 删除时会带走其内部的「shared/src 下 CSS 只有三份」现状断言。本票把等价守卫收敛为「只有一份」搬进 `shell-css-consistency.spec.ts`，使「共享样式真源为一份」有实测断言而不是只靠 `SHARED_MODULES` 数组长度；D-04 将来加第二份字段行 CSS 时，该清单与本断言需与 `SHARED_MODULES` 一并同步。
- **疑点 2（未跑整仓）**：未跑 `pnpm check:all`。此刻其它包（git-worktree / open-design-mcp / figma-mcp / cost-panel / session-notification 与末两包）对已删符号的引用归 5.3 / 6.1 / 6.2，全量门禁必红属中间态既定（review-5.1 遗留项），不在本票边界内。
- 证据日志：`impl-5.2-test.log`、`impl-5.2-typecheck.log`、`impl-5.2-fmt.log`、`impl-5.2-lint.log`、`impl-5.2-grep.log`、`impl-5.2-slot-derivation.log`。
