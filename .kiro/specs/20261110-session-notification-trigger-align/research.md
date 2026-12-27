# 调研与设计决策

## 概要

- **功能**：`20261110-session-notification-trigger-align`
- **调研范围**：扩展（既有插件改造，集成点集中在宿主浏览器侧的数据面），轻量发现 + 主上下文代码核验
- **本轮时点**：HEAD `5613020`（v0.6.0 `session-notification-voice-only` 已落地的状态）
- **咨询的规则**：`design-principles.md`、`design-synthesis.md`、`design-discovery-light.md`、`design-review-gate.md`
- **关键发现**：
  - 宿主给浏览器侧的 `SessionStatus` 只有 `running` / `pendingInteraction` / `completionUnread` 三项，**没有任何字段能区分「这一轮成功还是失败」**（`packages/client/ui-session/src/client/index.ts:59-66`）。因此 failed 音只能靠宿主 `session/event` 的 `turn/end.reason.kind` 经 `/kind` 端点转给浏览器。
  - 浏览器侧 `nodeKinds` 运行时恒空（`engine.ts` 自述），`classifyEdge` 的 failed 词汇表实际收不到值，本地候选恒为 `completed`；即「失败判定」100% 依赖那条 host 事件桥。
  - v0.6.0 已把每事件配置行收窄为 `{ enabled }`，`SoundChoice` / `eventDefaultSound` / `soundChoices` / 合成音兜底全部退场，`EngineDeps.play` 的签名是 `(kind, { volume })`，`dispatch` 只判 origin + `enabled` + 音量（`engine.ts:455-465`）。本 spec 的事件面收窄必须建在这个形态上。
  - GUI 会话行左侧的状态点（转圈 / 琥珀 / 绿 / 灰）由 `sessionStatuses()` 从同一份 `SessionStatus` 推出，其中绿色 `done` 对应 `completionUnread`（「跑完且不在主视图」），**不表示成功**。
  - 版本号 `0.6.0` 已被 `session-notification-voice-only` 占用并进入 `origin/release-20261030`；`version.spec.ts:27` 与 `package-assets.spec.ts:24-25` 已硬断言 `0.6.0`。本 spec 的目标版本因此顺延为 `0.7.0`。

## 调研日志

### 宿主浏览器侧数据面（重验）

- **背景**：确认「只用宿主状态就能判定停下」在 rebase 之后仍然成立。
- **参考来源**：`packages/client/ui-session/src/client/index.ts`（`SessionStatus`）、`packages/api/session-controller/lib/types/client/sessions/service.d.ts`（22-25 行 `origin?: 'subagent'`）。
- **发现**：
  - `SessionStatus.running` 由宿主列表行 `SessionSummary.running` 派生；`completionUnread` 在「running 变 false 且非主视图」时置位，被选中时清除。
  - `pendingInteraction` 每会话至多一条（最高优先级的领域请求），字段为 `{ sessionId, kind, key }`，`kind ∈ {approval, question, plan-review}`。
  - `SessionSummary` 无错误字段，也无可用的节点 kind。
- **影响**：`running` true→false 是唯一可靠的「停下」信号；`completionUnread` 是「停下且未读」的持续态，用作触发会在主视图下永不触发，且需额外的擦除去重。

### v0.6.0 音色面收窄对本 spec 的影响

- **背景**：本 spec 首版设计写于 v0.6.0 落地之前，把 `sound` / `SoundChoice` 当作现状契约。
- **参考来源**：`src/shared/sound.ts`、`src/shared/config.ts`、`src/client/behaviors/engine.ts:142/455-465`、`src/client/components/settings/notifications-section.tsx:70-78`。
- **发现**：
  - `shared/sound.ts` 只剩 `eventKinds` / `EventKind`；`EventRow` 只有 `enabled`；`CONFIG_DEFAULTS` 仍是四行（含 `failed`）。
  - `play` 签名是 `(kind, { volume })`；`dispatch` 注释明写「音色字段不参与派发」；`sounds.ts` 的静默纪律是「失败跳过本次，不降级、不抛」。
  - 设置卡每行控件是「开关 + 试听 + 上传」，没有音效下拉；旧 `sound: none` 由一次性的 `startLegacyMuteMigration` 迁成 `enabled: false`。
- **影响**：本 spec 只删「事件种类」与「判据」，不碰音色面与播放链；任何「音效静音」「音效下拉」的表述都是旧时点残留。

