RC=0 ｜ 失败清单：无

# 特性级校验 · validate-batch3（任务 21.1）

## 0. 门禁证据

全量 `pnpm check:all` 一次（本 feature 生命周期唯一一份，21.2/21.3 读取本文件）：

- 9/9 项 `ok`：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build，收尾行 `check:all 通过（9 项）`
- `dsh-cost-panel`：**61 文件 / 1383 用例全过**（`packages/dsh-cost-panel test: Test Files 61 passed / Tests 1383 passed`）
- 原始输出：`task-back/validate-batch3.log`（不提交 git，仅留证）

**条数口径**：`requirements.md` 实际 **44 条**验收标准（需求 1 有 12 条：1.1–1.12；2 章 7 条；3 章 3 条；4 章 6 条；5 章 7 条；6 章 4 条；7 章 5 条，合计 12+7+3+6+7+4+5=44），`grep -cE '^[0-9]+\. '` 亦得 44。任务卡与 `validate-batch2.md` 标题沿用的「43 条」是计数笔误（matrix 实际列了 44 行）。本轮按 44 条逐条核。

## 1. 需求覆盖矩阵（44 条）

| 需求 ID | 实现位（文件:符号） | 测试位（文件:用例名） | 判定 |
| --- | --- | --- | --- |
| 1.1 | `client/settings/cost-panel-settings-card.tsx`：`data-instance-add` 行 onClick 置开（不可写时 `disabled`）+ 弹窗挂载 | `tests/client/components/settings/settings.spec.tsx`：A4 | 满足 |
| 1.2 | `client/settings/add-provider-dialog.tsx`：provider / kind 两个独立 state（初值空串）、`ready` 双闸、kind 独立 Select 不随 provider 派生 | `tests/client/components/settings/add-provider-dialog.spec.tsx`：C3、C4 | 满足 |
| 1.3 | `behaviors/harness-providers.ts`：`HARNESS_TO_PANEL` 五家别名表 + 四探测面 + `activePanels` 与表求交（固定顺序去重）；`routes/state.ts`：`buildProviderCandidates`（known ∩ provider 级凭据） | `tests/behaviors/harness-providers.spec.ts`（探测面覆盖五家 / 固定顺序 / `models` 默认值不入选）；`tests/routes/state-provider-candidates.spec.ts`：F1、F2、F4 | 满足 |
| 1.4 | `behaviors/harness-providers.ts`：账号命名空间不入直连探针表（`llm-deepseek-account` 不产生 known） | `tests/behaviors/harness-providers.spec.ts`（账号条目 → `activePanels`/`activeRoutes` 皆空）；`tests/routes/state-provider-unavailable.spec.ts`：X5 | 满足 |
| 1.5 | `routes/state.ts`：`buildProviderUnavailable`（数据源 = 全量 `activeRoutes` 差集，两档原因 `unsupported` / `no-credentials`）；`add-provider-dialog.tsx` 说明行（零条不渲染）；`shared/types.ts` + `shared/protocol.ts`（可选键，旧 host 落 `[]`） | `tests/routes/state-provider-unavailable.spec.ts`：U1–U5、X1、X2；`tests/client/components/settings/add-provider-dialog.spec.tsx`：U1–U4 | 满足 |
| 1.6 | `index.ts`：全包唯一探针 + `getActive: () => probe.refreshActive()`（每次取用重新发现、无跨请求缓存）；`routes/state.ts` 每次组装取一份快照 | `tests/routes/state-followup-integration.spec.ts`：I1、I2；`tests/routes/state-provider-candidates.spec.ts`：E6；`state-provider-unavailable.spec.ts`：X4 | 满足 |
| 1.7 | `add-provider-dialog.tsx`：两处缺项说明各指一项、`disabled={!ready}`、confirm 再判 | `tests/client/components/settings/add-provider-dialog.spec.tsx`：C1、C5、C6 | 满足 |
| 1.8 | `routes/shared/instance-ops.ts`：创建草稿 → 默认命名 → 落盘；`routes/instance-collection.ts`：POST `/instances` | `tests/client/components/settings/add-instance-chain.spec.tsx`：N1；`tests/client/components/settings/settings.spec.tsx`：D2 | 满足 |
| 1.9 | `routes/shared/instance-ops.ts`：`defaultLabelFor`（基名 → `base 2`、`base 3`） | `tests/routes/shared/instance-label.spec.ts`（默认命名）；`tests/routes/instances.spec.ts`：L1；`tests/client/components/settings/add-instance-chain.spec.tsx`：N2 | 满足 |
| 1.10 | `client/settings/config-provider-card.tsx`：label 段按钮 → 行内 input → 失焦提交 `onRename` | `tests/client/components/settings/settings.spec.tsx`：S1、S2、S3；`config-provider-card.spec.tsx`：C5、C6 | 满足 |
| 1.11 | `config-provider-card.tsx`：provider 段是只读 `<span data-head-part="provider">`，props 函数型键闭集无改写 provider 通道 | `tests/client/components/settings/config-provider-card.spec.tsx`：C2、P2、P3、P3b；`add-provider-dialog.spec.tsx`：D5 | 满足 |
| 1.12 | 流程无凭据步骤：`add-provider-dialog.tsx` 选 provider + kind 即确认，无凭据控件；`instance-ops.ts` 创建载荷只含 `sourceProviderId`/`kind`/`label`/`thresholds` | `tests/client/components/settings/add-provider-dialog.spec.tsx`：D5；`config-provider-card.spec.tsx`：C14、C15；`settings.spec.tsx`：E1、E2 | 满足 |
| 2.1 | `routes/shared/instance-ops.ts`：create 不设同 provider 唯一约束；`shared/config.ts`：`configProviders` 数组（迁移闸门不带默认值） | `tests/routes/instances.spec.ts`：L1；`tests/behaviors/scheduler-instances.spec.ts`（两张同 provider → 一轮取数两次）；`tests/behaviors/config.spec.ts`（同一 provider 下多实例并存） | 满足 |
| 2.2 | `routes/instance-item.ts`：PATCH 按 `:id` 定位只写目标项；`config-provider-card.tsx`：阈值列按该实例投影渲染 | `settings.spec.tsx`：W3、W5、W10、W11；`config-provider-card.spec.tsx`：C11；`tests/client/three-face-consistency.spec.tsx`：D4 | 满足 |
| 2.3 | `config-provider-card.tsx`：provider 段只读、label 段独立可点（`data-head-part`） | `config-provider-card.spec.tsx`：C1、C2 | 满足 |
| 2.4 | 即时保存：`config-provider-card.tsx` 失焦即回调 `onRename` / `onThreshold`；`client/behaviors/store.ts` + `api.ts` 直接 `updateInstance` 落盘，无暂存态 | `settings.spec.tsx`：W5、W11；`config-provider-card.spec.tsx`：C16b、S1 段（改名即时） | 满足 |
| 2.5 | `config-provider-card.tsx`：动作面只有改名 / 删除，无 save / discard 控件 | `config-provider-card.spec.tsx`：C13；`settings.spec.tsx`：W7 | 满足 |
| 2.6 | 无凭据面：`settings/` 与卡片均无凭据输入控件、凭据状态标记、凭据入口；`credential-dialog.tsx` 已随 19.3 删除（全包 `credential-dialog` 命中 **0**） | `config-provider-card.spec.tsx`：C14、C15、C15b、C16b；`settings.spec.tsx`：E1、E2 | 满足 |
| 2.7 | `behaviors/credentials.ts`：`ProviderCredentialResolver.resolve(providerId)` 只吃 provider 级 id，实例不参与；同一 provider 多实例共用同一份凭据（各自只差名称与阈值） | `tests/behaviors/provider-credential-source.spec.ts`（同一 provider 连续解析逐字相同、解析面只吃 providerId）；`three-face-consistency.spec.tsx`：D1（两实例读数互等、档位各按自己阈值）、D2、D3；`scheduler-instances.spec.ts`（同 provider 取数两次） | 满足 |
| 3.1 | `routes/instance-item.ts`：DELETE 按 id 过滤后整体写回；`client/behaviors/store.ts` 删除后重读 | `tests/client/components/settings/delete-chain.spec.tsx`：D1（剩余恰 1、顺序原样、存活实例逐字不变） | 满足 |
| 3.2 | `cost-panel-settings-card.tsx`：空态行 `data-instance-empty`；`instance-strip-card.tsx`：`data-strip="empty"`；`configProviders` 删空后持久化为 `[]`（不 unset） | `delete-chain.spec.tsx`：D2（2→1→0 逐档，终态两处空态同帧）；`settings.spec.tsx`：A2 | 满足 |
| 3.3 | `client/behaviors/store.ts`：删除失败保留快照 + 错误码；`routes/instance-item.ts` 写缝抛错不外泄 | `delete-chain.spec.tsx`：D3（实例仍在原处、`role=alert` 含原因码、卡数=快照数=落盘数）、D4 | 满足 |
| 4.1 | `routes/state.ts`：`broken = !isInstanceDiscovered(instance, active)`；`behaviors/harness-providers.ts`：判据 = 在不在 `activePanels`；`client/behaviors/instance-kind.ts`：`isInstanceBroken` 只读 host 下发布尔；卡徽标 + 红边类 | `config-provider-card.spec.tsx`：C18（一好一坏同屏）、C18b（三态）；`tests/routes/state-instance-broken.spec.ts` | 满足 |
| 4.2 | `config-provider-card.tsx`：broken 分支内部 input `disabled`、改名钮不可点、可用操作只剩删除 | `config-provider-card.spec.tsx`：C19、C19b、C20、C24、C25 | 满足 |
| 4.3 | `behaviors/balance-scheduler.ts`：`!isInstanceDiscovered(...)` → `continue`，余额位留 `disabled`、零请求 | `scheduler-instances.spec.ts`：损坏实例不进队列（一坏两正常 → 只有两个请求） | 满足 |
| 4.4 | `config-provider-card.tsx`：`KEY.instanceBrokenNote` 落在卡末，卡上无就地修复控件 | `config-provider-card.spec.tsx`：C23（说明逐字、位置卡末、无修复控件）；`tests/client/recovery-three-face.spec.tsx`（同一文案逐字） | 满足 |
| 4.5 | `routes/state.ts`：同一判据无需状态机，provider 回归即解除；`index.ts`：`scheduler.start()` 定时轮询 | `recovery-three-face.spec.tsx`：C1（只靠一次轮询恢复：三面同时脱离损坏态、读数同值、零写请求）、C2（恢复瞬间无旧值） | 满足 |
| 4.6 | `routes/state.ts`：组装取一次快照，`broken` 只读 `activePanels`，候选另按 provider 级凭据过滤；`harness-providers.ts`：`isInstanceDiscovered`（凭据面不参与） | `state-followup-integration.spec.ts`：I2（凭据失效 → 候选移除 + 说明行，但 `broken` 仍 false）；`state-provider-candidates.spec.ts`：E5、E7；`tests/behaviors/discovery-convergence.spec.ts` | 满足 |
| 5.1 | `client/panels/instance-strip-card.tsx`：根 `data-strip="quota"`，高度 `var(--dcp-card-h)`，一次只渲染当前位一位；`sidebar-strip-panel.tsx` 挂在既有余额卡槽位 | `instance-strip-card.spec.tsx`：H1（0/1/2/5 实例都只有一个根节点）、H2（5 实例只渲染当前位、高度取常量）；`sidebar-strip-panel.spec.tsx`：W1 / S1（同一槽位） | 满足 |
| 5.2 | `instance-strip-card.tsx`：`data-strip-name` / `data-strip-when` / `data-window` 三格（首行状态点+名+时刻，次行各窗口） | `instance-strip-card.spec.tsx`：R1、R3 | 满足 |
| 5.3 | `instance-strip-card.tsx`：`carouselMs` 定时推进 + `data-strip-ring` 竖条 + `data-pager-index` / `data-pager-on` 点列 | `instance-strip-card.spec.tsx`：C1（单实例不出竖条/点列）、C2（三实例 → 3 点、索引 0）、C3（推进后换位换内容）、H3（实例数收敛） | 满足 |
| 5.4 | `sidebar-strip-panel.tsx`：订阅 store，注入新状态只换内容不改节点 | `sidebar-strip-panel.spec.tsx`：S2（读数变新但额度条是同一 DOM 节点）、S2b、S2c | 满足 |
| 5.5 | `sidebar-strip-panel.tsx`：`onOpenDetail` 挂在条根上 | `sidebar-strip-panel.spec.tsx`：D1（点条 → 弹层出现、逐条列全部实例）、D3（遮罩关、内部点不关） | 满足 |
| 5.6 | `instance-strip-card.tsx`：`data-strip="empty"` + 空态文案 + 前往设置；`sidebar-strip-panel.tsx` 接 `openSettings` | `instance-strip-card.spec.tsx`：E1、E2；`sidebar-strip-panel.spec.tsx`：D6、D7 | 满足 |
| 5.7 | `client/behaviors/instance-quota.ts`：`'no-credentials': KEY.panelNoCredentials`，非 `ok` 一律无数据口径；`instance-strip-card.tsx` 非 `ok` 写 `—` + 原因句；`behaviors/balance/*` 无凭据早返回 `no-credentials`、零请求 | `instance-strip-card.spec.tsx`：S1、S2、S4、D4、D5；`tests/client/components/settings/readout-instance.spec.ts`：「非 ok 的每一档都写破折号」+ `no-credentials` 原因句 `未配置凭据` | 满足 |
| 6.1 | `client/panels/instance-dialog.tsx`：`data-dialog-provider` / `-kind` / `-read` / `-limit` / `-when` 逐段投影 | `instance-dialog.spec.tsx`：换一份投影后读数与阈值逐字段跟着变、provider 品牌名与类型胶囊、逐段刷新时间（各段取各自取数时刻）、两实例各带各的阈值与读数 | 满足 |
| 6.2 | `instance-dialog.tsx`：纯 props 受控渲染；`sidebar-strip-panel.tsx`：打开期间继续吃 store 快照与读数 | `instance-dialog.spec.tsx`：注入新读数 A→B 且段与读数节点同一 DOM、实例集合变已有段仍是同一节点；`sidebar-strip-panel.spec.tsx`：S2 段（打开期间 store 写入与宿主换读数都反映到弹层） | 满足 |
| 6.3 | `instance-dialog.tsx`：`onClose` 只做导航，不写不刷新 | `instance-dialog.spec.tsx`：关闭后投影逐字段不变、零请求、Esc 同；`sidebar-strip-panel.spec.tsx`：D2（关后弹层消失、额度条仍在、零写请求、快照不变） | 满足 |
| 6.4 | `instance-dialog.tsx`：broken 段只出徽标 + 说明，无任何写操作 | `instance-dialog.spec.tsx`：损坏段控件数 0、读数/阈值/类型胶囊都不出、徽标与说明逐字、一段坏两段好边界各归各 | 满足 |
| 7.1 | 单一取值点：`client/behaviors/instance-quota.ts`（`readoutCellText` / `stripReadoutOf`）+ `client/settings/readout.ts`；三面同吃 `InstanceStateView.quota` | `three-face-consistency.spec.tsx`：C1（三面窗口值互比 + 字面锚）、C2、C2b、C4b | 满足 |
| 7.2 | `routes/refresh.ts`：`POST /refresh` 一轮后回包逐实例投影；`client/behaviors/store.ts`：整体换快照，三面同源 | `three-face-consistency.spec.tsx`：C5（新增/删除 → 一次刷新三面同加减）；`tests/routes/refresh-instances.spec.ts` | 满足 |
| 7.3 | `instance-quota.ts`：非 `ok` 不落地数值，原因走字典；`readout.ts`：设置卡写 `—`；`instance-strip-card.tsx` 同上 | `three-face-consistency.spec.tsx`：C3、C3b、C6、C4a | 满足 |
| 7.4 | `index.ts`：`createScheduler` 唯一实例 + `scheduler.start()` 定时 + `refreshNow` / `getBalances` 接路由；`routes/refresh.ts` | `scheduler-instances.spec.ts`（定时与手动刷新均按实例展开）；`refresh-instances.spec.ts`；`tests/client/behaviors/store.spec.ts`（首拉 + 按 `refreshMs` 重排） | 满足 |
| 7.5 | token 镜像 `client/settings/cost-panel-settings-card.module.css`：`:root` + `body[data-ds-dark-theme]` 深色映射，组件只取 `--dcp-*` | `tests/client/components/settings/tokens.spec.ts`：浅色四组配对 WCAG ≥ 4.5、深色同、缺键/异值/自造均转红 | 满足 |

