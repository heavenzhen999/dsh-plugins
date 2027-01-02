# Brief: 20270101-prompt-hub-simplify

## Problem

`prompt-hub` 面板当前通过探针、`ResizeObserver` 或 portal 自持浮层定位，存在「无降级面板」缺口；DSH 0.4.0 的 `conversation.input.overlay` 槽已支持 CSS 锚定与 `useAnchoredMaxHeight`，可删除自建定位机制。网页端剪藏仍自持 DOM 标记与浮标，桌面端剪藏已走 `uiConversation.interactions` + `conversation.chat.text-interaction`；网页端需要评估迁到宿主 `text-interaction`，并验证跨节点/代码块/表格选区与手势层级。

## Current State

- 面板位于 `conversation.input.overlay`，但定位依赖探针 / `ResizeObserver` / portal，且降级会把「面板不可用」当成预期分支。
- 网页端剪藏自持 DOM 标记与浮标，未统一到宿主 `text-interaction`；具体手势与层级（`B-Q5`）待设计确认。
- 桌面端剪藏已走宿主交互面；`/` 触发源与 `/prompt` 命令不可作为方案（`/` 不可用，`#` 不是可用入口）。

## Desired Outcome

- 面板留在 `conversation.input.overlay` 槽，改用 CSS 锚定与 `useAnchoredMaxHeight`，删除探针、`ResizeObserver`、portal 与「无降级面板」缺口。
- 网页端剪藏按宿主 `text-interaction` 方向迁移，明确手势与层级，并安排跨节点、代码块、表格选区与手势层级的真实验证。
- 不新增 `/` 触发源或 `/prompt` 命令；同步相关测试、文档与 limits，保持既有桌面端入口与宿主互斥边界。

## Scope

- **In**：`B-11`（面板留在 overlay 槽、CSS 锚定、删探针/`ResizeObserver`/portal 与无降级面板缺口）；`B-12`（网页端剪藏迁宿主 `text-interaction`，验证跨节点/代码块/表格与手势层级，不加 `/` 或 `/prompt`）。
- **Design 内待定**：网页端剪藏走宿主 `text-interaction` 的具体手势与层级（`B-Q5`）。
- **Out**：TTS、其他包的简化项、其他非规则 spec；新增 `/` 触发源或 `/prompt` 命令；生产代码实现、提交与推送（本规格只生成 requirements/research/design/tasks）。

## Source Pointers

- `tmp/entropy-reduction/规格地图.md`（非规则 06 所在行及 §3）
- `tmp/entropy-reduction/内容项清单.md`（§2.3、§2.6）
- `docs/todo/20261230-0.4.0-限制升级调查.md`（§2.2 prompt-hub、§4 P2、§5）
- `packages/dsh-prompt-hub` 的现有面板、剪藏与宿主交互实现（由生成阶段调研）

## Constraints

- 项目启用 UI 设计门：需求阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 `false`；若判 true，须按 UI 门产出契约或说明缺口。
- 验证要求包含真实选区/手势层级，不允许只以单元测试替代。
- 只修改本规格目录内的规格产物；不写实现代码、不提交、不推远端。
