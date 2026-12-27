---
STATUS: READY_FOR_REVIEW
TASK: 14.3
RC: 0
EVIDENCE: task-back/impl-14.3.md
---

## 变更摘要

- 损坏态判据改为 **host 用「存在」集合（`activePanels`）派生**：`InstanceStateView.broken?: boolean`
  随 `/state` 与 `/refresh` 下发，唯一求交函数是既有的 `isInstanceDiscovered`，凭据面不参与。
- **client 侧误判彻底收掉**：`isInstanceBroken(instance, candidates)` → `isInstanceBroken(instance)`
  只读 `instance.broken === true`；`ConfigProviderCard` / `InstanceDialog` 上的
  `providerCandidates` prop 连同两处传参一并删除，client 再无「不在候选表 ⇒ 损坏」的推算路径。
- 三处（损坏态 / 候选表 / 不可选条目）读同一次 `getActive()` 快照，`/state` 组装点不新增发现来源。
- 协议面同步：`normalizeInstanceRows` 只认布尔 `broken`（旧 host 缺席 = 不知道 = 不损坏），
  候选表注释就地改为「只服务新增弹窗，不是损坏判据」。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 14.3
- TASK_BRIEF: 损坏态 = 关联通道不在存在集合；凭据不可解析不参与判定；损坏态、候选表、不可选条目读同一份发现结果；某实例凭据被移除后仍不损坏且照常取数，通道从配置移除时转为损坏。
- FILES_CHANGED:
  - src（12）：`shared/protocol.ts`、`routes/state.ts`、`routes/refresh.ts`、`index.ts`（组合根注释）、
    `behaviors/harness-providers.ts`、`client/behaviors/instance-kind.ts`、`client/behaviors/api.ts`、
    `client/behaviors/store.ts`、`client/settings/config-provider-card.tsx`、
    `client/settings/cost-panel-settings-card.tsx`、`client/panels/instance-dialog.tsx`、
    `client/panels/sidebar-strip-panel.tsx`
  - tests（+2 新 / 4 改）：`tests/routes/state-instance-broken.spec.ts`（新，4 例）、
    `tests/client/behaviors/instance-broken.spec.ts`（新，3 例）、`tests/client/recovery-three-face.spec.tsx`
    （+C11/C12、链路补 provider 级凭据面与全量路由）、`tests/client/components/settings/config-provider-card.spec.tsx`、
    `tests/client/components/panels/instance-dialog.spec.tsx`、`tests/routes/instances-integration.spec.ts`
- REQUIREMENTS_CHECKED: 4.1, 4.4, 4.6
- DESIGN_CHECKED: `design.md` 133–140（System Flows「损坏态判定」：known 求交、凭据不参与）、
  218（`providerUnavailable` 由同一次发现派生、数据源为全量路由）、256（Data Models：
  `sourceProviderId` 必须存在于 known 否则派生 broken）、347（Error Handling「凭据不可解析」：
  不进候选但仍在 known，在用实例不受影响）、`research.md`；组件块「实现说明」的
  `instances[].broken` = known 求交与「三者共用同一次发现」
- RED_PHASE_OUTPUT: 新用例先红：`vitest run` 两个新文件的 RC=1，`5 failed | 2 passed (7)`；
  host 侧 B1/B2/B3/B4 全红（`expected undefined to be false/true`——`broken` 尚未下发），
  client 侧 `broken=true → 损坏` 红（`expected false to be true`——旧判定吃候选表，不吃下发布尔）。
  原始输出见 `task-back/impl-14.3.red.log` 与证据日志的 `[RED]` 段。
- TESTS_RUN:
  - `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → **RC=0**，61 文件 / 1396 用例全绿
  - `pnpm -C packages/dsh-cost-panel typecheck` → RC=0
  - `pnpm run lint` → RC=0
  - `pnpm exec oxfmt <17 个改动文件>` → RC=0；`pnpm run fmt:check` → RC=0（618 文件）
- CONCERNS:
  1. **写端点回包不下发 `broken`**（`buildInstanceViews` 的 `active` 为可选缺省）：写请求不为判定多读一次 DSH 配置。
     代价是「写回包」与「`/state`」的实例投影在 `broken` 一档上不同形，`tests/routes/instances-integration.spec.ts`
     的逐字节比对已收敛为「配置面」比对面，并显式断言该唯一差异（`/state` 有布尔、回包无该键）。
     client 侧写应答从不进 store（写后一律 `store.reload()`），故不影响三面口径。
  2. **`/refresh` 回包改为带一次发现**（`deps.getActive()`）：该请求此前不做发现，这是请求内的首次调用，
     不是「为判定再调一次」；不这么做时回包 `instances` 会覆盖 store 并抹掉损坏标记（三面短暂显示正常）。
  3. **props 面收窄**：删除 `ConfigProviderCardProps.providerCandidates` 与 `InstanceDialogProps.providerCandidates`，
     既有 client 用例改由 `instance.broken` 驱动（`makeDead()` 带 `broken: true`）。
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: `task-back/impl-14.3.md`（本文件）、`task-back/impl-14.3.log`（命令原始输出）、
  `task-back/impl-14.3.red.log`、`task-back/impl-14.3.test.log`（均不提交）

## 证据明细

| 判据 | 落点 | 结果 |
| --- | --- | --- |
| 凭据被移除 → 不损坏且照常取数 | `state-instance-broken.spec.ts` B1/B2（host）、`recovery-three-face.spec.tsx` C11（端到端三面） | 绿 |
| 通道从配置移除 → 转为损坏 | `state-instance-broken.spec.ts` B3、`recovery-three-face.spec.tsx` C12 | 绿 |
| 三处读同一份发现结果 | `state-instance-broken.spec.ts` B4（候选表 / 不可选条目 / broken 三向对齐 + `getActive` 调用计数 = 1） | 绿 |
| client 不再自行推算 | `instance-broken.spec.ts`（坏 / 好+凭据未配置 / 旧 host 缺席三态） | 绿 |
| 全包回归 | `pnpm -C packages/dsh-cost-panel test` | RC=0，1396/1396 |
