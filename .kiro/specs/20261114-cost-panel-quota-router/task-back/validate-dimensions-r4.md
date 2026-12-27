# 校验复核（第 4 轮 · 最后一轮）· 20261114-cost-panel-quota-router

复核对象：`task-back/impl-fix-b1b2.md` / `impl-fix-b3.md`（B1/B2/B3 整改）＋ `impl-fix-rulings.md`（上一轮 6 条裁定）。
复核方式：自跑 `git status --porcelain -uall` 与 `git diff` 读真实改动，逐处对照实现、用例与文档原文；**未跑测试套件**（控制器已跑 `check:all` RC=0，9 项全绿，证据 `task-back/verify-full-r4.log`，本报告采信为门禁事实，不重复执行）。

改动面实测（16 M + 4 ??，较上一轮只多 `tests/client/behaviors/route-api.spec.ts` 与三份回执）：

```
 M .kiro/specs/…/design.md  M .kiro/specs/…/requirements.md  M packages/dsh-cost-panel/README.md
 M …/src/{behaviors/route.ts, client/behaviors/route-api.ts, client/i18n/index.ts, client/settings/route-panel.tsx,
   routes/route.ts, shared/route.ts, tools/cost-route-pick.ts}（7 个源文件）
 M …/tests/{behaviors,client/behaviors,client/i18n,client/settings,routes,tools}/*.spec.ts*（6 个）
?? task-back/{impl-fix-b1b2,impl-fix-b3,impl-fix-rulings,validate-dimensions-r3}.md
```

## 一、结论速览

- **B1 已修实**：`design.md:515` 判定位并入 `disabled`；判定表 strict 读现在只剩「`status='ok'` + 有窗口数据 + 未触底」能落到「可用」（② 的三道 ok 分支收口，见 §二）。
- **B2 已修实且无兜底掩盖**：顶层 `tier` 白名单扩为三值（`route-api.ts:275`），新用例用「顶层 `flat` + `verdict.tier: 'peak'`」做判别断言——两值实现下必然回落 `peak` 而红，故该用例是有效守卫。
- **B3 已修实且只影响 `flat`**：`windowMatches` 首行 `if (tier === 'flat') return true`，`peak` / `offPeak` 仍走原表达式；判定表既有九行逐字未改，新增显式用例带 `peak` 反面对照，证明不是「把时段判定整个关掉」。
- **④ 仍留下 2 处「B3 语义未承接」的一行级文档缺口**（R1 需求 2.3/2.4、R2 README 工具口径行）——与本轮 B1 同类：实现/设计已一致，但另有文档仍在说相反的话。
- **⑤ 越界：无**。`routes/state.ts`（`/state`）、`tasks.md`、`spec.json`、`docs/limits/**`、其他包零改动；`tests/routes/route.spec.ts` 与 `routes/route.ts` JSDoc 的改动是 B3 的必然连带（不改则用例必红）。

## 二、B1：判定表 strict 读

`design.md:508-519` 现状（`rg` 逐行实读）：

| 情形 | 阈值限制 | 不可用限制 |
| --- | --- | --- |
| 实例不存在或 `broken` | `instance-broken` | `instance-broken` |
| 时段声明与当前档位不符 | `out-of-window` | `out-of-window` |
| 档位无法判定（`flat`） | 时段判定恒通过…照常往下判 | 同左 |
| 无 `BalanceView` | `status-missing` | `status-missing` |
| `status = 'unauthorized'` | `unavailable` | `unavailable` |
| **`status ∈ {no-credentials, unsupported, error, disabled}`** | `status-missing` | `status-missing` |
| `status = 'ok'` 且无任何窗口数据 | `status-missing` | `status-missing` |
| `status = 'ok'` 且任一窗口剩余 < 下限 | `threshold-reached` | — |
| `status = 'ok'` 且全部窗口剩余 = 0 | `threshold-reached` | `unavailable` |
| 其余 | 可用 | 可用 |

