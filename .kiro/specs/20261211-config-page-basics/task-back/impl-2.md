STATUS: DONE
TASK: 2 共享字段行：布尔行自建头行与三盒同右缘
RC: 0
EVIDENCE: shared test 278 passed / typecheck 0；五包 test 全 0；RED 5 条失败（/tmp/t2-shared-red.log）

## 变更摘要

- `settings-field-row.tsx`：`nativeFieldOf` 返回 `NativeFieldParts`（`headLabel` + `shell`）；`kind === 'boolean'` 时可见标签从字段壳移到 `.row` 内的本组件自有头行 `div.rowHead`，复位键作头行流内末项 `div.resetInline`（`margin-left: auto`）。
- 布尔行行根 className = `css.row + ' ' + css.rowIsBoolean`（撤 72px 右内衬）；非布尔行仅 `css.row`、复位键仍走绝对定位 `.reset`，两者零变化。
- `settings-field-row.module.css`：新增 `.rowIsBoolean { padding-right: 0 }`（排在 `.row` 之后压过 72px）、`.rowHead { display: flex; align-items: center; padding-top: 12px }`、`.resetInline { margin-left: auto }`；`.row` 的 72px 与 `.reset` 的 `position: absolute` 原样保留，文件头注释同步。
- `[data-settings-field-row]` 根锚点与全部 `data-settings-field-*` 标记未改名；`[data-settings-field-row] + [data-settings-field-row]` 字段行分隔线（非分组边界）保留。
- `settings-field-row.spec.tsx`：新增布尔行 5 条（头行自有且 flex、复位键流内末项、修饰类撤内衬且源序生效、头行子节点恒 2 且控件不在头行、三类节点类名逐字来自本组件 module）+ 非布尔行 2 条防回归（文本行、有限集合行仍 72px + 绝对定位复位键）；声明事实从 `settings-field-row.module.css` 源码取，不依赖浏览器量测。
- 共享包无 `build` 脚本（`exports` 直接指向 `src/**`），故「重建 lib」对 shared 不适用：消费包 test 直接解析共享包 `src`，无需产物重建。

## 证据明细

- RED：`/tmp/t2-shared-red.log`，`Tests 5 failed | 273 passed (278)`，5 条失败全部为新增布尔行断言；非布尔行 2 条防回归在 RED 阶段即通过（守护既有形态）。
- 实现后：`/tmp/t2-shared-test.log` RC=0，`Tests 278 passed (278)`（22 files）。
- typecheck：`/tmp/t2-shared-tc.log` RC=0（`tsc --noEmit`）。
- 五消费包（重建前提不适用，见变更摘要最后一条）：
  - `/tmp/t2-dsh-ui-plus.log` RC=0，222 passed
  - `/tmp/t2-dsh-session-notification.log` RC=0，261 passed
  - `/tmp/t2-dsh-open-in-editor.log` RC=0，645 passed
  - `/tmp/t2-dsh-prompt-hub.log` RC=0，561 passed
  - `/tmp/t2-dsh-git-worktree.log` RC=0，913 passed
- `pnpm -C packages/dsh-plugin-shared build`：RC=1，日志 `/tmp/t2-shared-build.log`（`ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL × Command "build" not found`；该包 package.json 无 build 脚本）。
- 变更文件 lint：`/tmp/t2-lint.log` RC=0（oxlint）；格式：`/tmp/t2-fmt2.log` RC=0（oxfmt --check，spec 首轮 `--check` 不过已就地格式化）。
- 改动文件：`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`、`...settings-field-row.module.css`、`packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`；无越界文件（`git diff --stat` 仅此三份）。
