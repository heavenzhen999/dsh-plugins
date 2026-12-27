---
VERDICT: REJECTED
TASK: 5.1 (P) 拆出行项内核，停止按 provider 枚举出卡
RC: TC=0 TEST=0 BUILD=0 REPO=0
EVIDENCE: task-back/review-5.1.log
---

## 结论摘要

1. 机械面全绿（TC/TEST/BUILD/REPO 全 0，1183 例），边界干净（5 文件，全在 `src/client/components/settings/**` + 对应测试），
   写面确已切成 `api.updateInstance(id,{thresholds})`、无 `providers.*` 双写，条目数确由 `state.instances` 决定（变异 A 复现：仅 R2 转红）。
2. **但 R5「空名回退 provider 名」是恒真断言**：删掉 `displayName = label === '' ? providerName : label` 的回退，
   23 例**全绿**——因为 `[data-instance-title]` 里 `providerName` 是独立常驻 span，`toContain('DeepSeek')` 与回退逻辑无关。
   与实现者「R5 覆盖空名回退」的自述不符（变异结果见证据 §6）。
3. **saved 行内态永不自动清除**：旧实现走壳的 `marks`（`SAVED_HOLD_MS=2000` 后清），新卡体自持 `rowStatus` 只 `setRowStatus('saved')`
   无定时器，`已更新` 会一直挂着——违反 5.1「既有行项…控件行为不变」。
4. 旧写面能力（`warnThreshold` / `lowThresholdPercent` / `progress.dimension`）随本票一并消失且 spec 内无承接票；
   新实现让**所有**实例都出三窗口 quota 阈值（旧 P3 约束「仅 opencode-go」被删），非 opencode-go 实例的这些阈值无人消费 = 写面空转。需控制器裁决。
5. 其余：`InstanceCard` 属合格极简占位（非空壳）；样式全引 `--dcp-*`；`tokens.spec.ts` 绿；`docs/**` 零改动。
6. 回执称 RED `12 failed`，单文件实测 `13 failed`（R1 亦红）；回执「无断言被削弱」与 R5 恒真相牴触。

## 证据明细

### 目录

- §1 机械检查
- §2 删/增用例对照（25 → 23）
- §3 变异自证与还原证明
- §4 删除导出与能力面
- §5 写面与占位边界
- §6 FINDINGS / REMEDIATION

### §1 机械检查（本评审实跑，非引用回执）

