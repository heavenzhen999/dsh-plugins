---
- STATUS: APPROVED
- VERDICT: APPROVED
- TASK: 10.3 删除流程与空态回归
- RC: TYPE=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0（还原后复跑同值）
- EVIDENCE: task-back/review-10.3.log
---

## 目录
- 一、必查清单逐条判定
- 二、「重读失败不回滚」的结论
- 三、两条待裁决意见
- 四、`design.md` 文案清单核对
- 五、变异实验（6 条复现 + 3 条自造）
- 六、还原证明
- 七、门禁
- 八、机械检查
- 九、发现与级别
- 十、放行结论

## 一、必查清单逐条判定

| # | 必查项 | 判定 | 实测判据（我自己跑出来的） |
| --- | --- | --- | --- |
| 1a | 链路是否「先落删除 → 再 drop → 再重读」 | **属实** | `cost-panel-settings-card.tsx:301-322` 逐行读：`.removeInstance(id).then(async () => { store?.dropInstance(id); await store?.reload(); … })`；`instance-item.ts:61-67` 的 DELETE 在 `persist()` 内 `await deps.writeConfigProviders(next)` 之后才 `sendJson(200)`，`config-write.ts` 的写缝只在 `editor.edit` resolve（= 原子写盘 + reconcile 完成）后 resolve ⇒ 200 到客户端时删除已经落库。顺序无闪：drop 后 `instances` 已是删后的集合，`reload()` 在途期间三面读的都是这一份，不出现「删了又回来」；反过来「先重读再 drop」才闪（见 X2：重读失败时卡留在列表上 = 需求 3.3 禁止的形态）。 |
| 1b | `store.dropInstance` 是否必要、是否与 10.1 单一投影冲突 | **必要，不冲突（附一条 FYI）** | X2 实测：把 `dropInstance` 改成空操作后 **D4 转红**（`expected { store: 2, cards: 2, …(3) } to deeply equal { store: 1, cards: 1, …(3) }`，1353 passed / 1 failed）——只靠重读时，重读一失败卡就留在列表而磁盘已删。冲突面：`instances` 现有三个写入点（`store.ts:225` poll、`:268` refresh 应答、`:309` drop），drop 是**只减不改**的投影，删除依据是同一份权威 DELETE 200，不是第二套重算判据，故不构成 10.1 所说的「同一结论两处各算一遍」；`dropInstance` 也只动 `instances` 一个字段。 |
| 1c | 重读失败取「留空 + 报错」不回滚，对不对 | **对；造不出「卡没了服务端还在」** | 见第二节。 |
| 2 | 空态「同帧」是否真证明「同一帧两处都是空态」 | **口径成立，措辞应降级（FYI）** | `facesSnapshot()`（`delete-chain.spec.tsx:449-463`）是一次同步读五项（store 长度 / 卡数 / `data-instance-empty` / `data-strip` / 标注数），函数体内无 `await`、无 `act` ⇒ 断言的是**同一断言时刻**两处皆空，比两次 `await` 各断一边强。但 M3 的判别力来自「额度条永久用挂载快照」，不是「慢一帧」：我自造 X3（`instances={useDeferredValue(state.instances)}`，真·慢一次提交）实测 **1354 全绿**——即该判据对「瞬时滞后、最终收敛」不敏感，只对「不收敛」敏感。对需求 3.2 的可观察口径（不会一空一有）足够，但回执里的「同帧」应读作「同一断言时刻」，不是「同一 React 提交」。`useCostPanelState` 是 `useSyncExternalStore`（`store.ts:367`），两面同一 store 通知、同一批次提交，实践上不会出现一次提交只更新一面。 |
| 3 | 失败分支三元组能打红「半删除」；提示落点；i18n 双补 | **成立（落点属增补，见九-2）** | M2（失败也摘卡）实测 D3 转红：`expected { store: 1, cards: 1, …(3) } to deeply equal { store: 2, cards: 2, …(3) }`；M6（不出提示）实测 D3 转红：`expected null not to be null`。D3 的四项一起断：实例仍在（三处都是 2、原序）、卡面读数逐字不变、`role=alert` 文案逐字等于 `fill(zh[KEY.instanceDeleteFailed],{code:'write-failed'})`、三元组 `[2,2,2]` 且失败不重读。i18n：`i18n/index.ts:120,122`（KEY）、`:244-245`（zh）、`:346-347`（en），我脚本核过 zh/en 键集 82/82 全等、两键两侧占位符都是 `{code}`，`fill`（`settings-model.ts:110-112`）用的就是 `/\{(\w+)\}/g`。 |
| 4 | 其他实例取值不变是否深比较 | **是，但可再强一档（FYI）** | D1 ④ 用 `toEqual` 比 `quota`（status / fetchedAt / 三窗口）与 `thresholds`、`toBe` 比 `label`；`aliveBefore` 取删除前的 store 对象、`aliveAfter` 取重读后的新对象，故是跨快照深比较而非同一引用自比。M5 实测：在端点里改存活实例的 `thresholds.rollingMinAvailablePercent` 后 D1 转红（`expected { rollingMinAvailablePercent: 1, …(2) } to deeply equal {...}`），证明判别力。未覆盖的字段（`credentialRef` / `kind` / `sourceProviderId`）由既有端点用例 `tests/routes/instances.spec.ts:712-720` 的字节级相等兜底。 |
| 5 | 2→1→0 逐档 | **成立** | D2 每档 `facesSnapshot` 整对象相等（2→1→0）+ 每档 `stateReads` 恰加一；终态另断两处空态文案**同键** `zh[KEY.instanceEmpty]`、`data-strip-empty-link` = `zh[KEY.instanceToSettings]`、`persisted()` 长度 0、详情段为 `[]`。用例全程不调 `store.start()`，无定时器噪声 ⇒ 「恰加一」可归因到删除链路自己那次读。 |
| R1 | 真实链路 | **是** | `bootChain()`：真 `makeRoutes` × 真 `createConfigProvidersWriter` × 真 `createApiClient`（只把 `fetch` 换成打进同一张路由表的管道）× 真 `createCostPanelStore` × 真 `CostPanelSettingsCard` + 真 `SidebarStripPanel` + 真详情弹层。宿主侧只有两处替身（`configEditor.edit` 的内存落点、`getInstanceQuota` 的读数表），与 10.2 的教训（组件级假 props 空转）不同——删除是点卡上的真删除钮（`[data-head-part="delete"]`）走完全链。 |
| R2 | 机械项 | **全部通过** | 见第八节。 |

