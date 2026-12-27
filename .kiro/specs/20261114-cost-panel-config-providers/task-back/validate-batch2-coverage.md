# 需求覆盖矩阵（批次 2 · 任务 17.1 的一个维度）

- 特性：`20261114-cost-panel-config-providers`
- 本批已完成任务：12.1 / 12.2 / 13 / 14.1 / 14.2 / 14.3 / 15.1 / 15.2 / 16.1 / 16.2（1–11 为上一批已交付历史任务，其实现仍在库中，作为既有覆盖来源）
- 校验方式：只读。逐条读实现位与用例断言体（不按任务标题/用例名判定），起点为 `task-back/remap-batch2.md`，其落点**逐条独立复核**（后续任务改过代码：`state-provider-candidates.spec.ts` 的 E1–E7 行号已后移，`add-provider-dialog.spec.tsx` 新增 15.1/15.2 组，13/14.x 新增多份 spec）
- 复判轮：整改提交 `f6a619e`（需求 2.7 / 2.2 就地改写，只动文档不动 `src/**` `tests/**`）后对本文件做了一次复判——2.7 / 2.2 两行已替换为复判结论，缺口清零，过程见 §2.1 与 §3 第 15–16 条，结论见 §4
- 实现位路径均相对 `packages/dsh-cost-panel/`
- 未重跑全量套件（属 17.1 的全量门维度）；`task-back/validate-batch2.log` 中 `pnpm check:all` 的 cost-panel 段已见 `settings / config-provider-card / delete-chain / recovery-three-face / discovery-convergence / instances-integration` 等文件通过

## 1. 矩阵（43 条）

