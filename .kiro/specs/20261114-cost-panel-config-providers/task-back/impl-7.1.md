---
STATUS: READY_FOR_REVIEW
TASK: 7.1 单行额度条
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-7.1.log
---

## 变更摘要

新增 3 个文件（`src/**` 只加这两个新文件，未碰任何既有文件；`tasks.md` 未改、未提交）：

| 文件 | 性质 | 行数 |
|---|---|---|
| `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx` | 新 | 424 |
| `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css` | 新 | 199 |
| `packages/dsh-cost-panel/tests/client/components/panels/instance-strip-card.spec.tsx` | 新 | 29 例 |

六条门禁全绿（一次串行跑齐）：TC=0 / TEST=0（49 文件 **1329 例**，新 spec 占 29）/ BUILD=0 / LINT=0 / FMT=0 / REPO=0。

## 组件 props 契约

```ts
interface InstanceStripCardProps {
  instances: readonly InstanceStateView[]          // /state 的 instances，原生顺序；空数组 = 空态
  quotaOf?: (instanceId: string) => StripQuotaReading | undefined   // 按实例取读数；未命中/未接线 = 无数据态
  t: (key: string) => string                        // ctx.locale.bind(NS) 座位
  onOpenDetail?: (instanceId: string) => void       // 缺席 = 静态态（无 onClick + .quotaStatic）
  onOpenSettings?: () => void                       // 空态进设置；缺席 = 空态静态化
  carouselMs?: number                               // 缺省 CAROUSEL_MS(5000)；0 = 不自动轮播
}

interface StripQuotaReading {
  status: 'ok' | 'loading' | 'no-credentials' | 'unsupported' | 'disabled' | 'unauthorized' | 'error'
  reason?: string                                   // 上游已派生的原因文案；缺席回破折号
  fetchedAt: number                                 // 0 = 从未成功
  windows?: readonly { dimension: WindowDimension; remainingPercent?: number }[]  // 订阅窗口通道
  amountText?: string                               // 绝对余额通道（上游拼好 ¥/ $）
}
```

闭集断言：`CallbackKeyOf<InstanceStripCardProps>` 的白名单 = `t | quotaOf | onOpenDetail | onOpenSettings`，新增任何写回调（如 `onRename?`）在 `pnpm typecheck` 阶段报错。取数不走本模块（9.1 才做 per-instance fetching），本票只定义读数投影形状并渲染。另导出三个纯函数 `toneOfWindow` / `dotOfCells` / `stripReadoutOf` 供单测与后续复用。

## 与设计稿逐项对齐

| 项 | 设计稿取值（真源） | 本次落点 |
|---|---|---|
| 宽 | `--card-w` 250px（`tokens.css:51`） | `.quota { width: var(--dcp-card-w) }`；token 载体同值 250px（R3 断言 token 值） |
| 高 | `--card-h` 48px（`tokens.css:52`） | `.quota { height: var(--dcp-card-h) }`；未写行内高度（H2 断 `style` 为 null） |
| 圆角 | `--radius` 10px | `.quota { border-radius: var(--dcp-radius) }` |
| 字号 | `--fs-12` 12px（全条统一） | `.quota { font-size: var(--dcp-fs-12) }`，首行/次行/时间位均继承 |
| 两行网格 | `grid-template-columns:1fr auto` / `rows:auto auto` / `column-gap:8` / `row-gap:2` / `padding:0 9px 0 10px` / `align-content:center`（`app.css:3-22`） | `.quota` 六条声明逐字对齐（列/行/`var(--dcp-sp-8)`/`var(--dcp-sp-2)`/`0 9px 0 10px`/`center`） |
| 次行跨列 | `.quota-read{grid-column:1/-1}`（`app.css:48`） | `.quotaRead { grid-column: 1 / -1 }`（M10 变异转红） |
| 首行状态点 | `.dot` 6×6 / `--radius-pill`（`app.css:36`） | `.dot { width:6px; height:6px; border-radius:var(--dcp-radius-pill) }` |
| 四档状态点 | `.dot` / `.dot.warn` / `.dot.danger` / `.dot.idle`（`app.css:36-39`） | `.dot` / `.dot.dotWarn` / `.dot.dotDanger` / `.dot.dotIdle`，组件按 `data-dot-state` 档位挂类 |
| 实例名 | `.quota-name` 600 重 / `letter-spacing:-0.01em` / `.label` 单行省略（`app.css:28-34`） | `.quotaName` + `.label`（`overflow:hidden / text-overflow:ellipsis / white-space:nowrap`，R2 断三条） |
| 刷新时间 | `.quota-when` `--mono` + `tabular-nums` + `--muted`（`app.css:41-45`） | `.quotaWhen` 三条声明逐字对齐 |
| 次行读数 | `.quota-read` flex / `gap:9px` / `--mono` / `tabular-nums` / `--muted`（`app.css:47-53`） | `.quotaRead` 逐条对齐 |
| 数值默认色 | `.quota-read b{font-weight:400;color:var(--text)}` | `.quotaValue` 两条 |
| 窗口分隔 | `.sep` 2×2 圆点（`app.css:55-58`） | `.sep` 2×2 + `var(--dcp-radius-pill)` + `var(--dcp-idle)` |
| 低阈值着色 | `b.hot{color:var(--warn)}`（`app.css:59`） | `.quotaValue.hot { color: var(--dcp-warn) }` |
| 耗尽着色 | `b.out{color:var(--danger)}`（`app.css:60`） | `.quotaValue.out { color: var(--dcp-danger) }` |
| 左缘竖条 | `.ring` `left:0;top:12px;bottom:12px;width:2px` + pill + `--text`/0.9（`app.css:63-67`） | `.ring` 六条逐字对齐；仅 `count > 1` 渲染（C1/C4） |
| 点列 | `.pager` `right:9px;bottom:8px`，点 3×3 `--D4D4D8`，当前点 `--text`（`app.css:71-76`） | `.pager` / `.pagerDot` / `.pagerOn` 逐条对齐；仅 `count > 1` 渲染 |
| 静态态 | `.quota.is-static{cursor:default}` + 去 hover 提亮（`app.css:25-26`） | `.quotaStatic` + `.quotaStatic:hover` 复位 border/shadow，组件缺席回调时挂类 |
| 空态 | `.quota.is-empty` 虚线/透明底/无阴影/整条可点 + `.link` 强调色（`states.html:22-28`） | `.quotaEmpty` / `.emptyLink`；文本 = `KEY.instanceEmpty` + `KEY.instanceToSettings` |

