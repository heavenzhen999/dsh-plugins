# 判断检查：需求覆盖 / 跨任务集成 / 设计对齐 / 边界

本文件是**读代码 + 读规格**的判断检查（不跑测试套件；全量门禁由控制器另跑）。
校验对象：`20261114-cost-panel-quota-router`，任务 1.1–4.3（全部 `[x]`）。5.x 不在本次覆盖要求内。
代码根：`packages/dsh-cost-panel`（下文路径一律相对于此）。

## 结论

- **需求覆盖：39/40 完全覆盖**（1 条部分覆盖：需求 5.3 界面侧无刷新触发，见 T-01）。
- **跨任务集成：CONFLICT**（五条共享契约中四条逐项对齐；2 处需裁决/修文本：全局档位来源未定义 T-02、`route-config` 注释错误码自相矛盾 T-06）。
- **设计对齐：DRIFT**（9 组件的实现落点齐备，但 4 处 design 未同步：档位来源、`onRound` 越界触点、实例卡画法、失败时配置口径；T-02/T-03/T-04/T-08）。
- **边界：VIOLATION（轻微）**（`behaviors/balance-scheduler.ts` 被改动 18 行，不在 design 的 File Structure Plan，且 tasks 2.3 要求登记的「红线」未落笔；T-03）。无下游绕法、无未声明的外部新依赖（唯一的向上 import `shared/config.ts:47` 经 blame 确认为 2026-11-03 既有，非本 spec 引入）。

## 一、跨任务共享契约逐项核对

| 契约 | 两侧实际 | 结论 |
| --- | --- | --- |
| route-config 五个写入口 ↔ 端点调用 | `addEntry` / `updateEntry` / `removeEntry` / `moveEntry` / `setLimitMode` 全部接到（`routes/route.ts:586–599,642`），返回值即回传的 `config` | OK |
| route-store 投影 ↔ 工具出参 ↔ `GET /route` | 同一真源：`projectRouteVerdict` + `ROUTE_VERDICT_FIELDS`（`behaviors/route-store.ts:33,68`）同时供 `tools/cost-route-pick.ts:114` 与 `routes/route.ts:525` | OK |
| evaluateRoute 四字段 ↔ 界面六值文案 | `RouteSkipReason` 六值（`shared/route.ts:80–96`）= tool schema enum（`cost-route-pick.ts:67–74`）= 界面映射六键（`route-panel.tsx:92–97`），无缺漏、无多余 | OK |
| `onRound` ↔ 结论重算 | `tick()` 的 `finally` 内调 `onRound`（`balance-scheduler.ts:701–713`），组合根注入 `routeStore.recompute()`（`index.ts:432–434`）；定时与手动刷新都汇入 `tick` | OK（单家刷新例外见 T-14） |
| client route-api ↔ 端点路径/信封/请求体 | 三条路径逐字一致（两侧各自自持常量，`tests/routes/route.spec.ts:323` 用字面值对账）；信封 `{error:{code,detail}}` 两侧一致（`route.ts` 经 `sendError`，`route-api.ts:224–227` 解包）；请求体 `{op,entry}` / `{instanceId,mode}` 一致 | OK |
| 全局档位口径 | `GET /route` 的 `tier` 取首个实例 provider，`offPeak:null → 'peak'`（`routes/route.ts:198–218`）；`/state` 同场景落 `'flat'`（同文件 `:206` 自述双口径） | **CONFLICT**（T-02，design 未定义） |
| 未知实例的错误码 | `route-config.ts:30-31` 注释称「端点据此回 200」，`:119` 注释称「端点据此回 409」；实际端点自判 409（`routes/route.ts:576–582,636–639`） | **CONFLICT**（T-06，文本自相矛盾） |

## 二、需求覆盖矩阵（40 条）

