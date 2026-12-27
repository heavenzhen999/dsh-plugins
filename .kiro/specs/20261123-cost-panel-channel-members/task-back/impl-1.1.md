---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要

- `src/shared/types.ts`：新增 `ChannelId = string`（通道标识 = DSH provider id 原值）；`PanelProviderId` 注释改为「读数方案」并新增 `ReadingSchemeId` 别名；`ConfigProviderInstance.sourceProviderId: ChannelId`、`kind: ReadingSchemeId`，二者不再互相派生、不再断言相等；新增 `CHANNEL_LABELS`（通道显示名，只影响展示，缺失回落通道原名），`PROVIDER_LABELS` 保留给方案下拉。
- `src/shared/config.ts`：只随类型放宽更新注释（`kind = id` 段改写为「老数据形态」、实例标签口径改为通道名 + 读数方案）；迁移与投影逻辑一行未变，无数据搬迁。
- `tests/shared/channel-identity.spec.ts`（新，8 条）：自建通道可绑任一方案、方案域仍五套、同一通道多实例各持方案、已持久化异构实例原样保留、旧五家同名实例迁移后行为不变、通道名缺失回落原名、通道名表与方案表独立。
- `tests/behaviors/config-providers-migration-matrix.spec.ts:180`：`PANEL_PROVIDERS.includes(string)` 改按字符串域比较（本任务类型放宽引起的同域断言修正，行为不变）。
- 包级 typecheck 余 11 条**越界**报错，全部属后续任务未落地的旧契约读取点（清单见 CONCERNS）；本任务域内（`types.ts` / `config.ts` / 新增与改动测试）零类型错误。

## 证据明细

- RED：`pnpm -C packages/dsh-cost-panel exec vitest run tests/shared/channel-identity.spec.ts --maxWorkers=1` → RC=1，`Tests 3 failed | 5 passed (8)`（三条 `CHANNEL_LABELS` 用例因表尚不存在而失败）。
- GREEN：同一命令 → RC=0，`Tests 8 passed (8)`。
- 全包 test：RC=0，`Test Files 72 passed (72)` / `Tests 1829 passed (1829)`。
- typecheck：RC=2，11 条越界报错（见 CONCERNS），本任务域内 0 条。
- fmt：`pnpm fmt` 后 `pnpm fmt:check` → RC=0。
- log：`.kiro/specs/20261123-cost-panel-channel-members/task-back/impl-1.1.log`
