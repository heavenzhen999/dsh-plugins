# 调研与设计决策

## 概要

- **功能**：`20261117-session-notification-tree-idle-completion`
- **调研范围**：扩展（既有声音提醒插件的完成音判定改造，无新依赖、无外部服务集成）
- **关键发现**：
  - 宿主 GUI 的绿色「任务已完成」点由 `completionUnread` 产生，而它只为「不被主视图 retain 的会话」置位，这些恰恰是子代理会话；v0.7.1 又在成帧处丢弃子代理行，两者因此完全不相交。
  - 宿主 `sessionStatus` 的每行只有 `running` / `pendingInteraction` / `completionUnread`，不带父子关系；父子只在 `sessions.list.byId[id]` 的 `parentId` 与 `origin` 上，树必须由消费方自己拼。
  - v0.2.0（`51c5bca`）已经实现过「整树 busy→idle + settle」的完成音并带单测，`4c36cfc` 对齐宿主状态面时连同 `SETTLE_MS` / `TREE_SETTLE_MS` 一起删除，本次是恢复而非新造。

## 调研日志

### 宿主状态行的实际字段

- **背景**：需求要判「整棵树是否还在跑」，先确认宿主给什么。
- **参考来源**：`packages/client/ui-session/src/client/index.ts`（`publishStatus`、`observeRunning`）。
- **发现**：`sessionStatus` 是 `Map<sessionId, { running?: boolean, pendingInteraction?, completionUnread: boolean }>`，行集合 = `list.byId` 的键 ∪ `running` 的键 ∪ `pendingInteraction` 的键 ∪ `completionUnread`。`running` 可能是 `undefined`（尚未建立基线）。
- **影响**：成帧把 `running === true` 之外一律按空闲处理（既有口径），树聚合不能假设「行必有 running」。

### 绿点语义与视图相关性

- **背景**：用户报告「出现绿点后没有声音」，需要确认绿点是什么。
- **参考来源**：`packages/client/ui-session/src/client/index.ts:508-513`（`observeRunning` 只对 `!isMain` 置 `completionUnread`）、`packages/client/ui-workspace/src/client/rows/Rows.tsx:384-431`（`completionUnread` → `state: 'done'`）、`packages/client/ui-primitives/src/StateDot.module.css:17`（`done` 取 success 色）。
- **发现**：绿点等价于「该会话完成且未被主视图 retain」，主视图里正在看的会话完成后是灰色 idle 点。因此「绿点出现」与「主会话逐行完成音」在实现上永不同步。
- **影响**：需求 2 要求发声与视图无关；实现上帧必须来自全量状态快照而不是可见行，且不得引入任何 `retainedBy` 类判据。

### 父子关系的唯一来源

- **背景**：树判定需要父子边，而状态行不带。
- **参考来源**：`packages/api/session-controller/src/client/sessions/service.ts:27-56`（`SessionSummary` 的 `parentId?: SessionId` 与 `origin?: 'subagent'`）。
- **发现**：列表行带 `parentId`，子代理会话的行同时带 `origin: 'subagent'`。子代理会话会作为独立条目出现在列表里（侧栏以「N 个子智能体」聚合展示，但行本身存在）。
- **影响**：父映射从列表快照读；根 = 无 `parentId` 且 `origin !== 'subagent'` 的行。

### 既有树空闲实现（v0.2.0）

- **背景**：确认「整树空闲」不是新概念，避免重复发明。
- **参考来源**：`git show 51c5bca`、`git show 4c36cfc^:packages/dsh-session-notification/src/client/behaviors/engine.ts`。
- **发现**：v0.2.0 以「根会话整棵子树 busy→idle」驱动完成音，无后代根走 `SETTLE_MS = 250`，有后代根走 `TREE_SETTLE_MS = 1200`；同批还有 failed 通道与宿主 kind 校准，后两者在 v0.6/v0.7 已下线。
- **影响**：settle 取值沿用 250 / 1200，不另设新参数；本次只恢复完成音这一条链，不带回 failed 与校准。

### 会被改写的既有断言

- **背景**：确定测试改动面。
- **参考来源**：`tests/client/behaviors/status-frame.spec.ts`（断言子代理行与 `unknown` 行「存在于帧中」→ v0.7.1 改为「不入帧」）、`tests/client/behaviors/engine.spec.ts`（逐行 completed 边）、`tests/client/e2e-playback.spec.ts`（断言子代理活动零播放）。
- **发现**：三处断言都与新语义冲突，必须同批改写，不是「补用例」而是「换判据」。
- **影响**：测试改动与实现改动必须同一个提交，否则中间态门禁必红。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| A 逐行 running 边（现状 v0.7.1） | 每个会话 `true→false` 各自发声 | 实现最简单 | 绿点与声音不相交；子代理完成永不发声；主会话先停就先响 | 本 feature 要修的对象 |
| B 按根聚合的整树空闲边 | 沿 `parentId` 找根，子树全空闲并 settle 后响一次 | 与视图无关；一个任务一声；恢复 v0.2.0 语义 | 需要父子映射与计时器；长尾子代理会拖后提示 | 选定 |
| C 读宿主 `completionUnread` 边 | 直接按绿点事实发声 | 不需要树，改动最小 | 语义随视图切换而变（切换标签页会改变响不响），不可测试为稳定行为 | 否决 |