## 二、「重读失败不回滚」的结论

**结论：这个形态造不出「卡没了服务端还在」。** 依据三段：

1. **进 drop 的唯一闸门是 DELETE 2xx**。端点 `instance-item.ts:31-43` 的 `persist()` 里，写缝缺失或 `writeConfigProviders` 抛错一律 `500`（`write-failed`）；`config-write.ts` 的写缝只在 `editor.edit` **resolve 后**才返回，而 `edit` 内部是「原子写盘 → `reconcileProfilePatches`，抛错则把原文件写回再抛」（该文件模块头已记该宿主契约）。客户端侧 `api.ts:410-447` `fetchJson` 对 `!response.ok` 直接 `throw new ApiError` ⇒ **服务端没删成功 ⇒ `removeInstance` reject ⇒ 不进 drop 分支**（D3 实测：写缝失败后三处都是 2 条、顺序不变、卡面读数不变）。故「本地摘了但磁盘还在」没有产生路径（X2 反向验证过：真把 drop 去掉，反而出现的是「卡留住而磁盘已删」，被 D4 抓住）。
2. **重读失败不回滚是对的**：DELETE 200 已确立删除，回滚等于把已删实例放回列表 —— 正是 3.3 要禁的形态。D4 实测：重读失败后三处一致 1 条、`persisted()` 1 条、存活条读数仍在，说明「留空」不是「干脆不读」（`stateReads` 恰加一）。
3. **残余暴露在反方向，且自愈**：客户端把「已提交但回执不可用」误判为失败时，卡会**留在列表里而磁盘已删**——三条窄路径：①2xx 但响应体不合 `fetchInstanceList` 约定（`api.ts:454-461` 抛 `invalid-response`）；②`persist()` 在 `sendJson` 前 `buildInstanceListResponse` 抛错导致响应不结束、客户端 5s 超时（`api.ts:412-414`）；③双击删除按钮（`config-provider-card.tsx:389` 只接壳的 `disabled`，不带删除自身的在途锁），第二次命中 `404 instance-not-found`。三条都靠下一次 `/state` 成功轮询自愈（`DEFAULT_REFRESH_MS = 300_000`，见 `limits/cost-panel.md` 的已知重挂条目），且都落在 3.3「删除请求未能完成 → 保留实例并提示原因」的字面口径内。**不要求本票修改**（见九-3/4）。