| 需求 ID | 需求摘要 | 实现位 | 测试位 | 判定 |
| --- | --- | --- | --- | --- |
| 1.1 | 点「新增」打开配置弹窗 | `src/client/components/settings/cost-panel-settings-card.tsx:420`（`data-instance-add` 行；可写时 onClick 置开，不可写时 `disabled`）；弹窗挂载同文件 `:455-457` | `tests/client/components/settings/settings.spec.tsx:1207` A4（写面关时不可点且无 dialog；可写时点击后 `role=dialog` 出现） | 满足 |
| 1.2 | 两级选择：候选 provider + 额度类型，且类型必须显式手选、不预填不推断 | `src/client/components/settings/add-provider-dialog.tsx:116-117`（两个独立状态，初值空串）、`:119-125`（`ready` 双闸 + confirm 再判）、`:156-167`（kind 独立 Select，不随 provider 派生） | `tests/client/components/settings/add-provider-dialog.spec.tsx:164` C3（选 provider 后 kind 仍占位、确认仍关态；反向自证真选后开态）、`:200` C4（候选表直传、第二级不按 provider 收窄） | 满足 |
| 1.3 | 候选 = 本面板支持读数 ∩ DSH 当前存在 ∩ 凭据可解析；预置与自定义不区别对待 | `src/behaviors/harness-providers.ts:50-56`（五家别名表，官方直连 + 四个 pi-ai 键名同值）、`:487-519`（四探测面）、`:527-536`（存在集合 = 与映射表求交 + 固定顺序去重）；`src/routes/state.ts:75-86`（在存在集合上按凭据求交，唯一「可选」产出点） | `tests/behaviors/harness-providers.spec.ts:353`（四条探测面覆盖五家、固定顺序）、`:370`（只有默认模型清单、无凭据引用仍在集内）、`:378`（`models` 恒非空不入选）；`tests/routes/state-provider-candidates.spec.ts:342` F1（五家齐列）、`:349` F2（凭据缺失者移出候选、其快照仍照常取数）、`:383` F4（不新增解析、每家只读一次）、`:391` F5 | 满足 |
| 1.4 | 只有账号凭据、没有对应 provider 通道的条目排除 | `src/behaviors/harness-providers.ts:69-75`（账号命名空间不入直连探针表）、`:512-516` | `tests/behaviors/harness-providers.spec.ts:392`（带凭据引用与 provider 字样的账号条目，`activePanels`/`activeRoutes` 皆空）、`:472`；`tests/routes/state-provider-unavailable.spec.ts:345` X5（账号条目既不进候选也不进不可选表） | 满足 |
| 1.5 | DSH 存在但未入选的 provider 在弹窗说明不可选原因（不静默省略） | `src/routes/state.ts:112-136`（数据源 = 全量 `activeRoutes` 差集，两档原因 `unsupported` / `no-credentials`）；`src/client/components/settings/add-provider-dialog.tsx:176-188`（只读说明行、零条不渲染）；`src/client/components/settings/cost-panel-settings-card.tsx:455-457`（`unavailable` 接线）；契约 `src/shared/types.ts:230-238`、`src/shared/protocol.ts:348-367`（可选键，旧 host 落 `[]`）、`src/client/behaviors/api.ts:411-419`、`store.ts:135-167` | `tests/routes/state-provider-unavailable.spec.ts:229` U1（两档各恰一条且原因正确）、`:252` U2（整表等于真源现算）、`:260` U3（只面板外通道 → `unsupported` 可达）、`:269` U4、`:281` U5（空差集键恒在）、`:308` X1（两表互斥）、`:320` X2（合起来 = 全量路由归一）、`:345` X5；`tests/client/components/settings/add-provider-dialog.spec.tsx:483` U1（逐条 label + 各自原因 + 位于第二级之下）、`:514` U2（零条/键缺席都不渲染）、`:525` U3（行内可交互控件为 0）、`:546` U4（两档文案不串台，取 `KEY` 常量）；`tests/client/behaviors/provider-unavailable.spec.ts:50-97`（旧宿主缺席落 `[]`、冻结） | 满足 |
| 1.6 | provider 或凭据增删改名后，下一次刷新让候选表跟随、不留失效条目 | `src/index.ts:212`（全包唯一探针）、`:372`（`getActive: () => probe.refreshActive()`，「取用即刷新」无跨请求缓存）；`src/routes/state.ts:356`（一次组装取一份快照）、`:376-377`（两表由同一份快照派生） | `tests/routes/state-followup-integration.spec.ts:183` I1（第二轮配置新增两条通道 → 候选加一家、另一家转不可选；每轮发现恰一次）、`:221` I2（凭据失效 → 候选移除）；`tests/routes/state-provider-candidates.spec.ts:263` E6（改发现输入 → 候选与 `activeHarnessRoutes` 同变）；`tests/routes/state-provider-unavailable.spec.ts:333` X4（清空发现 → 两表同变为空）；`tests/client/behaviors/store.spec.ts:619`（候选落快照并冻结，`/state` 逐项一致） | 满足 |
| 1.7 | 无可选 provider 或缺额度类型时说明缺哪一项并禁用确认 | `src/client/components/settings/add-provider-dialog.tsx:148-152`、`:168-172`（两处缺项说明各指一项）、`:201`（`disabled={!ready}`） | `tests/client/components/settings/add-provider-dialog.spec.tsx:225` C5（三档缺项各自点名、`disabled` 为真）、`:252` C6（缺 provider 时选额度类型也开不了）、`:118` C1（逐档关态且不交回选择） | 满足 |
| 1.8 | 确认新增后生成具名实例卡并加入设置卡实例列表 | `src/routes/shared/instance-ops.ts:215-260`（创建草稿 → 默认命名 → 落盘）；`src/routes/instance-collection.ts`（POST `/instances`）；`src/client/components/settings/cost-panel-settings-card.tsx`（列表 = store 实例数组） | `tests/client/components/settings/add-instance-chain.spec.tsx:310` N1（确认后 store/卡序列长度恰 +1、新卡落卡片末位且新增行仍为整体末位、三段同源名）；`tests/client/components/settings/settings.spec.tsx:1355` D2（创建恰 1 次、载荷只含两项、重读后才关窗） | 满足 |
| 1.9 | 缺名时用 provider 名兜底，同 provider 重名追加序号 | `src/routes/shared/instance-ops.ts:185-203`（`defaultLabelFor`：基名 → `base 2`、`base 3`） | `tests/routes/shared/instance-label.spec.ts:85`（默认命名）；`tests/routes/instances.spec.ts:272` L1（两轮端点创建 → 第二张 = 第一张 + ` 2`）；`tests/client/components/settings/add-instance-chain.spec.tsx:356` N2（真实链路两轮、可追溯序号） | 满足 |
| 1.10 | 实例卡上直接改名，编辑即时生效 | `src/client/components/settings/config-provider-card.tsx:309-341`（label 段按钮 → 行内 input，失焦提交）、`:190`（provider 段另起，不受改名影响） | `tests/client/components/settings/settings.spec.tsx:856` S1（blur → `updateInstance(id,{label})`，载荷键集恰为 `label`，另一实例投影逐字节不变）、`:886` S1b、`:908` S2（同值不发写）、`:921` S3（失败回滚）；`tests/client/components/settings/config-provider-card.spec.tsx:246` C5 | 满足 |
| 1.11 | 不提供编辑实例关联 provider 的入口 | `src/client/components/settings/config-provider-card.tsx:190`（`<span data-head-part="provider">` 只读文本，无 button/input）、`:308` 附近无 provider 回调键 | `tests/client/components/settings/config-provider-card.spec.tsx:185` C2（前缀段零控件）、`:286` P2（三档 label 下前缀段逐字不变）、`:308` P3（回调键闭集无改写 provider 通道）、`:341` P3b；`tests/client/components/settings/add-provider-dialog.spec.tsx:314` D5（弹窗内零自由文本控件） | 满足 |
| 2.1 | 同一 DSH provider 可新增多张实例卡 | `src/routes/shared/instance-ops.ts`（create 不设同 provider 唯一约束）；`src/shared/config.ts`（`configProviders` 数组 + 迁移闸门） | `tests/routes/instances.spec.ts:272` L1（同 provider 两张各落一张具名卡）；`tests/behaviors/scheduler-instances.spec.ts:113`（同 provider 两张 → 一轮取数两次，读数按实例各存一份） | 满足 |
| 2.2 | （整改后条文，`f6a619e`）当用户编辑某张实例卡的**阈值**时，只改动该实例，不改变同一 provider 下其他实例的配置；原「凭据或阈值」降为括注追溯刻度 | `src/routes/instance-item.ts`（PATCH 按 `:id` 定位，只写目标项）；`src/client/components/settings/config-provider-card.tsx:401-404`（阈值列按该实例投影渲染，无跨实例共享态） | 逐条对文法：①「编辑这卡的阈值」→ `settings.spec.tsx:666` W3（输阈值失焦 → `updateInstance(id,{thresholds})`，载荷键集恰为 `thresholds`，不写 `providers.*`）；②「只改动该实例」→ `instances.spec.ts:524-534`（PATCH 后旁观实例字节级不变）+ `settings.spec.tsx:707` W5（改 inst-a 后 inst-b 输入值仍 `33`、载荷 id 只有 inst-a）+ `:819` W11（另一实例卡面 DOM 与投影逐字节不变）+ `config-provider-card.spec.tsx:429` C11（改 A 三个窗口都不碰 B） | 满足 |
| 2.3 | provider 名以只读形式显示，实例名单独可编辑 | `src/client/components/settings/config-provider-card.tsx:190`（provider 段）、`:329`（label 按钮） | `tests/client/components/settings/config-provider-card.spec.tsx:175` C1（首行元素绝对序列）、`:185` C2（前缀段只读 / 名段可点） | 满足 |
| 2.4 | 未填凭据时显示「未配置凭据」警示标并保留该实例卡 | `src/client/components/settings/config-provider-card.tsx:367`（`badgeWarn` pill）；`src/routes/state.ts:189-199` + `:164-165`（标记唯一判据 = `credentialRef` 能否解析） | `tests/client/components/settings/config-provider-card.spec.tsx:559` C15（pill 位置钉到绝对序列）、`:583` C15b（文案逐字 / 状态点 idle / 强调色三处齐断）、`:551` C14（已配置无 pill）；`tests/behaviors/state-instances.spec.ts:212`（标记只由引用可解析性决定） | 满足 |
| 2.5 | 编辑即保存该实例改动，其他实例保持原值 | `src/routes/instance-item.ts`（PATCH 直接落盘，无暂存态） | `tests/routes/instances.spec.ts:524-534`（单次 PATCH 生效、旁观实例字节级不变）；`tests/client/components/settings/settings.spec.tsx:707` W5；`:819` W11 | 满足 |
| 2.6 | 实例卡不提供单独的保存/放弃操作 | `src/client/components/settings/config-provider-card.tsx`（动作面只有改名 / 删除 / 凭据入口，无 save/discard） | `tests/client/components/settings/config-provider-card.spec.tsx:538` C13（按钮集合恰为三项、禁用词逐个为 null）；`tests/client/components/settings/settings.spec.tsx:845` W7 | 满足 |
| 2.7 | （整改后条文，`f6a619e`）以只读形式展示凭据是否已配置：弹层零可编辑控件、值位只读状态、说明行点明 DSH 侧 Provider 只读、唯一按钮「关闭」且无保存/无永远禁用的保存钮、开关都不发写请求且关闭后状态不变；原「编辑凭据须显式确认后才保存」降为括注追溯刻度 | `src/client/components/settings/credential-dialog.tsx:64-70`（值位是 `<span data-credential-state>`，非输入框）、`:71-73`（说明行取 `KEY.instanceCredentialReadonlyHint`）、`:76-80`（底部唯一按钮 = 关闭）；卡片接线 `src/client/components/settings/config-provider-card.tsx:432`、`src/client/components/settings/cost-panel-settings-card.tsx`（开/关只走 UI 态） | 逐条对文法（四段全部点名，无一段靠条文写松换来的「平凡成立」）：①「零可编辑控件」→ `credential-dialog.spec.tsx:144` N1（input / textarea / select / `[contenteditable]` / `[role=textbox]` 逐类为 0，并用临时 DOM 自证选择器能命中 5 个）+ `:389` F1:403（接线后打开态再查一次）；②「值位只读展示已配置/未配置」→ `:166` N2（`missing` + 文案逐字）、`:177` N3（`configured` + 不含「未配置凭据」）、`:415` F2:424；③「说明行点明 DSH 的 Provider 部分 + 本面板只读」→ `:186` N4（哨兵 t 证明走 `KEY.instanceCredentialReadonlyHint`，并断言 zh 文案含 `DSH` / `Provider` / `只读`，en 侧为真翻译）；④「唯一按钮 = 关闭，无保存、无永远禁用的保存钮」→ `:207` N5（button 恰 1 枚、`close` 非 disabled、保存/确认/『保存』三个名字逐个为 null）+ `:227` N8（关闭与说明行文案逐字等于 `t(KEY…)` 哨兵值，反向自证）；⑤「开关都不发写请求、关闭后仍维持原状态」→ `:389` F1（开层 `records.update === 0`；关闭后卡上仍有「未配置凭据」、`payloads === []`）、`:415` F2（已配置实例关层后无警示标、`update === 0`） | 满足 |
| 3.1 | 删除只移除该实例，不移动、不改写其他实例 | `src/routes/instance-item.ts`（DELETE 按 id 过滤后整体写回）；`src/client/behaviors/store.ts`（删除后重读） | `tests/client/components/settings/delete-chain.spec.tsx:492` D1（剩余恰 1、顺序原样、存活实例 quota / 阈值 / 三面读数逐字不变、删除自身触发一次重读） | 满足 |
| 3.2 | 最后一个实例删除后回到「无实例」空态 | `src/client/components/settings/cost-panel-settings-card.tsx`（空态行 `data-instance-empty`）、`src/client/components/panels/instance-strip-card.tsx:369-375`（`data-strip="empty"`） | `tests/client/components/settings/delete-chain.spec.tsx:552` D2（2→1→0 逐档计数，终态两处空态同帧且文案同键）；`tests/client/components/settings/settings.spec.tsx:1193` A2 | 满足 |
| 3.3 | 删除失败时保留实例并提示原因，不留半删除 | `src/client/behaviors/store.ts`（删除失败分支保留快照 + 错误码）；`src/routes/instance-item.ts`（写缝抛错不外泄） | `tests/client/components/settings/delete-chain.spec.tsx:606` D3（实例仍在原处、`role=alert` 含原因码、卡数 = 快照数 = 落盘数）；`:646` D4（已落盘但重读失败的形态） | 满足 |
| 4.1 | provider 被删后保留实例卡并标记「已损坏」 | `src/routes/state.ts:387`（`broken = !isInstanceDiscovered(instance, active)`）、`:166-167`；`src/behaviors/harness-providers.ts:278-282`（判据 = 在不在 `activePanels`）；`src/client/behaviors/instance-kind.ts:44-45`（只读 host 下发布尔）；`src/client/components/settings/config-provider-card.tsx:284`（徽标 + 红边类） | `tests/client/components/settings/config-provider-card.spec.tsx:667` C18（一好一坏同屏：好卡零徽标、坏卡徽标逐字 + 真实哈希类）、`:692` C18b（三态：`true`/`false`/缺席）；`tests/routes/state-instance-broken.spec.ts` | 满足 |
| 4.2 | 损坏期间禁编辑内部内容，只保留删除 | `src/client/components/settings/config-provider-card.tsx`（broken 分支：内部 input `disabled`、改名钮不可点、凭据入口不可用） | `tests/client/components/settings/config-provider-card.spec.tsx:699` C19（可用操作恰 1 且就是删除，点击真回调）、`:716` C19b（同屏一好一坏，好卡不被一并判坏）、`:753` C20（三格 input `disabled` + `:disabled` 计算态 + 点禁用名钮不进入编辑态）、`:824` C24（编辑态期间转损坏 → blur 丢草稿） | 满足 |
| 4.3 | 损坏期间停止对该实例发起额度请求 | `src/behaviors/balance-scheduler.ts:663-678`（`!isInstanceDiscovered(...)` → `continue`，余额位留 `disabled`、零请求）；`:177` | `tests/behaviors/scheduler-instances.spec.ts:160`（损坏实例零请求、读数 `disabled` 且无窗口/剩余/币种，两个正常实例照常）、`:238`（手动 `refreshNow` 同样按实例展开） | 满足 |
| 4.4 | 说明可经 DSH 侧改好后自动恢复，不提供就地修复操作 | `src/client/components/settings/config-provider-card.tsx:444`（`KEY.instanceBrokenNote` 落在卡末，卡上无修复控件）；文案 `src/client/i18n/index.ts`（`instanceBrokenNote`） | `tests/client/components/settings/config-provider-card.spec.tsx:917` C23（说明逐字等于字典、位置在卡末、不在首行操作序列）；`tests/client/recovery-three-face.spec.tsx:428`（同一文案在恢复用例中逐字断言） | 满足 |
| 4.5 | provider 重新出现时自动解除损坏态并恢复取数 | `src/routes/state.ts:387`（同一判据，无需状态机）；`src/index.ts:474`（`scheduler.start()` 定时轮询） | `tests/client/recovery-three-face.spec.tsx:411` C1（只靠一次轮询恢复：三面同时脱离损坏态、读数三面同值、全程零写请求）、`:468` C2（恢复瞬间无旧值） | 满足 |
| 4.6 | 损坏判定与新增弹窗同一份发现结果；凭据不可解析不改变「仍然存在」判定、不判损坏 | `src/routes/state.ts:356`（取一次快照）、`:380-388`（`broken` 只读 `activePanels`）、`:75-86`（候选另按凭据过滤）；`src/behaviors/harness-providers.ts:268-282`（注释 + `isInstanceDiscovered`） | `tests/routes/state-followup-integration.spec.ts:221` I2（凭据失效 → 候选移除、`providerUnavailable` 说明，但 `broken` 仍 `false` 且读数与首轮同值；通道真消失才转 `true`，反例钉住不是硬编码）、`:190/202/228`（每轮发现恰一次）；`tests/routes/state-provider-candidates.spec.ts:258` E5、`:278` E7（候选含它 === 发现含它） | 满足 |

