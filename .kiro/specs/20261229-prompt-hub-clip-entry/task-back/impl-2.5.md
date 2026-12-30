---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.5.log
---

> 组合根集成任务，按 TDD 先写测试并保留 RED 输出；使用现有 `clipButtonEnabled` 配置作为真实开关，未引入临时 Feature Flag；未改 `tasks.md`；未创建提交；`impl-2.5.log` 不提交。

## 变更摘要

- `packages/dsh-prompt-hub/src/client/index.ts`：
  - 新增 `readConfig = () => readPromptHubConfig(scope)`；提示词按钮槽门控仍只读 `promptButtonEnabled`，挂摘与关闭会话行为不变。
  - 按 `isDesktopRuntime()` 一次判定环境，用 `attachGatedSlot` 以 `clipButtonEnabled` 实时挂摘当前环境剪藏入口；`inject` 保持 `['locale', 'slots', 'configForms']`，不加入 `uiConversation`。
  - 桌面：`optionalService(ctx, 'uiConversation')` 读取宿主服务，创建提示渲染器与 `createClipCapture`（`create` 走 `shares.api.create`，`clearSelection`/`dismiss` 传 no-op 由 surface 唯一收尾），`saveClipText` 以选中文本调 `capture.save({ text, role: null }).then(outcome => outcome.ok)`，调用 `registerDesktopClipInteraction`；卸载注销交互并销毁提示渲染器；不挂网页自绘浮标。
  - 网页：用既有 `mountClipAction` 挂载自绘浮标，`getDirection: () => readConfig().clipAnchorDirection`，订阅 scope 变化调用 `mount.action.recompute()`；卸载退订、销毁 mount 与渲染器；不注册桌面入口。
- `packages/dsh-prompt-hub/src/client/components/settings/switches.ts`：移除旧出口 `readButtonSwitches` 及其类型 `PromptHubButtonKey` / `PromptHubButtonSwitches`。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts`：移除旧生命周期包装 `registerClipAction`、`ClipActionMount` 与 `ClipActionEffectHost`。
- `packages/dsh-prompt-hub/tests/client/components/settings/switches.spec.ts`：删除旧出口委托用例（3 例）。
- `packages/dsh-prompt-hub/tests/client/components/panels/clip-action.spec.ts`：两条 `registerClipAction` 生命周期用例改为 `mountClipAction` 生命周期与挂载/卸载/重挂门控断言。
- `packages/dsh-prompt-hub/tests/index.spec.ts`：扩展夹具支持 keyed 槽/桌面文本交互 register、宿主渲染 keyed surface、记录请求方法与活动夹具回收；显式设置/清理 `globalThis.dshDesktop`；新增组合根集成用例（网页/桌面双路径互斥、桌面点击保存载荷与收尾、两路开关实时摘挂、提示词按钮独立、网页方向热更新、桌面缺宿主服务不抛错）。

## 需求与设计核对

- Requirements：1.4（保存后立即生效，两路开关订阅 scope）；2.1–2.5（按环境入口、关闭即摘、重开恢复、与提示词按钮独立、关闭期间不显示不建档）；3.2/3.4（桌面点击按既有流程建档、`source` 仅 `capturedAt` 且 `role` 缺省）；3.7/3.8（桌面不挂浮标、缺宿主服务 fail-open）；4.1/4.4/4.6（网页浮标与方向热更新、网页无桌面入口）；5.2/5.3（环境边界与三项配置生效）；6.1（提示词按钮、词库浮层、草稿既有行为回归）。
- Design：`ClientCompositionRoot` 的 `desktop`/`readConfig`、两路挂载/卸载顺序、scope 订阅与 `recompute`、`inject` 纯字符串约束、桌面捕获引擎 no-op 收尾与 surface 唯一清理；`WebClipEntry` 的 `getDirection` 贯穿；`DesktopClipInteraction` 与 `PromptHubClipAction` 既有契约复用；Testing Strategy 的 Integration Tests 全部在 `tests/index.spec.ts` 落点。
- Implementation Notes：移除 `readButtonSwitches` / `registerClipAction` 旧出口；桌面端无双重清理（surface 的 `clearSelection`/`dismiss` 各恰一次，DOM 选区未被 capture 二次清除）；未改动共享源码、文档、package.json、host schema、设置卡、需求/设计/tasks。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED targeted vitest | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/index.spec.ts tests/client/components/panels/clip-action.spec.ts tests/client/components/settings/switches.spec.ts --maxWorkers=1` | `RC=1`；`Test Files 1 failed \| 3 passed (4)`、`Tests 6 failed \| 106 passed (112)`；失败均为新组合根门控/分流断言 |
| GREEN typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0` |
| GREEN targeted vitest | 同 RED 命令（修夹具跨例回收后） | `RC=0`；`Test Files 4 passed (4)`、`Tests 112 passed (112)` |
| FINAL typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0` |
| FINAL full package test | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1`（等价于 `test`） | `RC=0`；`Test Files 33 passed (33)`、`Tests 759 passed (759)`（基线 755 + 新增组合根 7 − 删除旧出口 3） |
| 残留检索 | `rg -n "readButtonSwitches\|registerClipAction\|PromptHubButtonKey\|PromptHubButtonSwitches\|ClipActionEffectHost" packages/dsh-prompt-hub` | 无匹配 |
| Lint | `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <6 个变更文件>` | `RC=0` |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.5.log` | 含 RED/GREEN/FINAL 全文与退出码 |

## 备注

- 全包测试附加 `--maxWorkers=1` 以限制单 CPU 并发；等价于 `pnpm -C packages/dsh-prompt-hub test`。
- 装配夹具新增活动夹具统一回收，避免未 unload 的旧用例遗留网页剪藏监听污染后续选区用例。
- 未修改 `tasks.md`、文档、共享包源码；未创建提交；共享 README / 契约使用方清单登记按计划由 3.2 收口。