| 项 | 结果 |
|---|---|
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` RC=0 |
| test | RC=0，`Test Files 43 passed / Tests 1183 passed` |
| build | RC=0 |
| check:repo | RC=0（18 段 / 9 包） |
| TBD/TODO/FIXME/HACK/XXX | 0 命中（9 个改动文件） |
| 硬编码密钥 | 0 命中 |
| 边界 | WITHIN：`module.css` / `cost-panel-settings-card.tsx` / `provider-panel.tsx` / `settings-model.ts` / `settings.spec.tsx`；`panels/` `behaviors/` `routes/` `tools/` `shared/` `docs/` 零改动 |
| RED 相位 | VERIFIED（旧实现 + 新测试 = 13 failed / 10 passed） |

### §2 删/增用例对照

净 -2（25 → 23）。diff 中删 17 行 `it(` / 增 15 行，其中 4 处为同名改标题（R1 / W1 / W2 / W6），故**净删 13 例、净增 11 例**。

**删除的 13 例（无一例被「换成更弱断言」，全部随被测 UI 一并消失）**

| 旧例 | 测什么 | 判断 |
|---|---|---|
| R2 五家面板：凭据只读面 + 阈值输入 | 旧凭据只读面 | 合理删除（凭据入口归 5.3） |
| W3 深路径一行经 mutate 到达（3 段 op） | `providers.<id>.<field>` 写面 | 合理（1.2 裁决：该写面废止） |
| W4 清空阈值 = unset 3 段 op | 同上 | 合理 |
| W5 进度维度 radio → 4 段叶子路径 | `progress.dimension` 写面 | **能力消失，见 §4.3** |
| W7 buildProviderOps 只产出 op 列表 | 被删函数 | 合理 |
| P1 五家恒展开、无折叠控件 | 旧五卡布局 | 合理 |
| P2 标题 = `Provider - <显示名>` | 旧卡标题 | 合理 |
| P3 quota 三行**仅 opencode-go**；初值 20/10/10 | quota 行归属 | **约束被反转，见 §4.3** |
| P3b 类别判定（percent 出低额阈值+维度 / money 不出） | 类别分支 | **能力消失，见 §4.3** |
| P4 quota 三行是二级卡直接子节点、末行唯一 | 末行免尾线 | 由 R6 以实例卡口径接续 ✓ |
| P5 中段行不染 `data-last` | 同上 | 由 R6 接续 ✓ |
| P6 凭据 configured：徽标/来源/掩码可见 | 旧凭据面 | 合理（归 5.3） |
| P7 未配置：显示「未配置」、只读降级 | 旧凭据面 | 合理（归 5.3） |

结论：**不存在「删断言换绿」**——被删的都是被删功能的断言。但 P3 / P3b / W5 三例所承载的「类别分支 + 进度维度写面」属能力删除，而 spec 内无承接票（见 §4.3）。

**新增的 11 例**

| 新例 | 覆盖 | 判别力（实测） |
|---|---|---|
| R1 卡头/频率 Select/立即刷新/无 Save | 卡壳不变 | 弱（结构存在性） |
| R2 条目数 = 数组长度（0/1/3）+ `[data-provider]` 恒 0 | 需求 2.3 核心 | **强**（变异 A 转红） |
| R4 三窗口阈值齐备、无密钥/网关框 | 条目内容 | 中 |
| R6 三行皆共享 `SettingRow`、`data-last` 唯一 | 外观契约 | **强**（变异 B 转红） |
| R5 实例名 + 额度类型、空名回退 | 5.1 底线 | **空名回退部分恒真（Critical）** |
| K1 根节点是 `SettingRow` + `min/max` + 已存值 | 内核外观 | **强**（变异 B 转红） |
| K2 失焦才提交 / 非法值不提交 / disabled 透传 | 内核行为 | **强**（变异 C 转红） |
| K3 saved=`role=status`、error=`role=alert`、idle 不渲染 | 两态 | **强**（变异 B 转红） |
| W1 `refreshMs` 走 `set`，`mutate`/`updateInstance` 为 0 | 写面分流 | 强 |
| W2 同值不发写 | 需求 5.5 口径 | 强 |
| W3 载荷 `{thresholds}` 且 `Object.keys` 仅 `['thresholds']` | 1.2 裁决核心 | **强**（RED 转红） |
| W4 清空 = 回默认（非 0、非 unset） | 写面语义 | 强 |
| W5 只作用于目标实例 | 需求 2.2 | 强 |
| W6 行内两态 | 两态 | 中（saved 驻留行为未测，见 FINDING 2） |
| W7 无保存/放弃按钮 | 需求 2.6 | 守卫型 |

（表内 15 行含 4 处改标题的既有例，实际新增 11 例。）

### §3 变异自证与还原证明

| # | 变异 | 结果 | 说明 |
|---|---|---|---|
| A | 实例渲染保留，另加 `PANEL_PROVIDERS.map((id) => <div data-provider={id} />)` | **1 failed / 22 passed**，仅 R2 红 | 复现实现者主张 ✓ |
| B | `NumberFieldRow` 根节点由 `<SettingRow>` 改为自造 `<div>` | **4 failed / 19 passed**（R6 / K1 / K3 / W6） | 外观契约有判别力 ✓ |
| C | `onChange` 内即调用 `onCommit`（破坏失焦提交） | **1 failed / 22 passed**，仅 K2 红 | 控件行为有判别力 ✓ |
| D | 删掉空名回退：`displayName = instance.label` | **0 failed / 23 passed（全绿）** | **❌ R5 恒真** |
| RED | `git checkout HEAD -- src/client/components/settings/` + 新测试 | **13 failed / 10 passed** | R1/R2/R4/R5/R6/K1–K3/W2–W6 全红 |

**还原证明**：每次变异后 `cp` 回原件并 `cmp`，四次均输出 `RESTORE_IDENTICAL`（逐字节相同）；
还原后复跑 `typecheck` RC=0、`test` RC=0（1183 passed），`git status --porcelain` 只余评审前那 5 个 M + 2 个 task-back 文件。

### §4 删除导出与能力面

**4.1 五个被删导出确无消费者（自主 grep，含 `tests/client`、`client/index.ts`、`shared/`、`lib/`）**

`buildProviderOps` / `thresholdOps` / `providerRowOf` / `rawProviderRowOf` / `withProviderRow` 在 `packages/` 下仅命中
`settings-model.ts:8` 与 `cost-panel-settings-card.tsx:16` 的**注释文字**，零 import 消费者；`lib/` 只余旧构建产物（未跟踪，`lib/` 为空）。
`ProviderPanel` 及其 `ProviderPanelProps` 已无任何引用。→ 删除成立。

**4.2 壳契约仍被正确使用**

卡体只解构 `{ value, commit, statusOf, disabled }`；`commitPath` / `commitOps` **未被解构、未被调用**（`src` 内唯一命中是注释与 shared 壳的定义）。
`refreshMs` 仍走 `commit('refreshMs', n)`（W1 实测 `setCalls=[{field:'refreshMs',value:900000}]`）。→ 无「先写 providers 再写实例」双写路径。

**4.3 被顺手带走、但 spec 未安排承接的能力（需控制器裁决）**

- `warnThreshold`（金额类告警阈值，5 家都出）与 `lowThresholdPercent` + `progress.dimension`（percent 类 3 家出）的**写面全部消失**；
  检索 `tasks.md` / `requirements.md` / `20261114-cost-panel-quota-router`：除 1.2 迁移的「偏离默认」判定外**无任何任务承接**这三者。
  旧 `protocol.ts` 的 `cardConfig` 仍在解析它们、`balance-footer-card` 仍消费（阈值着色），即**读面活着、写面没了**。
- 同时 P3 的「quota 三行仅 opencode-go」被反转：新实现对**所有**实例出三窗口 quota 阈值（R4 把它钉成期望）。
  对 deepseek / openrouter 等实例如写 quota 阈值，host 侧无消费者（`quota` 只被 `opencode_go_quota` 工具读）= 写面空转。
- 这两点都源于「实例 `thresholds` = 既有三窗口」这一 design:195 规定与旧 `providers.*` 字段集不重合，属 spec 层缺口，
  本票照办不算越界；但删除没有任何登记（`docs/limits/cost-panel.md` 未动）。

### §5 写面与占位边界

- **写面切断**：唯一阈值写通道 `api.updateInstance(instance.id, { thresholds: nextThresholds })`（`cost-panel-settings-card.tsx:157-158`），
  载荷 `Object.keys` 仅 `['thresholds']`（W3 断言 + 实测绿），`setCalls`/`mutateCalls` 皆 0，载荷串化不含 `providers`。
- **不再固定出卡**：`provider-panel.tsx` 已无 `PROVIDER_IDS` / `PANEL_PROVIDERS` 映射式渲染（仅 `PANEL_PROVIDERS.includes` 用于 kind 类别判定）；
  卡体条目由 `state.instances.map(...)`（`cost-panel-settings-card.tsx:221`）产生，0 条给 `KEY.instanceEmpty`。
- **占位边界**：`InstanceCard` 渲染 provider 品牌名 + 实例名 + 额度类型标签 + 三行可交互阈值（`data-instance=<id>`），
  满足「至少按实例数组渲染出条目并显示实例名与额度类型」的底线，**不是空壳/TODO**；无状态点/两段式改名/当前值列/凭据/损坏态/新增入口，与 5.2–5.5 票面一致。
- **样式与 token**：新增类 `instanceCard/instanceHead/instanceName/instanceSub/instanceKind/instanceBody/empty` 全引 `--dcp-*`；
  字面量色值仅落在 `:root`（321–342）与深色块（376–390）两个 token 块，组件类区（1–310 行）0 命中；`tokens.spec.ts` 绿。

### §6 FINDINGS / REMEDIATION

**FINDING 1（Critical｜验证无效）** `settings.spec.tsx:437-459` R5 的「空名回退 provider 名」是恒真断言。
`[data-instance-title]` 内 `<span class=instanceName>{providerName}</span>` 恒在，`toContain('DeepSeek')` 与 `displayName` 的回退分支无关；
变异 D 实测全绿。回执「无断言被削弱 / R5 覆盖空名回退」不成立。
→ 整改：改为对 `.instanceSub` 取 `textContent` 直接断言回退值（label='' 时应等于 provider 品牌名），并补一条「删掉回退 → 该例必红」的变异自证写进回执。

**FINDING 2（Important｜行为回归且无测试）** `已更新` 行内态永不自动清除。
`CostPanelSettingsCard` 的 `rowStatus` 只有 4 处 `setRowStatus`，无定时器；而 shared `SettingRow`/壳的既有语义是 `SAVED_HOLD_MS=2000` 后回 `idle`。
5.1 票面要求「既有行项的外观与控件行为不变」，此为可观察行为差异，K3/W6 均测不出。
→ 整改：卡体补 2 秒回 `idle`（或复用 shared 导出的常量与同款定时器纪律，并在卸载时清理），或明确登记为 5.2 承接项并由控制器在 spec 中写明。

**FINDING 3（Important｜需控制器裁决）** §4.3 的写面能力消失与「全实例出 quota 三行」反转：`warnThreshold` / `lowThresholdPercent` / `progress.dimension` 的写面无承接票，
且新写面对非 opencode-go 实例无人消费。属 spec 层缺口，不能靠 5.1 自行补齐。
→ 请控制器裁决：指定承接票（新增或并入 5.2/取数侧）并写进 `tasks.md`，或在 `docs/limits/cost-panel.md` 登记为已知限制。

**FINDING 4（Suggestion｜未收口的死导出面）** `cost-panel-settings-card.tsx:48-68` 的 re-export 仍留 8 个已无消费者的名字
（`PROGRESS_DIMENSIONS` / `parseWarnThreshold` / `parseLowThreshold` / `numberField` / `ThresholdField` / `ProviderRowValue` / `CostPanelSettings` 等），
与同文件「5.1 起卡面已无 provider 行写面」的注释自相矛盾。建议与 FINDING 3 的裁决一起收口。

**FINDING 5（FYI）** 回执 RED 计数为 `12 failed`，本评审单文件实测 `13 failed`（R1 亦红）；不影响结论。

**REMEDIATION（驳回必需项）**

1. 修 R5 使其能区分回退逻辑（FINDING 1），并出示该例的变异自证。
2. 修 `saved` 驻留行为至与旧实现一致，或在回执中给出控制器裁决的承接票号（FINDING 2）。
3. FINDING 3 必须落到具体承接票或 limits 登记，不接受「后续票再说」的口头承诺。
4. 以上完成后重跑 TC/TEST/BUILD/REPO，回执附 RC 与删/增对照的更正。
