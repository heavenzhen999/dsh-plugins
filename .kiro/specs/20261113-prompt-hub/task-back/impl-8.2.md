---
STATUS: DONE
TASK: 8.2
RC: 0
EVIDENCE: task-back/impl-8.2.log
---

## 变更摘要

- 新增 `src/client/components/panels/clip-action-capture.ts`：打包（标题取正文第一个有内容的行截 40 码点、正文按码点截 8000 且恰好 8000 不截）、建条目载荷（`source.capturedAt` 取注入时钟，角色判得出才写 `role`）、`createClipCapture` 的建档-反馈-收尾流、`mountClipAction` 把浮标与建档面焊在一起（成功时清选区并 `dismiss` 浮标）。
- 新增 `src/client/components/panels/clip-action-toast.tsx` + `.module.css`：沿用本包既有的 `role="status"` 一行提示形态，成功/截断用 `status`、失败用 `alert`，截断说明与主文案同屏（不叠两条提示）。
- 改 `src/client/components/panels/clip-action.ts`：浮标补 `mousedown` 阶段 `preventDefault`（F-4）；新增 `dismiss()` 供保存成功后收尾；删掉折叠判据（F-2，折叠的 `toString()` 恒空，突变验证无行为差异），保留 `rangeCount === 0` 作 `getRangeAt` 的到达性守卫；`t` 的键收口到 `PromptHubKey`。
- 新增 `tests/client/components/panels/clip-action.spec.tsx`（16 例）；改 `tests/client/components/panels/clip-action.spec.ts` 补 dispose 摘监听用例（F-1，删 `removeEventListener` 两行即红）。
- 未改 `tasks.md` / `design.md` / 字典（`clip.save` / `clip.saved` / `clip.noSelection` / `clip.truncated` 已存在）；未新增依赖；不触碰 8.1 的判定与渲染逻辑。

## 证据明细

- RED：`task-back/impl-8.2-red.log`，`pnpm -C packages/dsh-prompt-hub test`，`RC=1`，`Tests 15 failed | 645 passed (660)`；失败全为行为断言（标题取空串、`source` 缺失、`notices` 长度 0、`defaultPrevented` 为 false、提示节点为 null），非模块解析失败（骨架已先给出导出面）。
- GREEN：`task-back/impl-8.2.log`，同一命令，`RC=0`，`Test Files 23 passed`，`Tests 660 passed (660)`。
- 类型：`task-back/impl-8.2.log.typecheck.log`，`pnpm -C packages/dsh-prompt-hub typecheck`，`RC=0`。
- 变异：`task-back/impl-8.2-mutation.log`，六条各自只跑受影响用例集——F-1 删 `removeEventListener` 两行 `RC=1`（失败的正是新增的摘监听用例）；F-4 删 `mousedown` 注册 `RC=1`（手势用例）；截断边界 `<=` 改 `<` `RC=1`（恰好 8000 用例）；角色判不出仍写 `role` 键 `RC=1`（来源用例）；F-2a 加回折叠判据 `RC=0`、F-2b 删 `rangeCount` 守卫 `RC=0`（两者均无行为差异，前者已删、后者按到达性守卫保留并写进模块注释）。改动已全部还原，`git status --porcelain` 只见本任务文件。
- 载荷面：断言 `Object.keys(payload)` 恰为 `body` / `source` / `title`；保存成功后 `document.getSelection().rangeCount === 0` 且浮标节点不在 DOM；`openPanel` / `setDraft` 两个替身零调用（不打开词库浮层、不改草稿）。
- 其它门禁：`pnpm fmt` `RC=0`；`oxlint` 五文件 0 warning / 0 error；`node scripts/check-repo.mjs` `RC=0`；`src/client` 三个改动文件零中文字面量，注释与用例标题无裸章节坐标。