| 5.1 | Sidebar 底部常驻一条固定高度额度条，不随实例数增长 | `src/client/components/panels/instance-strip-card.tsx:395` 起（根 `data-strip="quota"`，样式表 `height: var(--dcp-card-h)`；一次只渲染当前位一位）；`src/client/components/panels/sidebar-strip-panel.tsx`（挂到既有余额卡位） | `tests/client/components/panels/instance-strip-card.spec.tsx:228` H1（0/1/2/5 实例都只有一个根节点）、`:240` H2（5 实例时 DOM 只含当前位、CSS 规则含 `height: var(--dcp-card-h)`、token = 48px、无行内样式）；`tests/client/components/panels/sidebar-strip-panel.spec.tsx:159`（同一槽位） | 满足 |
| 5.2 | 额度条两行：名 + 最近刷新时间 / 各窗口剩余额度 | `src/client/components/panels/instance-strip-card.tsx:395-432`（`data-strip-name` / `data-strip-when` / `data-window` 三格）；`:300`（原因位） | `tests/client/components/panels/instance-strip-card.spec.tsx:314` R1（第一行状态点 + 名 + `HH:mm`，第二行三窗口短名 + 值） | 满足 |
| 5.3 | 多实例在同一行内轮播，并标出当前位置与总条数 | `src/client/components/panels/instance-strip-card.tsx:346-358`（`carouselMs` 定时推进）、`:424-432`（`data-strip-ring` 竖条 + `data-pager-index` / `data-pager-on` 点列） | `tests/client/components/panels/instance-strip-card.spec.tsx:609` C1（单实例不出竖条/点列）、`:615` C2（三实例 → 3 点、当前点索引 0、点列与内容同一个「第几个」）、`:637` C3（推进后当前点换位、内容换实例）；`tests/client/components/panels/sidebar-strip-panel.spec.tsx:273-278` | 满足 |
| 5.4 | 任一实例额度结论变化时额度条内容随之更新 | `src/client/components/panels/sidebar-strip-panel.tsx`（订阅 store，注入新状态只换内容） | `tests/client/components/panels/sidebar-strip-panel.spec.tsx:286` S2（注入新状态：读数变新但额度条是同一 DOM 节点）、`:305` S2b（只有读数变、节点不变） | 满足 |
| 5.5 | 点击额度条打开实例详情 | `src/client/components/panels/sidebar-strip-panel.tsx`（`onOpenDetail` 挂在条根上） | `tests/client/components/panels/sidebar-strip-panel.spec.tsx:584` D1（点条 → 弹层出现，逐条列全部实例）、`:621` D3（遮罩关、内部点不关） | 满足 |
| 5.6 | 无实例时在常驻位置显示空态并给出新增入口 | `src/client/components/panels/instance-strip-card.tsx:369-375`（`data-strip="empty"` + 空态文案 + 前往设置）；`src/client/components/panels/sidebar-strip-panel.tsx`（接 `openSettings`） | `tests/client/components/panels/instance-strip-card.spec.tsx:276` E1（空态文案 + 入口，不渲染实例内容）、`:293` E2（点击真回调 / 未接线静态化）；`tests/client/components/panels/sidebar-strip-panel.spec.tsx:735` D6（空态点击真调起设置面）、`:748` D7 | 满足 |
| 5.7 | 未配置凭据或取不到额度时显示无数据态，不得显示 0 或不可用 | `src/client/behaviors/instance-quota.ts:103`（`no-credentials` → `panelNoCredentials`）；`src/client/components/panels/instance-strip-card.tsx:231`、`:300`（非 `ok` 一律无数据口径 `—` / 原因句）；适配器 `src/behaviors/balance/*`（无凭据早返回 `no-credentials`、零请求） | `tests/client/components/panels/instance-strip-card.spec.tsx:520` S1（失败态：位置保留、读数一律破折号、旧数值不染色、DOM 不含 `0%`）、`:545` S2（刷新中）、`:576` S4（无数据次行文本里不出现 `0`）、`:466` D5（无读数投影）；`tests/client/components/settings/readout-instance.spec.ts:78`（`status:'no-credentials'` → 原因句 = `未配置凭据`） | 满足 |
| 6.1 | 详情弹窗逐实例显示 provider 名、额度类型、额度结论、阈值与最近刷新时间 | `src/client/components/panels/instance-dialog.tsx:194-219`（`data-dialog-provider` / `-kind` / `-read` / `-limit` / `-when` 逐段） | `tests/client/components/panels/instance-dialog.spec.tsx:194`（换一份投影 → 读数与阈值逐字段跟着变，旧值不残留）、`:222`（provider 品牌名 + 类型胶囊取自投影）、`:244`（每段刷新时间 = 各自取数时刻，不是最大值）、`:281`、`:289` | 满足 |
| 6.2 | 详情弹窗打开期间随额度结论更新同步刷新 | `src/client/components/panels/instance-dialog.tsx`（纯 props 驱动的受控渲染）；`src/client/components/panels/sidebar-strip-panel.tsx`（打开期间继续吃 store 快照与读数） | `tests/client/components/panels/instance-dialog.spec.tsx:491`（注入新读数：文本 A→B，段与读数节点都是同一个 DOM）、`:514`（实例集合变，已有段仍是同一节点）；`tests/client/components/panels/sidebar-strip-panel.spec.tsx:700-731`（打开期间 store 写入与宿主换读数都反映到弹层） | 满足 |
| 6.3 | 关闭详情回到常驻卡，且不改变任何实例配置 | `src/client/components/panels/instance-dialog.tsx`（`onClose` 只做导航，不写、不刷新） | `tests/client/components/panels/instance-dialog.spec.tsx:532`（关闭后投影逐字段不变、零请求、冻结对象不炸）、`:571`（Esc 同）；`tests/client/components/panels/sidebar-strip-panel.spec.tsx:600` D2（关后弹层消失、额度条仍在、零写请求、实例快照不变） | 满足 |
| 6.4 | 损坏实例在详情里只显示损坏说明，不提供任何写操作 | `src/client/components/panels/instance-dialog.tsx:167-180`（broken 段只出徽标 + 说明） | `tests/client/components/panels/instance-dialog.spec.tsx:397`（损坏段控件数 0、读数/阈值/类型胶囊都不出、徽标与说明逐字）、`:411`（好段坏段控件数都为 0）、`:420`（一段坏两段好，边界各归各）、`:463`（反向自证计数器非空转） | 满足 |
| 7.1 | 同一实例在设置卡 / 额度条 / 详情显示相同额度结论 | 单一取值点：`src/client/behaviors/instance-quota.ts`（`readoutCellText` / `stripReadoutOf`）+ `src/client/components/settings/readout.ts:33`（设置卡入口）；三面都吃同一份 `InstanceStateView.quota` | `tests/client/three-face-consistency.spec.tsx:481` C1（三面窗口值互比 + 字面锚 `8%/57%/33%`）、`:498` C2（档位与色档两面同、设置卡按设计稿不染色）、`:526` C2b（设置卡这一面不经过取色函数，结构判据）、`:681` C4b | 满足 |
| 7.2 | 新增或删除实例后，在一次刷新内让全部显示面反映该变化 | `src/routes/refresh.ts:46`（`POST /refresh` 一轮后回包逐实例投影）；`src/client/behaviors/store.ts`（整体换快照，三面同源） | `tests/client/three-face-consistency.spec.tsx:709` C5（新增 → 一次刷新三面同加一条；删除 → 一次刷新三面同减一条且读数同值、落盘值 = store = 卡面） | 满足 |
| 7.3 | 某实例本次取数失败时沿用既有降级口径显示原因，不伪造额度数值 | `src/client/behaviors/instance-quota.ts`（非 `ok` 不落地数值，原因走字典）；`src/client/components/settings/readout.ts`（设置卡写 `—`）；`src/client/components/panels/instance-strip-card.tsx:231/300` | `tests/client/three-face-consistency.spec.tsx:551` C3（条与详情原因文案逐字相同、设置卡三格 `—`、三面值里不含任何数字）、`:580` C3b（加载中不把旧值当本轮读数）、`:618` C6（金额类失败） | 满足 |
| 7.4 | 沿用定时刷新与手动刷新两条触发来更新实例额度 | `src/index.ts:365-374`（`createScheduler` 唯一实例）、`:474`（`scheduler.start()` 定时）、`:443-445`（`getBalances` / `refreshNow` / `refreshProvider` 接路由）；`src/routes/refresh.ts:46-57` | `tests/behaviors/scheduler-instances.spec.ts:113`（`start()` + 定时推进 → 同 provider 两张各取一次）、`:238`（手动 `refreshNow` 逐实例各一次）；`tests/routes/refresh-instances.spec.ts:105`（应答带逐实例投影，不是按 provider 一份）；`tests/client/behaviors/store.spec.ts:86`（首拉 + 按 `refreshMs` 重排、幂等） | 满足 |
| 7.5 | 浅色与深色两套主题下正文对比度不低于 4.5:1 | token 镜像 `src/client/components/settings/cost-panel-settings-card.module.css`（`:root` + `body[data-ds-dark-theme]` 深色映射，全包组件只取 `--dcp-*`，无字面量色值） | `tests/client/components/settings/tokens.spec.ts:312`（浅色四组配对实测 WCAG 比值 ≥ 4.5）、`:316`（深色同）、`:231-269`（浅/深两侧逐项同源，缺键/异值/自造均转红） | 满足 |

