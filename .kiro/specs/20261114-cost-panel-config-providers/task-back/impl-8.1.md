---
STATUS: READY_FOR_REVIEW
TASK: 8.1 详情弹层
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-8.1.log
---

## 变更摘要

交付 `InstanceDialog`（详情弹层）及其 19 例测试，接线留给 8.2。读数、阈值、状态点着色全部取自**传入投影**，且着色类名与常驻额度条取**同一份**样式表与同一批类名（从 7.1 导出复用，未另写第二套）。

| 文件 | 性质 | 行数 |
|---|---|---|
| `src/client/components/panels/instance-dialog.tsx` | **新**（弹层组件 + 三个可单独断言的纯函数） | 325 |
| `src/client/components/panels/instance-dialog.module.css` | **新**（形态对 `detail.html`，色值全走 `--dcp-*`） | 242 |
| `tests/client/components/panels/instance-dialog.spec.tsx` | **新**（19 例） | 487 |
| `src/client/components/panels/instance-strip-card.tsx` | 改（导出 `toneClassOf` / `dotClassOf`；条内改用之） | +39 / −8 |
| `src/client/components/settings/config-provider-card.tsx` | 改（导出 `kindLabelKeyOf`、`isPercentKind`；`kindLabelOf` 改为内部薄壳） | +27 / −8 |
| `src/client/i18n/index.ts` | **未改**（文案键全部已有，见「新增 i18n 键」） | 0 |

六条门禁串行跑齐（`task-back/impl-8.1.log` 首段逐条带 `RC=`）：TC=0 / TEST=0（52 文件 **1377 例**；开工基线 1358 例 → 净增 **19** 例 = 新 spec 全部业务用例）/ BUILD=0 / LINT=0 / FMT=0 / REPO=0。

## 组件 props 契约

```ts
export interface InstanceDialogProps {
  instances: readonly InstanceStateView[]              // 顺序 = 配置顺序
  providerCandidates?: readonly ProviderCandidate[]    // 损坏判定唯一依据（undefined = 未接线，不判坏；[] = 全坏）
  quotaOf?: (instanceId: string) => StripQuotaReading | undefined  // 逐实例读数投影；未命中 = 无数据态
  t: StripT                                            // (key: CostPanelKey, params?) => string
  onRefresh?: () => void | Promise<void>               // 脚左「刷新余额」（读）
  onOpenSettings?: () => void                          // 脚右「打开设置」（导航）
  onClose?: () => void                                 // 遮罩点击 / Esc
}
```

- **写通道为零**：props 面没有 `onDelete` / `onRename` / `onThreshold` / `onCredential`，段内也不渲染任何表单控件。`onRefresh` 是读、`onOpenSettings` 是导航，二者都不改实例配置。
- **不取数、不读 store、不发请求**：本模块只渲染宿主下发的投影（实例级取数归 9.1）。
- 三个导出纯函数供单独断言：`latestFetchedAt(instances, quotaOf, t)`、`thresholdTextOf(thresholds, t)`，以及组件本身。

## 与设计稿逐项对齐（`design/cost-panel-sidebar/detail.html`）