| 需求 ID | 实现位 | 测试位 | 状态 |
| --- | --- | --- | --- |
| 1.1 | `shared/route.ts:109` `RouteEntry`；`behaviors/config.ts:188` `routeEntrySchema` | `tests/shared/route.spec.ts:170`「四必填键 + 可选思考等级」；`route-config.spec.ts:91` | 覆盖 |
| 1.2 | `route-panel.tsx` 新增弹窗四步；`routes/route.ts:343–359` add 校验 | `route-panel.spec.tsx:446` R6b；`routes/route.spec.ts:451` add | 覆盖 |
| 1.3 | `route-panel.tsx:553,566` `routeNoModels` + 禁用确认 | `route-panel.spec.tsx:412` R6「无候选模型：说明并禁用确认」 | 覆盖 |
| 1.4 | `route-panel.tsx` `EntryRow`（序号/实例名/次行三要素） | `route-panel.spec.tsx:218` R1、`:258` R1b | 覆盖 |
| 1.5 | `behaviors/route-config.ts:206` `project()` 读取时剔除 | `route-config.spec.ts:111`「未知实例的条目在读取时剔除」 | 覆盖 |
| 2.1 | `shared/route.ts:35–41` `RouteWindow`；`route-config.ts:155` 归一 | `shared/route.spec.ts:114–128`；`route-config.spec.ts:99,245` | 覆盖 |
| 2.2 | `behaviors/route.ts:88` `windowMatches`（`both` 恒真） | `route.spec.ts:335` 判定表（默认条目即 `both`，两档两时段均有行）+`:352` 表驱动自检 | 覆盖 |
| 2.3 | `route.ts:105` `out-of-window` | `route.spec.ts:130,137`（仅闲时 × 忙时）；`routes/route.spec.ts:375` | 覆盖 |
| 2.4 | 同上（`:144,151`） | `route.spec.ts:144,151`；`routes/route.spec.ts:367`（周六 12:00 → offPeak） | 覆盖 |
| 2.5 | `route-panel.tsx:268` `routeCardMeta`（当前档位）+ 次行时段声明 | `route-panel.spec.tsx:227–239`（R1 内断言卡头插值）；`routes/route.spec.ts:367` | 覆盖 |
| 3.1 | `shared/route.ts:53` `LimitMode`；`config-provider-card.tsx:408–431` 段控件；`routes/route.ts:615` 写端点 | `config-provider-card.spec.tsx:1079` L1、`:1103` L2；`routes/route.spec.ts:661` | 覆盖 |
| 3.2 | `route.ts:132` 阈值档分支 + `quota.ts:158` `evaluateWindowQuota` | `route.spec.ts:335` 判定表；`quota.spec.ts`（通用函数三情形） | 覆盖 |
| 3.3 | `route.ts:135` 不可用档有 `ok` 视图即放行 | `route.spec.ts:335` 判定表；`routes/route.spec.ts:678` | 覆盖（字面张力见 T-05） |
| 3.4 | `route.ts:112` `unauthorized → unavailable` | `route.spec.ts:380,388` | 覆盖 |
| 3.5 | `route.ts:109,116,121` 缺视图/非 ok/无窗户 → `status-missing` | `route.spec.ts:371,396` | 覆盖 |
| 3.6 | `route-config.ts:382` `setLimitMode` + 端点同请求重算 | `route-config.spec.ts:481`；`routes/route.spec.ts:678`；`settings.spec.tsx:1637` F1 | 覆盖 |
| 4.1 | `route-config.ts:350` `moveEntry`（相邻换位、边界幂等） | `route-config.spec.ts:380–457`；`route-panel.spec.tsx:322` R4；`routes/route.spec.ts:513` | 覆盖 |
| 4.2 | `route-config.ts:343` `removeEntry` | `route-config.spec.ts:359`；`routes/route.spec.ts:495`；R5`:380` | 覆盖 |
| 4.3 | `route-config.ts:320` `updateEntry` | `route-config.spec.ts:295–358`；`routes/route.spec.ts:474` | 覆盖（界面无编辑入口，design 裁定行为层，T-09） |
| 4.4 | `route-panel.tsx:295` 空态（不渲染表头） | `route.spec.ts:515`；`route-panel.spec.tsx:300` R3 | 覆盖 |
| 4.5 | `routes/route.ts:477` `commitWrite` 同请求重算 | `routes/route.spec.ts:451,513`；`route-store.spec.ts:87` | 覆盖 |
| 5.1 | `route-panel.tsx:122` `judgmentsOf` + 行内状态点 | `route-panel.spec.tsx:218` R1、`:524` R7 | 覆盖 |
| 5.2 | `shared/route.ts:89` 六值；`route-panel.tsx:92–97` 六键 | `route-panel.spec.tsx:270` R2、`:524` R7；`shared/route.spec.ts:147` | 覆盖 |
| 5.3 | host 侧：`index.ts:432` `onRound` → `routeStore.recompute()`；`balance-scheduler.ts:707` | host：`route-store.spec.ts:229`；`route-integration.spec.ts:409,459`。界面侧：无（`route-panel.tsx:177–193` 仅在挂载时取一次） | **部分覆盖（T-01）** |
| 5.4 | `route-panel.tsx:278` `key={entry.id}`、判定按 `entryId` 查表 | `route-panel.spec.tsx:613` R9 | 覆盖（变异不可观测，T-11） |
| 5.5 | `behaviors/route.ts:164` 首个可用即推荐 | `route.spec.ts:415,477`；`route-panel.spec.tsx:524` R7 | 覆盖 |
| 6.1 | `tools/cost-route-pick.ts:91`；`tools/index.ts:24` | `cost-route-pick.spec.ts:172`；`README.md:110` | 覆盖 |
| 6.2 | `shared/route.ts:173` `RouteRecommendation`；`route-store.ts:47` 投影 | `cost-route-pick.spec.ts:196,233`；`shared/route.spec.ts:209` | 覆盖 |
| 6.3 | `RouteVerdict.skipped`；`cost-route-pick.ts:110–115` | `cost-route-pick.spec.ts:254`；`route.spec.ts:497` | 覆盖 |
| 6.4 | `route-store.ts:33,68` 白名单重建 | `cost-route-pick.spec.ts:275,357`；`route-store.spec.ts:135` | 覆盖 |
| 6.5 | `route.ts:185` `entriesEmpty`；工具缺失兜底 `:113` | `cost-route-pick.spec.ts:254,267`；`shared/route.spec.ts:202` | 覆盖 |
| 7.1 | `tools/index.ts:24` 两工具；旧动作文件与旧用例已删 | `cost-route-pick.spec.ts:147,156`；`residual-scan.spec.ts:42,73` | 覆盖 |
| 7.2 | `config-provider-card.tsx` 阈值按 `PROVIDER_WINDOWS` 列裁剪（未改口径） | `residual-scan.spec.ts:80,101,106`；`config-provider-card.spec.tsx:605` C13、`:681` C15b | 覆盖 |
| 7.3 | 同上（阈值输入维持按实例通道窗口） | `config-provider-card.spec.tsx:437` C8、`:496` C11、`:537` C12；`residual-scan.spec.ts:106` | 覆盖 |
| 7.4 | `README.md:9,110,163–164`；`docs/limits/cost-panel.md:25` | `residual-scan.spec.ts:57,67` | 覆盖（README 端点表滞后，T-10） |
| 7.5 | `README.md:134–135`；`docs/limits/cost-panel.md:25` | `residual-scan.spec.ts:42,123` | 覆盖 |
| 8.1 | `routes/route.ts:177` `balanceViewOf` + `getInstanceQuota` 同一读数面 | `route-integration.spec.ts:507`（两处同一 `InstanceQuotaView` 对象，翻转同帧） | 覆盖 |
| 8.2 | `route.ts:116,121` 非 ok / `fetch-failed` → `status-missing` | `route.spec.ts:197,203`（`status=error`）、`:592`（`fetchedAt=0`） | 覆盖 |
| 8.3 | `commitWrite` 同请求收口；`route-panel` 用响应覆盖快照 | `routes/route.spec.ts:451–534`；`route-panel.spec.tsx:322,380` | 覆盖 |
| 8.4 | `route.ts:102` `instance-broken`（先于额度判定） | `route.spec.ts:115,121`（额度健康照跳）；`route-panel.spec.tsx:568,595` | 覆盖 |