## 2. 缺口清单

| 需求 ID | 缺什么 | 归属 |
| --- | --- | --- |
| （无） | 整改（`f6a619e`）后 43 条全部有「实现位确实在做 + 用例逐条点名」的双侧证据，缺口清零。原唯一缺口 2.7 的复判过程见 §2.1 与 §3 第 15 条。 | — |

### 2.1 整改后复判（`f6a619e`：需求 2.7 / 2.2 就地改写）

复判原则：**不因条文写松就让步**。逐条把新验收标准的每一个可观察分句拆出来，去用例里找点名该分句的断言；任一分句只有「因产品没有该入口而平凡成立」的，仍照实判未满足。

| 需求 ID | 新条文的可观察分句 | 承载用例（点名该分句的断言） | 复判 |
| --- | --- | --- | --- |
| 2.7 | 弹层内四类可编辑控件为零 | `credential-dialog.spec.tsx:144` N1（`input`/`textarea`/`select`/`[contenteditable]`/`[role=textbox]` 逐类 0 + 选择器自证命中 5） | 满足 |
| 2.7 | 值位是只读状态展示（「已配置」/「未配置凭据」） | `:166` N2（`data-credential-state="missing"` 且文案逐字）、`:177` N3（`configured` 且不含「未配置凭据」） | 满足 |
| 2.7 | 说明行点明凭据在 DSH 模型配置的 Provider 部分设置、本面板只读 | `:186` N4（哨兵 t 证明取 `KEY.instanceCredentialReadonlyHint`；zh 文案断言含 `DSH`/`Provider`/`只读`；en 侧非空、非译名回填） | 满足 |
| 2.7 | 唯一按钮「关闭」；无保存钮、也不留永远禁用的保存钮 | `:207` N5（button 恰 1 枚、关闭非 disabled、保存/确认/『保存』三名为 null）、`:227` N8（关闭与说明行文案逐字等于 `t(KEY…)` 哨兵值 + 查表替身反向自证） | 满足 |
| 2.7 | 打开与关闭均不发写请求；关闭后实例仍维持原凭据状态 | `:389` F1（开层 `records.update === 0`；关层后卡上仍有「未配置凭据」、`payloads === []`）、`:415` F2（已配置实例关层后无警示标、`update === 0`） | 满足 |
| 2.2 | 编辑某张卡的阈值时只改动该实例 | `settings.spec.tsx:666` W3（失焦 → `updateInstance(id,{thresholds})`，载荷键集恰为 `thresholds`）、`:707` W5（改 inst-a 后 inst-b 输入值仍 `33`、载荷 id 只有 inst-a） | 满足 |
| 2.2 | 不改变同一 provider 下其他实例的配置 | `instances.spec.ts:524-534`（PATCH 后旁观实例字节级不变）、`settings.spec.tsx:819` W11（另一实例卡面 DOM 与投影逐字节不变）、`config-provider-card.spec.tsx:429` C11（改 A 三个窗口都不碰 B） | 满足 |

