---
STATUS: APPROVED
TASK: 2.1 目录查表规则与 provider 兜底接线
VERDICT: APPROVED
EVIDENCE: task-back/impl-2.1.log
---

# Review — 2.1 目录查表规则与 provider 兜底接线

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.1 目录查表规则与 provider 兜底接线
- MECHANICAL_RESULTS:
  - Tests: PASS（评审自验 `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=0，Test Files 14 passed，Tests 172 passed）
  - TBD/TODO grep: CLEAN（`contracts.ts`、`contracts.spec.ts` 均 0 命中）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（`pnpm -C packages/dsh-ui-plus typecheck` RC=0；`git diff --check` RC=0；oxfmt 回写后的最终状态由上述自验覆盖）
  - Boundary: WITHIN（改动仅 `src/client/components/badge/contracts.ts` + 同名 spec，均属 `CatalogLookup`；`provider-display.ts` 未改，兜底接线以入参注入完成）
  - Boundary audit: CLEAN（未碰 3.2 组件与样式、4.1 入口门控、i18n、`tasks.md`；未新增源文件、未新增包名依赖、无 import 新增）
  - RED phase: VERIFIED（`impl-2.1.log:257-258`：`Tests 14 failed | 158 passed (172)`，失败全为 `TypeError: lookupCatalog is not a function`，属功能缺失而非用例笔误；基线 158 全绿见同文件 `:25-26`）
- FINDINGS:
  1. **[判据 1(a)｜结论：允许，非 Important]** 复合缝 `BadgeNames` / `resolveBadgeNames` 落在 design 既有形态内：`design.md:131` 对 `contracts.ts` 的描述是概括性的「槽 props 与目录结构面 + 取值/拼装纯函数」，未限定函数个数；`design.md:233` 以 Service 粒度（而非导出白名单）把 CatalogLookup 定为契约，`design.md:282-341` 的三函数是接口面。更关键的是 `design.md:169-175`（System Flow）与 `design.md:380-381`（Error Handling）已把「目录读取抛错 → 按空目录处理；未命中时 provider 名交兜底链、模型与等级退回标识与原值」写成**已批准行为**，而 design 三函数都不接触读表器，票面又要求这两条路径的单测覆盖；不留缝则 2.1 无法兑现票面的「可观察完成」。结论：必要，且实现者已在 CONCERNS 显式声明，非静默替换。
  2. **[判据 1(b)｜无第二套口径]** 等级生效值与显示名只有 `resolveEffort` 一处实现，`resolveBadgeNames` 直接调用（`contracts.ts:216`），未另算；三档兜底链仍唯一在 `provider-display.ts:64-103`，复合缝只注入既有 `resolveProviderName`（`contracts.ts:202-218`），未重写注册表查询。
  3. **[Suggestion] `resolveProviderLabel`（`contracts.ts:180-190`）重复编码了 provider-display 已承诺的不变量**：`try/catch` + `presentName(await ...) ?? providerId` 与 `provider-display.ts:8-10` 的「永不 reject、不回退空串」重复。它不改变取值（不构成第二套口径），但让 `design.md:349`「输入输出不变、永不 reject」在第二处重新编码；上游将来若破坏该承诺会被静默掩盖。建议删去多余 `try/catch`，或加注释声明「这是对注入实现的防御，不是第二道兜底链」。
  4. **[Suggestion] 复合层缺「部分命中」用例**：`lookupCatalog` 层已有「provider 命中、模型未命中」，`resolveBadgeNames` 层只有全命中/全未命中。`design.md:350` 明确三种可观察结果，中间态（provider Label + 模型标识、不触兜底链）是最易回归的分支，建议在 3.2 接线前补一例。
  5. **[FYI，交给 3.2] `BadgeNames.providerLabel` 为非可选 `string`**（`contracts.ts:70-74`），而 `providerId === ''` 时 `resolveProviderLabel` 返回空串；design 的 `CatalogNames` 用可选字段表达「不可得」。3.2 不可用「`providerLabel` 有值」反推目录命中（空串会误判），须按 `providerId !== ''` 或改用可选语义判断。当前无缺陷。
  6. **[FYI] `presentName` 只判空白、不解算返回值**（`name: ' X '` 原样保留）；目录来自宿主聚合，不影响需求，不视为缺陷。
- REMEDIATION: 无（APPROVED）。Finding 3/4/5 建议随 3.2 接线一并处理，不阻塞本票。
- SUMMARY: 查表、等级三级兜底、零抛错、两条路径不重叠与兜底接线均按要求落地并有用例守护，172 例全绿、类型与格式通过，改动未越出 `CatalogLookup`/`ProviderDisplay` 边界。

## 证据明细

### 逐条判据复核

- **两条路径严格不重叠**：`resolveBadgeNames` 以 `names.providerLabel ?? await resolveProviderLabel(...)` 分派（`contracts.ts:214`）；目录命中时该 `await` 短路不执行。用例 `目录命中时两段都是目录名称，兜底链一次都不调用` 注入一个「被调用即抛错」的 `resolveProviderName`，能真实守护该不变量。
- **思考等级三级兜底**：`value = presentId(projectedEffort) ?? presentId(reasoning?.defaultEffort)`，两者皆无返回 `{}`；`label = presentName(matched?.name) ?? value.toUpperCase()`（`contracts.ts:150-155`），与 `design.md:344` 逐字一致。
- **零抛错**：`lookupCatalog` / `resolveEffort` 各自 `try/catch` 收敛为 `{}`；`readCatalogSafe` 把「读表器缺席 / 读取抛错 / 非数组」折成 `[]`；`resolveProviderLabel` 收敛兜底链失败。`resolveBadgeNames` 自身的字符串处理（含 `modelDisplayName`）无外部可抛面。用例覆盖目录读取抛错与服务缺失两条路径。
- **无新依赖**：`git diff --name-only` 无 `package.json` / lockfile；`contracts.ts` 全文无 import；结构面逐字对齐 `design.md:285-319` 与 `340` 的 `ModelCatalogReader` 注释。
- **用例规模**：基线 158 → 172，diff 中 spec 仅追加 14 例、无删除或放宽（`impl-2.1.log:25-26` vs `:288-289`）。

### 证据新鲜度

`impl-2.1.log` mtime 18:41:47 > spec 18:41:29 > `contracts.ts` 18:41:19，但 log 内 GREEN（段 [2]）位于 oxfmt 就地回写测试文件（段 [5]）之前，故 GREEN 不严格覆盖最终文件状态。评审据此对回写后状态自验一次：`Tests 172 passed`、typecheck RC=0、`git diff --check` RC=0，新鲜判据成立。