### 存量实现的判据规模（重勘）

- **背景**：确认可删除面与改动量。
- **参考来源**：`packages/dsh-session-notification/src/` 与 `tests/` 实测 `wc -l`（HEAD `5613020`）。
- **发现**：`host-events.ts` 205 行、`routes/kind.ts` 82 行、`engine.ts` 702 行、`client/index.ts` 469 行；测试 `engine.spec.ts` 741 行、`host-events.spec.ts` 176 行、`kind.spec.ts` 103 行、`client-inject.spec.ts` 682 行、`alpha2-compat.spec.ts` 346 行。
- **影响**：会话级 settle / 树级 settle / kind 校准三套判据合计约 400 行判定代码与千行级测试可以退场；`client/index.ts` 比首版调研多出的 108 行来自 v0.6.0 的静音迁移与语音接线，删改时不能按旧行号定位。

### 配置 schema 的向后兼容

- **背景**：删除 `failed` 字段后，存量 `settings.yaml` 里的 `failed:` 行会不会让插件加载失败。
- **参考来源**：本仓 `@deepseek-ai/schemastery` 实测（`z.object` 喂入多余键）。
- **发现**：不抛错、原样透传未知键；输出对象会带着多出来的 `failed` 字段，但类型面不再声明它。
- **影响**：无需迁移脚本；只需在文档里说明「该行会被忽略、不会自动清理」。

### 语音资产与端点

- **背景**：事件降为三类后，语音资产与路由白名单要同步。
- **参考来源**：`src/routes/voice.ts`（`VALID_KINDS` 当前四项）、`assets/voice/{zh,en}/`（每语言 4 个）。
- **发现**：白名单是独立常量，不与 `EventKind` 联动；资产按 `<lang>/<kind>.mp3` 平铺；`routes/index.ts` 仍同时导出 voice 与 kind 两条路由。
- **影响**：删 `failed.mp3` 后每语言 3 个；白名单收窄为三类；路由契约其余部分（405 / 404 / 缓存头）不变。

### 版本与发布面

- **背景**：首版 brief / design 按 `0.5.2 → 0.6.0` 写。
- **参考来源**：`origin/release-20261030` 的 `package.json`、`tests/version.spec.ts`、`tests/package-assets.spec.ts`、README 与 limits 抬头。
- **发现**：发版分支已是 `0.6.0`；lockstep 实际点位为八处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`tests/package-assets.spec.ts` 两行、`README.md` 抬头、`README.md` 的 yaml 示例注释、`docs/limits/session-notification.md` 抬头）。
- **影响**：本 spec 目标版本定为 `0.7.0`，升级沿革新增 `v0.6.0 → v0.7.0` 一条，不覆盖 v0.6.0 的音色收窄说明。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|--------|-------------|-----------|---------------------|------|
| A 单输入面行差分 | 只读 `sessionStatus`，相邻两帧差分出「停下」与「新挂起」 | 与 GUI 同源同帧；无定时器；判定代码最小 | 失去失败/成功的区分；主会话在子代理仍跑时可能提前响 | 选定 |
| B 保留 `/kind` 校准 | 行边决定「何时响」，`/kind` 决定「响哪种」 | 保留 failed 音；判定时机与 GUI 一致 | 仍要养 host 事件桥 + 端点 + 缓存；两套判据并存 | 否决 |
| C 跟 `completionUnread` | 只在绿点亮起时响 | 与视觉完全同步；不打扰正在看的会话 | 主视图会话永不提醒；失败同样静默；需擦除去重 | 否决 |

## 设计综合

- **泛化**：三类事件都是「同一帧字段的变化」这一底层能力的不同实例，因此只设计一套「行差分 + 去重」，让三类共用；不按事件各写一套判据。
- **自建与采纳**：状态计算采纳宿主（`sessionStatus`），插件只做边检测这一层映射；无外部库可采纳。树忙闲聚合随判据退场，不自建替代物。
- **简化**：删掉树级索引、双 settle 定时器、校准 fetch、turn 指纹表、失败抑制标记、活跃 pending 集合；两个首帧标志合并为一个；适配层抽成纯函数文件，组合根只接线。

## 设计决策

### 决策一：触发判据收敛为单一输入面

