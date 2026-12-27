---
STATUS: READY_FOR_REVIEW
TASK: 19.1 候选表与不可选说明行改按 provider 级凭据
RC: 0（`test` 61 文件 1447 例全绿 / `pnpm -r typecheck` 0 错误 / `fmt:check` 全绿）
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-19.1.md（日志 /tmp/impl-19.1-{test,tc,fmt,lint,red-legacy,m1,m2}.log）
---

## 变更摘要

- 实现面零改动：`src/routes/state.ts` 的候选面（`buildProviderCandidates` = 存在集合 ∩ 逐家凭据 `configured`）与说明行（`buildProviderUnavailable` = 全量路由 \ 候选，两档原因）已是 provider 级判据——14.1/14.2 落判据、18.1 补齐 `command-code` 发现目标、18.4 把凭据链收敛成 provider 级单链后，本票可观察完成的三条在真链路上即成立；故本票只做**用例面收口**，不新增实现分叉。
- `tests/routes/state-provider-candidates.spec.ts`：新增真链路用例 G1–G5——注入面接真实现（发现 = `collectHarnessRoutes` → `toActiveProviders`，凭据 = `createCredentialResolver` → `createCredentialStateReader`，与 `src/index.ts` 装配同形），覆盖「command-code 配了 `apiKeyEnv` 引用且可解析 → 进候选」、凭据移除 → 出候选、「面板外通道凭据可解析也仍 `unsupported` 且不查询其凭据」、「候选/说明行/发现路由共用同一份快照（一次发现、两表互斥且合起来等于路由归一）」、「凭据新增后下一次 `/state` 即跟随」。
- `tests/routes/state-provider-unavailable.spec.ts`：新增真链路用例 V1–V2——凭据可解析的家不进说明行（空说明行键恒在）、凭据移除后同一次响应里 `no-credentials` 与 `unsupported` 两档各一条且 `unsupported` 不随凭据面改档。
- 期望值一律由真源现算（`PROVIDER_LABELS` / `HARNESS_TO_PANEL` / 真源发现结果），不硬编码 provider 名；凭据缝替身另断言「问过哪些引用名、问了几次」，故「无条件全列」或「另发现一次」都会翻红。
- 两份 spec 文件头的判别力清单各追加一条第 6 项，写明本票的真链路口径与它会拦住的回归形态；未改任何既有用例的判据与意图。
- 边界内改动恰为两个测试文件；未动 `behaviors/harness-providers.ts`、未动 `tasks.md`、未建提交；改动文件内 `TBD`/`TODO`/`FIXME` 零命中。

## 证据明细

| 命令 | RC | 失败条数 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **0** | 0（61 文件 / 1447 例，较基线 +7 例） | `/tmp/impl-19.1-test.log` |
| `pnpm -r typecheck` | **0** | 0（`grep -c 'error TS'` = 0） | `/tmp/impl-19.1-tc.log` |
| `pnpm fmt:check` | **0** | 全绿（618 文件） | `/tmp/impl-19.1-fmt.log` |
| `npx oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel`（附加） | **0** | 0 | `/tmp/impl-19.1-lint.log` |

- **RED 证据（本票是「判据已成立」型票，用三次变异取等价 RED）**：
  1. 把 `PANEL_DISCOVERY_ROUTES['command-code']` 恢复为 18.1 前的 `[]`（旧实现形态）→ **4 红**：G1 / G3 / G4 / V1（`/tmp/impl-19.1-red-legacy.log`，`Tests 4 failed | 26 passed`）。即「Command Code 有凭据仍出候选」这一旧缺陷被新用例抓住。
  2. 删掉候选表的凭据求交（`activePanels` 全列）→ **8 红**，含 G2 / G4 / V2（`/tmp/impl-19.1-m1.log`）。
  3. 说明行数据源从 `activeRoutes` 换成 `activePanels` → **9 红**，含 G3 / G4 / V2，`unsupported` 档整体失守（`/tmp/impl-19.1-m2.log`）。
  每次变异后已 `cp` 复原，`git diff --numstat` 对 `harness-providers.ts` / `state.ts` 均为 0 行。
- **可观察完成逐条**：① Command Code 在 DSH 侧配了凭据 → 出现在候选表（G1 / V1，真链路读 `llm-pi-ai.providers.command-code.apiKeyEnv`）；② 其凭据被移除 → 进说明行且 `reason: 'no-credentials'`（G2 / V2）；③ 面板外自定义通道仍以 `unsupported` 进说明行且不查询其凭据（G3）；④ 三处结论来自同一次发现（G4 / V2 的 `getActive` 调用计数恰为 1，两表互斥且合起来 = 路由归一）；⑤ 1.6 的跟随由 G5 钉住。损坏判定**未断言**（归 20.2），实例投影未触碰（18.4 已收口）。
- **基线**：开工 `git status --porcelain -uall` 仅 `?? task-back/handoff-pause.md`（前序遗留文档），源码树干净；两份 spec 基线 24 例全绿（`/tmp/impl-19.1-base.log`）。
- **模型**：`open-design/deepseek-v4.1-flash` / reasoning effort `high`（派发指定）。
