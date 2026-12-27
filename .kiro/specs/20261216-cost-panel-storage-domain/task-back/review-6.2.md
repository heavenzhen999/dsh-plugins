---
STATUS: APPROVED
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.md
---

## 变更摘要

- 4 文件、4 增 5 删，全部为注释/测试标记：`route-face.ts:50`（settings 现取）与 `:63`（宿主未提供 settings 服务）改写为领域快照/组合根注入、`balance-scheduler.ts:74` 与 `apply.spec.ts:52` 去掉 settings 作为凭据来源、`config-write.spec.ts:152` 删除语义过期的降级标记。
- 生产逻辑、断言语义、文档、降级登记数据行与版本点位零改动；改动全部落在 `packages/dsh-cost-panel` 内，未越界。
- 独立复跑（当前工作树）全部门禁：test RC=0（88 文件 / 2004 例）、typecheck RC=0、build RC=0、check-repo RC=0、check:all RC=0（9/9）、fmt:check RC=0。
- 扫描 25 行命中逐条核对：需清理的 5 处确已清；保留项为迁移清键 seam、清键/重试用例夹具、`edits.count=0` 负向守卫、React「重挂」与深等判据，均属任务原文允许的保留。
- 结论：APPROVED。

## 证据明细

### 机械检查（本评审独立复跑，非引用实现者日志）

- `pnpm -C packages/dsh-cost-panel test`：RC=0，「88 passed / 2004 passed」。
- `pnpm -C packages/dsh-cost-panel typecheck`：RC=0。
- `pnpm -C packages/dsh-cost-panel build`：RC=0。
- `node scripts/check-repo.mjs`：RC=0，「check:repo 通过（扫描 25 段 / 9 包）」。
- `pnpm check:all`：RC=0，ok 行 9 条 + 「check:all 通过（9 项）」。
- `pnpm fmt:check`：RC=0（770 文件）。
- `TBD/TODO/FIXME/HACK/XXX`：改动 4 文件零命中。
- 硬编码密钥：零命中（diff 全为注释文本，无任何凭据字面量）。
- 真实配置目录：`impl-6.2.log` 与本次测试日志均无 `~/.dsh/`（用户配置根）访问；测试对 `DSH_HOME` 一律经 `vi.stubEnv` 指向临时目录。

### 任务原文三项逐条核对

1. 实例/路由常规写不经配置编辑：`config-write.ts` 无 `configEditor` 引用，写面只依赖 `CostPanelDomainStore`；`configEditor` 在 `src` 中仅存于 `index.ts:207-220`（迁移清键 seam，登记键 `cost-panel-config-editor`）与 `storage-migration.ts:30,126`（清键调用）。与 design「清理检查」一致。
2. 测试夹具无旧配置编辑写桩：`storage-migration.spec.ts` 的 15 处均为「清键成功/缺服务/缺条目/被拒/重试/并发合并」用例夹具（含 `:440` 标记）；`apply.spec.ts:1497,1613` 与 `instances-integration.spec.ts:306` 断言 `edits.count === 0`，属「常规写不得调用」的负向守卫。
3. 过期注释清理：`route-face.ts:50` 改写与 `index.ts:264-269` 行为一致（就绪取快照，未就绪回落旧投影）；`:63` 与 `index.ts:283,472` 一致（组合根恒注入写缝）；`balance-scheduler.ts:74` 与 `273-274`（`credentialResolver.probeReadiness` 单一触发源）及 `credentials.ts:77`「刻意不含配置或设置读面」一致。

### 被删标记的语义核对

`config-write.spec.ts:152` 用例「存储设施缺席 → 抛错（端点回 write-failed）」内部只有 `WriteStore` 替身，全程不出现配置编辑，标记确属语义过期；能力键 `cost-panel-config-editor` 仍由 `tests/behaviors/storage-migration.spec.ts:440`（缺配置编辑服务 → 告警且可重试）承载，登记表 9 行 ⇄ 9 个 `// degrade:` 标记一一对应，check-repo 的 degrade 段 RC=0。

### 边界与设计一致性

- 改动面：`src` 注释 2 文件、`tests` 注释/标记 2 文件；`docs/**`、`docs/standards/2-common-能力降级.md`、`package.json`、`src/version.ts`、`README.md` 均未触碰（6.1 已收口，`v0.17.0` 五处一致），无隐藏耦合或跨边界协作。
- 版本面与登记面零改动，符合「6.2 不重复 6.1 收口」的依赖关系。
- RED 阶段：N/A——本任务非行为类（无断言/逻辑改动），不适用 RED 证据。

### CONCERNS 判定（均判为合理留作后续，不构成驳回）

1. `route-face.ts:66` 空引用括注「（ 的稳定 id 语义）」：`git blame` 指向 `0a34b0f19`（2026-12-13），早于本 spec 全部提交，属注释基线/规则面维护的遗留；在功能提交里顺手改会把规则面改动混入功能改动，且与迁移语义无关。留作后续合理（Suggestion 级，非本任务缺陷）。
2. `instance-ops.ts:214` 错误 detail `'settings write surface is unavailable'`：`git blame` 指向 `346dd4692`（2026-12-13），同为早于本 spec 的生产可见响应文本；改写会变更产品可见文案（需求 4.1 要求既有错误响应形状不变），且组合根恒注入写缝使其在生产不可达、无用例断言该文本。留作后续合理（FYI）。

### 需求与设计覆盖

- 需求 1.3：常规读写真源唯一（领域）；配置编辑仅存迁移清键，代码层核对通过。
- 需求 3.1：常规写不触发重挂的表述已在注释面与迁移后事实对齐（限制文档由 6.1 收口）。
- 需求 5.1：全量套件 2004 例通过；5.2/5.3：本任务不改文档/版本，未越界，且 6.1 已落 `v0.17.0` lockstep。
- design「门禁与收口验证」六条命令全部 RC=0；「清理检查」两条均满足。
