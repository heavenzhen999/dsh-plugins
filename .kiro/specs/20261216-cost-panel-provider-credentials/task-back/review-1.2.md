---
STATUS: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- 复评仅覆盖上轮 REJECTED 的 Important 项与其影响面；两测试文件仍未跟踪（`??`），HEAD 仍只含任务 1.1 产物。
- 整改核实：`rawDescriptor` 与 `{ redactSecrets: false }` 回退分支已整体删除（`host-services.ts` 363→354 行），`describe` 一律走 `projectRedactedDescriptor`（`:218–222`），注释改为「任何调用都只返回脱敏投影（无原值回退通道）」。
- 残留扫描：`grep -rn "redactSecrets: false" packages/dsh-cost-panel/src packages/dsh-cost-panel/tests` → **0 命中**（上轮为 5，全部来自新增文件）。
- 用例 19→18：参数记录只断言 `undefined` / `true` 两态（`:132–139`），并在 `true` 分支追加「投影不含占位明文」断言，脱敏证据未丢。
- 独立复跑：typecheck RC=0、test RC=0（85 文件 / 1887 用例）、build RC=0、oxlint 0 warning / 0 error。
- 结论：唯一阻塞项消除，无新增越界或耦合；其余非阻塞建议保留为后续任务注意事项。

## 证据明细

### 1. 整改项逐一核实（独立读文件与扫描，不采信报告）

| 上轮要求 | 实测 | 结论 |
| --- | --- | --- |
| 删除 `describe` 的 `redactSecrets: false` 分支 | `host-services.ts:218–222` 仅 `namespaces.map(projectRedactedDescriptor)`；全文无 `rawDescriptor` 定义与引用 | 已消除 |
| 删除注释中的 `{ redactSecrets: false }` 表述 | `:211–213` 改为「任何调用都只返回脱敏投影（无原值回退通道）」 | 已消除 |
| 删除 spec 对 `false` 的调用与「才回原值」用例 | `host-services.spec.ts:132–139` 仅 `describe()` 与 `describe({ redactSecrets: true })`；`redactSecretsRequests` 断言 `[undefined, true]` | 已消除 |
| 保留 `redactSecrets` 参数记录 | `SettingsDescribeStub.redactSecretsRequests`（`:229–231`）与 `calls`（`:226–228`）均在 | 保留 |
| 脱敏证据不得因删分支而丢失 | `:128`（`JSON.stringify(descriptors)).not.toContain(SECRET_VALUE)`）、`:129`（`secrets.set`）、`:138`（`true` 分支同断言）、`:154–159`（`set` 三态） | 覆盖充分 |
| 残留扫描 0 命中 | `grep -rn "redactSecrets: false" packages/dsh-cost-panel/{src,tests}` → 0 | 达标 |

- `secretsOf`（`:186–191`）仍从 `fixture.value` 内部读取原值，仅用于计算 `secrets[].set` 布尔，返回值不含任何明文字段——与 design.md:596 的扫描口径不冲突（该函数不出现被禁字面量）。

### 2. 门禁实测（本轮独立复跑，单包）

- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0
- `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 85 passed (85)`、`Tests 1887 passed (1887)`（1888→1887，与用例 19→18 一致）
- `pnpm -C packages/dsh-cost-panel build` → RC=0（`Build complete`）
- `oxlint`（两文件，仓内 `.oxlintrc.json`，119 规则）→ `0 warnings and 0 errors`
- `TBD|TODO|FIXME|HACK|XXX`：两文件 0 命中；无 `settings.yaml`、无 `sk-` 形态、无真实密钥（明文仅 `stub-placeholder:` 占位，构造期 `TypeError` 拒绝其它字符串）。

### 3. 边界与提交状态

- `git status --porcelain`：`?? task-back/impl-1.2.md`、`?? task-back/review-1.2.md`、`?? tests/stubs/host-services.ts`、`?? tests/stubs/host-services.spec.ts`；`src/**` 与既有测试零改动，仍在 `_Boundary: 测试基础设施_` 内。
- 任务 1.2 尚未提交（FYI，非实现缺陷）：收口时按 kiro-heaven-custom 把 `impl-1.2.md`、`review-1.2.md` 与两测试文件并入同一提交。

### 4. 保留的非阻塞项（不影响本次接受，转给后续任务注意）

1. **[Suggestion]** 桩的缺省语义与宿主相反：宿主未传选项不脱敏，本桩未传即脱敏（`:218–222`）。tasks.md 1.2 与 design.md:165 要求「脱敏投影 + 记录参数」，故不判违规；但任务 2.2 的用例必须显式断言 `redactSecretsRequests` 含 `true`，否则 requirement 1.5「必须显式脱敏读取」在功能断言上无守护。
2. **[Suggestion]** 返回对象为浅拷贝：`listConfigurableProviders` 克隆了条目与 `settingsPath`，但 `nativeAuth` 等嵌套对象仍与内部状态共享引用（`:105–109` 附近）；调用方改写嵌套字段会污染后续调用。
3. **[Suggestion]** `throwOn: ['listConfigurableProviders']` 分支仍无用例覆盖（spec 只测 `listProviders` 抛错）；桩行为守护存在单侧缺口。

### 5. 结论依据

上轮唯一 Important（design 明令清除的 `redactSecrets: false` 原值通道）已整体删除并有 0 命中扫描佐证；结构面与 design 最小结构面仍逐字段一致，夹具安全、边界内、门禁全绿，故 APPROVED。
