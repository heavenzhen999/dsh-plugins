---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.log
---

## 变更摘要

- 新增 `packages/dsh-prompt-hub/src/client/components/panels/clip-selection-action.ts`：`mountSelectionClipAction({ slots }, { t, saveClipText })` 经共享常量 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 注册 `{ id: 'prompt-hub-clip', order: 200, locale: NS }`，组件把宿主 owner props `readText/clearSelection/dismiss` 与 `onClip`、文案兜底透传给 `PromptHubClipAction`，固定 `trigger/surface = 'selection'`；槽未挂载时静默，disposer 幂等。
- `register.ts`：新增 `PromptHubSelectionActionSeat`、`PromptHubSelectionActionSlotMeta`（槽名取共享常量、id/order 为字面量）、`PromptHubSelectionActionComponent` 与 list 槽 `register` 重载；模块头注释改为「各种元数据」。
- `prompt-hub-clip-action.tsx`：新增 `surface?: 'contextmenu' | 'selection'`（默认桌面流程不变）；selection 变体 `className={css.pillAction}`、`data-testid="prompt-hub-selection-clip-action"`，点击/防重/成功清选区+关胶囊/失败保留逻辑两变体共用。
- `prompt-hub-clip-action.module.css`：新增 `.pillAction`（复用本模块既有尺寸取值，配色取宿主胶囊次级动作 token：`--dsw-alias-label-primary`、`--dsw-alias-border-l3` 分隔线与焦点环、`--dsw-alias-button-floating-hover` hover、`--dsw-alias-label-dimmed` disabled），不新增视觉取值口径。
- 新增 `clip-selection-action.spec.ts`：共享常量与无字面量、注册 id/order/locale、owner props 与 `onClip`/`t` 透传（宿主 `t` 优先）、槽未挂载静默、disposer 幂等（槽与条目各释放一次）、不读 `isDesktopRuntime`/DOM。
- 改写 `prompt-hub-clip-action.spec.tsx`：两变体（桌面 / 网页胶囊）× 文案、testid、样式类、`onPointerDown` 防丢选区、成功收尾各一次且先清选区后关胶囊、false 与拒绝保持打开、空文本只关入口、busy 防重；默认值用例钉住桌面变体不变。
- `register.spec.ts` 仅扩窄接口夹具的类型联合（新增 meta/component 两种类型），不改任何断言；`clip-interaction.ts` 与 `clip-interaction.spec.ts` 未改动，桌面注册与 keyed surface 用例全绿。

## 证据明细

- RED：`clip-selection-action.spec.ts` 因缺失模块整体失败 + selection 变体 8 条断言失败（`9 failed | 11 passed`），RC=1，见 `task-back/impl-5.2.log` 首段。
- GREEN：定向四文件 `clip-selection-action.spec.ts`、`prompt-hub-clip-action.spec.tsx`、`clip-interaction.spec.ts`、`register.spec.ts` → `Test Files 4 passed (4) / Tests 52 passed (52)`，RC=0。
- 样式同源守卫 `tests/faces-layout.spec.ts` → 6 passed，RC=0。
- 整包 `pnpm exec vitest run --maxWorkers=1`：`680 passed`，仅 `tests/index.spec.ts`、`tests/client/behaviors/smoke.spec.ts` 两个文件因旧引用/组合根夹具红，属任务 5.3 边界（本任务未接线、未改 `client/index.ts`）。
- `pnpm typecheck`（packages/dsh-prompt-hub）：RC=2，错误集合与开工基线完全一致（`src/client/index.ts` 5 处、`tests/index.spec.ts` 3 处），无本任务新增错误；`register.spec.ts` 夹具泛型引起的新增报错已在本次一并消除。
- 仓库门禁：`check:code`、`check:test`、`check:docs` RC=0；`check:client` RC=1，唯一一处 `R-CLIENT-SLOT-ONCE`（`clip-selection-action.ts:53` 未被 `src/client/index.ts` 导入链汇合），该接线按设计归任务 5.3。
