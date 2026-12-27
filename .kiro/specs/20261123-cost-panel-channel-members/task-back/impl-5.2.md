---
STATUS: DONE
TASK: 5.2
RC: 1
EVIDENCE: task-back/impl-5.2.log
---

## 变更摘要

- `src/client/components/settings/add-provider-dialog.tsx`：`AddProviderChoice.sourceProviderId` 由 `PanelProviderId` 放宽为 `ChannelId`，第一级 state 同步放宽、去掉 `as` 强转；文案与注释就地改称「通道 / 读数方案」。
- `src/client/i18n/index.ts`：`instancePickProvider`→「选择通道」、`instancePickKind`→「选择读数方案」、`instancePickerPlaceholder`→「请选择读数方案」、`instanceNoProviders`→「尚未在模型中配置任何通道」、`instanceNoKinds`→「没有可选的读数方案」、`instanceUnavailableLead`→「以下通道未列为候选」、`instancePickerHint` 全文改写（zh/en 双侧）。
- `src/shared/protocol.ts`：`CreateInstancePayload.sourceProviderId` 由 `PanelProviderId` 放宽为 `ChannelId`（host 校验 `instance-ops.ts` 已按「任意非空字符串」），与设计稿改造同批收口。
- `design/cost-panel-sidebar/add-instance.html`：两处标签 / 占位 / 提示行 / notes 引用文案同步（D3 逐字对账的文案源）。
- 测试：`add-provider-dialog.spec.tsx` 新增 S1–S5（只选其一禁用、`opencode-go-2`+`opencode-go` 可提交、读数方案改名、候选为空、原因按接口下发）；`protocol-instances.spec.ts` 契约断言改为 `ChannelId`。

## 证据明细

- **RED（无运行时开关；新测试对旧实现）**：`pnpm -C packages/dsh-cost-panel test` → RC=1，`Tests 76 failed | 1794 passed (1870)`；新增 5 例中 `S3 第二级改称「读数方案」` 红（`zh[instancePickKind]` 仍为「选择额度类型」），S1/S2/S4/S5 绿。日志 `task-back/impl-5.2-red.log`。
  - 未引入特性开关：本仓无实验开关设施（5.1 已论证），键名属编译期契约、无法双轨；「摘开关」= 无条件执行，终局全量验证即该状态。
- **GREEN 首轮（暴露连带面）**：75→81 失败，多出的 6 条全在 `tests/client/i18n/instances-locales.spec.ts` D3「与设计台逐字一致」（字典已改名、设计稿未同步）；typecheck 32→33（`cost-panel-settings-card.tsx:347` 载荷类型过窄）。同步设计稿 + 放宽 `CreateInstancePayload` 后，该处消除、`protocol-instances.spec.ts:169` 旧断言转红。
- **GREEN 终局**：`protocol-instances.spec.ts` 断言改 `ChannelId`，typecheck 回落到基线。
- **TEST（全包）**：RC=1，`Tests 75 failed | 1795 passed (1870)`、`Test Files 12 failed | 62 passed (74)`——**与基线逐项一致（75 / 12 文件），新增 0、消除 0**；新增 5 例全绿（通过数 1790→1795）。
- **TYPECHECK**：RC=2，**32 条**（18 文件，分布与基线逐项相同：5.3 承接 17 条、6.3 承接 15 条），新增 0、消除 0。
- **FMT**：RC=0（`All matched files use the correct format.`，649 文件）。
- **CONCERNS**：无新增红点。剩余 75 红与 32 条 typecheck 仍按基线归属承接（`route`/`index`/`refresh`/`instances`/`route-integration`/`state-credential-follow` 44 条 → 6.3；`three-face-consistency`/`recovery-three-face`/`delete-chain`/`add-instance-chain` 24 条 → 5.3；`credential-chain`/`apply` 7 条 → 6.1）。
