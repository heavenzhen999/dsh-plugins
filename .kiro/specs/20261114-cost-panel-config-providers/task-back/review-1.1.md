---
VERDICT: APPROVED
TASK: 1.1
RC: 0
EVIDENCE: task-back/review-1.1.log
---

## 结论摘要

- VERDICT: APPROVED（0 条 Critical / 0 条 Important；3 条 Suggestion + 2 条 FYI，均不阻塞）。
- 六字段与 design.md:152 逐字对齐；阈值复用 `ProviderQuotaConfig`，未造第二套阈值结构（`src/shared/types.ts:297-308`）。
- `ConfigProviderKind = PanelProviderId | 'opencode'`、`CONFIG_PROVIDER_KINDS = [...PANEL_PROVIDERS, 'opencode']`（`types.ts:286,289`），六项齐全，未扩展 `PANEL_PROVIDERS`、未改 `PROVIDER_KINDS/LABELS`——与控制器裁决一致。
- schema 在 `src/behaviors/config.ts:156-183`，值面 `shared/config.ts` 零 schema 库依赖（`schemastery` import 计数 0）；默认值只在值面（`DEFAULT_INSTANCE_LABEL:66`、`CONFIG_DEFAULTS.configProviders:123`），schema 只引用不复制字面量。
- 直投探针实测：未知 kind / 四个必填键缺失 / 非数组 / 阈值越界全部拒绝且报文带 `$.configProviders[0].<字段>`；默认解析出 `[]`，且不与常量共享引用（push 常量不泄漏）。
- 边界：改动 6 文件全在 `_Boundary_` 内；`scaffold.spec.ts` 键集钉值属新增顶层键同步（schema dict 实为 3 键），非掩盖回归。
- RED 证据在 `task-back/impl-1.1.log` 段 1（9 失败 / 52 通过，RC=1）；typecheck RC=0、全包 871 用例 RC=0、oxlint RC=0 均本次复跑。
- 三条非阻塞建议：运行时 kind 清单缺一条完整性钉值；`instanceThresholdsSchema` 复刻 `quotaSchema` 结构；`id` 未拒空串与重复（见证据明细 F1–F3）。

## 证据明细

### Review Verdict（协议块）

