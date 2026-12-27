---
STATUS: DONE
TASK: 5.3
RC: 1
EVIDENCE: task-back/impl-5.3.log
---

## 变更摘要

- 新增 `src/client/behaviors/channel-label.ts`：`channelLabel(id, peers)` = `CHANNEL_LABELS[id] ?? id`（**通道原名回落**，不取 `PROVIDER_LABELS`）；同一 `peers` 内另有**不同**通道落到同一显示名时追加 ` · <通道标识>` 后缀（示例形态 `OpenCode Go · opencode-go`），只影响显示。
- 实例卡（`config-provider-card.tsx`）：通道前缀段与未命名回退都改走 `channelLabel`，新增可选 `peers` prop；列表位（`cost-panel-settings-card.tsx`）按整份实例数组算一次传入。
- Sidebar 条（`instance-strip-card.tsx`）：未命名回退由 `PROVIDER_LABELS` 改为 `channelLabel`，`peers` 取本条持有的实例集合。
- 详情弹层（`instance-dialog.tsx`）：名字段通道位改走 `channelLabel`，`peers` 由弹层实例集合算一次逐段下发。
- 方案键收敛：阈值列窗口集与阈值行文本改取 `instance.kind`（读数方案），修掉把通道当方案键用的三处（`PROVIDER_WINDOWS[kind]` / `thresholdTextOf(..., kind, ...)`）；`behaviors/instance-kind.ts` 的 `kindProviderOf` 直取 `kind`（通道已放宽成 `ChannelId`，旧回落路径不再成立）。
- 测试：新增 `tests/client/channel-label-display.spec.tsx`（9 例，三面 + 纯函数）；4 处夹具补 `activeChannels`（替换 `activePanels`）；`settings.spec` / `instance-dialog.spec` / `add-instance-chain.spec` 的展示名断言按「通道显示名」口径改写；`tests/tools/residual-scan.ts` 的阈值门正则随 `sourceProviderId → kind` 更新。

## 证据明细

- **RED**（开关 OFF）：`pnpm -C packages/dsh-cost-panel exec vitest run tests/client/channel-label-display.spec.tsx` → RC=1，`Tests 5 failed | 4 passed (9)`，首个失败：撞名两侧未追加后缀（`expected 'OpenRouter' to be 'OpenRouter · openrouter'`），三面撞名用例同样红。落盘 `task-back/impl-5.3.red.log`。
- **GREEN**：实现后同文件 9 例全绿；`tests/client` + `tests/tools` + `tests/shared` 合跑 `1034 passed`（RC=0）。
- **摘开关**：本特性无运行时开关（纯展示函数），实现即无条件生效，测试仍全绿。
- **全包测试**：基线 `75 failed | 1795 passed (12 文件红)` → 本次 `51 failed | 1828 passed (8 文件红)`，**消除 24 条、新增 0 条**。剩余：
  - 归 6.1（7 条，未动）：`tests/behaviors/apply.spec.ts` 2、`tests/behaviors/credential-chain.spec.ts` 5；
  - 归 6.3（44 条，未动）：`tests/routes/route.spec.ts` 24、`index.spec.ts` 10、`route-integration.spec.ts` 4、`refresh-instances.spec.ts` 3、`state-credential-follow.spec.tsx` 2、`instances.spec.ts` 1。
- **typecheck**：基线 32 条 → `15` 条，**消除 17 条**（展示名 13：实例卡 4 / 条 1 / 弹层 2 / instance-kind 1 / `instance-dialog.spec` 4 / `settings.spec` 2；夹具 `activeChannels` 4）。剩余 15 条全在 host 路由面（`src/index.ts`、`src/routes/route.ts` 4、`tests/routes/*` 10），归 6.3。
- **fmt**：`pnpm fmt` 后 `pnpm fmt:check` → `All matched files use the correct format.`（RC=0）；格式化后复跑 `tests/client tests/tools tests/shared` 仍 `1034 passed`（落盘 `task-back/impl-5.3.postfmt.log`）。
- 边界：未改 host 端、未改下游额度路由、未改 `tasks.md`、未新增依赖、无 `any` / TODO / FIXME / TBD、无新文案键（后缀是 ` · <id>` 形态，非字典文案）。