## 设计决策

### 决策：完成音改用按根聚合的整树空闲边

- **背景**：需求 1.1–1.6 要求「整树停稳才响一次」，而现状是逐行差分。
- **考虑过的备选**：
  1. 保留逐行差分，只把子代理行放进来（等于每个子代理完成都响）。
  2. 读宿主 `completionUnread` 边（选项 C）。
- **选定的做法**：沿 `parentId` 上溯到根，根子树任一行 `running` 即整树忙；由忙转闲后启动 settle，到期仍空闲才派发一次完成音。
- **理由**：这是唯一既与视图无关、又保证「一个任务一声」的判据；1 会在多子代理任务里连响，2 的语义随侧栏可见性漂移。
- **取舍**：主会话停了而子代理还在跑时不提前响（需求 1.2 明确接受）；实现引入计时器，引擎不再是纯帧差分。
- **后续事项**：settle 期间的抖动取消逻辑必须与「会话消失按已停止」共存，见下一条决策。

### 决策：父子映射跨帧累积，运行状态只按当前帧

- **背景**：需求 4.3 要求「子代理在后续上报中消失按已停止」，但树结构不能跟着消失，否则根会漂移。
- **考虑过的备选**：
  1. 每帧重建整棵树（结构 + 状态一起重置）。
  2. 父子映射累积，状态每帧覆盖。
- **选定的做法**：`parentOf` 只增不删（键为会话 id，值为父 id 或空），`running` 每帧按出现与否覆盖（缺席即 `false`）。
- **理由**：树结构是稀疏信息（父会话行可能先于子代理行离开快照），状态是稠密事实（每帧都在报）。
- **取舍**：长期运行后 `parentOf` 会累积历史会话条目，由容量上限兜底。
- **后续事项**：容量上限与淘汰策略要与稳定的根状态一致。

### 决策：计时通过依赖注入，引擎不直接摸宿主计时器

- **背景**：引擎现有不变量是「不计时」，新增 settle 后必须仍可在测试里确定性验证。
- **考虑过的备选**：
  1. 引擎内部直接用 `setTimeout` / `clearTimeout`。
  2. 注入 `schedule(ms, fn): () => void`。
- **选定的做法**：`EngineDeps` 增加 `schedule`，返回取消函数；`stop()` 逐个取消挂起计时。
- **理由**：测试可用假计时器推进，不必 sleep；与既有「订阅与播放都注入」的装配风格一致。
- **取舍**：装配层要多写一行 `schedule: (ms, fn) => {...}`。
- **后续事项**：卸载后不得再发声，由 `stopped` 标志与取消回调双保险。

### 决策：帧范围回到全部会话，状态表容量上调

- **背景**：v0.7.1 把 `MAX_SESSIONS` 定在 512 是因为帧只装主会话；现在帧装全部会话（含历史），条数会到数百。
- **考虑过的备选**：
  1. 维持 512。
  2. 上调到 2048。
  3. 成帧处过滤「非活跃且无父」的行。
- **选定的做法**：上调到 2048。
- **理由**：3 需要树知识，把判定逻辑漏进成帧面；1 在历史会话多的 workspace 里会淘汰仍在用的根，导致漏响。
- **取舍**：单帧行数增加，差分成本线性上升，但仍是毫秒级。
- **后续事项**：若实测帧行数超过量级阈值，再考虑在装配层收窄列表快照来源。

## 风险与缓解

- **宿主行集合与列表快照不同步**（列表先更新、状态后更新，反之亦然）——装配层同时订阅两个快照，任一变化都重算整帧；帧始终由两个快照的当前值合成，不缓存中间态。
- **子代理行短时缺席造成提前响**——`parentOf` 累积 + settle 窗口共同吸收；实测抖动超过 1.2 s 时按「已停止」处理（需求 4.3 的显式取舍）。
- **历史会话过多导致状态表淘汰仍在用的根**——容量上调到 2048，并在 limits 文档登记淘汰语义。
- **计时器泄漏导致卸载后发声**——`stop()` 取消全部挂起计时，`stopped` 标志拦截迟到回调；单测覆盖。
- **既有测试断言与新语义冲突**——测试与实现同批提交，三处断言按新判据改写而非追加。

## 参考资料

- `packages/client/ui-session/src/client/index.ts` — 宿主 `sessionStatus` 的发布与 `completionUnread` 语义。
- `packages/api/session-controller/src/client/sessions/service.ts` — `SessionSummary.parentId` / `origin`。
- `packages/client/ui-workspace/src/client/rows/Rows.tsx` — 绿点的呈现判据。
- `git show 51c5bca` — v0.2.0 的整树空闲实现与 `SETTLE_MS` / `TREE_SETTLE_MS` 取值。
- `git show 4c36cfc` — 判定对齐宿主状态面时删除树级等待与 failed 通道。
- `.kiro/specs/20261116-session-notification-frame-scope/requirements.md` — 被本次取代的范围口径。
