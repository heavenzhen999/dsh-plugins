---
VERDICT: APPROVED
TASK: 5.3
---

## 核查摘要

- 边界：改动 = 6 个 client 文件 + 6 个 tests/client 文件 + 1 个 tests/tools 设施 + 2 个新文件；`src/index.ts`、`src/routes/**`、`tasks.md` 零改动。
- 纯函数 `channelLabel(id, peers)` = `CHANNEL_LABELS[id] ?? id`（`ChannelId = string`、表是 `Partial<Record<…>>`，`?? id` 真可达），**不触 `PROVIDER_LABELS`**；`channelLabel` 只被 3 个展示组件 import，无任何判定面引用。
- 消歧触发条件 = `peers.some(p => p !== id && nameOf(p) === name)`：仅「**不同**通道撞同一显示名」时加 ` · <通道标识>`，同通道多实例不加（用例 4 钉住）。非无条件加后缀。
- 三面全部改到位：设置卡（`ProviderNameSegment` + 未命名回退，`peers` = `state.instances` 整份列表）、Sidebar 条（`instanceDisplayName`，`peers` = 本卡实例集）、详情弹层（`NameParts`，`peers` = 弹层实例集）。三处 peers 各自等于「同一列表」，口径成立。
- 全包：`51 failed | 1828 passed (1879)`（RC=1），8 个红文件全在 `tests/routes/*`（44）+ `tests/behaviors/apply|credential-chain`（7），本次 diff **未触碰**这些源文件与用例 → 新增 0 有结构性依据；无 client 用例转红。
- typecheck：`error TS` 15 条，分布 `src/index.ts` 1、`src/routes/route.ts` 4、`tests/routes/*` 10 —— 全在 host 路由面，改动文件内 0 条。
- RED 证据在盘：新用例 `5 failed | 4 passed (9)`，撞名两侧收到 `["OpenRouter","OpenRouter"]`，与「后缀缺失」对得上；4 例纯函数/无撞名例照绿。
- 事实修正：RED 里 5 红中有 2 条（实例卡两例）是被 `PROVIDER_WINDOWS[通道].includes` 的旧崩溃带红的，不是标签逻辑本身；已在 `instance.kind` 收敛后转绿，不影响判定。
- 无 `any` / TODO / FIXME / TBD / 桩；无新增文案键（后缀形态是 design 规定的 ` · <id>` 字面量，非字典文案）。

## 发现明细

### 三面覆盖（逐面）

1. **实例卡（`config-provider-card.tsx`）**：`ProviderNameSegment` 取 `channelLabel(providerId, peers)`，未命名回退 `displayName = channelLabel(...)`；`peers` 为必填 prop，唯一调用位（`cost-panel-settings-card.tsx:145/458`）传整份 `state.instances` 的通道集合，而列表位正是 `state.instances.map(...)` 全量铺开 —— 判据面与渲染面同集，口径正确。
2. **Sidebar 条（`instance-strip-card.tsx`）**：`instanceDisplayName(instance, peers)` 的未命名回退由 `PROVIDER_LABELS` 换成 `channelLabel`，`peers` = `instances.map(...)`（该条自身承载的列表）。具名实例仍显示 `label`，符合「标题 = 实例名、通道位独立」的既有形态。
3. **详情弹层（`instance-dialog.tsx`）**：`NameParts` 的 `data-dialog-provider` 段改走 `channelLabel(instance.sourceProviderId, props.peers)`，`peers` 由弹层 `instances` 算一次逐段下发；未命名时只出通道名一段（不重复拼名）。
4. 三面之外仍有一处以方案品牌名当「实例显示名」：`src/client/components/settings/route-panel.tsx:141` `PROVIDER_LABELS[option.sourceProviderId] ?? option.sourceProviderId`。该位是**额度路由屏的实例选择项/行名**，不是实例卡、也不在本任务边界与 design 改动面内（design「Modified Files」未列本文件），属既有残留，记为 FYI，不构成本任务驳回。

### 消歧触发（逐面）