**与设计稿的差异（如实三条；「无偏离」的旧表述已按评审 S-2 就地改正）**

1. **浅色逐项对齐**：设计稿的字面量色值全部落到 `--dcp-*` token，浅色取值逐项同值（`#D4D4D8` → `--dcp-idle`＝`#d4d4d8`；四档点 `#18181b` / `#b45309` / `#dc2626` / `#d4d4d8` 与 token 同值），未新增 token，`tokens.spec.ts` 字面量扫描零命中。
2. **深色按 `design.md`「与深色主题的关系」授权做 token 语义映射，两处与设计稿字面量不同**：hover 描边 `#D4D4D8` 落 `--dcp-idle`（深色态变深灰）、hover 阴影 `rgba(24,24,27,.07)` 落 `color-mix(in srgb, var(--dcp-text) 7%, transparent)`（深色态成浅影）。设计稿这两个值是不随主题变化的字面量，深色下的观感与设计稿不同——不算缺陷（设计台只有浅色一套），但也不是「同值」。
3. **增补项（设计稿没有、实现补了）**：① `.quotaRead` 的 `overflow: hidden` + `white-space: nowrap` 两条（次行可能写上游派生的原因句，48px 定高内换行会顶出条外）；② `.quota` 的 `box-sizing: border-box`（设计稿靠全局 `*{box-sizing:border-box}`，模块化样式表没有全局 reset，须自持）；③ `.quota` 的 `font-size: var(--dcp-fs-12)`（设计稿把字号分别写在 `.quota-name` / `.quota-when` / `.quota-read` 上，这里改为容器继承、子元素重复声明，取值同 12px）。

## 复用与新增 i18n 键

**新增键：0 个。** 全部复用既有键：`cardWindowRolling/Weekly/Monthly`（窗口短名）、`panelUnavailable`（破折号）、`instanceRefreshing`（刷新中）、`instanceEmpty`（尚无实例）、`instanceToSettings`（前往设置）、`panelBalance`（余额）、`panelUnsupported`/`panelError`（原因文案由上游 `reason` 传入，本模块只做兜底）。`zh`/`en` 双侧字典未改，`instances-locales.spec.ts` 的键集契约不受影响。

## 四档着色的判据与间接证据边界

jsdom 里 `document.styleSheets.length === 0`、`getComputedStyle` 读不到 CSS Module 的级联结果，故着色判据不读计算样式，改为**两条证据链合取**：

