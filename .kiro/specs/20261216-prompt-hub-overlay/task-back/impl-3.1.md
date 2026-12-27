---
STATUS: DONE
TASK: 3.1
RC: 1
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 重写 `register.ts`：`registerPromptHubButton` / `registerPromptHubOverlay` 两个纯注册助手 + `resolveReturnFocus`，元数据只拼一次，槽名取共享常量（不写字面量），`ctx.slots` 只在函数体内访问、无顶层副作用。
- 注入面统一按 `sessionId` 走 `shares.sessionOf`：按钮裁出状态与触发引用，浮层加保存/删除与回焦；每次会话解析都重新取绑定，不跨会话复用绑定对象。
- 浮层条目用新增常量 `PROMPT_HUB_OVERLAY_ID`（`prompt-hub-overlay`）/ `PROMPT_HUB_OVERLAY_ORDER`（12）注册到 `CONVERSATION_INPUT_OVERLAY_SLOT`；按钮沿用左槽与既有 id/order。
- 回焦先调宿主公开输入面 `ctx.conversation.input.for(actx).focus`（绑定对象调用），缺失或不含 `focus` 时回退聚焦当前会话触发按钮；无 `querySelector`、不抛错。
- 新增 `tests/client/components/panels/register.spec.ts`（13 例）：两槽元数据/顺序、同会话注入同实例（跨会话不串）、回焦公开面优先与回退、缺输入面不抛错、组件属性适配、`.tsx` 无槽注册调用、槽名无字面量且 slots 只在函数体内。
- 共享登记翻转：`packages/dsh-plugin-shared/README.md` 两行改为 3 列口径并补全实际 import——`CONVERSATION_INPUT_OVERLAY_SLOT` → `dsh-prompt-hub` + `register.ts`、`tests/client/components/panels/register.spec.ts`（2 处）；`CONVERSATION_INPUT_LEFT_SLOT` → `register.ts`、`tests/client/index.spec.ts`、`tests/client/components/panels/register.spec.ts`（3 处）；`docs/limits/plugin-shared.md` 的零消费方清单同步移除该槽（`R-2-CM-SHARE-4` 零违规）。
- launcher/overlay 本体未改（既有 props 已满足条目适配），未动 `client/index.ts`、装配面状态、其它模块与 `tasks.md`；未创建提交。

## 证据明细

- RED：RC=1；实现前 `register.spec.ts` 13 例中 10 例失败（`TypeError: registerPromptHubOverlay is not a function`），全包 `12 failed | 611 passed`；日志 `task-back/impl-3.1.red.log`。
- typecheck：RC=2；错误 5 条，全为 `src/client/index.ts`（3.2 承接），`register.ts` 原有 8 条清零；日志 `task-back/impl-3.1.log`。
- test（全包）：RC=1；`621 passed | 2 failed`，失败为既有 `tests/client/index.spec.ts` 草稿读面 2 条（3.2 承接），`register.spec.ts` 13/13 绿；日志 `task-back/impl-3.1.log`。
- 格式/门禁：oxfmt --check RC=0、`check-repo shared docs` RC=0、全量 `check-repo`（25 段）RC=0；日志 `task-back/impl-3.1.log`。
- 表格口径：导出使用方清单 65 行全部 3 列；两行消费文件列与实际 import 等集（左槽 3 处、浮层 2 处）。
- 变异复核：去掉宿主 `focus` 优先后回焦用例 1 例变红、浮层槽名改回左槽后元数据用例 1 例变红，还原后 13/13 绿。

model: deepseek-v4.1-flash；reasoning_effort: high