## 三、两条待裁决意见

**① 判据用 `store.status` 还是把 `reload()` 改成 `Promise<boolean>`：留 `status`（推荐）。**
理由：`status` / `lastError` 是 `CostPanelState` 上**已经有**的字段（`store.ts:41` 与其注释），本票是它们的第一个消费面（我全包 grep 过：`lastError` 此前零 UI 消费）；改签名会牵动 4 处替身 + `client-inject.spec.ts` 的公开面断言，收益仅是「因果更直白」，与本仓「最小可用、不为小需求加抽象」的取向相反。可靠性我实测过：`reload()` 先等在飞轮询结束再自己发一次读（`store.ts:296-304`），`pollBalances` 成功恒写 `ready`、失败写 `error`（`:219-234`），且 `balanceInFlight` 守卫挡住重叠 ⇒ `await` 返回后读到的就是**这一次**的结果；X1（把判据改成永不成立）实测只有 D4 转红（`expected undefined to be 'alert'`），证明这条判据被 D4 单独钉住、不是恒真。唯一可改进处是「语义混同」（`error` 也代表上一次轮询失败），但已被 `await` 的顺序消掉，注释也已写明。

**② `docs/limits/cost-panel.md:43` 的「client 侧 store 是否自动重读未证实」：接受 defer 到 10.4，但须点名承接。**
理由：①该文件不在 10.3 票面，且 10.4 票面明写要重写这份「已知限制」的实例化条目，两处各改一次同一段 = 违反「就地改写、同一事实不得新旧并存」；②这句话现在可判定的部分已确凿：新增（`cost-panel-settings-card.tsx:279`）与删除（`:309`）**各显式触发一次 `store.reload()`**，D1/D2/D4 用 `stateReads` 计数钉住。建议 10.4 把该句改为：「③client 侧 store 的自动重读**已证实**——新增与删除各触发一次 `store.reload()`（`cost-panel-settings-card.tsx:279` / `:309`，由 `tests/client/components/settings/delete-chain.spec.tsx` 的 D1/D2/D4 与 `add-instance-chain.spec.tsx` 计数钉住）；仍**未证实**的是重挂本身带来的影响（面板是否短暂回到首帧骨架态）——重挂路径无单测，本项维持已知限制。」这样「重读」与「重挂影响」两件事分开，不把已证实的留在「未证实」里，也不假装重挂已验证。

## 四、`design.md` 文案清单核对

`design.md:264-266` 的「文案键（i18n）」清单逐字核对：**缺 `instanceDeleteFailed` 与 `instanceReloadFailed` 两个键**（清单现有 14 个键，止于 `instanceCredentialMissing`；`grep instanceDeleteFailed design.md` 零命中）。按任务口径：**事实是缺键，控制器同步 design.md 即可**，不构成本票的实质缺陷（代码侧 zh/en 双补齐全且占位符一致，见一-3）。同段落还缺 `instanceBrokenNote` / `instanceCredentials`（早前票引入，非本票引入，一并提给控制器按需补）。

## 五、变异实验（6 条复现 + 3 条自造）

全部：语法有效（日志中无 `PARSE_ERROR` / `SyntaxError` / `Failed to load`）→ 失败均为 `AssertionError` → `cp` 备份覆盖还原 → `cmp` 逐字节通过。