**① 的答复：是。** `BalanceView.status` 的域是 `ChannelCode | 'disabled'`（`shared/types.ts:137`）= `ok` / `no-credentials` / `unsupported` / `unauthorized` / `error` / `disabled`；其中 5 个非 `ok` 值被上表第 5、6 行**逐个列名**收干净，`ok` 再被第 7/8/9 行收口。因此「其余」只可能落在 `status='ok'` 且窗口有数据且未触底 —— 与实现 `behaviors/route.ts:105-142`（`:118` unauthorized→unavailable、`:122` 其余非 ok→status-missing、`:127` ok 无数据→status-missing、`:134` 全零、`:139` 阈值档看下限）逐步对得上，**不再有「未列举值 → 其余 → 可用」的漏口**。

## 三、B2：客户端白名单是否真三值、是否仍被兜底掩盖

- 实现（`src/client/behaviors/route-api.ts:274-276`）：`value.tier === 'peak' || value.tier === 'offPeak' || value.tier === 'flat' ? value.tier : verdict.tier` —— 三值齐全，与 `:104` 声明的 `ProviderPriceTierName` 一致，也与 `shared/protocol.ts:183-185` 的 `normalizeProviderTier` 三值同域。
- **没有被兜底掩盖**（关键判据）：新用例 `tests/client/behaviors/route-api.spec.ts:84-90` 构造 `{ tier: 'flat', verdict: { ...VERDICT, tier: 'peak' } }`，断言 `getRoute()` 得 `tier: 'flat'`。上一轮的两值实现会回落 `verdict.tier`（= `'peak'`）而**必红**；`'flat'` 与回落值不同，故这条用例真的钉住了闸门本身，不是「两个来源同值所以看不出」的空断言。旧用例（`:78`、`:85`）仍在，无回归面。

## 四、B3：是否只影响 `flat`、`peak`/`offPeak` 是否未变

- 代码（`src/behaviors/route.ts:95-97`）：`function windowMatches(entry, tier) { if (tier === 'flat') return true; return entry.window === 'both' || entry.window === tier }`。新分支只在 `tier === 'flat'` 时进入，另两档的判据表达式逐字未动。
- 判定表用例（`tests/behaviors/route.spec.ts`）：既有行（1 行 broken、2 行 `peak`/`offPeak` 不匹配、3 行无视图、4 行 unauthorized、5 行三类非 ok 状态、6 行 ok 无数据、7 行阈值、8 行全零、表外 `disabled` 与「部分窗口为零」）**全部保留未改**（diff 只在行 2 之后插入 6 行 + 改一处注释），即 `peak`/`offPeak` 的期望值一字未动。
- 新增 6 行是 `flat × {仅闲时, 仅忙时, 两者皆可} × 两档`，全部期望 `available`；另有显式用例（`:409-425`）同时做**反面对照**：同两条目在 `tier: 'peak'` 下仍 `recommended = e2`、`e1 = out-of-window`。这条对照是「只影响 flat」的直接证据。
- 连带改动核实：`tests/routes/route.spec.ts:891-905`（混装实例 + 首个 openrouter）改为 `recommended?.entryId === 'route-1'` 与 `skipped: []`——该用例只有一条条目（`inst-b`、`window: 'offPeak'`），`flat` 下不再被时段挡下，断言与 B3 语义自洽，且用例标题同步改写（「仍参与路由（不判 out-of-window）」），无新旧两说。`src/routes/route.ts:204-205` 的 JSDoc 补了「`flat` 下时段声明不参与排除」，与 `design.md:451` 新句同口径。

## 五、④ 新引入的 spec/code 不一致