## 2. 缺口清单

- **覆盖缺口：无**（44/44 有实现位与测试位）
- **门禁：无红**（9/9）
- 观察项（LOW，不构成缺口、不影响判定，本轮硬约束不许改 `tests/**`）：
  1. `config-provider-card.spec.tsx:425` 的 describe 标题「…+ 凭据入口（需求 2.2、2.5、2.6）」与 `:426` C8 用例名「右端凭据入口」是批三（19.2）前的旧表述；同用例 `:455-458` 的断言已改为「右端不再有凭据入口（19.2 / 需求 2.6）」。断言正确，仅标题残留。
  2. 前批口径「43 条」为计数笔误（见 §0），本轮以 44 条为准。

## 3. 跨任务一致性核对

| 契约 | 实现 | 测试 | 文档 | 判定 |
| --- | --- | --- | --- | --- |
| 实例五键形状 | `shared/config.ts`：五键 `{ id, label, sourceProviderId, kind, thresholds }`（`toPlainInstance` 逐键展开、`thresholds` 不共享引用）；`shared/protocol.ts:254-264` 的 `InstanceStateView` 前五键同名同序，追加 `broken` / `quota` 派生字段 | `tests/shared/protocol-instances.spec.ts`、`tests/shared/types.spec.ts`、`tests/behaviors/config-providers-migration-matrix.spec.ts` | `design.md` §Components（`ConfigProviderInstance` 明确「**没有凭据字段**」）与 §Data Models 一致；`docs/limits/cost-panel.md` v0.9.0 条目同口径 | 无矛盾 |
| `broken` 判定口径 | host 派生：`routes/state.ts` 用同一次发现的 `known`（`activePanels`）与 `sourceProviderId` 求交，凭据面不参与；client 的 `isInstanceBroken` 只读下发布尔（`false` 与旧 host 缺席都不损坏） | `config-provider-card.spec.tsx`：C18b（三态）；`state-followup-integration.spec.ts`：I2（凭据失效 → `broken` 仍 false） | `design.md` §System Flows「损坏态判定」与 4.6；`docs/limits/cost-panel.md` 损坏条目 | 无矛盾 |
| `no-credentials` 档 | 三处同源：候选面（凭据不可解析 → 从 `providerCandidates` 移出、以 `no-credentials` 进 `providerUnavailable`）/ 实例读数（`instance-quota.ts` 映射 `panelNoCredentials`，不写 0、不落数值）/ 损坏判定（不参与） | `state-provider-unavailable.spec.ts`：U1（两档原因）、X1（两表互斥）；`state-followup-integration.spec.ts`：I2（候选移除但实例读数同值、不判损坏）；`instance-strip-card.spec.tsx`：D4/S4；`readout-instance.spec.ts`（原因句 = 未配置凭据） | `design.md` §凭据解析（`{ state: 'no-credentials' }` 不抛错）与 §provider 发现；`docs/limits/cost-panel.md` 三条边界 | 无矛盾 |
| 发现三层供给 | `behaviors/harness-providers.ts` 产出 `activeRoutes` / `activePanels`（known）；`routes/state.ts` 的 `buildProviderCandidates`（selectable = known ∩ provider 级凭据）与 `buildProviderUnavailable`（全量通道 \ selectable，两档原因），三者共用同一次 `refreshActive()` | `tests/behaviors/discovery-convergence.spec.ts`（一次组装一次发现）；`state-provider-candidates.spec.ts`：F1/F2/F4；`state-provider-unavailable.spec.ts`：U2/X2；`state-followup-integration.spec.ts`：I1/I2 | `design.md` §provider 发现「两个集合，用途不同，不得互替」；`docs/limits/cost-panel.md:63` | 无矛盾 |
| 版本号 0.9.0 | `package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27` | 同左（`version.spec.ts` 断言 `'0.9.0'`） | `README.md:3`（当前版本 v0.9.0）、`docs/limits/cost-panel.md:3`（对应当前版本 v0.9.0），两处逐字一致 | 无矛盾 |