| # | 文件:行（变异前） | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 失败原因 |
| --- | --- | --- | --- | --- | --- |
| M1 | `cost-panel-settings-card.tsx:309` | `await store?.reload()` → `// M1: 删掉删除后的自动重读…` | D1 / D2 / D4 | 3 | `expected 1 to be 2`（×3） |
| M2 | 同文件 `:317-318` | catch 内加 `getCostPanelStore()?.dropInstance(id)` | D3 | 1 | `expected { store: 1, cards: 1, …(3) } to deeply equal { store: 2, cards: 2, …(3) }` |
| M3 | `sidebar-strip-panel.tsx:47,136,145` | 挂载时 `useRef(state.instances)` 快照 | D1 / D2 / D4 + C5 / S2 / S2c | 6 | `expected 1 to be 2`、`读数/实例名应已更新: expected '实例甲' to be '实例乙'` |
| M4 | `instance-strip-card.tsx:369` | `data-strip="empty"` → `"quota"` | D2 + E1 / S1c / D6 / D7 / D10 / G5 | 7 | `expected <button …> to be null`（×3） |
| M5 | `instance-item.ts:65` | `filter(...)` → `filter(...).map(... thresholds.rollingMinAvailablePercent = 1)` | D1 + routes 2 条 | 3 | `expected { rollingMinAvailablePercent: 1, …(2) } to deeply equal {...}` |
| M6 | `cost-panel-settings-card.tsx:318` | `setNote(fill(t(KEY.instanceDeleteFailed), …))` → `void reason` | D3 | 1 | `expected null not to be null` |
| X1 | 同文件 `:313` | `snapshot.status === 'error'` → `'idle'`（判据永不成立） | D4 | 1 | `expected undefined to be 'alert'` |
| X2 | `store.ts:306` | `dropInstance` 体改成 `return`（空操作） | D4 | 1 | `expected { store: 2, cards: 2, …(3) } to deeply equal { store: 1, cards: 1, …(3) }` |
| X3 | `sidebar-strip-panel.tsx:47,136,145` | `instances={useDeferredValue(state.instances)}`（真·慢一次提交） | **无** | **0** | 1354 全绿 ⇒ 「同帧」判据对瞬时滞后不敏感（见一-2） |

六条复现的失败数与实现者回执**逐条相等**（3 / 1 / 6 / 7 / 3 / 1），红掉的用例集合也相同；回执诚实性通过。唯一措辞偏差：M3 被描述为「额度条慢一帧」，实测是「永久用挂载快照」——判别力更强，但结论文字该改口径（X3 是它抓不到的那一类）。

## 六、还原证明

每条变异后 `cmp <mutated> <bak>` 全部通过，最终工作区与评审开始时一致：

```
M1 cost-panel-settings-card.tsx:cmp=True
M2 cost-panel-settings-card.tsx:cmp=True
M3 sidebar-strip-panel.tsx:cmp=True
M4 instance-strip-card.tsx:cmp=True
M5 instance-item.ts:cmp=True
M6 cost-panel-settings-card.tsx:cmp=True
X1 cost-panel-settings-card.tsx:cmp=True
X2 store.ts:cmp=True
X3 sidebar-strip-panel.tsx:cmp=True
```

一次中途失败记录（诚实交代）：M3 首次因锚点不唯一（`instances={state.instances}` 在挂载面与详情弹层各一处）在 `assert` 处中断，文件停在半改状态；我 `cp /tmp/mut-10-3/sidebar-strip-panel.tsx.bak` 覆盖还原并用 `cmp` 确认逐字节相同、`git diff --stat` 该文件为空后，改用带上下文锚点重跑。全程未用 `git checkout` / `restore` / `stash` / `reset`。

`git status --porcelain -uall` 评审前后同值：8 个 `M`（store.ts / i18n/index.ts / 模块 CSS / settings-card.tsx / 4 个替身 spec）+ 2 个 `??`（impl-10.3.md / delete-chain.spec.tsx）；`tasks.md` 零改动（`:231` 仍是 `- [ ] 10.3`）。

## 七、门禁

工作区原样跑一遍、9 条变异全部还原后**再跑一遍**，两次同值：

| 门禁 | RC（前） | RC（后） |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 0 |
| `pnpm -C packages/dsh-cost-panel test`（全包，无过滤） | 0（57 文件 / 1354 例 passed） | 0（1354 passed） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | 0 |
| `pnpm lint` | 0 | 0 |
| `pnpm fmt:check` | 0 | 0 |
| `pnpm check:repo` | 0（扫描 18 段 / 9 包） | 0 |

## 八、机械检查

