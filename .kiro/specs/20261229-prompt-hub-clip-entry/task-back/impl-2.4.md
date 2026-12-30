---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.4.log
---

> 桌面端文本交互注册与剪藏操作面任务，按 TDD 先写测试并保留 RED 输出；未引入临时 Feature Flag；未改 `tasks.md`；未创建提交；`impl-2.4.log` 不提交。

## 变更摘要

- `packages/dsh-prompt-hub/src/client/components/panels/register.ts`：
  - 引入共享常量 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`，新增 `PromptHubClipActionSlotMeta`（`name` / `key` / `locale`）与 `PromptHubClipActionComponent` 窄类型，并为 `PromptHubSlotRegistry` 增加 keyed `conversation.chat.text-interaction` 注册重载；既有按钮/浮层重载不变。
  - 未在源码写槽名字面量；未新增运行时 helper 或副作用。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-interaction.ts`（新增）：
  - 导出 `CLIP_INTERACTION_ID = 'prompt-hub-clip'` 与本地窄类型 `HostTextInteractionRequest`、`HostTextInteractionDefinition`、`HostUiConversation`、`DesktopClipInteractionShares`。
  - `registerDesktopClipInteraction(context, shares)`：先注册固定 id 消费者，再通过共享槽常量注册同 key 的 keyed surface；`onInteraction` 仅在 `trigger === 'contextmenu'` 且 `readText()` 非 null 且非空白时 `preventDefault()` 后 `open()`；`selection`/空选区/跨来源不打开。
  - `uiConversation` 缺失、`interactions` 缺失或 `register` 非函数时返回 noop、不抛错、不注册槽；disposer 逆序注销且幂等。闭环仅由 surface 执行，注册层不创建或传入清理回调。
- `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-clip-action.tsx` 与 `prompt-hub-clip-action.module.css`（新增）：
  - 操作项 `type="button"`、`data-testid="prompt-hub-clip-action-desktop"`，文案复用 `KEY.clipSave`，`onPointerDown` 阻止默认保住选区。
  - 点击读取文本；null/空白只调用 `dismiss()`；本地 busy 守卫防重；`onClip(text)` 仅返回 `true` 时调用 `clearSelection()` 再 `dismiss()`，`false` 或 reject 保持打开并复位 busy。
  - 组件不读 `ctx`/`globalThis`/`window`，不注册 document 级关闭监听，不做焦点陷阱；样式走同目录 CSS module。
- 测试：
  - `tests/client/components/panels/clip-interaction.spec.ts`（新增 11 例）：固定 id/key/槽名一致、注册顺序与模板透传、右键非空打开、`selection`/null/空串/空白守卫、三类缺服务 fail-open 不注册槽、disposer 逆序且幂等。
  - `tests/client/components/panels/prompt-hub-clip-action.spec.tsx`（新增 11 例）：中英文取词、`onPointerDown` 阻止默认、成功清理与关闭顺序、false/reject 保留并可重试、空文本关闭、busy 防重、源码约束。
  - `tests/client/components/panels/register.spec.ts`（更新 1 例与源码字面量断言）：keyed 槽元数据类型与共享槽名不写字面量。

## 需求与设计核对

- Requirements：3.1（桌面选中聊天文本右键出现入口）；3.2（点击按既有剪藏流程，本任务通过注入 `onClip` 承接）；3.3（成功清除选区、关闭入口）；3.5（无选区/不在聊天内容区/跨来源不显示，由宿主 `readText()` 语义与本模块守卫）；3.6（Esc/外部点击关闭由宿主统一处理，surface 不重复注册监听）；3.8（宿主能力缺失 fail-open 不抛错、不注册槽）。
- Design：`DesktopClipInteraction` 的窄类型、固定 id/key、`onInteraction` 规则、注册顺序与 fail-open；`PromptHubClipAction` 的 props、点击/失败/空文本/busy 流程与无全局/无重复关闭监听约束；File Structure Plan 指定文件；Boundary Commitments（不改共享包、宿主实现、`client/index.ts`、`clip-action*`、组合根）。
- Implementation Notes：成功收尾仅由 `PromptHubClipAction` 执行；2.5 组合根以 no-op `clearSelection`/`dismiss` 创建桌面剪藏引擎的装配约束未越界触碰。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=2`；新模块缺失（TS2307）与 `register.ts` 缺新导出（TS2724） |
| RED targeted vitest | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/components/panels/clip-interaction.spec.ts tests/client/components/panels/prompt-hub-clip-action.spec.tsx tests/client/components/panels/register.spec.ts --maxWorkers=1` | `RC=1`；`Test Files 2 failed \| 1 passed (3)`、`Tests 14 passed (14)`，失败为新模块无法解析 |
| GREEN typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0`（无报错） |
| GREEN targeted vitest | 同 RED 的定向 vitest 命令 | `RC=0`；`Test Files 3 passed (3)`、`Tests 36 passed (36)` |
| FINAL full package test | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | `RC=0`；`Test Files 33 passed (33)`、`Tests 755 passed (755)`（基线 732 + 新增 23） |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.4.log` | 含 RED/GREEN/FINAL 全文与各自退出码 |

## 备注

- 全包测试附加 `--maxWorkers=1` 以限制并发为单 CPU；等价于 `pnpm -C packages/dsh-prompt-hub test`。
- 未修改 `client/index.ts`、`clip-action.ts`/`clip-action-capture.ts`、设置卡、组合根、共享包源码与 `tasks.md`；未创建提交。
- 共享 README / 契约使用方清单登记按计划由 3.2 收口，本任务未越界修改文档。