- **背景**：需求 1、2 要求「停下就响、挂起就响」，且需求 6.1 要求宿主缺失能力时静默降级。
- **考虑过的备选**：方案 A / B / C（见上表）。
- **选定的做法**：client 侧只订阅 `uiSession.sessionStatus`；`origin` 从 `sessions.list.byId` 补齐（不单独订阅列表）；差分出两类边后直接发声。
- **理由**：宿主已经把这些状态算好了，插件再算一遍只会与宿主漂移；三套判据的历史 bug（双响、树级漏判）都源自「自己算」。
- **取舍**：放弃 failed 音；换来约 400 行判定代码与整条 host 事件桥退场。
- **后续事项**：若宿主将来在 `SessionStatus` 补「结束原因」，可低代价恢复 failed 音（登记为后续候选）。

### 决策二：完成音用 `running` 边而非 `completionUnread`

- **背景**：需求 1.1 要求「停下即响」，1.3 要求失败同声。
- **考虑过的备选**：`running` true→false；`completionUnread` 上升沿。
- **选定的做法**：`running` true→false。
- **理由**：`completionUnread` 是「未读」状态，主视图会话停下不置位，会导致「我正在看就永远不响」；且它是持续态，需要额外的擦除跟踪才能避免重复。
- **取舍**：主视图里跑完也会响（比 GUI 绿点多响一次）。这是明确接受的行为。

### 决策三：旧世代宿主不做兼容

- **背景**：现状按宿主世代归一两种 pending 面。
- **考虑过的备选**：保留双面归一；只认 `sessionStatus`。
- **选定的做法**：只认 `sessionStatus`；该面缺失时 `apply` 在完成既有注册后直接返回，引擎不启动。
- **理由**：旧面没有 `running`，无法支撑「停下即响」；双面归一本身就是 alpha.2 事故的残留复杂度。
- **取舍**：≤ `0.1.6-alpha.1` 的宿主上整包静默（登记为已知限制）。

### 决策四：事件种类从 4 降到 3，版本顺延到 0.7.0

- **背景**：没有失败判据，失败那一行就是个永不生效的开关；同时 v0.6.0 已占用 `0.6.0` 并发了音色收窄。
- **选定的做法**：`EventKind` 收为三类，删设置卡行、i18n 键、默认值、schema 字段、`failed.mp3`；版本 `0.6.0 → 0.7.0`，升级沿革新增一条。
- **理由**：留着无效配置行比删掉更糟；版本号提升到次版本以标示行为变化，且不与已发布的音色收窄抢同一版本号。
- **取舍**：存量 `settings.yaml` 留下一个被忽略的 `failed` 行（不清理、不报错）。
- **后续事项**：README 需要一条 v0.6.0 → v0.7.0 的升级说明，并保留 v0.5.2 → v0.6.0 那条。

### 决策五：删树级 settle 后的发声时机

- **背景**：旧实现用 1200ms 树级 settle 等子代理全部结束再给根会话发 completed。
- **选定的做法**：按根会话自身的 `running` 边即时发声，不等子树。
- **理由**：需求 1.1 的判据就是「主会话由运行转为空闲」，与 GUI 状态点同源；树级等待会让声音滞后于用户看到的界面。
- **取舍**：主会话在子代理仍在跑时自身 `running` 变 false 就会响。写入 README 的发声判定段，避免被当成 bug。
- **后续事项**：若使用者要求「整棵树都停下才响」，需重新引入树级聚合，属另一个 spec。

## 风险与缓解

- **风险**：`sessionStatus` 在宿主侧改名或不再下发 → 整包静默。缓解：`docs/limits` 登记该依赖面与失效表现；client 结构读取不抛错。
- **风险**：`origin` 依赖 `sessions.list.byId`，若某会话刚创建、列表行尚未到达 → 判成未知来源而静默。缓解：这是 fail-closed 取向，且下一帧通常已就绪。
- **风险**：`running` 抖动（宿主重复推送不同值）导致多次发声。缓解：差分只在值变化时触发；宿主 `running` 来自会话列表行，本身是幂等扫描结果。
- **风险**：使用者误以为「失败没声音」或「子代理还在跑就响了」是 bug。缓解：README 与 limits 各写一处明确说明。

## 参考资料

- `packages/client/ui-session/src/client/index.ts` — `SessionStatus` 定义与 `completionUnread` 判定。
- `packages/client/ui-workspace/src/client/rows/Rows.tsx` — 会话行状态点映射。
- `packages/api/session-controller/lib/types/client/sessions/service.d.ts` — `SessionSummary` 字段实测。
- `packages/dsh-session-notification/docs/limits/session-notification.md` — 既有依赖面登记。