- 纯函数：`collides` 以「另一条**通道**（`peer !== id`）」为条件，不是「另一条实例」；同通道两条实例标题逐字一致（`channelLabel('opencode-go', ['opencode-go','opencode-go']) === 'OpenCode Go'`），与「不得无条件加后缀」一致。
- 实例卡 / Sidebar / 弹层：三面都只经 `channelLabel` 取后缀，无一处自行拼 id、也无一处把后缀回写成实例名或写进任何投影字段；后缀不进入 store、协议与判定。
- 后缀用**通道标识**（` · ${id}`）而非序号，符合 design 示例 `OpenCode Go · opencode-go`。

### 判别力与残留

- 新增 9 例：撞名用 `openrouter` 与自建通道 `OpenRouter`（两条通道落到同一显示名 `OpenRouter`）构造，非同名通道的平凡情形；同方案两条通道用 `opencode-go` / `opencode-go-2`（kind 同为 `opencode-go`）。断言全落在真实渲染文本（`[data-instance-provider]` / `[data-strip-name]` / `[data-dialog-provider]`），不写成「调用了某函数」。
- 5.4 的**机制**判别：新用例「实例卡：同一方案的两条通道标题不同」在改用 `PROVIDER_LABELS` 的实现下同样能过（`opencode-go-2` 不在品牌表，回落字符串恰好相同）；真正钉住「不取方案品牌名」的是纯函数例（`channelLabel('deepseek') === 'deepseek'` 且 `!== PROVIDER_LABELS.deepseek`）与 `settings.spec` R5（通道 `deepseek` 断言 `deepseek`，品牌实现会渲染 `DeepSeek`）。覆盖合并成立，不构成缺口。
- `tests/tools/residual-scan.ts` 是扫描设施（被 `residual-scan.spec.ts` import），改动仅 `THRESHOLD_COLUMN_GATE` 的键由 `instance.sourceProviderId` 换成 `instance.kind`；spec 仍以 `test(source) === true` 对实例卡源码做**正向存在断言**，正则未放宽、也不会空扫通过。
- 夹具改动（`activeChannels` 替换 `activePanels`、`add-instance-chain` 第一下拉改按通道名选、弹层 `thresholdTextOf(..., kind, ...)`）均随真源口径同步，未削弱原断言。

### 边界与越界

- 未改 host 端（`src/index.ts`、`src/routes/**`）、未改下游额度路由（`route-panel.tsx` 未动）、未改 `tasks.md`、无新依赖。
- `behaviors/instance-kind.ts` 的 `kindProviderOf` 由「`PANEL_PROVIDERS` 命中取 `kind`，否则回落 `sourceProviderId`」改为直取 `instance.kind`：旧分支在 `sourceProviderId: ChannelId` 下已无法成立（回落会把通道当方案键），属类型放宽的必要收敛；设计要求的「损坏态不改」已遵守（`isInstanceBroken` 只改注释）。
- `config-provider-card.tsx` 阈值列键由 `sourceProviderId` 改 `instance.kind`（`PROVIDER_WINDOWS[kind]`）：修的是自建通道下 `PROVIDER_WINDOWS[通道]` 为 `undefined` 的**渲染期崩溃**（RED 日志 `config-provider-card.tsx:463` 可见），且窗口集本就属方案域，改动在卡内、不引入跨边界协作。

### 其余

- 未命名实例的撞名卡在设置卡里会渲染成「前缀段 + 自定义名段」两段同串（`OpenRouter · openrouter · OpenRouter · openrouter`），属既有形态（旧实现同为 `OpenRouter · OpenRouter`）叠加后缀，可读性略差但不违需求 5.2，记 Suggestion。
- `residual-scan.spec.ts` 用例标题仍写「按实例自身的通道窗口裁剪」，实现已改按读数方案分词，措辞陈旧（Suggestion）。
- 证据新鲜度：`impl-5.3.log`（14:28:39）晚于所有改动文件 mtime（≤14:28:38），证据对应当前代码状态。
