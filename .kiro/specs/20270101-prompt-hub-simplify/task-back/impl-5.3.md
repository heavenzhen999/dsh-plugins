---
STATUS: DONE
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.log
---

## 变更摘要

- `src/client/index.ts`：删 `clip-action.ts`/`PLUGIN_SURFACE_ATTRIBUTE`/`mountClipAction` 依赖与网页 `scope.subscribe(...recompute)`；提示渲染容器改普通 `div`；两端共用 `createClipCapture({ create, notify, t, onSaved: refreshLibrary })` 与 `saveClipText`，`isDesktopRuntime()` 为真挂 `mountDesktopClipInteraction`、否则 `mountSelectionClipAction`；`attachGatedSlot` 仍只按 `clipButtonEnabled` 挂摘，`promptButtonEnabled` 门控不变。
- `tests/index.spec.ts`：删 `stubProbeRect`/选区+矩形夹具/浮标触发与方向用例；新增双端分流 8 例（网页注册面属性、点击成功、点击失败、网页开关挂摘、桌面 keyed surface 成功收尾、桌面开关挂摘、旧键与非法布尔回落、`uiConversation` 缺失 fail-open）；并存校验注册面清单补 `conversation.chat.selection-actions`。
- `tests/client/behaviors/smoke.spec.ts`：配置夹具收为两布尔键。
- 验证：typecheck RC=0；全包 test RC=0（30 files / 718 tests，含 `clip-interaction.spec.ts` 桌面回归）；`pnpm check:client` RC=0（R-CLIENT-SLOT-ONCE 消解）。

## 证据明细

- RED（实现前，改写测试后）：`pnpm -C packages/dsh-prompt-hub typecheck` RC=2（`index.ts` 仍引 `./components/panels/clip-action.ts`、`mountClipAction`、`clipAnchorDirection` 等）；`pnpm -C packages/dsh-prompt-hub test` RC=1，`tests/index.spec.ts` 与 `tests/client/behaviors/smoke.spec.ts` 两个 suite 因 `Failed to resolve import "./components/panels/clip-action.ts"` 整体失败（680 passed 属其它文件）。RED 粒度止于模块解析层：旧组合根引用了 5.1 已删模块，新用例在旧实现下亦无法成立（旧网页分支注册的是自绘浮标、无 selection-actions 注册面）。
- GREEN：`.kiro/specs/20270101-prompt-hub-simplify/task-back/impl-5.3.log`（20 行，三项 RC 与尾部输出）。
- 需求对照：
  - 2.1/2.2/2.7 → `网页端只注册引用胶囊动作…`（注册 id `prompt-hub-clip`、order 200、locale NS 恰一条；无 `uiConversation.interactions` 注册；无 `[data-prompt-hub-surface]` 节点；`document`/`window` 无 `selectionchange`/`scroll` 监听）。
  - 2.3/2.4/6.2 → `网页端点击动作…成功…`（POST 载荷标题 40 码点、正文 8000 码点、`source` 无 `role` 键、含 `capturedAt`；成功提示 `status` + 截断 hint；浮层保持关闭）。
  - 2.5 → 成功用例断言 `clearSelection`/`dismiss` 各一次；`网页端点击动作失败…` 断言两者零调用、`alert` 提示含 `error.storeWriteFailed`、POST 后无 GET（不刷新、不建伪条目）。
  - 2.6/5.3 → 网页与桌面两条开关用例：关闭即摘（注销计数 1，提示面 `childElementCount` 回落）、重开即挂，`promptButtonEnabled` 关只摘按钮不动剪藏入口。
  - 4.1–4.4 → `桌面端只注册右键交互与 keyed surface…`（`interactions.register` 一次、keyed surface key = `prompt-hub-clip`、`selection-actions` 为空、成功清选区关 surface 各一次、草稿与浮层不变、POST 后有刷新 GET）。
  - 5.4/6.1 → `旧配置残留…`（`clipAnchorDirection: 'up'` 与非布尔两布尔 → 不抛错、不成为任何注册面、两开关回落默认开）。
  - 6.3 → 组合根仍 `inject = ['locale','slots','configForms']`（用例断言精确相等），未引入 `inputTriggers`/`commandUi`。
- 设计对照：design「CompositionRoot（`client/index.ts`）」逐条落位（共用 capture/`saveClipText`、环境分流、普通 `div` 提示容器、`attachGatedSlot` 门控）；「网页端选区剪藏（W2）」的收尾顺序由动作组件承担、引擎不清理（失败用例反证）；「Testing Strategy > 集成测试（jsdom）」列出的六项断言全有对应用例；「Error Handling」的 fail-open（槽缺失/`uiConversation` 缺失/旧值非法）与失败保留口径分别由 `uiConversation` 缺失用例、失败用例、旧键用例覆盖。
- 未越界：未改 `tasks.md`、未创建提交、未触碰其它包与文档面；`clip-selection-action.ts`/`clip-interaction.ts`/`clip-action-capture.ts` 零改动（仅组合根调用面切换）。
