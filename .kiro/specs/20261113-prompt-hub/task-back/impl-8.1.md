---
STATUS: DONE
TASK: 8.1
RC: 0
EVIDENCE: task-back/impl-8.1.log
---

## 变更摘要

- 新增 `src/client/components/panels/clip-action.ts`：选区判定（`[data-conversation-scroll]` 判根，三点校验）、排除面（composer 容器 / composer 卡片 / 插件自身 portal 节点）、浮标渲染与位置、`selectionchange` + 捕获 `scroll` 重算、`dispose` 回收、`registerClipAction` 走 `ctx.effect`。
- 新增 `tests/client/components/panels/clip-action.spec.ts`（10 例）：根内出浮标、composer 容器 / composer 卡片 / 插件面各自不出、根外不出、三种空选区不出、scroll 捕获重算、点击注入点、dispose 与 ctx.effect 回收。
- 浮标是 `<button>` + 字典文案 `KEY.clipSave` 作 `aria-label`/文本，点击回调为 `onActivate` 注入点；建档与截断按票面留给 8.2。
- 未改 `tasks.md` / `design.md` / `i18n`（`clip.save` 等键已存在）；未新增依赖；`.ts` 无 JSX，票面文件名保持 `.ts`。

## 证据明细

- RED：`task-back/impl-8.1-red.log`，`pnpm -C packages/dsh-prompt-hub test`，`RC=1`，`Tests 7 failed | 636 passed (643)`；失败均为断言（`expected null not to be null` / `expected undefined to be '40px'`），非模块解析失败（骨架模块已先给出导出面）。
- GREEN：`task-back/impl-8.1.log`，同一命令，`RC=0`，`Test Files 22 passed`，`Tests 643 passed (643)`。
- 类型：`task-back/impl-8.1.log.typecheck.log`，`pnpm -C packages/dsh-prompt-hub typecheck`，`RC=0`。
- 变异：`task-back/impl-8.1-mutation.log`，临时删掉排除面判定后 `RC=1`、`Tests 3 failed`，失败恰为 composer 容器 / composer 卡片 / 插件面三例；已还原（`grep -c 变异` = 0）。
- 其它门禁：`pnpm fmt` `RC=0`；`oxlint` 两文件 0 warning / 0 error；`node scripts/check-repo.mjs` `RC=0`；`git status --porcelain` 仅两个新文件。
- 位置断言钉在元素矩形降级路径上（jsdom 的 `Range` 无 `getBoundingClientRect`），故真实浏览器 Range 路径与 jsdom 降级路径都被覆盖。
- 角色：`resolveRole` 注入点缺省 `null`（不伪造），8.2 接角色来源即可，无需改本模块。
