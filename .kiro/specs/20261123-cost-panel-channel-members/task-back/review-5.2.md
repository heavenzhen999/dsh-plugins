---
VERDICT: APPROVED
TASK: 5.2
---

## 核查摘要

- 差分面：`add-provider-dialog.tsx`、`i18n/index.ts`、`shared/protocol.ts`、两个测试文件、`design/cost-panel-sidebar/add-instance.html`；host 的 `routes/**`、`behaviors/**` 未动。
- 两个下拉是两个独立 `useState`（`add-provider-dialog.tsx:118-119`），初值皆 `''`，选一级不触碰另一级，无默认选中、无交叉推断（`ready` 仅做合取）。
- 只选其一时 `disabled` 为真且点击 `onConfirm` 计数 0（S1 两档）；`opencode-go-2` + `opencode-go` 这组非同名列发出载荷逐字等于两项（S2）。
- 不可选原因直接读 `entry.reason`（`reasonKeyOf` 只做两档联合映射，不按 id/label 复算），逐条渲染 label + 原因（S5 用反直觉 id/原因对钉住）。
- 候选为空：`providers.length === 0` 出说明行、`optionsOf('provider')` 零项、确认禁用且点击不交回（S4）。
- 标签改名走 i18n 字典 zh/en 双侧，渲染面无硬编码文案；`grep 额度类型` 在 `src` 仅剩注释，设计台 html 已无旧文案。
- 机械：独立复跑 `add-provider-dialog.spec.tsx` 21/21、`instances-locales.spec.ts` 29/29 绿；`typecheck` RC=2、32 条且 0 条落在改动文件（= 5.1 基线 32）；全量 75 failed / 12 文件 / 1795 passed 与 5.1 的 75 / 12 / 1790 逐项一致 → 0 消除、0 新增，+5 即新增用例。
- 无 `any` / `TBD` / `TODO` / `FIXME` / 桩；RED 证据在 `task-back/impl-5.2-red.log`（S3 红）。

## 发现明细

### 边界问题 1：改动 `design/cost-panel-sidebar/add-instance.html` —— 必要同步，非越界（裁决：放行）

- 该文件是仓内「设计台」原型屏，是文案与形态的在库真源：`tests/client/i18n/instances-locales.spec.ts:114-152` 的 D3 断言「zh 字典每个实例键的值逐字出现在设计台各屏」并点名 `add-instance.html` notes 的说明行原文；`tokens.spec.ts` 亦以 `design/cost-panel-sidebar/tokens.css` 为配色真源。
- 因此「额度类型 → 读数方案」的字典改名必然要求该屏同批同步，否则 D3 转红（实现者记录 6 条 D3 红即此因，本次独立复跑 locales 29/29 绿即证明已同步到位）。
- 改动内容只有 5 处文案（两处 label、一处占位、一处 hint、一处 notes），无版式/结构/样式变化；方向与 AGENTS.md 第 6 条「设计稿文案取自字典」一致，不是自编文案，也不是在标准与实现冲突时擅改实现（第 8 条情形不成立）。
- 结论：属「文案联动的必要同步」，在 5.2 范围内。

### 边界问题 2：改动 `src/shared/protocol.ts` —— 弹窗所需字段的最小面（裁决：放行）

- 改动仅 1 行类型：`CreateInstancePayload.sourceProviderId` 由 `PanelProviderId`（五家字面量联合）放宽为 `ChannelId`（`= string`，`types.ts:22`），另有注释同句改写；无运行时逻辑、无新增导出、host 文件零改动（`git status` 只列该文件，`routes/**` / `behaviors/**` 未出现）。
- 该形态与已批准的 host 契约一致而非侵入：`src/routes/shared/instance-ops.ts:210-211` 已按「任意非空通道 id」校验，`src/behaviors/config.ts:166` 的 schema 为 `z.string().min(1)`（design.md:161/167 明确）。放宽的是**声明与实现对齐**，宿主行为不变。
- 必要性：`AddProviderChoice.sourceProviderId` 放宽为 `ChannelId` 后，未被改动的调用方（`cost-panel-settings-card.tsx`）把该值交给 `CreateInstancePayload` 即要求载荷同域；不放宽只能靠 `as` 强转造假，或在界外改卡片。当前选择的正是最小且诚实的一面。
- 唯一瑕疵（Suggestion）：design.md:157 的 Modified Files 清单未列举 `CreateInstancePayload` 这一项（只列了 `ProviderCandidate` / `ProviderUnavailableView` / `InstanceStateView`）；建议在 7.x 设计对齐核对时补记，避免下次对齐复盘时被当成未登记的契约漂移。

### 其余发现

- **Suggestion**：RED 证据只覆盖改名（S3 红），`ChannelId` 域的放宽没有 tsc RED 记录——S2 的 `AddProviderChoice` 字面量在旧类型下会多出 1 条 typecheck 错（32→33），该判别力现由 typecheck 承担。建议后续在此类「类型域放宽」任务留一条 tsc 基线对照。
- **FYI**：S1 / S4 与既有 C1（确认关态）/ C6（候选为空）在断言面上有重叠，旧实现下即为绿；S2（非同名列 + 逐字载荷）与 S5（反直觉 id/原因对）才是本任务新增的判别面，足以支撑任务可观察项。
- **FYI**：`额度类型` 仍残留在 `protocol.ts:265/372/379` 等注释与 `config-provider-card.tsx` 注释中，均非用户可见文案，归属 5.3 及后续任务，不在 5.2 处理。
- 无新增越界：未触碰卡片署名/同名消歧（5.3）、下游额度路由（6.3）、`tasks.md`。
