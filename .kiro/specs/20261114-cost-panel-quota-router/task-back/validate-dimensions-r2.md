# 校验复核（第 2 轮）· 20261114-cost-panel-quota-router

复核对象：`task-back/validate-dimensions.md`（第 1 轮 NO-GO，T-01…T-16）＋ `task-back/impl-fix-validate.md`（整改回执，声称只修 7 条）。
复核方式：自跑 `git status --porcelain -uall` 与 `git diff` 读真实改动；对 T-01 独立做两次变异；不跑全量套件（控制器另跑全量门禁）。

工作区实测改动面（9 项，其中 2 项为本轮新增的报告文件）：

```
 M .kiro/specs/20261114-cost-panel-quota-router/design.md
 M packages/dsh-cost-panel/README.md
 M packages/dsh-cost-panel/src/behaviors/route-config.ts
 M packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx
 M packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx
 M packages/dsh-cost-panel/tests/client/components/settings/route-panel.spec.tsx
 M packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx
?? .kiro/specs/.../task-back/impl-fix-validate.md
?? .kiro/specs/.../task-back/validate-dimensions.md
```

## 一、结论速览

- **本轮 7 条整改：全部验实**（T-01/T-03/T-06/T-07/T-08/T-10/T-14，无一条仅文本虚报）。
- **需求覆盖：40/40 完全覆盖**（第 1 轮唯一的部分项 5.3 已转覆盖，且有变异可杀的双用例守护）。
- **剩余项：T-02 / T-04 / T-05 / T-09 / T-13 / T-16 仍成立**（文件面零改动，证据行未变）；另 **T-11 / T-12 / T-15 亦仍成立**（第 1 轮报告列过，本轮回执未列入未修清单，属漏记）。
- **越界：无**。`requirements.md` / `tasks.md` / `spec.json` 零改动。
- 剩余阻断全部是「须 spec 层裁定 / 文档收口」，**不再有实现缺陷**。

## 二、逐条复核（本轮 7 条）

| 条目 | 结论 | 复核证据 |
| --- | --- | --- |
| T-01（需求 5.3 界面侧刷新） | **已修实** | `route-panel.tsx:176` 新增 `const refreshTick = useCostPanelState()`，读取 effect 依赖由 `[client]` 改为 `[client, refreshTick]`（`:204`）；`cost-panel-settings-card.tsx:218` 在 `await api.postRefresh()` 成功分支内 `if (liveRef.current) setRouteEpoch(prev => prev + 1)`（失败分支不 bump）。**无新造定时器/事件总线**：`behaviors/store.ts` 未在改动面内（轮询 `setInterval` 在 `store.ts:214` 既有，订阅位 `store.ts:370,384` 既有），`balance-scheduler.ts` 亦未动。变异双杀见 §五。 |
| T-03（`balance-scheduler.ts` 越界未登记） | **已修实** | `design.md:65` 就地补写唯一外溢触点 `onRound?`（`finally` 内、缺省 no-op、抛错吞掉、不新增定时器/订阅面）；`design.md:124` 文件树与 `:188` Modified Files 各补一条，与 tasks 2.3 要求的「在无事件总线口径下登记一句红线」对齐。 |
| T-06（`route-config.ts` 错误码自相矛盾） | **已修实** | 三处统一为「端点自判 409 / 形状非法 400」：块注释 `:30–32`、`setLimitMode` 文档 `:120`、写入口行内注释 `:387`。`rg '回 ?200'` 在该文件**零命中**，无「回 200」残留；`routes/route.ts:611,637` 的端点自判实现与之同口径。 |
| T-07（File Structure Plan 滞后） | **已修实** | 第 1 轮点名的 11 项全部补齐：`design.md:124`（balance-scheduler）、`:129`（routes/index.ts）、`:132`（route-face）、`:133`（config-write）、`:141`（route-panel.module.css）；测试面 `:168–174` 补 `tests/routes/route.spec.ts`、`route-integration.spec.ts`、`tests/shared/route.spec.ts`、`tests/client/behaviors/route-api.spec.ts`、`tests/client/i18n/route-locales.spec.ts`、`tests/tools/residual-scan.ts` + `.spec.ts`。 |
| T-08（design 仍画实例卡直连 route-api） | **已修实** | `design.md:87–88` 流程图改为 `config-provider-card（纯 props）--> SHELL --> API`，旧边 `UI2 --> API` 已删（无新旧并存）；`:311` 组件依赖列改为「卡壳 `cost-panel-settings-card`(P1)：映射读写与重读触发都在卡壳」。全文件已无 `config-provider-card → route-api` 的表述。 |
| T-10（README 端点表落后） | **已修实** | `README.md:151–159` 表体 9 行 = 7 条路由（`state`/`refresh`/`instances` GET+POST/`instances/<id>` PATCH+DELETE/`route` 三条），与 `routes/index.ts:48–60` 逐条一致（该处 7 个 `make*Route`）；`kind` 归类核对：`exact` ×6（state、refresh、instances、route、route/entries、route/limit-mode）、`prefix` ×1（instance-item），与 README 的 exact/prefix 两句相符。`rg '五条|2 读 \+ 3 写'` 在 README 与 `docs/limits/cost-panel.md` **零命中**。 |
| T-14（单家刷新不重算未登记） | **已修实** | `design.md:410` 就地补写：`refreshProvider` 不经 `tick`、实例形态下直接返回当前快照、无新数据即无结论可重算。 |

