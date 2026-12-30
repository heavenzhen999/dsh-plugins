# Brief: 20261229-session-notification-host-playback

## Problem

`dsh-session-notification` 目前是纯页面插件：判定、计时、去重、播放全在浏览器页面里。带来的问题：

- 多开 DSH 页面时每个页面各自判定、各自出声，同一个事件会重复响。
- 页面关闭后插件完全静默；浏览器后台会节流 `setInterval` / `setTimeout`，完成稳定窗口与重复提醒的实际节拍会被拉长。
- 页面只拿得到 `uiSession.sessionStatus` 与 `sessions.list`，看不到后台任务（jobs）、维护态与结束原因；完成判定只看会话树空闲，无法按用户偏好等待后台任务。
- 没有系统通知、未处理重复提醒、静音时段等提醒能力；提问 / 授权只在出现当下响一次。
- 配置只有音量 + 三个事件开关，无法表达等待策略、重复提醒、系统提醒与静音时段。

用户已选择方案 C（宿主判定 + 客户端播放），并明确不考虑与其他通知插件的重复提醒；本次先把配置项定稿，再做规格与实现。

## Current State

- 判定与播放全部在 client：`status-frame.ts` 把 `uiSession.sessionStatus` 与 `sessions.list` 合帧，`engine.ts` 按父子关系聚到根，`sounds.ts` 用 Web Audio 播放包内语音或上传 mp3。
- 完成音：整树由忙转闲后启动稳定窗口（无后代根 250ms、有后代根 1200ms），到期仍空闲才播一次；不检查后台任务，不读结束原因；稳定窗口短于轮次间隙时会提前响（`docs/limits/session-notification.md` 已登记）。
- 提问 / 授权：`pendingInteraction` 出现或 kind/key 更替即当帧播；已播记忆键 `sessionId|kind|key`，容量 10；无重复提醒。
- 来源只放行 `origin === 'main'`；子代理自身不提醒，但计入整树忙闲。首帧只登记基线、不补响。
- 配置面：`volume`（0–100，默认 80）+ `completed.enabled` / `question.enabled` / `approval.enabled`（默认 true）；事件行带「试听」「上传」；没有系统通知、静音时段、重复提醒、等待策略等配置。
- 已有多份完成的既有 spec 覆盖判定来源、语音资产、整树空闲与帧范围；docs 里已记录「引入 host `turn/end` 精确判定」曾在上一阶段被排除。

## Desired Outcome

### 架构

采用 **宿主判定 + 客户端播放**：

- 宿主半区负责观察 `session/event`、后台任务 / 活动与静默时段，算出「这件事该不该提醒」并管理等待、去重、重复提醒与系统提醒。
- 客户端半区负责按宿主下发结果播放声音（沿用现有 Web Audio 语音 / 自定义 mp3 链路），多个页面时同一事件只响一次（由宿主侧一次性 token / 认领或等价机制保证）。
- 系统提醒由宿主直接发出，不判断页面是否打开、是否聚焦；桌面端走系统通知，Web 端走浏览器通知。系统提醒与声音并行，不替代声音；点击通知回到对应会话。

### 配置项（已确认）

原有配置项保持不变：

| 配置项 | 控件 | 默认值 | 说明 |
| --- | --- | --- | --- |
| 音量 | 滑块 0–100 | 80 | 保持现有字段 `volume` |
| 完成 | 开关 | 开 | 保持现有字段 `completed.enabled` |
| 提问 | 开关 | 开 | 保持现有字段 `question.enabled` |
| 授权 | 开关 | 开 | 保持现有字段 `approval.enabled` |

事件行的「试听」「上传」交互保持不变。新增以下配置项：

