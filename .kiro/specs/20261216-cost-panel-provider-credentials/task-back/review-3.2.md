---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

独立核实 `git diff`（工作区仅 `packages/dsh-cost-panel/src/behaviors/credential-state.ts`，+88/−46）与全文件，结论为 APPROVED。要点：

- 契约对齐 design `#### CredentialStateReader` 逐条：`{ resolver, credentials?: () => CredentialSeam | undefined, credentialRefOf? }`；`get` / `peek` / `refresh` 与 `CredentialStateView` 字段集未变。
- 宿主引用通道逐项透传 `describe`：`configured` 必须 `=== true`、`source` 非空字符串、`masked` 为字符串否则 `null`、`writable === true`；本地无任何掩码算法。
- 降级完整：ref 缺失/空串/抛错/非法（`credentialRef` 抛 `TypeError`）/`describe` 方法缺失/抛错/返回空/`configured !== true`/`credentials` getter 抛错 → 未配置常量副本；`get`/`refresh` 自身也兜底，永不抛错。
- Open Design 只调 `resolver.resolve('open-design')`，`configured` → `{ configured: true, source: 'amr-profile', masked: null, writable: false }`（无 `ref` 键）；实测 `withSecret` 与宿主 `describe` 零调用。
- 残留扫描 0：本文件无 `maskSecret` / `withSecret` / `redactSecrets: false`，无本地掩码、无明文取值路径。
- 包级红全部落在承接面：typecheck 51 错中 48 在 `tests/**`（3.3）、3 在 `src/index.ts`（4.1），本文件零错；test 38 失败 + 2 suite 失败均在旧语义测试；build 同源 3 错。
- 非阻塞项见「证据明细」§6（未提交、RED 证据形态、`check:repo` 的 3.1 遗留、两个未列入重写清单的测试文件）。

## 证据明细

### 1. 边界与真实改动

- `git status --porcelain`：`M packages/dsh-cost-panel/src/behaviors/credential-state.ts`、`?? .kiro/specs/.../task-back/impl-3.2.md`（回执），无其它源码面改动；`_Boundary_: CredentialStateReader` 内。
- `git diff` 仅动本模块：删除 `maskSecret` 导入与 `withSecret` 投影链、deps 改 getter、拆 `seamOf` / `refOf` / `describeOf` / `openDesignState` / `hostRefState`。
- HEAD 最新提交为 3.1 的 `56d683fc`，本任务改动与回执尚未提交（见 §6-①）。

### 2. 行为独立实测（不采信实现者自证）

以 Node 24 类型剥离直接加载真实 `credential-state.ts`，自写 `/tmp/rv32.mjs` 共 **34 断言全过（SMOKE_RC=0）**：

- 四字段逐项透传；`describe` 收到的是 `credentialRef(ref)` 后的引用名本身（`['SHARED_KEY']`）。
- `masked` 缺失 → `null`；`writable` 缺失 → `false`；`source` 缺失时不出现该键（不占位）。
- 6 类降级（describe 缺失/抛错/`configured:false`/返回值 `undefined`、ref 空/`null`/抛错/`bad-ref!`）→ 深等于 `UNCONFIGURED_CREDENTIAL_STATE`；ref 非法时 `describe` 零调用。
- Open Design：投影为 `{configured:true, source:'amr-profile', masked:null, writable:false}`、无 `ref` 键、`withSecret` 与 `describe` 均零调用；`no-credentials` 与 resolver 抛错均落未配置。
- 惰性 getter：先缺席 → 未配置；挂载后同一实例恢复（不缓存负结果）；`peek` 未刷新为未配置，`refresh` 后覆盖。
- 出口不含 `value` 键，序列化结果不含夹具明文。

### 3. 验证命令实测（仓根，单一回合合并执行）