就地改写纪律：`design.md` 全量扫描「补丁/此前口径/本次修订/修订说明/旧说法/已废弃口径」零命中（唯一命中 `:503` 是「恢复原口径」的既有语义，与本轮无关）——无补丁段落、无新旧两说并存。

## 三、剩余项复核（未修 = 仍成立）

| 条目 | 归属 | 现状 | 结论 |
| --- | --- | --- | --- |
| T-02 全局档位来源未定义、与 `/state` 双口径 | UPSTREAM | `routes/route.ts` 零改动；取首实例 provider 预设、`offPeak:null → 'peak'`，`/state` 同场景 `'flat'` | 仍成立（须 spec 层选口径） |
| T-04 判定失败时配置状态：design 与实现相反 | UNCLEAR | `design.md:573`「写入请求参数非法 → 400 + 错误信封，配置保持原值」原样；实现仍无回滚 | 仍成立（设计行号由 553 漂到 573，措辞未变） |
| T-05 需求 3.3 字面与 design 判定表冲突 | UNCLEAR | `design.md:513` 仍规定 `status ∈ {no-credentials, unsupported, error}` 两档同判 `status-missing`；`requirements.md` 零改动 | 仍成立 |
| T-09 需求 4.3 界面编辑入口不存在 | LOCAL | 界面仍无行内编辑；`requirements.md` 4.3 原文未同步 | 仍成立 |
| T-13 design 的 `ChannelCode` 清单缺 `disabled` | UPSTREAM | `design.md:48` 仍列五值（`ok`/`no-credentials`/`unsupported`/`unauthorized`/`error`），`:55` Revalidation Triggers 同 | 仍成立 |
| T-16 需求 3.2「达到其阈值」措辞硬于实现 | UNCLEAR | `requirements.md` 3.2 零改动；实现仍「剩余严格小于阈值才跳过」 | 仍成立 |
| T-11 R9 只覆盖顺序不变场景 | LOCAL | `route-panel.spec.tsx:615` 的 R9 未动 | 仍成立 |
| T-12 文案清单双真源 | LOCAL | `tests/client/i18n/route-locales.spec.ts` 不在改动面 | 仍成立 |
| T-15 用例写死 `getRoute` 调用次数 | LOCAL | `settings.spec.tsx:1728` 仍 `toHaveLength(3)`；本轮 **F3 又新增一处硬编码 `toHaveBeenCalledTimes(3)`**（`:1070`），脆弱面 +1 | 仍成立且轻微加重 |

> T-11/T-12/T-15 虽未被整改回执列入「未修清单」（回执只列 T-02/T-04/T-05/T-09/T-13/T-16），但它们同样未修，裁决时应一并计入。

## 四、需求覆盖重算