| 配置项 | 控件 | 默认值 | 建议 key | 行为 |
| --- | --- | --- | --- | --- |
| 等待后台任务 | 开关 | 开 | `waitForBackground` | 完成提醒先等当前会话的后台任务结束再响；等待超时后按完成处理（建议超时固定 30 秒，不单设配置），避免后台卡死导致永远不响。 |
| 等待子 Agent | 开关 | 开 | `waitForSubagents` | 还有子 Agent 在运行时，不响完成提醒；等子 Agent 全部结束再响一次。关闭后只看主会话，主会话空闲即响；不设超时。 |
| 未处理重复提醒 | 下拉：关闭 / 每 5 分钟 / 每 10 分钟 / 每 15 分钟 / 每 30 分钟 | 每 10 分钟 | `repeatIntervalMinutes`（0 / 5 / 10 / 15 / 30） | 提问或授权超过所选时间仍未处理时再次提醒，处理完立即停止；完成事件不重复提醒。 |
| 系统提醒 | 开关 | 开 | `systemNotification` | 开启时每个符合规则的提醒事件都触发系统提醒，不判断页面是否打开或聚焦；桌面端走系统通知，Web 端走浏览器通知；与提示音并行；关闭时完全不发系统提醒。静音时段内同样静音。 |
| 静音时段 | 多组时间段列表 | 空（不启用） | `quietHours: Array<{ start: 'HH:MM'; end: 'HH:MM' }>` | 可添加多组；任一组命中即静音，对所有提醒（声音 / 系统提醒 / 重复提醒）生效；结束早于开始表示跨 00:00（如 23:00–08:00）；静音时段结束后不补发期间事件；开始与结束相同按无效时段处理；列表为空即关闭，不另设总开关。设计稿形态建议：每行「开始时间 — 结束时间 ｜ 删除」+「添加时段」，无行时显示空态说明。 |

### 其他期望

- 多标签页只响一次；宿主判定下不再依赖页面侧选主。
- 页面在线时按原有链路播放声音；页面关闭或系统提醒开启时，宿主仍能发出系统提醒（符合「不判断页面状态」）。
- 静音时段、等待后台任务、等待子 Agent、重复提醒与系统提醒的判定彼此独立但统一在宿主侧生效；静音优先，静音期间既不播放声音也不发系统提醒。
- 既有配置键与值保持兼容；新增键有明确默认值，旧配置升级后不丢原值。

## Approach

1. **宿主半区新增判定引擎**：订阅宿主会话事件与后台任务 / 活动信息，维护会话树、运行态、挂起交互、候选提醒与静默时段；完成提醒按 `waitForBackground` / `waitForSubagents` 决定等待条件；提问 / 授权即时触发并按 `repeatIntervalMinutes` 安排重复提醒；所有提醒统一过静音时段与去重，再分发到系统提醒与客户端播放。
2. **客户端半区保留播放链**：只负责接收宿主下发的播放指令、执行 Web Audio 播放与现有「试听 / 上传」配置交互；同一事件在多个页面中只由宿主选定的页面播放（一次性 token / 认领），不各页各自判定。
3. **系统提醒作为宿主通道**：开启时按事件触发桌面系统通知 / Web 浏览器通知，不判断页面状态；点击通知跳到对应会话。
4. **配置面扩展**：在现有配置单表追加上述字段，保留旧字段名与默认值；`quietHours` 采用多组 `{start,end}` 数组（`HH:MM`），需要自定义多行时间配置控件，按设计稿实现。
5. **保留既有行为不变量**：默认 `waitForSubagents = true` 时保持现有「整树空闲才响」；子 Agent 自身不提醒；首帧基线不补响；声音资产与自定义上传优先链不变；来源仍只放行主会话。

被否掉的替代方案：

- **B 两阶段候选模型**：仅在客户端重构判定/等待，不新增宿主半区；用户已选 C，且它无法解决页面关闭静默与浏览器计时器节流。
- **保持纯客户端 + 多页选主（A）**：改动小但不解决页面关闭、后台任务可见性与计时器节流，不满足本次方向。
- **页面状态决定是否系统提醒**：用户明确要求系统提醒不判断状态，桌面端与 Web 端统一按开关直接触发。

## Scope

- **In**：
  - 宿主半区判定引擎与宿主→客户端播放指令通道（一次性 token / 认领或等价机制）；
  - 新增配置项 `waitForBackground`、`waitForSubagents`、`repeatIntervalMinutes`、`systemNotification`、`quietHours`；
  - 系统提醒通道（桌面系统通知 / Web 浏览器通知）与点击跳转会话；
  - 静音时段多组时间列表与跨 00:00 逻辑；
  - 配置 schema、设置卡、i18n、内部契约、limits、README 与测试同步；
  - 设计稿中配置页新增字段与多组时间行的界面设计（用户自行调整设计稿，本 spec 走既有 UI 设计门）。
