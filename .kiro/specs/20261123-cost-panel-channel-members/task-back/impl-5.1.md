---
STATUS: DONE
TASK: 5.1
RC: 1
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要

- `src/client/i18n/index.ts`：`instanceUnavailableReasonUnsupported`（「本面板不支持读数」）退役，换为 `instanceUnavailableReasonAccountCredential`（zh「账号登录通道，不是 API key 通道」/ en `Account sign-in channel, not an API key channel`）；`panelUnsupported` 键删除；新增 `panelUnauthorized`（「未授权」/`Unauthorized`）；`panelNoCredentials` 改「凭据不可解析」、`panelError` 改「读取失败」（zh/en 双侧）。
- `src/client/behaviors/instance-quota.ts`：`REASON_KEY` 三档失败态各占一行且值互不相同（`no-credentials` / `unauthorized` / `error`）；退役的 `unsupported` 并入失败文案；`disabled` 仍不进该表（损坏文案是卡片上的 `KEY.instanceBroken`），表上注释写明该口径。
- `src/client/components/settings/add-provider-dialog.tsx`：`reasonKeyOf` 里与两档枚举无交集的死比较 `'unsupported'` 换成 `'account-credential'`（收掉 `add-provider-dialog.tsx:98` 那条类型错）。
- `src/shared/protocol.ts`：`InstanceQuotaView.reason` 的注释改指 `KEY.panelUnauthorized`，清掉对已删键的引用（仅注释，无判据改动）。
- 测试：新增 `tests/client/i18n/readout-status-copy.spec.ts`（S1–S7）；`add-provider-dialog.spec.tsx` 两档原因改写为 `account-credential`（U1/U4 的逐档成对与互不串台断言保留）；`readout-instance` / `instance-strip-card` / `strip-cover` / `instance-dialog` 四文件把已删键引用换成 `KEY.panelError` 文案。

## 证据明细

- **RED（无运行时开关；新测试对旧实现）**：`pnpm exec vitest run tests/client/i18n/readout-status-copy.spec.ts` → RC=1，`Tests 7 failed (7)`，S1–S7 全红，关键断言行：`expected '余额获取失败' to be undefined`（S1：`panelUnauthorized` 键当时不存在）、`expected '无公开余额接口' to be '余额获取失败'`（S4：`unsupported` 档仍带独立文案）、`expected [ '成本面板', …(101) ] to not include '本面板不支持读数'`（S5）。日志 `task-back/impl-5.1.red.log`。
  - 未引入特性开关的理由：本次改动的主体是 `KEY` 键名退役 + 字典值，键名与键集属编译期契约（D1/D2 双向锁要求「字典键集 ≡ KEY 取值集」，旧键留着就会有一条游离键），无法双轨；与 3.3 / 4.1 同口径，「摘开关」= 无条件执行，终局全量验证即该状态。
- **GREEN（目标面）**：`vitest run` 九个相关文件（新 spec + `i18n/` 整目录 + add-provider-dialog/readout-instance/instance-strip-card/strip-cover/instance-dialog）→ RC=0，`Tests 647 passed (647)`。日志 `task-back/impl-5.1.green.log`。
- **TEST（全包）**：RC=1，`Tests 75 failed | 1790 passed (1865)`、`Test Files 12 failed | 62 passed (74)`；**失败文件集与逐文件条数与基线逐行一致（75 / 12，零消除、零新增）**——本任务是文案面，不修任何既有红点，新增的 7 条用例全绿。
- **TYPECHECK**：RC=2，**32 条**（基线 37，消除 5 条，全部落在本任务的「原因 / 状态文案映射」面）：`add-provider-dialog.tsx(98)`、`add-provider-dialog.spec.tsx(460,478,500,549)`。
- **FMT**：RC=0（`All matched files use the correct format.`，649 文件）。

### 剩余 75 条红点（承接任务不变，与基线同集）

| 红点 | 条数 | 承接 |
| --- | --- | --- |
| `route.spec` / `index.spec` / `refresh-instances` / `instances` / `route-integration` / `state-credential-follow` | 44 | 6.3（`HARNESS_TO_PANEL` 退役后的 `/route`、`/refresh`） |
| `three-face-consistency` / `recovery-three-face` / `delete-chain` / `add-instance-chain` | 24 | 5.3（client 展示面：`data-strip="quota"` 缺失，根因是测试夹具缺 `activeChannels`） |
| `credential-chain` / `apply` | 7 | 6.1（`apply()` 真实装配与 provider 级旧形态退场） |

### 剩余 32 条 typecheck 的归属（逐条点名）

- **留给 5.3（13 条，展示名与同名消歧）**：`src/client/behaviors/instance-kind.ts:52`、`src/client/components/panels/instance-dialog.tsx:122,239`、`src/client/components/panels/instance-strip-card.tsx:177`、`src/client/components/settings/config-provider-card.tsx:269,346,463`、`tests/client/components/panels/instance-dialog.spec.tsx:281,287,321,322`、`tests/client/components/settings/settings.spec.tsx:388,1597`。
- **留给 5.3（4 条，展示面夹具缺 `activeChannels`）**：`tests/client/recovery-three-face.spec.tsx:177`、`tests/client/components/settings/add-instance-chain.spec.tsx:170`、`tests/client/components/settings/delete-chain.spec.tsx:183`、`tests/client/three-face-consistency.spec.tsx:195`。
- **留给 6.3（15 条，host 路由面）**：`src/index.ts:496`、`src/routes/route.ts:68,284,313,589`、`tests/routes/index.spec.ts:119,176`、`tests/routes/instances.spec.ts:148`、`tests/routes/refresh-instances.spec.ts:93`、`tests/routes/route-integration.spec.ts:204,213,296`、`tests/routes/route.spec.ts:233,241`、`tests/routes/state-credential-follow.spec.tsx:54`。

### 范围裁定记录

- 「额度类型」标签改「读数方案」（design.md:170 同一句）**未做**：该组键被 `instances-locales.spec.ts` D3 逐字对账到设计台 `design/cost-panel-sidebar/add-instance.html`，改名须与 5.2 的弹窗改造 + 设计台快照同批落地，本任务只做原因 / 状态文案面。
- 需求 5.3「候选为空时说明并禁用确认」属 5.2，本任务未碰；host 端候选与损坏态判据未改。
