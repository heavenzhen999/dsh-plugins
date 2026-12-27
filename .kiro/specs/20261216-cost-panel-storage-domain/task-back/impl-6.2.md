STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.md

## 变更摘要

仅注释 / 测试标记清理，4 文件 4 增 5 删；无生产逻辑、断言语义、文档、登记或版本改动（`docs/**` 未触碰，属 6.1 已收口面）。

- `tests/behaviors/config-write.spec.ts:152`：删除孤儿 `// degrade: cost-panel-config-editor` 标记。该用例断言的是「存储设施缺席 → write-failed」，配置编辑在用例中根本不出现，标记语义过期；能力键覆盖登记已改指 `tests/behaviors/storage-migration.spec.ts:440`（缺配置编辑服务 → 告警且可重试），仍满足 degrade 段「登记行 ⇄ 标记」判定。
- `src/routes/shared/route-face.ts:50`：读面注释「当前配置（settings 现取）」按迁移后事实改写为「每次现取：领域就绪取快照，未就绪回落插件配置投影」（`index.ts:264-269`）。
- `src/routes/shared/route-face.ts:63`：写缝缺省语义「宿主未提供 settings 服务」改写为「组合根未注入」，并写明写入经领域存储（`index.ts:283,472` 恒注入写缝）。
- `src/behaviors/balance-scheduler.ts:74`：就绪回调注释去掉 `settings`（就绪探测只观察凭据服务；`credentials.ts:77` 明示依赖「刻意不含配置或设置读面」）。
- `tests/behaviors/apply.spec.ts:52`：凭据来源注释去掉 `settings 服务`（凭据唯一来源是宿主凭据服务）。

## 证据明细

### 扫描分类

命令：`rg -n "configEditor|触发重挂|重挂|settings 服务|旧写面|写入是否" packages/dsh-cost-panel/src packages/dsh-cost-panel/tests`

**A. 需清理（本次已清 5 处）**

1. `tests/behaviors/config-write.spec.ts:152` 孤儿降级标记（语义过期）→ 删除。
2. `src/routes/shared/route-face.ts:50` 「settings 现取」→ 领域快照 / 插件配置投影。
3. `src/routes/shared/route-face.ts:63` 「宿主未提供 settings 服务」→ 组合根未注入。
4. `src/behaviors/balance-scheduler.ts:74` 「凭据/settings 服务就绪」→ 凭据服务。
5. `tests/behaviors/apply.spec.ts:52` 「credentials / settings 服务」→ credentials 服务。

**B. 应保留**

- `src/index.ts:207-220`：`configEditor` 惰性 seam，只用于删除升级期旧键（登记能力键 `cost-panel-config-editor`），即迁移清键通路本身。
- `src/behaviors/storage-migration.ts:16-30,126,138`：`ConfigEditorLike` 与 `editor.edit(entry, withoutLegacyKeys)` 清键调用，历史迁移专用。
- `tests/behaviors/storage-migration.spec.ts`（15 处 `configEditor`）：清键成功 / 缺服务 / 缺条目 / 被拒 / 重试 / 并发合并用例夹具。
- `tests/behaviors/apply.spec.ts:1277,1293`、`tests/behaviors/instances-integration.spec.ts:108,159,171,305`：`configEditor` 仅作「常规写不得调用」的负向守卫（编辑计数断言 0），不是旧写桩。
- `tests/client/components/settings/settings.spec.tsx:2157`、`tests/client/components/settings/route-panel.spec.tsx:665`：`重挂` 指 React 组件卸载/重挂，与「写配置触发插件重挂」无关。
- `src/behaviors/route-config.ts:116`：`写入是否改变配置` 是深等判据说明，与旧写面无关。

### 判定核对

- 常规写通路：`configEditor` 引用仅存于 `src/index.ts`（seam + 迁移接线）与 `src/behaviors/storage-migration.ts`（清键）；实例/路由写面为 `behaviors/config-write.ts` → `CostPanelDomainStore`。除 A 类外扫描无旧写面残留。
- 测试夹具：无「`configEditor` 驱动常规写」的旧写桩；两处夹具带编辑计数 0 次的断言。
- 真实配置目录：本包需要 `DSH_HOME` 的用例一律 `vi.stubEnv('DSH_HOME', dir)` 指向临时目录；`tests/stubs/storage-domain.ts` 为纯内存替身（首注「不访问 `~/.dsh`、文件系统或网络」）。

### 门禁结果（仓根，worktree `auto-11829294`，日志 `task-back/impl-6.2.log`）

- `pnpm -C packages/dsh-cost-panel test`：RC=0（88 文件 / 2004 例全通过）。
- `pnpm -C packages/dsh-cost-panel typecheck`：RC=0。
- `pnpm -C packages/dsh-cost-panel build`：RC=0。
- `node scripts/check-repo.mjs`：RC=0（`check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`），degrade 段与标记判定通过。
- `pnpm check:all`：RC=0（9 项全通过；明细 `/tmp/checkall-6.2.log`）。
- `pnpm fmt:check`：RC=0。

## CONCERNS（非阻断，未越界改）

1. `src/routes/shared/route-face.ts:66` 括注残留空引用「（ 的稳定 id 语义）」（早期注释基线清理剥掉引用文本所留），与本次迁移无关，未改；归属注释基线维护，非本 spec。
2. `src/routes/shared/instance-ops.ts:214` 运行时错误 detail 仍是 `'settings write surface is unavailable'`（旧写面命名）。改写会变更生产可见响应文本，超出「不改生产行为」边界，故未动；该分支在组合根恒注入写缝时不可达，且无用例断言该文本。建议随该面下次改动收口。
