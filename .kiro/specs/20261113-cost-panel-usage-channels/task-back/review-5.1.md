---
VERDICT: APPROVED
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/review-5.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 5.1
- MECHANICAL_RESULTS:
  - Tests: N/A（纯文档改动：`git status --porcelain` 仅 `docs/limits/cost-panel.md`、`packages/dsh-cost-panel/README.md`，无源码 / 测试 / 版本号 diff，无回归面；不重跑 check:all）
  - TBD/TODO grep: CLEAN（两文件 `TBD|TODO|FIXME|HACK|XXX` 0 命中）
  - Secrets grep: CLEAN（仅端点 URL 字面量，0 命中）
  - Static checks: N/A（无代码变更；文档改动不经 lint/tsc 门）
  - Boundary: WITHIN（改动仅为任务指定的两个文档；`package.json` / 版本出口常量 / 版本断言 / `tasks.md` / 源码 / 测试 diff 均为空；未跟踪的 `task-back/impl-5.1.md` 属回执产物，非越界改动）
  - Boundary audit: CLEAN（无跨边界耦合；新增内容只是既有栏目内的登记行与条目，未新建平行段落体系）
  - RED phase: N/A（纯文档口径任务，无行为可先红；实现者报告给出改动前 6 处「三家」命中作为基线，可独立复算）
- FINDINGS:
  1. 三项事实逐条可查，且与源码头一致：`docs/limits/cost-panel.md:15` 新增「依赖的非公开契约」表行（既有表格，非新段落），两条端点默认基址 `https://api.commandcode.ai/alpha/billing` / `https://amr-api.open-design.ai` 与 `src/behaviors/balance/registry.ts:63,69` 逐字一致，请求路径 `GET {base}/credits`（`command-code.ts:45`）与两跳 `GET {apiUrl}/api/v1/workspaces/current` → `.../billing/funding-check`（`open-design.ts:59,77`）一致；「私有、改名即断、不承诺稳定」与 `design.md:335`「私有计费路由」同口径。
  2. Command Code 未真机验证、Open Design 预览约一分钟两项落在既有「已知功能缺口（不修的理由）」栏目（`:33`，结论 + 不修理由的邻条格式），依据可追：`design.md:20,335,578`（本机无 key / 未真机验证）与 `design.md:399,579`（`fundingSnapshot.validUntil` 仅 1 分钟、advisory/预览语义）；降级写法 `failureView(id,'error','no-usage-windows')` 与两适配器实际代码逐字一致（`command-code.ts:60`、`open-design.ts:88`），未编造数值。
  3. README 五家口径已就地改写且无新旧并存：`:6`（引言）、`:56`（轮播）、`:63`（一律抓取）、`:88`（设置卡五家区隔）、`:183`（配置表五个 provider id）；`rg -n '三家|3 家'` 两文件 rc=1 零命中，无「两家/四家」类残数（唯一「新增的两家」为正当指代）。
  4. 两家新通道能力边界与源码吻合：仅 5 小时窗 + 周窗（`command-code.ts:34-37` 的 `WINDOW_KEYS`、`open-design.ts:36-39` 的 `18000`/`604800`），月窗结构性不映射、`currency` 恒 `null`（两处 `okView(id, null, …)`），只读工具仍为 2 个（`src/tools/index.ts` 两行注册）；设置卡「按通道类别决定项目」与 `provider-panel.tsx:176`（`PROVIDER_KINDS[id] === 'percent'`）一致，低额阈值默认 `5` 与 `shared/config.ts:55` 一致，剩余额度下限三行仍限 opencode-go（`provider-panel.tsx:179,298`），未虚构扩展。
  5. 版本口径未被夹带：`docs/limits/cost-panel.md:3` 与 README 抬头 `v0.6.0` 未动，留待 5.2。
- REMEDIATION: 无（非阻塞建议见下，均为可选精修：①README 进度维度仍写「`5h` / `周` / `月` 三选一」，而两家新通道无月窗，「月」对该两家无实际窗口（`view.ts` 回落周窗），可加半句边界说明；②`docs/limits/cost-panel.md:15` 只写 `providers.<id>.baseUrl` 覆盖，Open Design 实际还有本地 AMR 档案 `apiUrl` 一级回落（`open-design.ts:123-131`），补一句更利于排障。两项都不影响 7.1 的四项登记与「无三家残留」的可观察完成判据。）
- SUMMARY: 四项登记据实可查、按既有栏目就地落位，README 五家口径与两家新通道能力边界均与源码逐条吻合，无三家残留、无版本号与源码越界改动。