## 4. 设计端到端对齐（`design.md` §Components and Interfaces 六节）

| 设计节 | 契约/组件 | 代码落点 | 判定 |
| --- | --- | --- | --- |
| 配置数据 | `ConfigProviderKind`（`PanelProviderId` 别名）、`ConfigProviderInstance` 五键无凭据、`configProviders` 不带默认值（迁移闸门）、旧 `providers` 保留读取 + `credentialRef` 按未知键剥离 | `shared/config.ts`（schema / 五键 / 迁移）、`behaviors/config.ts` | 落点齐全 |
| 凭据解析 | `ProviderCredentialSource`、`ProviderCredentialResolution`、`ProviderCredentialResolver.resolve(providerId)`；三来源短路（显式 `apiKey` → `apiKeyEnv` → 仅 open-design 的 AMR）、永不抛错、出口无明文 | `behaviors/credentials.ts:161-163`（接口与签名）、:285 附近（解析链）；装配 `index.ts` | 落点齐全 |
| provider 发现与候选面 | `HarnessActiveProviders`、`ProviderCandidateView`、`ProviderUnavailableView`（`reason: 'unsupported' \| 'no-credentials'`）、`HarnessProviderProbe.refreshActive/getActive`；`providerUnavailable` 可选键、旧 host 落 `[]` | `behaviors/harness-providers.ts`、`routes/state.ts:74-136`（`buildProviderCandidates` / `buildProviderUnavailable`）、`shared/types.ts` + `shared/protocol.ts` | 落点齐全 |
| 设置卡 | `cost-panel-settings-card.tsx`（实例列表 + 新增行 + 弹窗开关，不持凭据弹层态）；`config-provider-card.tsx` props `{ instance, thresholds, t, disabled, statusOf, onThreshold, onRename, onDelete }`（无凭据回调）；`add-provider-dialog.tsx` props `{ providers, kinds, unavailable?, t, onConfirm?, onCancel }` | 三文件均在，`:226` 解构与设计逐名一致；`add-provider-dialog.tsx:62/64/69` 三 props 与设计同 | 落点齐全 |
| 显示面 | `instance-strip-card.tsx`（固定高度、轮播、空态）、`instance-dialog.tsx`（逐实例投影、损坏段只读）、`sidebar-strip-panel.tsx`（槽位、`document.hidden` 暂停、折叠态、点条开详情） | 三文件均在并在 `panels/register.ts` 装配；详情唯一入口 = `sidebar-strip-panel.tsx` | 落点齐全 |
| 接口契约 | `PATH_INSTANCES = '/api/dsh-cost-panel/instances'`；POST 创建（定 `sourceProviderId`/`kind`）、PATCH 只改名称与阈值（请求体含不可变字段整单拒绝）、DELETE；`InstanceStateView` 无 `credentialRef`/`credentialConfigured`；错误信封 `{ error: { code, detail? } }` | `shared/protocol.ts:40`（常量）、`routes/instance-collection.ts`（POST）、`routes/instance-item.ts:5`（不可变字段拒绝）、`client/behaviors/api.ts`（解码） | 落点齐全 |

