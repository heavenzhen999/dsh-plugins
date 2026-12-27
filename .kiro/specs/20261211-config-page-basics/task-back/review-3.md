---
STATUS: DONE
TASK: 3 共享动作行与导出面
VERDICT: APPROVED
EVIDENCE: task-back/review-3.md
---

## 变更摘要

- 第 1 轮五项整改逐项独立核实通过：RED 重做为断言级失败、`shell-css-consistency.spec.ts` 三处「三份」一致、文字档改取 `classes`、`StateDot` 替身只留真机属性、`check-repo` 的红点归属与上轮判断相同。
- **RED（已成立）**：`/tmp/t3-red2.log`（起跑 15:15:52）为 `Tests 4 failed | 278 passed (282)`，4 条失败全部是 `AssertionError`（按钮数 `[] toHaveLength 1`、两处「没有动作按钮」、左列 `expected undefined to be '_text_290397'`），且 spec 文件 mtime 15:15:45 早于该次运行、其后未被改写——RED 与最终绿对应同一份 spec 文本。骨架已全部替换：`action-row.tsx` 为完整实现，`action-row.module.css` 五条规则均有实质声明，三个新文件无「骨架 / 空规则 / TODO / TBD / FIXME」残留。
- **文档串（已修）**：`shell-css-consistency.spec.ts:92`「恰为三份」、`:96` 用例名「恰为三份组件 module」、文件头「当前三份」、`:41`「三份 shared `.module.css`」四处一致；该文件已无「两份」字样。
- **文字档单源（已修）**：`action-row.tsx:26` 从 `components/classes.ts` 取 `title` / `desc`，`:87` 标题用 `titleText`、`:66` 描述 `\`${descText} ${css.description}\``；`action-row.module.css` 只剩 `.row` / `.text` / `.description` / `.dot` / `.action` 的行布局与状态点几何，无字号 / 字重 / 行高 / 颜色，文件头 `:4-6` 写明「文字档不自持、`setting-row.module.css` 是唯一文字真源」的理由。
- **替身（已收敛）**：`StateDot` 只渲染 `data-state` / `className` / `aria-hidden`，与真机 DOM（span + `data-state` + `aria-hidden`，`lib/index.js` 3084-3093）对齐；`data-host-state-dot` / `data-size` 已删。改动仍为纯增量，22 个既有套件无回归。
- 机械面：shared 套件 282 passed（证据 `/tmp/t3-test2.log`，起跑 15:16:05 晚于最后一次文件改动 15:16:03，其后代码无改动，按复用口径未重跑）；`pnpm -C packages/dsh-plugin-shared typecheck` 自跑 RC=0；oxlint / oxfmt --check RC=0；改动文件无占位标记、无密钥。
- 边界 WITHIN：仅 shared settings / shared barrel / shared css 守卫 + 共享 test 替身；未接线消费包、未改 `tasks.md`、未改其它包。`data-action-row` 在 shared `src` 仍恰一处（`action-row.tsx:83`）。
- 需求 2.1–2.4 一致：一行一按钮（props 只有一枚 `action`）、按钮文案只取 `action.label`、状态点与状态句落描述行（按钮子树无状态节点）、按钮为行根末项且 `margin-left: auto`、标题与描述同属左列。
- **Suggestion（不阻断）**：文字档的复用关系没有测试守护——`action-row.spec.tsx` 只断言文案与 DOM 结构，删掉 `classes` 复用（退回自持字号）不会红。建议在 `:159` 附近补一条 `title.className` 含 `classes.title`、描述行 className 含 `classes.desc` 的断言。
- **FYI**：`node scripts/check-repo.mjs` 仍 RC=1，唯一命中 `R-2-CM-SHARE-4`（README 未登记 `ActionRow`）；按 `tasks.md:108`/`:111` 属任务 8.2 承接，提交须 `--no-verify` 并注明承接任务。

## 证据明细

- 交付面：`git status --porcelain` = `M shared/src/client/index.ts`、`M shared/tests/client/shell-css-consistency.spec.ts`、`M shared/tests/stubs/ui-primitives.ts` + 未跟踪 `shared/src/client/components/settings/action-row.tsx`、`action-row.module.css`、`shared/tests/client/components/settings/action-row.spec.tsx`（及本票 `task-back/*.md`）；`git diff HEAD --stat` = 3 文件 +35/−9。
- RED2 关键行：`/tmp/t3-red2.log:39-43` 第一条 `AssertionError: 动作行里的按钮数: expected [] to have a length of 1`；`:58-59`、`:70-71` 两条「动作行里没有动作按钮」；`:82-83` `左列不是本组件 module 的类: expected undefined to be '_text_290397'`；尾部 `Test Files 1 failed | 22 passed (23)` / `Tests 4 failed | 278 passed (282)`。
- 时间线（mtime）：spec 15:15:45 → RED2 15:15:52 → tsx 15:15:59 → css 15:16:02 → 替身 15:16:03 → `/tmp/t3-test2.log` 起跑 15:16:05 → `/tmp/t3-typecheck2.log` 15:16:07 → `/tmp/t3-fmt2.log` 15:16:11（`All matched files use the correct format`，`--check` 未写入）。最终绿晚于全部改动，RED 与绿对应同一份 spec。
- 自跑复核：`node scripts/check-repo.mjs > /tmp/rev3b-checkrepo.log; RC=1`，仅 `R-2-CM-SHARE-4`；`pnpm -C packages/dsh-plugin-shared typecheck > /tmp/rev3b-tsc.log; RC=0`；`rg -n "data-action-row'" packages/dsh-plugin-shared/src` 仅 `action-row.tsx:83`；`grep '两份' shell-css-consistency.spec.ts` 无命中；三个新文件 `grep '空规则|骨架|TODO|TBD|FIXME'` 无命中。
- 未重跑项：shared 套件（282 passed）证据产生于最后一次代码改动之后，代码状态未再变动。