- 第 1 轮：39/40（5.3 部分覆盖）。
- 本轮：**40/40 完全覆盖**，矩阵唯一「部分覆盖」项 5.3 转「覆盖」。
- 5.3 的转覆盖依据（不是文本改口，是行为 + 用例 + 变异）：
  - 实现位：`route-panel.tsx:176,204`（订阅 store 快照为节拍）、`cost-panel-settings-card.tsx:218`（手动刷新成功 bump `routeEpoch`）＋ 既有 host 侧 `onRound → routeStore.recompute()`。
  - 测试位：`route-panel.spec.tsx:698` **R10**「定时轮询与手动刷新各写一次快照 → 各重读一次，行状态随之更新」（断言 `getRoute` 1→3 次 **且** 行文案由 `routeRecommended` 变 `routeSkipUnavailable`）；`settings.spec.tsx:1030` **F3**「刷新成功后路由列表重读一次」（断言 2→3 次 **且** 行文案换新结论）。
- 两条用例都不是「只数次数」：行状态断言与次数断言同时在场，且 R10 的次数断言可区分「只接住一条触发」（2 次即红）。

## 五、T-01 变异取证（独立做，非采信回执）

| 变异 | 改动 | 结果 | 还原 |
| --- | --- | --- | --- |
| M1 移除重读依赖 | `route-panel.tsx:204` `[client, refreshTick]` → `[client]` | `vitest run tests/client/components/settings/route-panel.spec.ts` **RC=1**，`1 failed \| 14 passed`，死的是 `R10 … 各重读一次，行状态随之更新` | sha256 与变异前一致（RESTORE1_HASH_OK=yes） |
| M2 移除卡壳 bump | 删 `cost-panel-settings-card.tsx:218` 的 `setRouteEpoch` 行 | `vitest run tests/client/components/settings/settings.spec.tsx` **RC=1**，`1 failed \| 44 passed`，死的是 `F3 刷新成功后路由列表重读一次` | sha256 与变异前一致（RESTORE2_HASH_OK=yes） |

基线（变异前同两条命令）：`route-panel.spec.ts` RC=0，**15 passed**；无红。还原后 `git status --porcelain -uall` 与变异前逐字相同（7 M + 2 ??），未污染工作区。

## 六、越界检查

- `requirements.md` / `tasks.md` / `spec.json`：**零改动**（`git status` 三项均不在列表）。
- 改动面全部落在回执声明的 7 个文件内；`behaviors/store.ts`、`balance-scheduler.ts`、`routes/**`、`shared/**` 均未动——7 条整改没有顺手改实现。

## 七、观察项（不阻塞，供裁定参考）

1. `design.md:283` 需求追溯表仍把 5.3 的实现位写成只 `route-store.ts`。`:463` 已补界面侧说明，故不构成新旧两说，但追溯表与正文详略不一致——若要一并收口，改这一行即可。
2. R10 的假 client 对第 2 次及以后的 `getRoute` 恒返「新结论」，故「行状态变化」无法归因到某一条具体触发；次数断言（1→3）独立承担了归因责任，当前够用，但若将来需要区分两条刷新各自的效果，需按触发分别设桩。
3. F3 新增的 `toHaveBeenCalledTimes(3)` 复刻了 T-15 的脆弱形态（读取面一改即连带红）。

## 八、DECISION_HINT

```
DECISION_HINT: NO-GO
```

理由：本轮 7 条整改全部验实、覆盖达 40/40，**实现面已无可挑剔**；但 T-02（档位双口径，会让「仅闲时」条目在混装实例下被误判 `out-of-window`）、T-04、T-05 三条口径仍未被裁定，且 T-02 属真实行为不一致而非纯文本问题——裁定前不能声明 GO。

降级路径（满足其一即可从 NO-GO 收敛）：
- 裁定 T-02/T-04/T-05 三项口径（采纳现状或指定改法），并明确接受或补做 T-09/T-13 两处文档、T-11/T-12/T-15/T-16 四项低风险项；
- 若上述裁定完成，剩余唯一要件是运行时冒烟（`pnpm smoke`，本机缺 dsh CLI，恒 `MANUAL_VERIFY_REQUIRED`），届时可转 `MANUAL_VERIFY_REQUIRED`。
