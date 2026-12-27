---
STATUS: APPROVED
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md
---

## 变更摘要

- 复评（整改后）：仍为 7 文件（39+/32-），三条评审发现逐条核销，未引入边界外改动。
- Finding 1 核销：`docs/limits/cost-panel.md:61` 已把两种降级态分写——`llm` 缺席 → 空集；`settings` 缺席或目录条目缺 `settingsNs`/`settingsPath` → 通道仍在 `activeChannels`、不进候选表、以 `no-credentials` 进说明行，与代码、design.md:569 及本包用例一致。
- Finding 2 核销：README `providers.<id>.apiKey` 行与「旧行只为迁移保留」段落改为「迁移闸门与退避签名摘要读该键，取数凭据走宿主凭据服务（默认解析器仅在未注入时回落读它）」；`.baseUrl` 保持仅迁移闸门。
- Finding 3 核销：README 凭据状态补「除 open-design 的 AMR 合成项（`amr-profile` / `masked: null` / 不可写）外均来自 `describe`」。
- 门禁独立复跑（整改后现金副本）：`pnpm check:all` RC=0（9 项）、包测试 85 文件 / 1903 用例、`check-repo degrade` RC=0、`packages/dsh-plugin-shared` diff 为空、五处版本均 `0.17.0`。
- 边界 WITHIN；无 `TBD/TODO/FIXME` 与密钥模式命中；余一条 Suggestion（非阻塞）。

## 证据明细

### 三条发现的复核

1. **`docs/limits/cost-panel.md:61` 降级后果**（原 Important，已核销）：现行文本为「`llm` 缺席 → 空集（无通道可发现）；`settings` 缺席或目录条目缺 `settingsNs` / `settingsPath`（或路径不是字符串数组）→ 通道仍在 `activeChannels`（`baseUrl: null`、无端点 / 引用 / 模型），不进候选表、以 `no-credentials` 进说明行，不报错」。
   - 与 `src/behaviors/harness-providers.ts:363-388`（通道存在集只来自 `listProviders()`，`toActiveProviders(channelIds, …)` 无条件转成 `activeChannels`）、`:142-160` + `:377`（缺 `settingsNs`/`settingsPath` 只使 `profile` 为 `null`）、`:164-171`（`settings` 缺席 → 描述符空集、通道保留）一致。
   - 与本包用例 `tests/behaviors/harness-providers.spec.ts:521-534`「settings 缺失 → 仅保留通道存在性」及 design.md:569 一致。
   - 末句「两种降级态分别由带 `// degrade: cost-panel-llm` / `// degrade: cost-panel-settings` 的用例钉住」可核实：`harness-providers.spec.ts:521` 与同文件 llm 用例各带对应标记（`grep -rn "degrade: cost-panel" tests` 命中 8 条，与登记表 8 个本包能力键一一对应）。

2. **README `providers.<id>.apiKey` 读取面**（原 Important，已核销）：
   - 表内行现为「旧行键：迁移闸门与退避签名摘要读该键，取数凭据走宿主凭据服务（调度器默认解析器仅在未注入时回落读它）」。
   - 与源码一致：`src/behaviors/balance-scheduler.ts:103-116`（默认 `createKeyResolver` 读 `providers[channelId].apiKey`，`:213` 仅在 `deps.keyResolver` 缺席时生效）、`:198-204`（`attemptSignature` 取 `row?.apiKey` 摘要，`:294` 调用）；生产注入点 `src/index.ts:325` 已改为凭据服务解析。
   - `providers.<id>.baseUrl` 行「无读取点：仅参与迁移闸门判定」可核实：`grep -rn "\.baseUrl" src` 中仅 `src/shared/config.ts:152`（迁移闸门判定）与 `:193`（迁移透传）落在旧行上，其余 `baseUrl` 均取自发现结果 `activeChannels`（`balance-scheduler.ts:122`）；`src/client/behaviors/api.ts:189` 校验的是 `activeChannels` 快照，不是配置行。

3. **README 凭据状态来源**（原 Suggestion，已核销）：现文本「除 open-design 的 AMR 合成项（`amr-profile` / `masked: null` / 不可写）外，全部来自宿主 `credentials.describe(ref)`」，与 `src/behaviors/credential-state.ts:85-87`（open-design 合成投影）及 limits 条目口径一致。

### 一条非阻塞 Suggestion（FYI，不阻断接收）

- `packages/dsh-cost-panel/README.md:178` 段落写作「`apiKey` / `baseUrl` 只在迁移闸门与退避签名摘要里被读到」，而同表 `baseUrl` 行写「仅参与迁移闸门判定」——签名摘要（`attemptSignature`）只取 `row.apiKey`，不读 `row.baseUrl`（端点来自发现结果）。两处对 `baseUrl` 的读取面口径可统一为「仅迁移闸门」，属措辞收窄，不影响任何行为断言与门禁。

### 机械检查（整改后重跑，命令输出落 `/tmp/r52b-*.log`）

- `pnpm check:all` → RC=0，末行「check:all 通过（9 项）」。
- `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 85 passed (85)` / `Tests 1903 passed (1903)`。
- `node scripts/check-repo.mjs degrade` → RC=0（扫描 1 段 / 9 包）。
- `git diff --stat -- packages/dsh-plugin-shared` → 空输出（共享包零改动）。
- 版本 lockstep：`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:27`、`README.md:3`、`docs/limits/cost-panel.md:3` 五处均 `0.17.0`，无 `0.16.0` 残留。
- 降级登记表：仍只改本包 8 行（含新增 `cost-panel-llm`），条款正文与其它 spec 行未动；代码位置行号与 `grep -n "ctx.get(" src/index.ts`（122/132/141/150/158/172/260）及 `src/client/index.ts:65` 逐条一致。
- 占位符 / 密钥：改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`，无 `sk-`/`ghp_`/`AKIA` 模式命中。