复判结论：两条新条文的每一段都有**点名它的**断言，不存在「只有括注、没有用例」或「靠拆句成两半分别平凡成立」的情形 → 2.7、2.2 均改判**满足**。

残余提示（不构成缺口，供父控制器取舍）：

- `requirements.md:32` 的需求 2 **目标行**仍写「每张实例卡独立保存凭据与阈值」，与收窄后的 2.2 / 2.7 措辞有落差。目标行只是意图描述、不承担判定力，故不判未满足；若要文档自洽，可把该行改成「独立保存阈值、独立引用凭据」。
- 2.7 的举证全部在 `credential-dialog.spec.tsx`（弹层单测 + 卡体接线 F1/F2），没有一条端到端渲染整卡的用例断言「弹层开着时整页零写」；F1/F2 已覆盖开关两侧的零写，属于口径内的等价证据。

补充观察（不构成缺口，但记录证据强度）：

| 需求 ID | 观察 | 归属 |
| --- | --- | --- |
| 5.7 | 「未配置凭据」这一支不是以 DOM 级用例直接钉住的：原因映射由 `readout-instance.spec.ts:78`（纯函数）断言，而「无数据不写 0」由 `instance-strip-card.spec.tsx:520/576`（以失败态为样本）断言。两支拼起来覆盖了本条，但若要更强的单条断言，可补一条「凭据未解析 → 条上写未配置凭据」的渲染用例。 | LOCAL（可选加固，非缺口） |
| 1.6 | 「改名」这一路没有独立用例：由 I1（新增通道进候选）与 X4（清空发现 → 两表同变）两端夹住（改名 = 旧路由消失 + 新路由出现），实质已覆盖，未单列。 | LOCAL（可选加固，非缺口） |