| 项 | 设计稿取值（行） | 落点 |
|---|---|---|
| 宽 | `360px`（13–14） | `.sheet{width:360px}`；D0 断言源码含 `width: 360px` |
| 一列到底 | 单列块，段依次堆叠 | `.sheet{display:flex;flex-direction:column}` + `.list`（顺序 = `instances` 顺序） |
| 圆角 / 描边 | `--radius` / `1px solid var(--line)` | `.sheet` 同值取 `--dcp-radius` / `--dcp-line` |
| 阴影 | `0 8px 24px rgba(24,24,27,.08), var(--shadow)` | `0 8px 24px color-mix(in srgb, var(--dcp-text) 8%, transparent), var(--dcp-shadow)`（见偏离 1） |
| 头 | `flex; align-items:baseline; justify-content:space-between; padding:14px 16px 12px` + 下边线（22–26） | `.head` 逐条同值（`--dcp-sp-16`） |
| 标题 | `--fs-13` / 600 / `-0.01em`（27） | `.title` |
| 头右刷新时间 | `--fs-12` / `--muted` / `--mono`（28） | `.when`（+`tabular-nums`）；取值 = 各实例 `fetchedAt` 最大值，全 0 写 `—` |
| 段 | `padding:12px 16px`、`1px solid var(--line-soft)`、末段无边线（30–31） | `.item`、`.item:last-child{border-bottom:0}`（见偏离 3） |
| 段首行 | 状态点 6×6 + 名 + 右端胶囊；`gap:7px`、`margin-bottom:5px`（33–34） | `.itemTop`；状态点复用额度条 `.dot`（6×6 在源头） |
| 实例名 | `--fs-12`/600/`-0.01em`（35） | `.name`；拆成 provider 段（`data-dialog-provider`）+ 实例名段（`data-dialog-name`），可见文本仍为 `品牌 · 名字` |
| 类型胶囊 | `margin-left:auto`、`--radius-pill`、`padding:1px 7px`、`--muted`、`1px solid var(--line)`（36–41） | `.kind` 逐条同值 |
| 读数行 | `flex-wrap` + `gap:9px`、`--mono`、`tabular-nums`、`--muted`（43–47） | `.itemRead` 逐条同值（**不写** 额度条那两条 `overflow`/`nowrap`：详情段允许换行） |
| 数值 | `<b>` 默认 `--text`，`.hot`→`--warn`，`.out`→`--danger`（48、53–54） | 直接挂额度条样式表的 `.quotaValue` / `.hot` / `.out`（`toneClassOf`），本文件不重声明 |
| 窗口分隔点 | 2×2 圆点、`#D4D4D8`、`align-self:center`（49–52） | 复用额度条 `.sep`（该文件已落 `--dcp-idle`），位置是读数行的直接子项（与设计稿 DOM 同形） |
| 阈值行 | `margin-top:4px`、`--muted`、`--mono`、`tabular-nums`（55–59） | `.limit`；文本 `阈值 5h ≥ 20% · 周 ≥ 10% · 月 ≥ 10%`，值取该实例自己的三窗口下限 |
| 原因行 | `--muted`、`line-height:1.6`（60） | `.note` |
| 脚 | `flex;gap:8px;padding:12px 16px` + 上边线 + `--bg`（62） | `.foot` 逐条同值 |
| 脚双钮 | 各 `flex:1`、高 32、`--radius-sm`，后者 `.primary`（63–76） | `.btn` / `.btn.primary`；D0 断言 `flex: 1`、`height: 32px`、`border-radius: var(--dcp-radius-sm)` |
| 字号 | 统一 12px，只有标题 13px | D0 逐类断言 `.title` 为 13、`.itemRead`/`.limit`/`.note`/`.kind`/`.when` 为 12 |

## 复用清单（有没有新造重复逻辑）

| 复用点 | 来源 | 用法 |
|---|---|---|
| 读数投影（窗口/金额/原因三选一、破折号、"非 ok 不落地数值"） | 7.1 `stripReadoutOf` | 直接调用，详情段不做第二套降级判定 |
| 数值着色档判定（`hot`/`out`/`normal`） | 7.1 `toneOfWindow`（经 `stripReadoutOf`） | 间接复用 |
| 状态点四档汇总 | 7.1 `dotOfCells`（经 `stripReadoutOf`） | 间接复用 |
| 数值/状态点**类名** | 7.1 **本次新导出** `toneClassOf` / `dotClassOf` | 两处挂同一批哈希类名，取色不可能分叉 |
| 着色与分隔点的**声明** | `instance-strip-card.module.css` 的 `.quotaValue`/`.hot`/`.out`/`.dot*`/`.sep` | 详情样式表 import 该模块取类名，不复制规则 |
| 窗口短名文案 | 7.1 `WINDOW_LABEL_KEY` 同表（`KEY.cardWindow*`） | 阈值行与读数行同一批短名 |
| 损坏判定 | 5.4 `isInstanceBroken`（候选求交，三态口径） | 直接调用，不另建来源 |
| 订阅窗口类 / 绝对余额类判定 | 5.2 `isPercentKind`（本次由私有改导出） | 直接调用 |
| 额度类型标签 | 5.2 `kindLabelKeyOf`（本次从 `kindLabelOf` 拆出的键版） | 详情与设置卡同一判据，只是各自用自己的 `t` |
| 时钟与百分比格式化 | `view.ts` `formatClock` / `formatPercent` | 直接调用 |
| 遮罩形态 | `credential-dialog.module.css` 的同名 overlay 写法（同 token、同 z-index 40） | 按同形态重写（跨目录 import 对方样式表会把无关规则带进级联，故只镜像声明） |