1. **元素档位（DOM 层）**：元素挂的是哪个档的**真实哈希类名**（值 import `css.dotWarn` 等），不是自证属性。断言写法是 `expect(dot.className).toBe(\`${css.dot} ${css.dotWarn}\`)`——少挂、挂错、挂到基类都红。
2. **取色声明（源码层）**：`cssRuleOf(selector)` 取该类的规则块源文本，断言它引用的 `--dcp-*` 变量名；`tokenValueOf()` 再从 token 载体的 `:root` 取该变量的值，断言与设计台同值（`#b45309` / `#dc2626` / `#d4d4d8`）。

**边界**：这条链能抓「类挂错 / 规则被删 / 规则改引别的 token」（M2 / M6 / M9 三条变异各自转红即为证）；抓不到**任何在别处覆盖的规则**——含更高特异性的规则，也含同特异性的后置重复块（实测：文件末尾追加 `.dot{background:var(--dcp-danger)}` 仍全绿）。容器是否被整条染色另有可点态断言承担，见下方 M7。本文件把档位规则写成复合选择器（`.dot.dotWarn`、`.quotaValue.hot`），与基类同特异性、且 `.quota` 容器规则不含 `--dcp-warn` / `--dcp-danger`（D2 有否定式断言），故该边界在本组件范围内闭合；跨文件覆盖（宿主主题层）不在本票判据面内。

## 测试用例清单（29 例，`tests/client/components/panels/instance-strip-card.spec.tsx`）

| 组 | 用例 | 钉住什么 |
|---|---|---|
| 契约 | props 函数型键闭集 | 无写回调；DOM 无输入控件（编译期判据 + 运行期落点） |
| 高度 | H1 0/1/2/5 实例 | **tasks 点名的可观察完成项**：条恒为 1 个根节点 |
| | H2 5 实例只渲染 1 个实例的内容 | 高度取 `var(--dcp-card-h)`=48px、无行内高度、只出现 1 个实例名 |
| | H3 5→1 索引收敛 | 实例删到 1 时仍指合法位 |
| 空态 | E1 0 实例 | **tasks 点名的可观察完成项**：空态文案 + 前往设置 + 虚线/透明/无阴影 |
| | E2 空态点击与静态化 | 回调 1 次；未接入口时 `data-static=true` 且不报错 |
| 两行 | R1 首行/次行元素 | 点与名同容器、时间位 `HH:mm`、三格窗口 + 两个分隔点、网格六条声明 |
| | R2 实例名单行省略 | `.label` 三条 + 类名接线 |
| | R3 尺寸对齐 | 宽/高/圆角/字号/间距/padding + token 真值 + 时间位字体 |
| 四档 | D1 可用 | 只挂 `.dot`；三格全 `quotaValue`；`.quotaValue` 引 `--dcp-text` |
| | D2 低于阈值 | 点掉 `dotWarn`；**只有 rolling 挂 hot**，weekly/monthly 逐字等于基类，容器不含 hot/out 且无 warn/danger 规则 |
| | D3 已耗尽 | 点掉 `dotDanger`；只有归零那格挂 out + 文本 `0%` |
| | D4 无数据 | 点掉 `dotIdle`；写原因、不含 `0%`、无 hot/out 落点、时间位破折号 |
| | D5 无投影 | 按无数据态渲染，不写 0 |
| | D6 四档互异 | 四类两两不同 + 四个 token 取值两两不同 + 四条规则各引自己 token |
| | D7 阈值 0 不判低额 | `toneOfWindow` 正反两向（0.5→normal；同读数在默认阈值下→hot） |
| | D8 汇总优先级 | 耗尽 > 低于阈值 > 可用；全无值 = idle |
| 取不到数 | S1 失败态 | 位置保留、读数一律破折号、旧数值（含 0）不得染色 |
| | S2 刷新中 | 时间位「刷新中」、三格破折号、无 `0%` |
| | S3 绝对余额 | 只出一项「余额 + 金额」、金额不参与阈值着色 |
| | S4 文本红线 | 无数据文本非空、非 `0`、非 `0%`、逐字等于破折号 |
| | S5 纯函数层 | 非 ok 即使带读数也一律 `hasValue=false` + `tone=normal` |
| 轮播 | C1 单实例 | **竖条与点列只在 >1 时出现** |
| | C2 三实例 | 竖条在、3 点、当前点第 1 个、点列与根 id 同位、取色链、`right:9/bottom:8`/3×3 |
| | C3 轮播推进 | 当前点跟着换位、内容同步换实例 |
| | C4 竖条尺寸 | `left:0/top:12/bottom:12/width:2/pill/--dcp-text` |
| | C5 点列长度 | 2 与 5 实例同长度 |
| 点击 | N1 可点 | 点一次带当前 id；无静态态类 |
| | N2 静态态 | 挂 `quotaStatic`、`data-static=true`、hover 复位规则在 |