## 三、缺口与漂移（逐条，含归属）

- **T-01｜中｜需求 5.3 界面侧缺口：刷新不驱动列表重读。** `route-panel.tsx:177–193` 的 `useEffect` 依赖只有 `[client]`，挂载取一次；卡壳只在限制模式写成功后 bump `routeEpoch` 重挂（`cost-panel-settings-card.tsx:217–254`）；客户端已有的轮询只打 `/state`（`client/behaviors/store.ts:205–220`），不碰 `/route`。故定时刷新/手动刷新虽在 host 侧重算了结论，界面上的条目可用态不会更新，需用户离开再回到该页。无任何 UI 用例覆盖此路径。**归属 LOCAL**（本 spec 缺承接票，tasks.md:160 3.2 遗留已自承「需求 5.3 的定时刷新须有显式承接票（3.x 未覆盖）」，4.x 未补）。
- **T-02｜中｜全局档位来源 design 未定义，且与 `/state` 双口径。** `routes/route.ts:198–218` 取首个实例 provider 的预设，`offPeak:null → 'peak'`；`/state` 同场景落 `'flat'`（同段注释 `:205–206` 自述差异）。`routes/route.spec.ts:868,879` 把现状钉住（并非规格裁定）。**归属 UPSTREAM**（design 缺口，须 spec 层选一项口径）。
- **T-03｜中｜边界：`behaviors/balance-scheduler.ts` 越界改动未登记。** 该文件 +18 行（`onRound` 声明 `:157`、`tick()` 内调用 `:701–713`），既不在 design `### Modified Files`（design.md:161–177），也不在 tasks 2.3 的 `_Boundary`（`behaviors/route-store`）；tasks.md:162 要求「在 design『无事件总线』口径下登记一句红线」，design.md:65 至今只有「拉取式、无事件总线」，未提 `onRound`。回调为可选、缺省 no-op、抛错吞掉，**行为上无外溢**，但登记义务未履行。**归属 LOCAL**。
- **T-04｜中｜design 与实现口径冲突：判定失败时的配置状态。** design.md:553「写入请求参数非法 → 400 + 错误信封，配置保持原值」；实现里判定/覆盖抛错时配置**已是已写入值**且不回滚（`routes/route.ts:459–491` 注释自述、用例 `routes/route.spec.ts:846` 钉住）。tasks.md:161 已把它列为「需 spec 明确」。**归属 UNCLEAR**（要收窄 design 措辞，还是补一条补偿写入口，属裁决项）。
- **T-05｜中｜需求 3.3 字面与 design 判定表冲突。** 需求 3.3 是「额度状态**未明确报告不可用**即继续参与」；design 判定表（design.md:493）规定 `status ∈ {no-credentials, unsupported, error}`（实现另含既有 `disabled`，`shared/types.ts` `BalanceView.status = ChannelCode \| 'disabled'`）**两档同判 `status-missing`**，实现照 design（`route.ts:114–116`）。按需求字面，这些状态在「不可用限制」档下应参与路由。需求 8.2 的「沿用既有降级口径」可支持现实现，但两条需求原文并未显式排除。**归属 UNCLEAR**（需求/design 需对齐一句）。
- **T-06｜低｜`route-config.ts` 注释错误码自相矛盾。** `:30–31`「端点据此回 200 而不是 400」vs `:119`「端点据此回 409」；返回值确实无法区分「未知实例」与「值非法」（`setLimitMode` `:382–395` 两情形同返现状），端点在 `routes/route.ts:576–582,636–639` 自判。行为正确，文本互相打脸（tasks.md:163 已记）。**归属 LOCAL**。
- **T-07｜低｜File Structure Plan 与实际布局不符。** design.md:143–177 未列实际改动/新增：`src/behaviors/balance-scheduler.ts`(+18)、`src/routes/shared/config-write.ts`(+73)、`src/routes/shared/route-face.ts`(+49)、`src/routes/index.ts`(+19)、`src/client/components/settings/route-panel.module.css`（新增 399 行），以及 `tests/routes/route.spec.ts`、`tests/routes/route-integration.spec.ts`、`tests/shared/route.spec.ts`、`tests/client/behaviors/route-api.spec.ts`、`tests/client/i18n/route-locales.spec.ts`、`tests/tools/residual-scan(.ts/.spec.ts)`。**归属 LOCAL**（计划面滞后，不影响功能）。
- **T-08｜低｜design 仍把实例卡画成直连 route-api。** design.md:87/292 的依赖图与组件依赖列 `config-provider-card → route-api`；实现是卡壳承接（`cost-panel-settings-card.tsx:213–260` 写配置 + `:249–254` 触发列表重读，卡本身纯 props，`config-provider-card.tsx:231–238`）。与 tasks 3.3 的裁决一致，但 design 未同步（tasks.md:158 ③ 已提示）。**归属 LOCAL**。
- **T-09｜低｜需求 4.3 的界面编辑入口不存在。** 实现只有行为层 `route-config.updateEntry` 与端点 `op:'update'`，界面无行内编辑。design.md:259/440/519 与原型均把编辑钉在行为层，tasks.md:159 已按 design 权威收口，但需求 4.3 原文仍是「当**用户**编辑某个条目…」。**归属 LOCAL**（需求措辞未同步）。
- **T-10｜低｜README 端点表落后。** `README.md:144–145`「五条端点（2 读 + 3 写）」；实际 7 条（`routes/index.ts:48–60`：state/refresh/instances/instance-item + route 三条）。tasks.md:157 ① 承诺「归 4.x 文档收口」，4.3 只修了 `docs/limits:42`，本条未做。**归属 LOCAL**。
- **T-11｜低｜需求 5.4 的测试强度不足。** R9（`route-panel.spec.tsx:613`）只覆盖「顺序不变」场景；tasks.md:155 ① 自承 `key=index` 变异在顺序不变场景下不可观测，跨刷新重排无用例。**归属 LOCAL**。
- **T-12｜低｜文案清单双真源。** `tests/client/i18n/route-locales.spec.ts` 内嵌 design 文案清单快照，design 增删键时该侧恒绿（tasks.md:166）。本次实测 design 25 键与 `i18n/index.ts` KEY 集合**逐条相等**（无缺、无多），故当前无漂移，风险是守护强度。**归属 LOCAL**。
- **T-13｜低｜design 的 `ChannelCode` 清单不含 `disabled`。** `shared/types.ts` 里 `BalanceView.status = ChannelCode \| 'disabled'`（本次未改，属既有事实），design.md:48、55 的枚举清单与 Revalidation Triggers 只写五值，`route.ts:13–14` 注释却按包含 `disabled` 实现。**归属 UPSTREAM**（design 文档补一枚值）。
- **T-14｜低｜单家刷新不触发重算。** `refreshProvider`（`balance-scheduler.ts:757–763`）不经 `tick`，实例形态下直接返回快照。设计上「无新数据」成立，但属未登记的口径（tasks.md:162 ③）。**归属 LOCAL**。
- **T-15｜低｜设置卡挂载期两次 `GET /route`，F1 用例写死调用次数 3。** tasks.md:158 ① 已记；读取面一改即连带红。**归属 LOCAL**。
- **T-16｜信息｜需求 3.2 措辞与阈值语义。** 需求写「任一窗口**达到**其阈值」，实现是「剩余**严格小于**阈值才跳过」（`quota.ts:192–197`「恰好等于阈值算可用」），与 design 判定表 `<` 一致。建议把需求措辞收紧为「低于下限」。**归属 UNCLEAR**（措辞层）。