- 架构漂移：无。文件布局与 `design.md` §File Structure Plan 一致，无设计未声明的新依赖、无向上导入违规（typecheck + check:standards 全绿）。
- 文档一致性：`docs/limits/cost-panel.md` 的 v0.9.0 收口条目、候选面三条边界与实现逐条对应，未见与代码相反的表述。

## 5. 运行时冒烟（人工缺件）

`pnpm smoke` 实测 **RC=1**：

```
[dsh-plugins] 未找到 dsh CLI（ENOENT）。
本仓插件要求 dsh >=0.1.5-rc.1，请先装好 dsh CLI 再重跑。
```

根因与前两批同一条：本 worktree 无 `dsh` CLI；`lib/index.js` 依宿主运行时（独立 Node 进程报 `@deepseek-ai/dsh-scope` 解析失败），`lib/client.js` 依浏览器，两者都是插件产物的既定加载前提，不是缺陷。唯一有效路径是重启 `dsh web` 让宿主装载新模块，属用户环境操作，校验期不代做、不为此改代码。

## 6. 结论

- **DECISION: MANUAL_VERIFY_REQUIRED**
- 未满足需求 ID：**无**（44/44 实现位与测试位齐备）
- 门禁：RC=0，9/9 项通过；`dsh-cost-panel` 61 文件 / 1383 用例全过
- 待人工核对项（唯一）：运行时冒烟（真实宿主 `dsh web` 装载后的 `/state`、新增弹窗、额度条与详情三面读数）
- 不判 `NO-GO` 的理由：无覆盖缺口、门禁全绿、无实现侧设计漂移
- 不判 `GO` 的理由：与批一/批二同一缺件（运行时冒烟不可在本环境证明），需要人工核对后才能宣称特性级完成

exit_code=0
