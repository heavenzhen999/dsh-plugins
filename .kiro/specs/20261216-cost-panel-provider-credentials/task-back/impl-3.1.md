STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md

## 变更摘要

- `packages/dsh-cost-panel/src/behaviors/credentials.ts`：依赖面改为 `CredentialResolverDeps { credentials?, credentialRefOf?, amrProfile?, onServiceAvailable? }`，删除 `settings` 依赖、`readExplicitKey`、`channelTargets`、`maskSecret`（导出删除）、`maskSecret` 本地掩码常量，以及对已删除读面 `readDiscoveredCredentialRef` / `settingsRouteNodeOf` / `CredentialDiscoveryTarget` / `SettingsReader` 的导入。
- 解析链：`open-design` 分支仍只读本地 AMR `profiles.prod.controlKey`（`source: 'amr-profile'`、`ref: null`），不触达宿主 `resolve`；其余通道 `ref = credentialRefOf(channelId)`，`trim` 后不符合 `CREDENTIAL_REF_PATTERN` 或为空 → `no-credentials` 且不调用宿主；否则 `credentials.resolve(credentialRef(ref))`，`value` trim 非空 → `configured: true`，`source` 取宿主返回的 `source` 字符串（缺失/空白回落 `'discovered'`）；`undefined` / 空值 / 抛错 → `no-credentials`。所有失败路径 `try/catch` 归一，永不抛错。
- 类型面：`CredentialSource` 放宽为宿主 source 字符串（保留导出名与 `Exclude<...,'none'>` 用法，调用方兼容）；新增 `ResolvedCredentialLike`，`CredentialSeam.resolve` 改用它；`CredentialDescription` 增 `masked?: string`（供 3.2 投影透传）；`ProviderCredentialResolver` 的 `resolve` / `withSecret` / `probeReadiness` 签名不变，`withSecret` 明文仍只经 `consume` 参数出现，`resolve` 出口无 `value`。
- 服务就绪：`credentials` seam 可得即就绪；`observeServices()` 在每次 `resolve` / `withSecret` / `probeReadiness` 现取，`readyFired` 保证首次就绪只回调一次，getter 抛错读作不可得，不缓存负结果（延迟挂载后下一次解析即恢复）。
- 未改 `tests/**`、`index.ts`、`credential-state.ts`、`harness-providers.ts`、`tasks.md`；未创建提交。文件面 = `src/behaviors/credentials.ts` + `task-back/impl-3.1.{md,log}` + `task-back/impl-3.1-contract-check.mts`（证据脚本，非包内测试，由 3.3 的真实用例取代）。

## 证据明细

- **RED 依据**（本任务不越界改测试，故以改前基线 + 桩驱动契约核验作为红/绿证据）：改前 `pnpm -C packages/dsh-cost-panel typecheck` RC=2，其中 `credentials.ts` 4 条「模块无导出成员」错误（2.1 已删除的旧读面仍被引用）；改前全包测试 8 文件 / 51 例红（`maskSecret` 缺失、`settings` 依赖、`explicit-key` 优先级），均属 3.3 的重写范围。
- **行为契约核验**（`node .kiro/specs/20261216-cost-panel-provider-credentials/task-back/impl-3.1-contract-check.mts`）：28 例全 PASS，**RC=0**。覆盖：按通道引用解析并透传宿主 `source`、`source` 缺失回落 `discovered`、结论不含明文、每次解析恰一次宿主 `resolve` 且只带引用名、空/空白/非法引用不触达宿主、抛错/空值/无 `value`/无 `resolve` 降级为 `no-credentials`、`open-design` 只取 AMR 且宿主引用存在时零调用、AMR 缺失 → `no-credentials`、就绪回调一次性且延迟挂载后恢复解析、getter 抛错不冒泡、无 `maskSecret` 导出且引用名工具保留。
- **门禁（边界外红点，逐条承接）**：`typecheck` RC=2 —— `credentials.ts` 零错误；`credential-state.ts` 1 条（`maskSecret` 导入）→ **3.2**；`index.ts` 2 条（`SettingsReader` 导入、`settings` 依赖）→ **4.1**；`tests/**` 6 文件 → **3.3/5.1**。`test` RC=1 —— `8 failed | 77 passed (85)`、`38 failed | 1814 passed (1852)`，失败文件集合与改前基线一致且无新增（失败数 51→38，为旧夹具在新实现下转绿）。`build` RC=2 —— 同上述 3 条边界外错误。
- **残留扫描**：`rg -n "maskSecret|readExplicitKey|channelTargets|settingsRouteNodeOf|redactSecrets: false" packages/dsh-cost-panel/src/behaviors/credentials.ts` 无命中（RC=1）；`oxlint` 本文件 0 warnings / 0 errors。
- **原始输出**：`task-back/impl-3.1.log`（基线 RED、typecheck、契约核验、残留扫描、全包测试、build、lint 七段，各段带退出码；代码在上述命令之后未再改动）。
