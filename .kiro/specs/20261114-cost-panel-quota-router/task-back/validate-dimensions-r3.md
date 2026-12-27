# 校验复核（第 3 轮）· 20261114-cost-panel-quota-router

复核对象：`task-back/impl-fix-rulings.md`（裁定整改回执，声称 T-02 代码+测试、T-04/T-05/T-09/T-13/T-16 文档就地改写）。
复核方式：自跑 `git status --porcelain -uall` 与 `git diff`（工作区真实改动，14 M + 1 ??），逐处读被改原文与相邻实现的真实代码；**未跑测试套件**（控制器另跑全量门禁），冒烟按 MANUAL。

工作区实测改动面（与本票声明一致，`??` 为回执自身）：

```
 M .kiro/specs/…/design.md          M .kiro/specs/…/requirements.md
 M packages/dsh-cost-panel/README.md
 M …/src/behaviors/route.ts         M …/src/routes/route.ts        M …/src/shared/route.ts
 M …/src/client/behaviors/route-api.ts   M …/src/client/i18n/index.ts   M …/src/client/components/settings/route-panel.tsx
 M …/src/tools/cost-route-pick.ts
 M …/tests/behaviors/route.spec.ts  M …/tests/routes/route.spec.ts  M …/tests/tools/cost-route-pick.spec.ts
 M …/tests/client/i18n/route-locales.spec.ts  M …/tests/client/components/settings/route-panel.spec.tsx
?? .kiro/specs/…/task-back/impl-fix-rulings.md
```

## 一、结论速览

- **6 条裁定：5 条已落实、1 条（T-13）只落一半**——枚举清单两处已补 `disabled`，但 design「判定表」同一维度的行未同步，与刚收紧的需求 3.5 冲突（见 B1）。
- **T-02 代码面验实**：`resolveRouteTier` 确实在「无预设或 `offPeak: null`」落 `flat`，且 `flat` 贯穿 `RouteVerdict.tier` → `/route` 顶层 `tier` → 工具 `enum` → 卡头 i18n（`routeTierFlat`「通用」/`Generic`），全链无 `undefined` 渲染路径。
- **类型方案可接受**：改用现成 `ProviderPriceTierName`（`peak|offPeak|flat`）等价且更准确（`tierAt` 永不返回 `flat`，把它塞进计价域会造出永不出现的值），未在 `/state`、工具输出、既有类型上造成不一致；仅类型注释的适用范围待补（N1）。
- **另有 1 处客户端白名单仍是两值**（`route-api.ts:275`）、1 处口径副作用需裁定（混装实例下 `flat` 使全部时段受限条目恒 `out-of-window`，见 B3）。
- **越界：无**。`/state`（`routes/state.ts`）、`tasks.md`、`spec.json`、其他包与 `docs/limits` 均零改动。
- **偏差披露诚实**：`README.md:124` 的 tier 契约行确为必要（工具出参枚举改了，契约行不改就与实现相反），且只改这一行。

## 二、逐条复核表

