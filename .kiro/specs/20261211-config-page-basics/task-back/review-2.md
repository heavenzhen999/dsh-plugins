---
STATUS: DONE
TASK: 2
VERDICT: APPROVED
EVIDENCE: task-back/impl-2.md
---

## 变更摘要

- 改动仅 3 份，全在 `packages/dsh-plugin-shared`：`settings-field-row.tsx`、`settings-field-row.module.css`、`tests/client/components/settings/settings-field-row.spec.tsx`；`task-back/impl-2.md` 属交付物。边界 `_Boundary: shared settings 与五个消费包的 test 面_` 内。
- `nativeFieldOf` 改为返回 `{ headLabel, shell }`：`kind === 'boolean'` 时可见标签 `span[data-settings-field-label]` 移入本组件自有头行 `div.rowHead`，复位键作头行流内末项 `div.resetInline`（`margin-left: auto`、无任何 `position`）；其余 kind 标签仍在字段壳内。
- 行根：布尔行 `css.row + ' ' + css.rowIsBoolean`（`padding-right: 0`，同特异性靠源序压过 `.row` 的 72px）；非布尔行仅 `css.row`，复位壳仍 `.reset`。
- `.row` 的 `padding-right: 72px`、`.reset` 的 `position: absolute`、`[data-settings-field-row] + [data-settings-field-row]` 行分隔线三项原样未动（`git diff` 逐行核对）。
- 锚点 `data-settings-field-row` 与 `data-settings-field-*`（label / shell / hint / textarea / select）一个未改名；布尔壳仍带 `data-settings-field-shell="boolean"`。
- RED：`/tmp/t2-shared-red.log` 5 failed / 273 passed，失败项恰为新增 5 条布尔用例；非布尔 2 条在 RED 即通过。
- 绿色：`/tmp/t2-shared-test.log` 278 passed（`Start at 15:05:03`，晚于测试文件末次改动 15:04:59）；`/tmp/t2-shared-tc.log` 式 typecheck 本次复跑 RC=0；oxlint 改动文件 RC=0、oxfmt RC=0。
- 五消费包（`/tmp/t2-dsh-*.log`）：ui-plus 222、session-notification 261、open-in-editor 645、prompt-hub 561、git-worktree 913，全 PASS。
- 「shared 无 build 脚本、消费包直读 `src`」的 CONCERNS 属实：`package.json` 的 `exports` 指向 `src/**` 且无 `scripts.build`，故「重建 lib」对 shared 不适用，不是缺陷。
- 结论：票面七项布尔断言与两项非布尔防回归均已落到可执行用例，实现无越界、无残留占位、无密钥。

## 证据明细

### 逐条验收（tasks.md 第 14–22 行）

1. **头行自有且 flex**：`settings-field-row.spec.tsx:961` 断言 `row.firstElementChild.className === css.rowHead`、`declarationsOf('rowHead')` 含 `display: flex`、`data-settings-field-label` 在头行内。
2. **复位键流内末项**：`:971` 断言 `head.lastElementChild.className === css.resetInline`、按钮文案「恢复默认」、`declarationValue('resetInline','margin-left') === 'auto'`、`declarationValue('resetInline','position')` 为 `undefined`。
3. **无 `padding-right: 72px`**：`:986` 断言布尔行 className 为 `${css.row} ${css.rowIsBoolean}`、`.row` 仍 `72px`、`.rowIsBoolean` 为 `0`、且 `.row` 规则在源码中排在 `.rowIsBoolean` 之前（同特异性靠源序生效）。
4. **复位键无 `position: absolute`**：同 2 条的 `position === undefined` + `childWithClass(row, css.reset)` 为 `undefined`（布尔行不再挂绝对定位壳）。
5. **头行子节点恒 2**：`:1000` 对 `value ∈ {false,true,undefined}` 三轮断言 `head.children` 长度 2，且首子带 `data-settings-field-label`。
6. **控件不在头行内**：同 5 条断言 `head.querySelector('[data-host-switch]')` 为 null、`head.nextElementSibling` 是 `[data-settings-field-shell]`、开关在壳内。
7. **样式来自本组件 module**：`:1017` 逐键取 `css.row/rowHead/rowIsBoolean/resetInline` 并用 `declarationsOf` 取源码规则；再断言三个节点的 className 逐字等于 module 键值。
8. **非布尔防回归（宿主 `SettingsValueField` 路径）**：`:1044` 文本行仍 `css.row`、`padding-right: 72px`、无 `rowHead`、复位壳仍是 `css.reset` 且 `.reset { position: absolute }`。
9. **非布尔防回归（`nativeFieldOf` 自渲染路径）**：`:1063` 有限集合行同样 `css.row` + 无 `rowIsBoolean` + 复位键在 `css.reset` 壳内 + `.reset` 绝对定位。
10. **两条边框结论**：`[data-settings-field-row] + [data-settings-field-row]` 分隔线在 diff 中零改动；新增 CSS 只含 `rowIsBoolean` / `rowHead` / `resetInline` 三条规则，未新增任何 `border*`（需求 6.1 / 6.2 的无起止线保持）。

