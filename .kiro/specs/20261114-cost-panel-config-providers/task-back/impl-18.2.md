---
STATUS: READY_FOR_REVIEW
TASK: 18.2 值面、schema 与迁移去凭据字段
RC: 0（边界内三份用例）；全包 test RC=1、typecheck RC=2（均为边界外消费方，见下方清单）
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-18.2.md
---

## 变更摘要

- `src/shared/types.ts`：`ConfigProviderInstance` 删 `credentialRef`，只剩 `id` / `label` / `sourceProviderId` / `kind` / `thresholds`；注释就地改写为「凭据不是实例属性」。
- `src/behaviors/config.ts`：`instanceSchema` 删 `credentialRef: z.string().required()`，必填面三键（`id` / `sourceProviderId` / `kind`）；注释同步。
- `src/shared/config.ts`：删 `LEGACY_PROVIDER_CREDENTIAL_REFS` 常量（已是死引用）；新增 `projectInstance()` 白名单投影，`migrateLegacyProviders()` 两个分支（已持久化 / 旧行迁移）统一经它输出五键，迁移分支不再产出凭据键；`readConfigValues()` 的实例子树投影改由迁移入口统一剥离（旧键读入即丢弃）。
- 剥离口径的实现事实：schemastery 的 object 解析对未声明键**原样透传**（非 zod 剥离语义，已实测 `lib/index.cjs:518` 的 `if (!strict) merge(result, data)`），故剥离点只能落在值面白名单 `projectInstance()`。
- `tests/behaviors/config-providers-migration.spec.ts`：断言改为「迁移结果不含凭据键」（键集 = 五项、`'credentialRef' in instance === false`、序列化不含 `sk-legacy-`）；原「凭据引用是占位名」用例改写为「旧行明文 apiKey 只作迁移判据」；新增「含旧键的配置样例加载后实例可读写 + 再持久化不含该键 + 写回再加载不复活」用例；已持久化样本去掉 `credentialRef`。
- `tests/behaviors/config-providers-migration-matrix.spec.ts`：五行用例改断言五项键集；未知 provider 用例改断言整份结果序列化不含 `credentialRef`；新增「旧行 apiKey / baseUrl 不进实例」用例。
- `tests/behaviors/config.spec.ts`：实例样本删 `credentialRef`，必填面三键；新增「实例值面只有五项 + 带旧键仍可解析、投影不带出」。

## 编译中断点清单

边界内文件自身正确；以下为去掉共享类型字段后必然产生的越界报错，按票归属交给 18.3 / 18.4，本票未改一行。

### 归 18.3（凭据链收敛为 provider 级单链）

| 文件:行 | 报错摘要 |
| --- | --- |
| `src/behaviors/credentials.ts:418:26, 418:64` | TS2339 `Property 'credentialRef' does not exist on type 'ConfigProviderInstance'`（`instanceRefOf()` 读实例引用名：实例级解析入口整体退场） |
| `tests/behaviors/credentials-instance.spec.ts:30, 87, 98, 110, 128, 129, 153, 172, 187, 201, 220, 241, 275, 290, 308, 323` | TS2353 字面量/`Partial` 含 `credentialRef`（该文件按 18.3 任务原文与 `credentials-instance-own.spec.ts` 合并或删除） |
| `tests/behaviors/credentials-instance-own.spec.ts:38, 81, 99, 113, 122, 136, 147` | TS2353 同上（18.3 删除） |
| `tests/behaviors/state-instance-credentials.spec.ts:58, 183, 184, 185, 223, 224, 269` | TS2353 同上（18.3 删除该文件） |

### 归 18.4（投影、调用点与装配面收口）