| 条目 | 结论 | 复核证据（本人实测） |
| --- | --- | --- |
| **T-02** `/route` 档位与 `/state` 对齐 + `flat` 贯穿 | **已落实**（附 2 隐患 B2/B3） | `src/routes/route.ts:211-219`：`if (preset === undefined \|\| preset.offPeak === null) return 'flat'; return tierAt(atMs, DEFAULT_IDLE_BUSY, preset.offPeak)`——与 `routes/state.ts:293-295` 的 `tierOf` 逐字同口径（同表、同 `DEFAULT_IDLE_BUSY`、同两条件），未动 `/state`。类型链：`shared/route.ts:196`、`behaviors/route.ts:74,94`、`routes/route.ts:116,154,214`、`client/behaviors/route-api.ts:104` 全部 `ProviderPriceTierName`；`routes/route.ts:530` 顶层 `tier: verdict.tier`（与结论同源，不另算）。工具：`tools/cost-route-pick.ts:38` enum 三值 + 说明文案；组合根 `src/index.ts` 的 `currentTier` 绑 `resolveRouteTier`，故「结论缺失回 flat」也是同一函数。卡头：`route-panel.tsx:89-94` `TIER_KEYS` 为 `Record<ProviderPriceTierName, CostPanelKey>`（穷尽，缺键即编译失败）+ `i18n/index.ts:165,287,407`（`routeTierFlat` / 「通用」/ `Generic`）；`CostPanelKey` 由 `KEY` 派生（`:173`），无手抄联合可漏。用例：`tests/routes/route.spec.ts:867-901` 三条（`offPeak:null`→`flat` 且 `verdict.tier` 同步、无预设→`flat`、混装 `flat` 下 `out-of-window`）；`tests/behaviors/route.spec.ts:155-176` 判定表三行；`route-panel.spec.tsx:261-268` R1c 卡头「通用」。 |
| **T-04** design 收窄「失败时配置原值」 | **已落实** | `design.md:575` = `写入请求参数非法 / 实例不存在 / 落盘失败 \| 400 / 409 / 500 + 错误信封，配置保持原值`；`:576` = `判定或覆盖内存态阶段抛错 \| 500 + 错误信封，不回滚：按已写入值返回`。实现逐条对得上：400/409 在落盘前（`routes/route.ts:17-18,551-552,569-580`）、落盘失败 `500 write-failed` 且宿主回滚、内存态未覆盖（`:21-22,464-466`）、第 2 段 `500 internal-error` 不回滚（`:466-468`）。旧行「实例不存在时写限制模式 409」并入首行，无新旧两说。 |
| **T-05** 需求 3.3 收紧 / 3.5 补四类 | **已落实**（附 B1：design 判定表未同步） | `requirements.md:41` = 「额度状态**明确报告可用**…继续参与路由」；`:43` = 「还没有任何额度状态，**或已有状态但未报告可用（凭据缺失、无公开余额接口、取数出错、已禁用）**…归「额度状态缺失」」。实现：`behaviors/route.ts:113-127`（无视图→`status-missing`；`unauthorized`→`unavailable`；其余非 `ok` 含 `disabled`→`status-missing`；`ok` 无窗数据→`status-missing`），`unavailable` 档在 `:141` 放行、`:134` 全窗见底才 `unavailable`。旧措辞「未明确报告不可用」全文件零命中。 |
| **T-09** 需求 4.3 改行为层 | **已落实** | `requirements.md:52` = 「当条目的模型、思考等级或适用时段**被改动**时，只改动该条目，其他条目保持原值」。写面确支持三项：`behaviors/route-config.ts:62,167,228`（`window` 参与归一与差异判定）。界面仍无行内编辑入口——属用户已裁定的「界面不设行内编辑」，措辞改为行为层后不再与界面能力冲突。 |
| **T-13** design 枚举补 `disabled` | **部分落实（有隐患）** | 已补：`design.md:48` `status: ChannelCode \| 'disabled'`（…/ `error` / `disabled`）与 `:55` Revalidation Triggers 各一枚，与真源 `shared/types.ts:137` `status: ChannelCode \| 'disabled'` 一致。未补：`design.md:515` 判定表行仍为 `status ∈ {no-credentials, unsupported, error}`，**不含 `disabled`**（见 B1）。 |
| **T-16** 需求 3.2 改「剩余额度低于其下限」 | **已落实** | `requirements.md:40` 已就地改写；实现 `behaviors/quota.ts:195-197` `ok: availablePercent >= minAvailablePercent`（`:195` 注释「严格小于才不可用」），与 `design.md:517` 判定表「任一窗口剩余 < 下限」一致。措辞精度 nit 见 N3。 |

## 三、T-02 专项：`flat` 判定表是否合理

判定表新增行（`design.md:512`）：`flat` + 时段声明「仅闲时 / 仅忙时」→ `out-of-window`；`both` 不受影响。实现即 `behaviors/route.ts:94-96` 的 `entry.window === 'both' || entry.window === tier`（`'flat'` 与任何具体时段都不等）。