## 3. 抽验记录（防「按标题判满足」）

以下 16 条判为「满足」的需求（含整改后复判的 2.7 / 2.2），均打开用例断言体逐条核对（不是只看用例名/任务标题），并同时核对了实现位代码确实在做该事：

1. **1.3** — 读 `state-provider-candidates.spec.ts:342-396`：F1 用真源 `parseHarnessSettings` 现算期望、F2 断言「候选少一家 + 该家 `providers[]` 快照仍在且 `balance` 照常」、F4 断言 `getCredentialState` 每家只读一次；对应实现 `state.ts:83-85` 确是 `.filter(credentials.get(...)?.configured === true)`。
2. **1.5** — 读 `add-provider-dialog.spec.tsx:483-581`：U1 逐条比对「label + 该条自己的原因」且用 `compareDocumentPosition` 钉「说明行在第二级之下」，U3 用六个选择器计数为 0 并反向自证整窗仍有 4 个可交互控件，U4 用同 label 两档原因防串台；实现 `add-provider-dialog.tsx:176-188` 确实是只读 `<span>` 列表。
3. **1.6** — 读 `state-followup-integration.spec.ts:183-213`：第二轮断言 `calls === 1`（每轮一次发现）+ 候选 `['deepseek','openrouter']` + 不可选仅 `command-code`；实现 `index.ts:372` 是 `probe.refreshActive()`。
4. **4.6** — 读同文件 `:221-264`：第二轮凭据失效后 `providerCandidates` 为空、`providerUnavailable` 恰一条 `no-credentials`，同时 `broken === false` 且 `quota` 与第一轮相等；第三轮通道真消失才 `broken === true`（反例，防硬编码 `false`）。
5. **1.2** — 读 `add-provider-dialog.spec.tsx:164-198`：选 provider 后 kind 仍为占位文案、确认仍关态，第 ⑤ 步反向自证真选后开态（防「恒真」）。
6. **1.7** — 读 `:225-262`：C5 三档各自只点自己缺的那项、C6 缺 provider 时选 kind 也不开确认。
7. **1.9** — 读 `add-instance-chain.spec.tsx:356-390`：第二张 `label === \`${first.label} 2\`` 且 `startsWith`，并比对落库与卡面三段同源；实现 `instance-ops.ts:196-202` 确实是 `base seq` 递增取首个未占用。
8. **2.4** — 读 `config-provider-card.spec.tsx:583-624`：C15b 用真实哈希类名 `badgeWarn` / `dotIdle` + 样式源规则断言三处（文案逐字、状态点、强调色），并留已配置态对照；实现 `config-provider-card.tsx:367` 用 `badgeWarn`。
9. **3.1 / 3.3** — 读 `delete-chain.spec.tsx:492-544`（存活实例 `quota`/`thresholds`/`label` 深比较不变、三面读数逐字不变）与 `:606-638`（失败后卡数 = 快照数 = 落盘数三者相等、`role=alert` 文案含原因码）。
10. **4.1 / 4.2** — 读 `config-provider-card.spec.tsx:667-774`：C18 好卡零徽标 + 坏卡徽标逐字，C19「可用操作恰 1 且点它真回调 `delete('inst-dead')`」，C20 三格 input `disabled` 与 `:disabled` 计算态，C24 编辑态期间转损坏丢草稿。
11. **4.5** — 读 `recovery-three-face.spec.tsx:411-466`：只推一次定时器、无任何用户手势即三面脱离损坏态，且断言请求日志里除 GET 外为空、落盘值不变。
12. **5.4** — 读 `sidebar-strip-panel.spec.tsx:286-314`：注入新快照后数值变 `12%` 且 `before.isSameNode(after)` 为真（不是重建整条）。
13. **6.2** — 读 `instance-dialog.spec.tsx:491-512`：文本 A→B、段节点与读数节点 `isSameNode`，着色档同步换。
14. **7.1 / 7.3** — 读 `three-face-consistency.spec.tsx:481-496`（三面互比 + 字面锚）与 `:551-578`（原因逐字相同、三面值里 `not.toMatch(/\d/)`）。
15. **2.7（整改后复判）** — 读 `credential-dialog.spec.tsx:144-164`（N1 五类选择器逐类为 0 + 临时 DOM 自证「选择器应命中 5」防恒真）、`:207-224`（N5 恰一枚按钮、关闭非 disabled、保存类名字逐个 null）、`:186-204`（N4 说明行含 `DSH`/`Provider`/`只读`）、`:389-413`（F1 开/关两侧 `records.update === 0`、关层后仍「未配置凭据」）；实现 `credential-dialog.tsx:64-80` 确是 `<span>` 值位 + 单钮，无写通道。
16. **2.2（整改后复判）** — 读 `settings.spec.tsx:666-689`（W3 载荷键集恰为 `thresholds`、`setCalls`/`mutateCalls` 为 0）、`:707-733`（W5 旁观实例输入值仍 `33`、载荷 id 只有 inst-a）、`:819-844`（W11 另一实例卡面逐字节不变）、`instances.spec.ts:524-534`（PATCH 后旁观实例字节级不变）、`config-provider-card.spec.tsx:429-469`（C11 逐字段断言回调参数只含 A）。