| 编号 | 级别 | 位置 | 事实 | 建议 |
| --- | --- | --- | --- | --- |
| **R1** | **阻断（需求未承接用户 B3 裁定）** | `requirements.md:31-32`（需求 2.3 / 2.4） | 2.3「在某个「仅闲时」条目**所处的时段不是闲时期间**，应当判为跳过」、2.4 同构。`flat` 档下当前时段既非闲时也非忙时，字面读满足该前件 → 要求跳过；实现/设计是「恒通过」。`rg -n 'flat' requirements.md` **零命中**（RC=1），即需求层完全没有 `flat` 这个概念。这是同一事实两说，且正是本轮新增的语义。 | 需求 2 补一条验收标准：「当无法判定峰谷（该家无闲忙差异或无对应预设）时，成本面板应当忽略条目的时段声明，让条目照常参与路由」；或给 2.3/2.4 加限定「（在可判定峰谷的档位下）」。二者取一，一行级。 |
| **R2** | 阻断（同源，工具契约面） | `packages/dsh-cost-panel/README.md:117` | 工具判定口径写作「第一个『实例存在且未损坏 + **时段声明匹配当前档位** + 额度状态明确可用 + 未触发限制模式』的条目成为推荐」。`flat` 下「时段声明匹配」被豁免（`仅忙时` 条目也可能成为推荐），该条件句现在与实现相反。 | 同处补括注：「时段声明匹配当前档位（无法判定峰谷时此条件跳过）」。 |
| N4 | nit | `design.md:164`、`:586` | 测试面描述仍为「判定表驱动（两档 × 四类原因 × 三种时段声明）」，未含本轮新增的 `flat × 三声明 × 两档` 6 行。 | 描述补「含 `flat` 档」即可。 |
| N5 | nit | `design.md:213` | 流程图节点 `C{条目时段声明匹配当前档位?}` 未注 `flat` 恒真；不构成矛盾（`flat` 下「匹配」定义为恒真），但与判定表新增行详略不一。 | 可选。 |
| N6 | nit | `design.md:508-519` vs `behaviors/route.ts:127` | 表内未列「`status='ok'` 但 `fetchedAt = 0`（从未成功抓取）」，实现按 `status-missing` 处理（防御性合取，生产上 `ok` 恒带 `fetchedAt`）。 | 不阻塞；若图省事可在第 7 行括注。 |

`design.md` / `requirements.md` 全文再扫「修订 / 补丁 / 此前口径 / 新口径 / 旧说法 / 已废弃」仅 `design.md:504` 命中（既有语义「恢复原口径」），无补丁段落、无新旧并存。

## 六、⑤ 越界核查

- `git status` 16 个 `M` 全部在票面内；`src/routes/state.ts`（`/state`）、`tasks.md`、`spec.json`、`docs/limits/**`、其他包与根 `README.md` **零改动**。
- 本轮新增的唯一文件 `tests/client/behaviors/route-api.spec.ts` 是 B2 用例的必要落点（该 spec 既有，本票内）。
- 授权项核实：`tests/routes/route.spec.ts:891/904` 与 `src/routes/route.ts:204` JSDoc 的改动**必要**——不改则这两处仍在断言/描述旧的 `out-of-window` 语义，与用户裁定冲突。

## 七、剩余历史项（与 B1/B2/B3 无关，本轮仍未处理）

| 条目 | 归属 | 现状（实测） |
| --- | --- | --- |
| T-11 R9 仅覆盖「顺序不变」场景 | LOCAL | `tests/client/components/settings/route-panel.spec.tsx` 的 R9 未改（本票只新增 R1c）。 |
| T-12 文案清单双真源 | LOCAL | `tests/client/i18n/route-locales.spec.ts` 的 `DESIGN_KEYS` 仍是手抄清单（本票又改了两处计数）。 |
| T-15 用例写死 `getRoute` 调用次数 | LOCAL | `tests/client/components/settings/settings.spec.tsx:1728` `toHaveLength(3)`、`:1070` `toHaveBeenCalledTimes(3)` 未改。 |

## 八、DECISION_HINT

```
DECISION_HINT: NO-GO
```

理由：B1/B2/B3 三条整改**全部验实**，实现与设计判定表现在一致、用例有效（含 `peak` 反面对照与「顶层 flat vs verdict peak」判别断言）、越界为零；但用户 B3 裁定（`flat` 时忽略时段声明）**只落到 design + code + tests，未落到需求层与工具契约行**：`requirements.md` 需求 2.3/2.4 字面仍要求跳过（且全文无 `flat`），`README.md:117` 的判定口径仍把「时段声明匹配」列为必满足条件。这正是本轮 B1 的同类问题（同一事实两说），必须先就地改掉这两处。

收敛路径：
1. 改 `requirements.md` 需求 2（补一条 `flat` 豁免，或给 2.3/2.4 加「在可判定峰谷的档位下」限定）；
2. 改 `README.md:117` 加括注；
3. N4/N5/N6 为 nit，可并入同一次提交；
4. 两处改完即转 **`MANUAL_VERIFY_REQUIRED`**（本机无 dsh CLI，`pnpm smoke` 不可用，启动冒烟按人工走查）：只需人工点一次面板确认「当前：通用」渲染与 `仅忙时` 条目在 `flat` 下仍参与，即可收尾。