- **保守性本身合理**：判不了峰谷就不认「仅 X 时段」声明，是可解释的保守侧，且已写进 design 判定表与代码注释，不存在隐蔽行为。
- **但有一处口径副作用未被评估（B3）**：全局档位取「首个实例」的 provider。`flat` 的 provider 不止 openrouter——`command-code` / `open-design` 无预设也落 `flat`（`PanelProviderId` 五值中三家会 `flat`）。因此当实例列表首个是这三家之一时，**指向 opencode-go（有真实峰谷）的条目只要声明了「仅忙时/仅闲时」就恒判 `out-of-window`**，界面/工具给出的原因还是「不在适用时段」而非「无法判定峰谷」。整改前该场景是 `'peak'` 回落（仅忙时条目在忙时可用、仅闲时恒不可用）；整改后是**两者皆不可用**——保守度上升，且用户噪声增大。

## 四、类型方案判断：`ProviderPriceTierName` **可接受**

- 定义 `shared/types.ts:229` = `'peak' | 'offPeak' | 'flat'`，与 `flat` 三值需求完全同构；`normalizeProviderTier`（`shared/protocol.ts:183-185`）已是该三值的唯一归一入口，route 域复用它不会造第二套语义。
- 不改 `PriceTierName` 的理由成立：`behaviors/pricing.ts:118` 的 `tierAt` 只可能返回 `peak` / `offPeak`，把 `flat` 加进计价域等于让「计费档」多一枚永不出现的值——这是正确的最小改动，不是绕路。
- 无跨面不一致：`/state` 侧 `routes/state.ts:292`（一致）、`shared/protocol.ts:124`、`client/behaviors/api.ts:401` 全部同一类型；本包内再无对 route `tier` 的两值假设（`behaviors/route-store.ts:73` 仅透传）。**未发现隐蔽漏洞**。
- 唯一残留是注释范围（N1）：`:227-229` 的 JSDoc 仍写「余额卡判档标签的档位名（`ProviderState.tier`）」，现已被 route 域共用。

## 五、隐患与观察

| 编号 | 级别 | 位置 | 事实 | 建议 |
| --- | --- | --- | --- | --- |
| **B1** | **阻断（文档自相矛盾）** | `design.md:515` | 判定表仍只列 `status ∈ {no-credentials, unsupported, error}`；`BalanceView.status` 实为 `ChannelCode \| 'disabled'`（`shared/types.ts:137`，本轮回执自己也改了 `:48/:55`）。需求 3.5 已写明「已禁用 → 归额度状态缺失」，而按判定表逐行读，`disabled` 落到 `:519`「其余 → 可用」——**同一事实两说，且与用户刚裁定的 3.5 相反**。实现（`behaviors/route.ts:120-122`）是对的，错的是表。 | 该行改为 `status ∈ {no-credentials, unsupported, error, disabled}`（一行，就地改写）。 |
| **B2** | 隐患（低，当前被兜底掩盖） | `src/client/behaviors/route-api.ts:275` | 客户端两级闸门里 `tier` 的取值白名单仍是两值：`value.tier === 'peak' \|\| value.tier === 'offPeak' ? value.tier : verdict.tier`，而 `:104` 已声明 `ProviderPriceTierName`（含 `flat`）。现端到端结果仍正确（host 侧 `tier` 恒等于 `verdict.tier`，回落取到同一个 `'flat'`），但声明允许、闸门拒收，属类型与运行期分叉；同理本路径改值就会静默显示忙/闲，且 `tests/client/behaviors/route-api.spec.ts` 与本轮 R1c（直接注入 `RouteReadResponse`，绕过该闸门）都不覆盖它。 | 改三值判断或直接复用 `normalizeProviderTier`；并补一条 `tier: 'flat'` 的读面用例。 |
| **B3** | 需裁定（口径副作用） | `routes/route.ts:198-219` + `design.md:451,512` | 见 §三：`flat` 家（openrouter / command-code / open-design）作首个实例时，全部时段受限条目恒 `out-of-window`，原因为「不在适用时段」而非「无法判定」。整改后保守度高于整改前。 | 三选一请裁：① 接受现状（保守 + 原因文案可能误导）；② `flat` 视为两段皆成立（宽松，让 `both`/`仅忙时` 都能参选）；③ 时段改按条目自身实例的 provider 判（根治，但改全局单值口径，成本最高）。 |
| N1 | nit | `shared/types.ts:227-229` | 类型注释仍限定「余额卡判档标签」，实际已被 route 域共用。 | 注释放宽为「档位回显名（余额卡判档 / 路由全局档位）」。 |
| N2 | nit | `design.md:576` | 「按已写入值返回」易读成「响应回配置」，而该分支实际回的是错误信封，配置只是**不回滚**。 | 建议「不回滚：配置保留已写入值（响应仍为错误信封）」。 |
| N3 | nit | `requirements.md:40` | 「剩余额度低于其下限」实现比较的是「剩余百分比 vs 下限百分比」（`quota.ts:189-196`），不是绝对金额。 | 措辞可留（用户裁定原文），仅在需要时补「（剩余可用百分比）」。 |