- VERDICT: APPROVED
- TASK: 1.1
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` → RC=0，30 文件 / 871 用例）
  - TBD/TODO grep: CLEAN（三个源文件计数 0）
  - Secrets grep: CLEAN（无硬编码密钥；仅 `apiKey: row.apiKey` 透传投影）
  - Static checks: PASS（`tsc --noEmit` RC=0；`oxlint --deny-warnings` 6 文件 RC=0）
  - Boundary: WITHIN（6 文件：src `shared/types.ts` / `shared/config.ts` / `behaviors/config.ts`，tests `behaviors/config.spec.ts` / `behaviors/scaffold.spec.ts` / `shared/types.spec.ts`）
  - Boundary audit: CLEAN（无新跨边界依赖：`behaviors/config.ts → shared/types.ts`，`shared/config.ts → behaviors/quota.ts` 为既有反向边；client 侧 import `behaviors/config.ts` 计数 0）
  - RED phase: VERIFIED（`task-back/impl-1.1.log` 段 1：实现前 9 失败 / 52 通过，RC=1）
- FINDINGS:
  1. **Suggestion** — 运行时 kind 清单没有完整性钉值。`tests/behaviors/config.spec.ts:391` 迭代 `CONFIG_PROVIDER_KINDS` 自身（列表少一项仍绿），`tests/shared/types.spec.ts:96` 比的是测试内 `KIND_MATRIX` 与派生数组，也不覆盖该常量。从 `types.ts:289` 删掉 `'opencode'` 后两处测试仍通过，而 schema 会静默拒收 `kind: 'opencode'`——六项「唯一真源」缺一条机械护栏。补一条 `expect(CONFIG_PROVIDER_KINDS).toEqual([...PANEL_PROVIDERS, 'opencode'])` 即可。
  2. **Suggestion** — `instanceThresholdsSchema`（`src/behaviors/config.ts:135-144`）逐键复刻 `quotaSchema`（同文件 79-98）的键名与 `min(0).max(100)`，只有默认值取自值面常量；该 schema 未以 `ProviderQuotaConfig` 约束，三窗口将来增减键时两份结构会静默漂移（`Config` schema 刻意不带 `z<Config>` 注解，typecheck 也不会报）。建议抽成带 `volatile` 开关的工厂函数，或至少对实例阈值 schema 做 `satisfies`/类型绑定。
  3. **Suggestion** — `id` 仅 `z.string().required()`，空串与重复 id 均被接受（直投探针 B 组实测）。design.md:175 的 `PATCH/DELETE /instances/:id` 以 id 寻址、design.md:188 要求 id「稳定，删除后不复用」，空串/重复会让寻址歧义。建议 schema 侧加非空校验（`.min(1)`），唯一性由创建路径（2.x）保证并落对应用例。
  4. **FYI** — schemastery 对未知键原样透传（实测 `credentialref` 拼错、`thresholds.extra` 都留在解析结果里），与既有 `providerRow()` 的 `apiKey`/`baseUrl` 透传同类，非本任务引入；但拼错 `credentialRef` 在 1.2 迁移与凭据解析上会表现为「静默未配置凭据」，1.2 取值面宜做一次键存在性断言。
  5. **FYI** — 类型落点：`ConfigProviderKind` / `ConfigProviderInstance` 放在 `src/shared/types.ts`（design File Structure Plan 只列 `shared/config.ts` 与 `behaviors/config.ts`）。因 `_Boundary_` 显式含 `shared/types.ts`、且仓内其余领域类型（`ConfigProviderRow`、`PanelProviderId`）同处该文件，按既有约定落点更一致，不构成偏离。另 `tests/shared/types.spec.ts:111-129` 的 `Object.keys(instance)` 是对自写字面量的同义反复，真护栏是类型赋值，保留即可、不必期待运行期发现回归。
- REMEDIATION: 无需整改（非阻塞建议见 F1–F3，可在 2.x 一并收口）。
- SUMMARY: 值面与 schema 的真源方向、六项枚举、默认空数组与字段级拒绝均与 design.md:149-154/178-194 一致，越界与污染风险为零，可接受。

### 本次实测命令（完整输出见 `task-back/review-1.1.log`）

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| 全包测试 | `pnpm -C packages/dsh-cost-panel test` | RC=0，871 通过 |
| 静态分析 | `oxlint --deny-warnings`（6 个改动文件） | RC=0，0 warning |
| schema 直投 | `node --experimental-strip-types` 直接向 `Config` 投递载荷（A 拒绝面 / B 接受面 / C 默认值） | 见 log 第 22-51 行 |

### 直投探针关键结果（复实现者测试之外的独立验证）

- `kind: 'api-key'` → `$.configProviders[0].kind expected "deepseek" | "opencode-go" | "openrouter" | "command-code" | "open-design" | "opencode" but got "api-key"`（六项枚举与报文路径同时成立）。
- 缺 `id` / `sourceProviderId` / `kind` / `credentialRef` → 各自 `$.configProviders[0].<field> missing required value`。
- `sourceProviderId: 'opencode'` → 拒收（opencode 只作 kind 登记，与裁决口径一致）。
- `thresholds.monthlyMinAvailablePercent: 101` → 拒收并给字段路径；`thresholds: {}` 与整键缺省 → 解析出 20/10/10（取自 `DEFAULT_QUOTA_CONFIG`，非 schema 字面量）。
- 默认值：未给 `configProviders` → `[]`；解析结果数组不与 `CONFIG_DEFAULTS.configProviders` 同引用（push 后再次解析仍 0）；两实例默认 thresholds 不同引用，改 a 不传染 b。
