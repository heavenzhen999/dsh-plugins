---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- 仅改测试面，两文件：`tests/behaviors/apply.spec.ts`、`tests/behaviors/scheduler-instances.spec.ts`（`src/**`、`docs/**`、`tasks.md` 零改动；无提交、无 `git add`）。
- 迁移 apply 的「无发现结果时五家全 `no-endpoint`」→ 逐家 `[status, reason]` 表（见证据明细第 3 条）。
- 迁移 scheduler 四态用例里的 openrouter 缺端点行：no-endpoint 语义移到同域方案（deepseek），openrouter 改为命中官方默认并发一次请求。
- 新增「同源」用例：临时 `AMR_HOME` 写含 `apiUrl` + `controlKey` 的 `config.json`，经真实 `apply()`/凭据链/registry 取数（apiUrl 与通道 baseURL 不同域）。
- 新增「实例级 command-code」用例：固定计费根、注入凭据、`status=ok`、二次刷新 `fetchedAt` 前进、实例读数键面不变。
- 复用（未新写）：balance.spec 的五条规则 URL / 401-404 分级、四态并存、四分量撞键用例。

## 证据明细

1. **RED（迁移前基线，`task-back/impl-4.1-red-baseline.log`）**：`pnpm -C packages/dsh-cost-panel test` → RC=1，`2 failed | 1921 passed (1923)`
   - `apply.spec.ts:304`：`expected false to be true`（旧断言要求五家全 `error` + `no-endpoint`）。
   - `scheduler-instances.spec.ts:335`：`expected 'no-credentials' to be 'error'`（openrouter 缺地址不再「绑定失败」）。
   - 两处均为本票要迁移的预期失败；本票未改 `src/**`，RED 由 3.1（`0ed94ffe`）把端点规则接进 registry 后自然产生。
2. **终态门禁（`task-back/impl-4.1.log` 全文）**：全包 `test` RC=0，`78 Test Files passed / 1925 Tests passed`（1921 旧 + 2 新）；`typecheck` RC=0；`pnpm fmt:check` RC=0（684 文件）。
3. **迁移 apply（Overrides）**：`设置区不注册 / 三路由注册 / usage tracker 接线 / disposer 清理` 的终态断言改为
   `deepseek`→`error/no-endpoint`、`opencode-go`→`error/no-endpoint`、`openrouter`→`no-credentials`、`command-code`→`no-credentials`、`open-design`→`error/no-endpoint`（空 `AMR_HOME` 读不到档案）；`fetchMock` 零调用保持（两种早返回都在网络之前）。
4. **迁移 scheduler（Overrides）**：同一 `it('失败归一：四态互不合并…')` 内——`inst-no-endpoint` 方案改 `deepseek`（仍 `error/no-endpoint`，`noendpoint` 主机零请求）；新增 `inst-or-default`（openrouter，通道无地址＋有 key）断言 `status='ok'` 且 `https://openrouter.ai/api/v1/credits` 恰好 1 次。四态 `new Set(...).size === 4` 与其余断言不变（单实例失败不拖累其它由此用例继续守护，未新增用例）。
5. **同源（需求 1.2）**：新增 `同源：open-design 的端点与凭据都取自临时 AMR_HOME 的同一份 config.json`——`AMR_API_URL=https://amr-same-origin.test` ≠ `CHANNEL_BASE_URL=https://open-design-channel.test`；两跳请求 `every(startsWith(AMR_API_URL))`、无一条含 `open-design-channel`、`authorization === 'Bearer <controlKey>'`（凭据链与 registry 均真实，无替身）。
6. **实例级（需求 2.2 / 1.1）**：新增 `实例级：command-code 实例注入凭据后刷新 ok，fetchedAt 前进（固定计费根）`——请求唯一为 `https://api.commandcode.ai/alpha/billing/credits`（与通道 `https://cc-channel.test` 无关）、头为 `Bearer sk-cc`、首次配额键集恰为 `['fetchedAt','monthlyRemaining','status','windows']`（实例读数形状不变）、`windows=75/80`、`monthlyRemaining=12`、二次刷新 `fetchedAt` 严格前进。
7. **复用未新写**：`balance.spec.ts` `计费端点先于凭据解析` 组已覆盖五条规则的 URL 与解析视图（open-design 两跳 `AMR_BASE`、command-code 固定根 `/credits`、openrouter 缺地址→官方默认 / 配地址→通道、deepseek/opencode-go 各自通道），以及 404→`error/http-404`、401→`unauthorized`、无端点零请求；`scheduler-instances.spec.ts` 的四分量撞键用例（`readCacheKeyOf`：通道/方案/端点/维度）未改，仍绿——缓存键仍按通道地址。
8. **集成点回归**：基线 `460f8b9d..HEAD` 对 `packages/dsh-cost-panel/src/shared` 与 `src/client` 的 diff 文件数为 0（实例 schema 与 client 面零差异）；本票 `git status` 仅两测试文件。
9. **替换档位**：registry 级注入 `amrProfile`（balance.spec）与 route 级空/真实 `AMR_HOME`（apply.spec）沿用既有两档，未给调度层加接线口。
