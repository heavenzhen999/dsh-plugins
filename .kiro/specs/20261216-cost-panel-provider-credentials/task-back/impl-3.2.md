---
STATUS: DONE
TASK: 3.2
RC: 2
EVIDENCE: task-back/impl-3.2.md
---

# impl-3.2 · 只读凭据投影改用宿主描述

## 变更摘要

唯一改动文件：`packages/dsh-cost-panel/src/behaviors/credential-state.ts`（重写，未触碰 `credentials.ts` / `index.ts` / `routes/**` / `tests/**`）。

- 依赖签名改为 design 契约：`{ resolver, credentials?: () => CredentialSeam | undefined, credentialRefOf?: (channelId) => string | null }`；`credentials` 为调用期惰性 getter，每次投影现取，不缓存服务实例、不缓存负结果。
- 宿主凭据引用通道：`ref = credentialRefOf(channelId)` → 空/非字符串/抛错即未配置常量；否则经 `credentialRef(ref)` 取 `describe`；`describe` 方法缺失、抛错、返回空、`configured !== true` 一律 `UNCONFIGURED_CREDENTIAL_STATE`；命中时返回 `{ configured: true, ref, ...(非空 source ? { source } : {}), masked: typeof described.masked === 'string' ? described.masked : null, writable: described.writable === true }`。
- `open-design`：只调 `resolver.resolve('open-design')`，`configured` → `{ configured: true, source: 'amr-profile', masked: null, writable: false }`，否则未配置常量；展示路径不再有 `withSecret` 调用。
- 删除 `maskSecret` 导入与本地掩码生成；`masked` 非宿主字符串即 `null`。
- `CredentialStateView` 字段集、`UNCONFIGURED_CREDENTIAL_STATE`、`get` / `peek` / `refresh` 接口与快照覆盖语义保持不变；`refresh` 与 `get` 均不抛错。

## 证据明细

1. 契约核验（逐条对照 design `#### CredentialStateReader`）：四字段透传、掩码缺失为 `null`、降级常量、Open Design 固定投影、惰性 getter、接口不变——实现与条文一一对应；`## Security Considerations`「掩码真源只取宿主 `describe.masked`」成立：模块内无任何掩码算法，残留扫描 `maskSecret|withSecret|describe(ref)|redactSecrets: false` 在该文件 0 命中（`RG_RC=1`）。
2. 行为自证（不改测试面，脚本在 `/tmp/smoke32.mjs`，node 直接执行 TS）：`SMOKE_OK 5 groups / 12 assertions`、`SMOKE_RC=0`。覆盖宿主 describe 四字段逐项透传、`masked` 缺失 → `null`、describe 缺失/抛错/`configured !== true`/ref 空/ref 非法（`bad-ref!`）→ 未配置常量、Open Design 投影且 `withSecret` 零调用、惰性 getter 延迟挂载后恢复且不缓存负结果、`peek` 未刷新为未配置。
3. RED 依据（改前现状，逻辑推演 + 现有测试实测失败双向印证）：改前模块以 `maskSecret(resolution.value)` 本地造掩码、经 `withSecret` 取明文，deps 为 `{ resolver, credentials?: CredentialSeam }`；现有 `tests/behaviors/provider-credential-source.spec.ts` 断言本地掩码形态（如 `expect(first).toEqual({ ref: 'SHARED_KEY', value: 'sk-shared', source: 'discovered' })`），改后按新契约必然红——实测该文件相关用例报期望 `configured:true/masked*/ref` 而实得未配置常量，正是「新契约 vs 旧断言」的冲突点，重写归属 3.3。
4. 验证命令实测（仓根执行，全文见 `task-back/impl-3.2.log`）：
   - `pnpm -C packages/dsh-cost-panel typecheck` → RC=2；错误分布 `src/index.ts` 3 处（4.1 承接：`SettingsReader` 导入、旧 `settings` dep、`CredentialsSeam` 未按 getter 传入）+ `tests/**` 48 处（3.3 承接：旧 `settings` dep、已删 `parseHarnessSettings`）；`credential-state.ts` 零错误。
   - `pnpm -C packages/dsh-cost-panel test` → RC=1；`Test Files 8 failed | 77 passed (85)`、`Tests 38 failed | 1814 passed (1852)`；失败面为 `maskSecret` 断言、旧装配与 apply 真装配，均属 3.3/4.1 承接面。
   - `pnpm -C packages/dsh-cost-panel build` → RC=2；与 typecheck 同源（仅 `src/index.ts` 3 处）。
5. 中间态判定：三处包级红与派发时点名的「index.ts 旧装配 + 旧测试引用旧语义」完全同构，本任务未越界修改任何承接文件；`git status -- packages/dsh-cost-panel/src` 仅 `M .../behaviors/credential-state.ts`。