**新造逻辑**：仅 `latestFetchedAt`（头部单处时间的取法）与 `thresholdTextOf`（阈值行拼接），二者都是设计稿里有、既有代码里没有的**纯派生**，无重复对象。

## 新增 i18n 键

**无**。全部文案取既有键：`instanceDetailTitle` / `instanceThreshold` / `instanceBroken` / `instanceBrokenNote` / `instanceKindSubscription` / `instanceKindBalance`（经 `kindLabelKeyOf`）/ `panelBalance` / `panelUnavailable` / `cardRefresh` / `instanceDetailOpenSettings` / `instanceEmpty` / `cardWindowRolling` / `cardWindowWeekly` / `cardWindowMonthly`。设计稿 `detail.html` 的可见文本（`实例详情` / `阈值` / `订阅窗口` / `绝对余额` / `余额` / `刷新余额` / `打开设置`）逐条都能在 `zh` 里找到同字，故未新增键、也未改 `i18n/index.ts`。

## 测试用例清单（19 例，全绿）

| # | 判据 | 用例 |
|---|---|---|
| D0 | 形态对设计稿 | ① 宽 360、一列、头/段/脚内边距、末段无边线、双钮各半高 32、字号 13/12 ② 着色类不复写：读数与状态点直接取额度条样式表的哈希类名 |
| D1 | 读数与阈值取自已投影 | ③ 换一份投影（读数+阈值同时换）后逐字段跟着变，旧值不残留 ④ provider 名/实例名/类型胶囊各取各的 ⑤ 头部时间取 `fetchedAt` 最大值，全 0 写破折号 ⑥ 阈值行由该实例三窗口下限拼出（纯函数与渲染同源） |
| D2 | 两种口径不同构 | ⑦ 窗口段 3 个 `<b>` + 2 个分隔点，金额段 1 个 `<b>` + 0 个分隔点 ⑧ 金额段不出阈值行 ⑨ 无数据写原因不写 0 ⑩ 本轮在飞时三窗口位保留、读数写破折号、不着色 |
| D3 | 损坏段只出说明 | ⑪ 坏段控件数 0，读数/阈值/类型胶囊均不出现，只剩徽标 + 恢复说明 ⑫ 每个实例段（好段与坏段）控件数都是 0 ⑬ 反向自证：同一计数口径在弹层根上数到脚上两钮 ⑭ 同一候选下好段照常出读数；候选 `undefined` 不判坏、`[]` 全坏 |
| D4 | 打开期间同步刷新、节点不重建 | ⑮ 注入新读数：文本 80%→12%、着色跟着转暖，段节点与数值节点 `isSameNode` 皆真 ⑯ 新增一家时已有段仍是同一节点 |
| D5 | 关闭不改配置 | ⑰ 遮罩关闭：投影深冻结后打开再关闭，逐字段不变、零 `fetch`、`onRefresh`/`onOpenSettings` 未被触发 ⑱ Esc 同样只关闭 ⑲ 双钮各触发一次对应回调；未接线时两钮 `disabled` |

## 变异实验（7 条，全部 `AssertionError` 红、无 PARSE_ERROR，还原后 `cmp` 逐字节相同）

原始输出见 `task-back/impl-8.1.log` 末段（每条含原片段/改后片段、`Tests` 行、红掉的用例名、失败计数、`cmp` 结果）。

