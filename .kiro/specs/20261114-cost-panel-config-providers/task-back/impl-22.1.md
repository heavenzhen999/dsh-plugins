---
STATUS: DONE
TASK: 22.1
RC: 0
EVIDENCE: task-back/impl-22.1.log
---

## 变更摘要

- `src/behaviors/harness-providers.ts`：`PANEL_DISCOVERY_ROUTES` 的 `open-design` 改回空数组 `[]`，表注释改为「四家订阅通道各列目标、`open-design` 刻意留空」并写明两种钥匙不通用（`amr-link` vs `amr-api`）。
- `src/behaviors/credentials.ts`：`runChain()` 在链首对 `open-design` 直接分岔到新的 `amrOnly()`——DSH 侧来源一（显式 `apiKey`）与来源二（`apiKeyEnv`）对该家整体不参与（唯一来源，不是兜底）；其余四家两级来源与短路顺序逐字未变。模块头注释同步为「按 provider 分岔的两族来源」。
- `tests/behaviors/provider-credential-source.spec.ts`：逐家钉值改为四家（`DSH_SIDE_PROVIDERS`）+ `open-design` 为 `[]`；原「AMR 是最后一级」改为「DSH 两级不参与、唯一来源是 AMR」；原两条「DSH 命中时不再读本地档案」反转为「DSH 配了也不参与、仍取本地档案」；新增「即便显式注入同名发现目标，DSH 两级也不进链」（门控在链上而非只在表里）。
- `tests/behaviors/credentials.spec.ts`：新增「DSH 模型密钥对 open-design 不参与」（显式 key + `apiKeyEnv` 同时配齐，仍 `source: 'amr-profile'`、凭据缝零调用）。
- `tests/behaviors/credential-chain.spec.ts`：U4 / U5 由「DSH 侧优先」改为「DSH 侧不参与」。
- `tests/behaviors/harness-providers.spec.ts`、`tests/behaviors/config-providers-migration.spec.ts`：发现目标断言改为该家空数组。
- `docs/limits/cost-panel.md`：在既有「凭据唯一来源 = DSH 模型配置」条目里就地补该家例外，未新起条目。

## 证据明细

- RED：`pnpm -C packages/dsh-cost-panel test --maxWorkers=1` → RC=1，`Tests 11 failed | 1372 passed (1383)`，5 个 spec 文件失败；失败清单为本次改的 11 条断言（4 条发现表/迁移、4 条 open-design 门控、credentials 与 credential-chain 各 1–2 条）。全文见 `task-back/impl-22.1.red.log`。
- GREEN：同一命令 → RC=0，`Test Files 61 passed (61)`，`Tests 1383 passed (1383)`。
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0，无输出。
- 完整输出（两项命令 + 各自 RC）：`.kiro/specs/20261114-cost-panel-config-providers/task-back/impl-22.1.log`
- 失败条数：0（最终）；RED 阶段 11。
- 验收对照：DSH 侧配了该家模型网关密钥时解析结果仍为 AMR 控制密钥（`source === 'amr-profile'`），由 `provider-credential-source.spec.ts` 的「DSH 侧配了模型网关密钥也不参与」「即便显式注入同名发现目标，DSH 两级也不进链」与 `credentials.spec.ts` 的同名用例三方钉住。