- `pnpm -C packages/dsh-cost-panel typecheck` → **RC=2**，`error TS` 51 处：`tests/behaviors/provider-credential-source.spec.ts` 20、`credentials.spec.ts` 14、`credentials-by-channel.spec.ts` 10、`credential-chain.spec.ts` 2、`tests/routes/state-provider-{unavailable,candidates}.spec.ts` 各 1（合计 48，3.3 承接）、`src/index.ts` 3（4.1 承接：`SettingsReader` 导入、旧 `settings` dep、`CredentialSeam` 需改 getter）。`credential-state.ts` 零错。
- `pnpm -C packages/dsh-cost-panel test` → **RC=1**，`Test Files 8 failed | 77 passed (85)`、`Tests 38 failed | 1814 passed (1852)`；失败面为 `maskSecret` 断言（12）、显式 `apiKey` 旧优先级（12）、旧装配（`apply` 3、`credential-chain` 4、`credentials-by-channel` 4、`channel-members-e2e` 3）与 `parseHarnessSettings` 已删导致的 2 个 suite 级失败；均在 3.3/4.1 承接面或 3.1 时点已存在的红（`impl-3.1.log:67` 已记 `channel-members-e2e` 失败）。
- `pnpm -C packages/dsh-cost-panel build` → **RC=2**，3 处错，与 typecheck 同源（仅 `src/index.ts`）。
- 中间态判定：三处包级红与「旧测试语义 + 旧组合根装配」同构，本任务未越界修承接文件。

### 4. requirements 一致性

- 2.2：已配置/来源/掩码/可写全部取自宿主 `describe`，面板侧零掩码算法（本文件无任何字符串截断逻辑）。
- 2.3：描述缺失或未配置 → 未配置常量，不伪造来源/掩码；`get`/`refresh` 兜底，不抛未处理异常。
- 2.4：`open-design` 只经 `resolver.resolve` 取 AMR 结论，不读宿主引用、不调 `withSecret`。
- 2.6：投影无 `value` 字段，无明文进出；日志/错误文本不含凭据。
- 4.5：`CredentialStateView` 键集与 `get`/`peek`/`refresh` 形状不变，`routes/state.ts`、`shared/protocol.ts` 未触碰。

### 5. 机械检查

- 占位标记：`rg -n 'TBD|TODO|FIXME|HACK|XXX'` → RC=1（0 命中）。
- 硬编码密钥：`rg -n 'sk-[A-Za-z0-9]{12,}'` → RC=1（0 命中）；夹具明文只出现在 `/tmp` 冒烟脚本，未入库。
- 残留扫描（派发指定）：`rg -n 'maskSecret|withSecret|redactSecrets: false' packages/dsh-cost-panel/src/behaviors/credential-state.ts` → RC=1（0 命中）。
- 静态/运行时敏感点：`credentialRef` 为**值**导入且被实际调用；`CredentialDescription` / `CredentialSeam` 为 type-only 导入；无未解析全局、无 type-only 当值使用。
- 边界审计：未新增跨边界依赖（`credentialRef` 本就在 3.1 保留的导出面上）；Open Design 分支没有把宿主描述语义混入 AMR 结论；未把下游行为（候选判定、路由投影）拉进本模块。

### 6. 非阻塞发现

① `Suggestion`：3.2 的代码改动与 `task-back/impl-3.2.md` 仍未提交（HEAD 停在 3.1）。按 kiro-impl 步骤 e，代码与回执应与任务同一次提交；交由控制器在收口时补提，不构成驳回。

② `Suggestion`：RED 证据是「逻辑推演 + 现存测试对照」而非改前抓取的命令输出。因投影测试文件明确由 3.3 重写，此处无独立测试属预期；若需硬证据，可在改前用暂存态抓一次 `provider-credential-source.spec.ts` 的失败输出。

③ `FYI`：仓级 `node scripts/check-repo.mjs` → RC=1，命中 `packages/dsh-cost-panel/src/behaviors/harness-providers.ts:25` 的 `R-1-CM-DOC-6`（注释内仓内路径须写全路径）。属 3.1 产物，不在 3.2 边界，但特性收口前必须清掉。

④ `FYI`（spec 覆盖缺口，非本任务驳回理由）：`tests/routes/state-provider-{candidates,unavailable}.spec.ts` 因 `parseHarnessSettings` 已删而在 suite 级失败，`tests/behaviors/channel-members-e2e.spec.ts`（3 例）在 3.1 时点已红——三者均未列入 design.md 的测试重写清单，收口前需要明确承接任务，否则全量门禁无法转绿。

⑤ `Suggestion`：`OPEN_DESIGN_CHANNEL = 'open-design'` 在本包已是第三处私有常量（`credentials.ts:151`、`harness-providers.ts:18` 各一份），沿用既有约定、非本任务新增债务；若要收口，可考虑由 `shared/types.ts` 的通道类型派生。
