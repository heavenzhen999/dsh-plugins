STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md

## 变更摘要

- `docs/limits/cost-panel.md`：头部版本 → **v0.17.0**；就地改写本组负责条目为宿主 rc.2 事实——`describe({ redactSecrets: true })` 为唯一设置读面（宿主不提供 `get(ns)` 兼容读取面、不再回落任何配置文件）、凭据一律经 `credentials.resolve(ref)` 解析（删除「显式 `apiKey` 优先」与本地掩码口径，`masked` 只取宿主 `credentials.describe`，给不出即 `null`）、发现面改述为 `ctx.llm` 目录 + 脱敏投影（删除 `HARNESS_DIRECT_CHANNEL_PROBES` 与 `$DSH_HOME/settings.yaml` 文件回落）；降级后果按两种形态分写——`llm` 缺席 → 空集；`settings` 缺席或目录条目缺 `settingsNs` / `settingsPath` → 通道仍在 `activeChannels`（无端点 / 引用 / 模型）、不进候选表、以 `no-credentials` 进说明行；两处「手改 settings.yaml」改为「手改宿主的 provider 配置（profile 的 `cordis.patch.yml`，经 settings 服务生效）」。不保留新旧两套口径。
- `packages/dsh-cost-panel/README.md`：版本 → **v0.17.0**；凭据链改写为「宿主凭据服务 + open-design AMR 例外」；凭据状态除 open-design 的 AMR 合成项（`amr-profile` / `masked: null` / 不可写）外均来自宿主 `credentials.describe`；`providers.<id>.apiKey` 记作「迁移闸门与退避签名摘要读该键，取数凭据走宿主凭据服务（默认解析器仅在未注入时回落读它）」，`.baseUrl` 记作「仅迁移闸门判定」，旧行说明段同步。
- `docs/standards/2-common-能力降级.md`：仅登记数据维护——新增 `cost-panel-llm` 行（`src/index.ts:141` → `tests/behaviors/harness-providers.spec.ts`，该降级用例已带 `// degrade: cost-panel-llm`）；按本包改动同步 7 条本包行的代码位置（`src/index.ts` 122/132/141/150/158/172/260、`src/client/index.ts:65`）；表宽按原列宽对齐。未改条款正文、未触碰其它 spec 的登记行。
- `packages/dsh-cost-panel/tests/behaviors/credentials.spec.ts`：「服务缺席：不触发回调、不抛错，结论为无凭据」用例上补 `// degrade: cost-panel-credentials` 标记。
- 五处版本统一 `0.17.0`：`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/cost-panel.md`；`packages/dsh-plugin-shared` **零改动**。

## 证据明细

| 命令 | 结果 |
| --- | --- |
| `pnpm check:all` | RC=0，9/9 全绿（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build） |
| `node scripts/check-repo.mjs` | RC=0；此前 2 处红点（`ctx.get('llm')` 未登记、credentials 缺 degrade 标记）均已归零 |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，Test Files 85 passed / Tests 1903 passed |
| `git diff --stat -- packages/dsh-plugin-shared` | 空输出（零改动） |

以上为评审整改第 1 轮后的复跑结果（整改内容：限制文档 `llm` / `settings` 两种降级形态分写、README `providers.<id>.apiKey` 读点更正、open-design 合成项例外）。改动文件（7 个）：`docs/limits/cost-panel.md`、`docs/standards/2-common-能力降级.md`、`packages/dsh-cost-panel/README.md`、`packages/dsh-cost-panel/package.json`、`packages/dsh-cost-panel/src/version.ts`、`packages/dsh-cost-panel/tests/version.spec.ts`、`packages/dsh-cost-panel/tests/behaviors/credentials.spec.ts`。

未改 `tasks.md`、未创建提交；限制文档与 README 已无已删除路径（settings.yaml 回落 / 显式密钥优先 / `get(ns)` 兼容面 / 本地掩码）的有效表述。