### 机械检查

- `git status --porcelain`：`M` 三份 shared 文件 + 未跟踪 `task-back/impl-2.md`（交付物）；无消费包代码改动。
- `git diff -U0` 对 spec 文件「删除行」计数为 1（即 `--- a/...` 头行），既有断言未被删改。
- 新增行 grep `TBD|TODO|FIXME|HACK|XXX|api_key|token=|secret=`：0 命中。
- 静态：本次复跑 `pnpm -C packages/dsh-plugin-shared typecheck` RC=0；`oxlint --deny-warnings` 对两份 TS 改动文件 RC=0；`oxfmt --check`（3 文件）RC=0。未重跑全量 test（证据 `Start at 15:05:03` 晚于末次代码改动，符合「新鲜」判据）。
- 消费者兼容静态核查：cost-panel / open-design-mcp / figma-mcp 未被本票纳入运行面，但其断言均为「按行计数 label / shell / reset」形式（如 `dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:268,327`），布尔行改形态后每行仍恰一枚 `data-settings-reset`、标签仍在行内，结构兼容。

### FINDINGS（均不阻断）

1. **Suggestion — `:1019` 的 `expect(css[key]).not.toBe('')` 恒真**：本仓 vitest 的 CSS module 是代理，任意键返回生成类名（RED 日志 `expected '_fieldFallback_099738' to be '_rowHead_099738'` 且同时 `Object.hasOwn(css,'row')` 为 false 即为证据）。该行无法失败，注释「空串即成自造类名」在测试环境不成立；第 7 项实际由紧随其后的 `declarationsOf(key)`（源码里必须有 `.key` 规则，缺失即抛错）与 className 逐字等价共同守护。建议删掉该行或改为 `declarationsOf` 的唯一入口。
2. **FYI — RED 证据与最终用例文本不同**：`/tmp/t2-shared-red.log:1019` 的旧形是 `Object.hasOwn(css,key) && css[key] !== ''`，最终文件已改写。失效原因是代理使 `hasOwn` 永假（属断言本身不可用），非放宽行为判据：最终用例在 RED 代码上仍会失败（`declarationsOf('rowHead')` 抛「module 里没有 .rowHead 规则」），RED 有效性成立。
3. **FYI — 纵向间距叠加**：`.rowHead { padding-top: 12px }` 之上方仍是布尔字段壳（宿主 `.field` / `css.fieldFallback` 的 `padding: 12px 0`），标签→开关的垂直间距比改造前（标签在壳内）多 12px。票面与 design 均未定该取值（视觉取值归稿子），不作阻断，提交前可对稿确认一次。
4. **FYI — `.reset` 顶线口径**：`.reset { top: 12px }` 与新增 `.rowHead { padding-top: 12px }` 是两条独立事实，非同一常量来源；后续若调整头行内衬，两者需同批改。