| # | 文件:行 | 改动 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `instance-dialog.tsx:117` | 阈值行 `${formatPercent(thresholds[row.field])}` → `${formatPercent(20)}` | D1③、D1⑥ | 2 |
| M2 | `instance-dialog.tsx:198` | 坏段说明后追加一枚 `<button>` | D3⑪、D3⑫、D3⑬ | 3 |
| M3 | `instance-dialog.tsx:235` | `{percent && …}` → `{true && …}`（金额段也出阈值行） | D2⑧ | 1 |
| M4 | `instance-dialog.tsx:150` | `key={cell.dimension}` → ``key={`${cell.dimension}-${cell.text}`}`` | D4⑮ | 1 |
| M5 | `instance-dialog.tsx:156` | `toneClassOf(cell.tone)` → `toneClassOf('normal')` | D0②、D4⑮ | 2 |
| M6 | `instance-dialog.module.css:46` | `width: 360px` → `320px` | D0① | 1 |
| M7 | `instance-dialog.tsx:275` | 遮罩关闭时先调 `onRefresh` | D5⑰ | 1 |

## 与设计稿的偏离（逐条）

1. **弹层阴影的第二段色值**：设计稿是黑调字面量，落 `color-mix(in srgb, var(--dcp-text) 8%, transparent)`。浅色同色，深色随 `--dcp-text` 转浅成柔光（与 7.1 额度条 hover 阴影同一手法）。理由：`--dcp-*` 不得写字面量色值（`tokens.spec.ts` 的字面量扫描会红）。
2. **按钮 hover 色**：次钮的字面量灰落 `--dcp-idle`（7.1 先例）；主钮 hover 的固定加深值改为 `color-mix(in srgb, var(--dcp-primary) 90%, var(--dcp-muted))`——深色下主钮是浅底，固定加深值会反向。
3. **末段无边线**：设计稿写 `.item:last-of-type{border-bottom:0}`，但同级里 `.sheet-foot` 也是 `div`，「最后一个 div」不是 `.item`，该选择器在浏览器里恒不命中（末段会多一道线）。本实现把各段收进 `.list`、用 `.item:last-child`，达成的是设计**意图**，视觉与设计稿一致。
4. **增补（设计稿未画的部分）**：`.overlay` 遮罩（宿主里必需，设计稿是画布居中）、`.sheet{max-height:100%}` + `.list{overflow-y:auto}`（实例多于一次屏高时列表内滚动、脚两钮恒可见）、`.name` 单行省略、`:focus-visible` 描边、`.empty` 内边距、`.btn:disabled` 关态。
5. **头部时间是单处**：设计稿只在头的右端画一个时间位，故取各实例 `fetchedAt` 最大值；逐实例时间在设计稿里没有占位，本票不加。
6. **损坏徽标取 `--dcp-danger`**：设计稿的浅红底 / 深红字未进 token 表，按语义就近取，与 5.4 设置卡 `.badgeBroken` 同一语义、不新造 token。

## 未做与待决

- **未接线**（8.2 才做）：`instance-strip-card.tsx` 的 `onOpenDetail` 尚未连到弹层、`hover-group.tsx` 让位、空态「前往设置」回调接线。本票按票面「不做接线」交付组件 + 测试。
- **取数不在本票**（9.1）：`quotaOf` 由宿主注入；生产接线目前不传，故详情段一律走「无数据 → 写破折号 / 原因」这条路径（不写 0、不给危险色）。
- **脚上「刷新余额」的语义待 8.2 定**：本票只把它接成注入回调（`onRefresh`），接线时应挂 `store.refreshNow`；若 8.2 认为该钮应为关闭/其他动作，只需改 8.2 的注入面，弹层不用改。
- **逐实例刷新时间**：若评审认为需求 6.1 的「最近刷新时间」要求逐段各一处，需设计补 `detail.html` 的逐段占位（当前设计稿只有头部一处），本票不擅自新增可见元素。
- **详情不显示凭据状态**：需求 6.1 的字段清单里没有凭据，设计稿 `detail.html` 也无此行；未配置凭据时读数按无数据态（破折号）呈现，与设置卡 / 额度条同一口径。
- **遮罩 z-index 与凭据弹层同值（40）**：两者不会同时打开；8.2 绑定入口时若出现叠放需要，再按层级表调整。