- **Out**：
  - 不处理与其他通知插件的重复提醒 / 共存去重（用户明确不要求）；
  - 不做远程推送 / IM / 手机通道；
  - 不改现有语音资产、自定义 mp3 上传/试听交互与音量链；
  - 不扩展现有事件种类（仍为完成 / 提问 / 授权三类）；
  - 不新增「仅离开时提醒」配置；
  - 不改旧 spec 的已完成需求、设计、任务产物。

## Boundary Candidates

- **宿主判定层**：会话事件、后台任务 / 子 Agent 等待、静音时段、重复提醒、系统提醒触发、去重与分发。
- **播放指令通道**：宿主→客户端的一次性认领 / 选页 / 失败回退。
- **客户端播放层**：保留 Web Audio 播放链与现有试听 / 上传配置交互。
- **配置面**：新增字段的 schema / 默认值 / 设置卡 / 多组静音时间控件。
- **文档与门禁**：内部契约、limits、README、测试与版本 lockstep。

## Out of Boundary

- 不拥有宿主 `session/event`、jobs / activity、系统通知 API 的实现与跨平台行为；只消费其可用接口并按既有降级口径处理缺失。
- 不做「仅离开时提醒」、静音时段豁免审批 / 提问等未确认语义。
- 不拥有其他通知插件的提醒策略，也不尝试去重。
- 不做远程推送、移动端 App 通知、标题闪烁 / 角标（除非实现发现必要，需单独裁决）。

## Upstream / Downstream

- **Upstream**：DSH 宿主 `session/event` / `sessions` / jobs 或等价活动查询、设置持久化（`configForms` / 宿主 settings）、Web Audio 与浏览器通知能力、现有语音资产与上传链。
- **Downstream**：`dsh-session-notification` 的配置页、README、`docs/limits/session-notification.md`、`docs/projects/internal-contracts/session-notification.md`；后续若扩展「仅离开时提醒」或远程推送，可复用宿主判定层与配置面。

## Existing Spec Touchpoints

- **Extends**：无（既有 session-notification spec 均已完成；不改写其产物）。
- **Adjacent**：
  - `20261117-session-notification-tree-idle-completion`：整树空闲完成音、来源判定、首帧基线、静默降级；默认 `waitForSubagents = true` 时保持其不变量。
  - `20261116-session-notification-frame-scope`：成帧范围与来源判定；新宿主判定需保持主会话 / 子代理语义。
  - `20261110-session-notification-trigger-align`：完成 / 提问 / 授权三类事件与来源口径。
  - `20261110-session-notification-voice-only`：语音资产与静音纪律。
  - 当前配置文件与结构：`packages/dsh-session-notification/src/shared/config.ts`、`src/shared/fields.ts`、`src/client/i18n/index.ts`、`src/client/components/settings/settings-card.tsx` 等；新 spec 需显式保留旧键兼容。

## Constraints

- 采用方案 C：宿主判定 + 客户端播放；不判断页面状态，系统提醒由开关直接控制。
- 用户明确不要求处理与其他提醒插件的重复提醒，范围里不为此加兼容或去重层。
- 配置项以本 brief 的表格为准；`quietHours` 为多组 `{start,end}` 时间列表并支持跨 00:00；起止相同按无效处理；静音期间不补发。
- 现有配置键 `volume` / `completed.enabled` / `question.enabled` / `approval.enabled` 保持不变，新键使用上表建议名。
- 项目 UI 设计门已启用（`.kiro/settings/rules/ui-design-gate.md`）：新增配置字段与多组静音时间行涉及配置页界面结构变化，requirements 阶段须如实判定 `ui_design.required`，需要出稿时按 Open Design 流程走。
- 保持既有行为不变量：默认开启 `waitForSubagents` 时整树空闲语义不变；子 Agent 自身不提醒；首帧基线不补响；声音失败静默纪律不变。
- spec 目录名 `<YYYYMMDD>-<feature-name>`；本 spec 为 `20261229-session-notification-host-playback`。验收命令输出 ≤40 行且带退出码；单包测试恒跑全包；提交前 `pnpm check:all`；PR 一律 merge commit；非部署不推远端。
