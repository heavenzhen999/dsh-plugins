---
VERDICT: APPROVED
TASK: 1.1
---

## 核查摘要

- 改动面 4 个文件全部在边界内：`src/shared/types.ts`、`src/shared/config.ts`、新增 `tests/shared/channel-identity.spec.ts`、改 `tests/behaviors/config-providers-migration-matrix.spec.ts`；无发现/凭据/读数/路由/client 越界改动。
- 需求 4.1：`sourceProviderId: ChannelId = string`（types.ts:22,382），`kind: ReadingSchemeId` 仍收窄为五套（types.ts:33-36,359,384）；`src/shared/` 内无 `panelChannelOf`、无 `sourceProviderId === kind` 断言、无从一方派生另一方的新代码。
- 需求 2.6：两项均必填、无默认值、无预填；写入校验（schema）按任务图属 1.2，本任务不越权。
- 显示名：`CHANNEL_LABELS` 独立成表（types.ts:60-84），`src/` 内零消费点 = 不参与判定；缺失回落原名已在注释与测试中体现。
- 旧五家反序列化：`migrateLegacyProviders` 逻辑一行未改，`configProviders` 存在即原样投影（config.ts:294-313），无数据搬迁；新增同名用例与既有 20 条矩阵用例全绿。
- 机械：tests RC=0（72 文件/1829 用例）、fmt RC=0；typecheck RC=2 的 11 条全在本任务文件面之外（后续任务旧契约），本任务域内 0 条。无 TBD/TODO/FIXME/any。
- 结论：行为真实、边界干净、验收标准覆盖到位；余下 3 条为非阻塞建议（见明细）。

## 发现明细

### Suggestion 1 — 显示名「缺失回落原名」尚无双侧生产实现可证
- 证据：`src/shared/types.ts:60-84`（表与注释）、`tests/shared/channel-identity.spec.ts:97-101`（回落用的是测试内本地 `labelOf` lambda）、`design.md:373`（`channelLabel(id, peers)` 属 client 展示面）。
- 说明：本任务只交付表本身，`src/` 内无任何 `CHANNEL_LABELS` 消费点，故「只影响展示」当前成立；但回落表达式的生产实现在 5.x。建议 5.x 用 client `channelLabel` 的测试证明「缺失回落原名」与「同显示名可区分」，并复核该表不进任何判定路径（需求 5.1、5.2）。

### Suggestion 2 — 「同通道多实例」用例未过写入面
- 证据：`tests/shared/channel-identity.spec.ts:58-68`（经 `migrateLegacyProviders` 投影证明两实例不被归一）、`src/behaviors/config.ts:162-166`（schema 仍收紧到五家，属 1.2）。
- 说明：需求 4.1 的「允许同一通道存在多个实例」目前只证明投影不归一，未证明实例 schema 接受；1.2 放宽校验落地后建议补一条经 schema 的用例。

### Suggestion 3 — RED 原始输出未落 `.log`
- 证据：`task-back/impl-1.1.log` 只含全包 test / `tsc --noEmit` / `oxfmt --check` 三段；RED 结论仅存于 `task-back/impl-1.1.md:18` 一行（`RC=1`，`Tests 3 failed | 5 passed (8)`）。
- 说明：RED 结论本身与验收标准相关且可信（三条 `CHANNEL_LABELS` 用例在表尚不存在时红），按回执与落盘分工，命令原始输出应入 `.log`。

### FYI 1 — typecheck 余 11 条均越界
- 证据：`task-back/impl-1.1.log:91-113`（balance-scheduler 3、harness-providers 1、index 1、instance-collection 1、route 3、state 1、tests/routes/route-integration 1），无一条落在 `src/shared/types.ts` / `src/shared/config.ts` / 本任务两个测试文件。
- 说明：按派发口径属 2.x/3.x/4.x/5.x 仍用旧契约，不构成驳回。

### FYI 2 — 既有 fixture 凭据字面量非本次引入
- 证据：`tests/behaviors/config-providers-migration-matrix.spec.ts:155`（`apiKey: 'sk-mystery'`），本任务对该文件的 diff 只动 177-183 行；新测试用 `dummy-test-key` 假值。
- 说明：凭据抽查无新增真实密钥模式；`.log` 与回执未出现任何凭据值。

### 机械检查记录
- Tests：PASS（读 `task-back/impl-1.1.log:83-87`，`pnpm -C packages/dsh-cost-panel test` RC=0，72 文件 / 1829 用例；未重跑）。
- TBD/TODO grep：CLEAN（4 个文件 grep rc=1）。
- Secrets grep：CLEAN（无新增密钥模式，见 FYI 2）。
- Static checks：typecheck RC=2（11 条全越界）、fmt RC=0。
- Boundary：WITHIN。
- Boundary audit：CLEAN（无跨边界隐藏依赖；`kind` 与 `sourceProviderId` 仅在数据形状层并列，分派拼接留给 3.x）。
- RED phase：VERIFIED（回执正文有命令与失败条数，见 Suggestion 3）。