## 六、越界与偏差披露核实

- **越界检查**：`git status` 14 个 `M` 全部落在本票声明面内；`routes/state.ts`（`/state`）、`tasks.md`、`spec.json`、`docs/limits/**`、其他包 **零改动**，与回执一致。
- **偏差披露①（类型选择）诚实**：回执主动写明「lead 批的是 `PriceTierName` 三值化，实现改用 `ProviderPriceTierName`」并给了理由；理由经复核成立（§四）。
- **偏差披露②（README 扩面）诚实且必要**：`packages/dsh-cost-panel/README.md:124` 是 `cost_route_pick` 出参契约表的 `tier` 行，原写「`peak` / `offPeak`」；工具 enum 改三值后此行不改即与实现相反。全文 `tier` 相关只剩 `:62`（`/state`，「flat / 忙时 / 闲时」本来就对）与 `:124`，**无第二处需同步**；`docs/limits/cost-panel.md`、根 `README.md` 无该契约。
- **就地改写纪律**：`design.md` / `requirements.md` 全文扫「修订 / 补丁 / 此前口径 / 新口径 / 已废弃 / 旧说法」仅 1 命中（`design.md:504` 既有语义「恢复原口径」），无补丁段落、无新旧两说并存。
- **原型一致性**：`design/cost-panel-sidebar/route.html` 只画「当前 闲时」，无「通用」；`route-locales.spec.ts` 已把 `routeTierFlat` 列入「未画进原型」并同步计数 25→26，与原型实际相符。

## 七、仍成立的历史遗留项（本轮未触碰，与裁定无关）

| 条目 | 归属 | 现状（本轮实测未变） |
| --- | --- | --- |
| T-11 R9 仅覆盖「顺序不变」场景 | LOCAL | `tests/client/components/settings/route-panel.spec.tsx` 的 R9 未改（本票只新增 R1c）。 |
| T-12 文案清单双真源 | LOCAL | `tests/client/i18n/route-locales.spec.ts` 内的 `DESIGN_KEYS` 仍是一份手抄清单（本轮为加 `routeTierFlat` 又改了两处计数）。 |
| T-15 用例写死 `getRoute` 调用次数 | LOCAL | `tests/client/components/settings/settings.spec.tsx:1728` `toHaveLength(3)` 与 `:1070` `toHaveBeenCalledTimes(3)` 均未改。 |

## 八、DECISION_HINT

```
DECISION_HINT: NO-GO
```

理由：6 条裁定里 5 条验实、实现面无新缺陷，但 **B1 是设计文档与用户刚裁定的需求 3.5 正相反的一处口径**（design 判定表缺 `disabled`，严格读会把「已禁用」判成可用），属「同一事实两说」，必须先就地改掉那一行；B2 是同一 `flat` 契约在客户端闸门上的分叉（当前被兜底掩盖，建议随 B1 一并收）。B3 属口径副作用，需要一次裁定（接受 / 宽松 / 按条目自身 provider 判）。

降级路径（依次满足即可收敛）：
1. 改 `design.md:515` 一行补 `disabled`（B1）；
2. 裁 B3 三选一（若选①「接受现状」，请在裁定里写明「混装实例下时段受限条目恒 out-of-window 且原因文案不区分」为已知代价）；
3. 可选：B2 一并修 + N1/N2 nit；
4. 之后剩余唯一要件是运行时冒烟（本机无 dsh CLI，`pnpm smoke` 不可用）→ 转 `MANUAL_VERIFY_REQUIRED`，由人工点一次 `/route` GET 与卡头文案（含 `flat` 显示「通用」）。