| 文件:行 | 报错摘要 |
| --- | --- |
| `src/routes/state.ts:162:29` | TS2339 实例投影仍下发 `credentialRef`（`InstanceStateView` 组装点） |
| `src/routes/shared/instance-ops.ts:245:7` | TS2353 `InstanceDraft` 字面量含 `credentialRef`（创建载荷） |
| `src/routes/shared/instance-ops.ts:279:69, 305:47` | TS2339 更新载荷读/写程序仍按实例字段处理该键（PATCH 分流与合入点） |
| `src/behaviors/balance-scheduler.ts:577:16` | TS2339 取数入口仍按实例凭据解析（应改为按 `sourceProviderId` 走 provider 级） |
| `tests/shared/types.spec.ts:116` | TS2353 实例字面量含该键 |
| `tests/routes/state-instances.spec.ts:49, 187, 215, 216, 238, 243, 259, 260, 261, 263, 302, 303, 304, 318, 329, 330, 352, 354, 361, 381` | TS2353 实例字面量含该键（20 处，均为 fixture） |
| `tests/routes/state-instance-broken.spec.ts:67, 151, 235` | TS2353 同上 |
| `tests/routes/instances.spec.ts:42, 506, 700, 793` | TS2353 同上 |
| `tests/routes/instances-integration.spec.ts:64, 83` | TS2353 同上 |
| `tests/routes/refresh-instances.spec.ts:29` | TS2353 同上 |
| `tests/routes/state-followup-integration.spec.ts:64` | TS2353 同上 |
| `tests/routes/shared/config-write.spec.ts:25` | TS2353 同上 |
| `tests/routes/shared/instance-label.spec.ts:36` | TS2353 同上 |
| `tests/behaviors/scheduler-instances.spec.ts:30` | TS2353 同上 |
| `tests/behaviors/scheduler-recovery.spec.ts:83, 269` | TS2353 同上 |
| `tests/behaviors/scheduler-recovery.spec.ts:291:41` | TS2339 读实例该字段 |
| `tests/client/recovery-three-face.spec.tsx:282` | TS2353 同上 |
| `tests/client/recovery-three-face.spec.tsx:522:34, 522:59` | TS2339 读实例该字段（三面一致性断言） |
| `tests/client/three-face-consistency.spec.tsx:283, 301` | TS2353 同上 |
| `tests/client/components/settings/add-instance-chain.spec.tsx:69` | TS2353 同上 |
| `tests/client/components/settings/delete-chain.spec.tsx:282` | TS2353 同上 |

合计 82 条 TS 错误（src 侧 7 条：credentials 2 / instance-ops 3 / state 1 / balance-scheduler 1；tests 侧 75 条），全部由「实例类型去字段」单点引起，无其它类型错误。

### 运行期红点（同样越界，本票未修）

`pnpm -C packages/dsh-cost-panel test`：63 文件中 61 绿，2 文件 4 例红——均因边界外代码仍读/写该字段：

| 用例 | 归因 | 归属 |
| --- | --- | --- |
| `tests/behaviors/state-instance-credentials.spec.ts` R1 / R2 | 实例级凭据标记链路仍在（按实例 `credentialRef` 判解析） | 18.3（删除该文件） |
| `tests/routes/instances-integration.spec.ts` 创建 / 更新 | `src/routes/state.ts:162` 与 `instance-ops` 仍把该键写进投影/落盘，断言逐字节对比因此不一致 | 18.4 |

## 证据明细

- 边界内三份用例：`npx vitest run --maxWorkers=1 tests/behaviors/{config,config-providers-migration,config-providers-migration-matrix}.spec.ts` → **RC=0，3 文件 / 77 例全绿**（日志 `/tmp/impl-18.2-green1.log`）。
- RED 阶段同一命令 → RC=1，3 文件 16 例红（日志 `/tmp/impl-18.2-red.log`），断言口径为「不含凭据键」的新口径。
- 全包：`pnpm -C packages/dsh-cost-panel test` → RC=1，**61/63 文件通过、1427/1431 例通过**，4 例红全属边界外（`/tmp/impl-18.2-test.log`）。
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=2，82 条 TS 错误全为上述越界点（`/tmp/impl-18.2-tc.log`）；边界内六份改动文件零错误。
- `oxlint --config .oxlintrc.json` 对六份改动文件 → 0 warning / 0 error。
- 改动面：6 文件（3 src + 3 tests），`git status --porcelain -uall` 无其它改动；未建提交、未改 `tasks.md`、无 `TBD`/`TODO`/`FIXME` 残留。