| 检查 | 结果 |
| --- | --- |
| 新增 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX` | 0（5 个改动/新增文件 grep 零命中） |
| `R-1-CM-TYPE-2`（`as never`） | 0（grep 零命中；`pnpm lint` 的 `dsh/no-as-never` 未报） |
| `R-1-CL-I18N-4`（样式落点） | 通过：新类 `.listNote` 落在同名 `cost-panel-settings-card.module.css`；`check:repo` 与 `lint` 均 0 |
| `R-2-CM-PKG-3`（`src/client` 目录/根文件白名单） | 通过：本票未新增目录或根文件；`check:repo` 的 `halves` 段 0 命中 |
| 新样式无字面色值 | 通过：`--dcp-sp-8` / `--dcp-fs-12` / `--dcp-muted`，无 `#..` / `rgb(` / `hsl(`；`line-height: 18px` 与相邻 `.rowNote`（`:448-452`）逐值同族 |
| 文案零硬编码 | 通过：两处提示都走 `t(KEY.…)` + `fill`；`'unknown-error'` 是原因码兜底，不是界面文案 |
| 密钥/凭据 | 无新增；`credentialRef` 未进日志或提示 |
| `tasks.md` 勾选 | 未改（`:231` 仍 `- [ ] 10.3`） |

## 九、发现与级别

1. **（Suggestion）失败提示的生命周期**：`deleteNote` 只在**下一次删除开始时**清空（`:304`），既没有 `refreshNote` 那种 TTL 自清，也不在随后的成功轮询/手动刷新时消失。后果：一次「重读失败」提示会一直挂着，而此时读数早已补齐 —— 与回执自己引用的「同一事实不得新旧并存」相冲。建议：跟随 `refreshNote` 的驻留策略，或订阅 `state.status` 回 `ready` 时清空。
2. **（Suggestion）失败提示的形态需登记**：`design/cost-panel-sidebar/*.html` 里没有删除失败这一形态（`grep '删除失败|重读失败|alert'` 零命中），`design.md` 的 `Error Handling` 表（`:278`）只写「UI 提示失败原因」未定形态 ⇒ 列表级 `<p role="alert" data-instance-delete-note>` + `.listNote` 属**增补**，应按仓内惯例进 `docs/todo/<日期>-<主题>.md`（对照 `20261117-cost-panel-strip-collapsed.md` 一类的登记法）。回执第四节只解释了取舍，未登记。
3. **（Suggestion）双击删除会留下假失败提示**：删除钮只接壳的 `disabled`（`config-provider-card.tsx:389`），没有删除自身的在途锁；删除成功前再点一次 → 第二次命中 `404 instance-not-found` → 列表区出现「删除失败：instance-not-found」，而删除其实成功了。低成本处置：catch 里对 `instance-not-found` 静默（目标已不在），或按 id 记在途集合禁用按钮。
4. **（FYI）反方向的「卡留住而磁盘已删」三条窄路径**（见二-3）：均由下一次 `/state` 成功轮询自愈，本票不要求改；但若后续要把 3.3 收得更紧，可考虑对 `invalid-response` / `timeout` 这两个「可能已提交」的错误码也补一次重读（代价：D3 的「失败不重读」口径要一并调整）。
5. **（FYI）先 drop 后 reload 的一次回弹**：`reload()` 会**先等**在飞轮询结束（`:301-302`），若删除完成的那一刻恰有一次轮询在飞，那次轮询的 `/state` 快照可能早于删除落盘，于是被删的卡在 store 里回弹一帧，随后被本次重读再摘掉。窗口极小、自愈；不建议为此调换顺序（先读后摘换来的是「重读失败时卡留住」，即 X2 的形态）。
6. **（FYI）M3 的口径**：见第五节末——「慢一帧」应改为「永久挂载快照」；「同帧」应读作「同一断言时刻」。两者都不影响本票判定，但回执措辞应校正，免得后续票照抄一个已被 X3 证伪的判据解释。
7. **（FYI）每次删除两次 store 通知**（drop + reload）⇒ 三面各渲染两次；`instances` 的写入点从两处变成三处，回执已登记、未做合并。可接受。

## 十、放行结论

四条票据条款都有真实链路上的可观察断言钉住（3.1 → D1、3.2 → D2、3.3 正反两态 → D3/D4），10.1 留下的「删除后不重读」欠账确有其事且已补齐，六项门禁全绿、9 条变异判别力实测成立、回执诚实。无实质缺陷；第 1–3 条为 Suggestion，第 4–7 条为 FYI，均不阻断本票。

**可放行**（`APPROVED`）。控制器需同批处理两件外部事项：补 `design.md:266` 的两个文案键；把 10.4 对该句的改写点名承接。
