# Brief: 20270101-session-notification-reason-kinds

## Problem

`session-notification` 的宿主判定路径尚未消费 `turn/end` 的 `reason.kind`，无法区分成功、出错、中止与阻塞；现有 `signal-source` 只做四类归一且只用 `aborted` 清理挂起状态。通知需要按原因类型作出正确判定，并把必要类型交到客户端；不接入 TTS。

## Current State

- 宿主判定路径（reminder-engine 及信号来源）对 `turn/end` 的 `reason.kind` 利用不完整。
- 客户端需要的原因类型尚未通过现有宿主客户端帧或只读面明确下发；下发面（`B-Q3`）在设计阶段确定。
- 成功、出错、中止、阻塞的判定边界与对挂起/未读状态的影响需要梳理，不能引入 TTS、凭据或联网能力。

## Desired Outcome

- 宿主判定路径消费 `turn/end` 的 `reason.kind`，准确区分成功、出错、中止、阻塞。
- 通过既有宿主客户端帧或只读面下发客户端所需的原因类型，客户端据其作出对应通知/静默与状态处理；不接入 TTS。
- 相关配置、设置文案/文档与 limits 只在确有行为或事实变化时同步；设计阶段明确下发面与兼容性影响。

## Scope

- **In**：`B-10`（宿主消费 `turn/end` 的 `reason.kind` 区分成功/出错/中止/阻塞，经现有宿主客户端帧或只读面下发，不含 TTS）。
- **Design 内待定**：通知 `reason` 的下发面（`B-Q3`）。
- **Out**：TTS（`B-X5`）；产品延后项；其他非规则 spec；通知文案重设计或新屏级界面；生产代码实现、提交与推送（本规格只生成 requirements/research/design/tasks）。

## Source Pointers

- `tmp/entropy-reduction/规格地图.md`（非规则 05 所在行及 §3）
- `tmp/entropy-reduction/内容项清单.md`（§2.3、§2.6、§4 相关行）
- `docs/todo/20261230-0.4.0-限制升级调查.md`（§2.2 session-notification、§4 P2、§5）
- `packages/dsh-session-notification` 的现有宿主判定与客户端通知实现（由生成阶段调研）

## Constraints

- 项目启用 UI 设计门：需求阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 `false`。
- 不接入 TTS，不扩大至新的外部服务或产品延后项；若原因分类需要用户裁决，作为 blocker 报出，不强行猜测。
- 只修改本规格目录内的规格产物；不写实现代码、不提交、不推远端。