## 四、归属判断汇总

| 归属 | 条目 |
| --- | --- |
| LOCAL（本 spec 收口遗漏/文本缺陷） | T-01、T-03、T-06、T-07、T-08、T-09、T-10、T-11、T-12、T-14、T-15 |
| UPSTREAM（design/需求文档缺口，需 spec 层裁定） | T-02、T-13 |
| UNCLEAR（需裁决口径） | T-04、T-05、T-16 |

## 五、建议 DECISION 倾向

**NO-GO**（本轮不可交付），理由按权重：

1. **需求 5.3 端到端未满足**（T-01）：定时/手动刷新只在 host 侧重算，界面无重读触发、无一条 UI 用例。这是唯一真缺口，且 tasks.md 已自承「须有显式承接票」而未开票——属范围遗漏，不是实现细节。
2. **两项口径须先裁定**：全局档位来源（T-02，`peak`/`flat` 双口径会让「仅闲时」条目在混装实例下被误判 `out-of-window`）；判定失败时配置是否回滚（T-04，design 与实现相反）。裁定前 5.1 的「设计端到端对齐」不可能给出 GO。
3. **需求 3.3 字面与设计判定表相左**（T-05）：`error` / `no-credentials` / `disabled` 在「不可用限制」档下按需求应参与、按 design 应跳过。需一句裁定，否则验收时两边都能自证。
4. 边界违规（T-03）属登记义务缺失，不阻塞功能，但与 T-02/T-04 同属「design 未收口」的一类，宜与裁定同批落笔。

若控制器裁决「5.3 的界面刷新属后续特性、T-02/T-04/T-05 按 design 现状认可」，则本案可降为 `MANUAL_VERIFY_REQUIRED`，缺的要件是运行时冒烟（`pnpm smoke` 在本机缺 dsh CLI，恒不可得）与 5.1–5.3 的收尾任务。