无恒真断言：`cssRuleOf` / `tokenValueOf` 缺规则/缺变量即抛（不在空串上比对）；D2/D3/D7/D8 均配反向自证。

**可点态复断（整改轮新增，用例数不变，D2 / D3 / S1 各增一段）**：7.2 挂载时必然传 `onOpenDetail`，容器走 `clickable` 分支、类名只有 `.quota`；静态态容器带 `.quotaStatic`，在那里写 `not.toContain(css.out)` 恒真。故 D2 / D3 / S1 末尾统一调 `expectClickableTintOnlyOn(quota, tinted?)`——helper 自己 `cleanup()` + 以 `onOpenDetail: vi.fn()` 重渲染一次，断言：① 根节点 `data-static === 'false'`（确认跑在生产分支）；② 容器 `className` 逐字等于 `.quota`（多余类也红）；③ 逐窗口 `<b>` 只有目标那格带档位类；④ 整棵子树里带 `hot`/`out` 类的元素恰好 1 个（或 0 个），且就是那个 `<b>`——覆盖「给窗口整格 `<span>` 挂档位类」的写法。

## 变异实验表（9 条，全部 `AssertionError` 红，无 PARSE_ERROR）

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `instance-strip-card.module.css:17` | `height: var(--dcp-card-h);` → `height: auto;` | H2、R3 | 2 |
| M2 | `instance-strip-card.tsx:190-192` | `if (remaining<=0) return 'out' … ? 'hot' : 'normal'` → 两处一律 `'normal'` | D2、D3、D7 | 3 |
| M3 | `instance-strip-card.tsx:251` | `cellOf(window, false)` → `cellOf(window, true)` | S1、S5 | 2 |
| M4 | `instance-strip-card.tsx:394` | `{count > 1 && <span className={css.ring} …/>}` → 去掉守卫恒出竖条 | C1 | 1 |
| M6 | `instance-strip-card.tsx:397,417` | 状态点类名恒 `css.dot`；`position === active` → `position === 0` | D2、D3、D4、C3 | 4 |
| M7（整改后重写） | `instance-strip-card.tsx:378` | `const quotaClass = clickable ? css.quota : …` → 在 **clickable 分支**（唯一生产分支）里 danger 时追加 `css.out`，静态分支不动 | D3 | 1 |
| M8 | `instance-strip-card.tsx:363` | 空态文案 `KEY.instanceEmpty` → `KEY.panelLabel` | E1 | 1 |
| M9 | `instance-strip-card.module.css:133` | `.quotaValue.hot { color: var(--dcp-warn) }` → `var(--dcp-danger)` | D2 | 1 |
| M10 | `instance-strip-card.module.css:113` | 删掉 `.quotaRead` 的 `grid-column: 1 / -1;` | R1 | 1 |

每条均：注入（语法有效）→ 全包跑 → RC=1 → 核对失败原因为 `AssertionError` → `cp /tmp/mut71/<备份>` 覆盖还原 → `cmp` 逐字节相同。九条还原全部 `cmp` 通过，还原后全包 1329 例复绿。另有一次无效注入（M5，空态加恒假分支）RC=0 未计入表内，说明变异必须真的改变渲染面。

## 未做与待决事项

- **不接挂载点**：`balance-footer-card` 与 `register.ts` 未改——按 `_Boundary` 与 7.2 的划分，替换既有卡位归 7.2。
- **不做实例级取数**：`quotaOf` 的接线归 9.1；本票只定义 `StripQuotaReading` 形状。落地时需上游把 `BalanceView.percentUsed` 换算成 `remainingPercent`（语义是**剩余**，不是已用），以及把失败原因按既有降级链派生成 `reason`。
- **轮播暂停**：`document.hidden` 暂停未实现（`carouselMs` 可传 0 关闭）。既有 `balance-footer-card` 有可见性暂停，7.2 接管挂载点时是否复用其钩子，待控制器裁决。
- **绝对余额着色**：设计稿未给金额的低阈值档，本模块对金额恒用正文色（拿绝对金额比百分比下限没有意义）。若后续要求金额也分档，需要一条独立的金额阈值口径，属 9.1/adapter 面。
- **越界风险提示**：`tests/client/components/settings/config-provider-card.spec.tsx` 有 `css['dot']` / `css['dotIdle']` 取自 `cost-panel-settings-card.module.css`，与本文件新增的 `.dot` 类名互不影响（不同文件、不同哈希）；`tokens.spec.ts` 的欠账清单未动。