「只有实现没有测试」：**无**。
「只有测试没有实现」：**无**（每条判满足的需求都能指到确实执行该行为的源码行，而非同名函数）。

## 4. 结论（整改后复判，`f6a619e`）

- 已映射段数 / 总段数（按需求章节 7 计）：**7 / 7**（第 1–7 章每一章都有条目被实现位与测试位同时钉住）
- 43 条 ID 的满足数：**43 / 43**
- 未满足：**无**（原 2.7 在需求改写后由 `credential-dialog.spec.tsx` 的 N1–N5 / N8 / F1–F2 逐段点名承载；2.2 收窄为阈值口径后由 W3 / W5 / W11 / C11 与 `instances.spec.ts` 的 PATCH 用例承载）
- 未覆盖：**0**（不存在「既无实现又无测试」的条目）

`COVERAGE: PASS`

判读提示（交父控制器综合）：

1. 本轮复判没有拿「条文写松」换判定。2.7 的新条文被拆成五段可观察分句（零可编辑控件 / 值位只读状态 / 说明行指向 DSH 的 Provider 部分 / 唯一按钮关闭且无保存钮 / 开关零写且状态不变），逐段各找到点名它的断言；2.2 收窄为阈值后，「只改该实例」「旁人不被改写」两段由 W3+W5+W11+C11 与 C11/PATCH 字节级比对承载。若某段找不到点名断言，本轮仍会判未满足——如实测例句与断言体见 §2.1 与 §3 第 15–16 条。
2. 整改提交 `f6a619e` 只动文档（`requirements.md` / `design.md` / `tasks.md` / `docs/limits/cost-panel.md` / `task-back/fix-docs.md`），未动 `src/**` 与 `tests/**`，故本报告其余 41 条的实现位与测试位行号继续有效（无需重跑定位）。
3. 本批 12.1–16.2 的产出（存在集合、凭据过滤、不可选两档原因、说明行、损坏态换基集、发现收敛与跟随）都有对应的新用例，且断言取真源现算 / 真实哈希类名 / 字典常量，未依赖任务标题或组件自证属性。
4. 两条残余提示（不判未满足，供取舍）：`requirements.md:32` 需求 2 的目标行仍写「独立保存凭据与阈值」，与收窄后的 2.2 / 2.7 措辞有落差；2.7 的零写举证在弹层单测的 F1/F2（开/关两侧），无「整页端到端」用例。

