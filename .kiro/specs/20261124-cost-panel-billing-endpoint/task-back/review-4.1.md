---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（本票两条改动 spec 独立复跑 `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/apply.spec.ts tests/behaviors/scheduler-instances.spec.ts` → RC=0，2 files / 23 tests；全包证据 `task-back/impl-4.1.log` → `78 passed / 1925 passed`、0 failed，日志 12:37:14 晚于最后一次改动 12:37:10，属新鲜证据）
  - TBD/TODO grep: CLEAN（apply.spec.ts / scheduler-instances.spec.ts 均 0 处）
  - Secrets grep: CLEAN（仅 `sk-cc` / `sk-or-default` / `amr-control-key-same-origin` 等显式测试夹具，无真实凭据）
  - Static checks: PASS（`typecheck` RC=0 独立复跑；`pnpm fmt:check` RC=0）
  - Boundary: WITHIN（`git diff 0ed94ffe` 只含 `tests/behaviors/apply.spec.ts`、`tests/behaviors/scheduler-instances.spec.ts`；`src/**`、`docs/**`、`tasks.md` 零改动，仅新增未跟踪的 `task-back/impl-4.1.md`）
  - Boundary audit: CLEAN（路由级沿用空 `AMR_HOME` 临时目录、registry 级沿用既有 `amrProfile` 注入缝，未为调度层新增任何接线口）
  - RED phase: VERIFIED（`task-back/impl-4.1-red-baseline.log`：`2 failed | 1921 passed (1923)`，两条失败正是本票两处迁移点）
- FINDINGS:
  1. **迁移逐条对齐 design「Overrides」**：`apply.spec.ts:301-311` 把旧的「五家一律 `no-endpoint`」`every()` 换成整表 `toEqual`——deepseek / opencode-go 仍 `error`+`no-endpoint`，command-code / openrouter 落 `no-credentials`，open-design 在空 `AMR_HOME` 下仍 `error`+`no-endpoint`，并保留 `fetchMock` 零调用。`scheduler-instances.spec.ts:312-315` 把缺端点实例的 scheme 换为同域 `deepseek`（保留 `no-endpoint` + 零请求断言，见 :340-341、:351），另立 `inst-or-default`（openrouter + `baseUrl: null`）断言命中 `https://openrouter.ai/api/v1/credits` 恰一次且落 `ok`（:354-355）。与该节表格四项取代口径逐条一致。
  2. **无放宽断言**：diff 内无 `expect.any`、无「只断言不是 ok」、无删除断言；旧 `every()` 被更强的整表精确匹配取代。openrouter 缺端点实例刻意注入 `sk-or-default`（:301-302），使 `ok` 不可能由「凭据挡住」蒙混而来。
  3. **同源用例是真链路**（`apply.spec.ts:375-408`）：`AMR_HOME` = 本用例临时 `DSH_HOME`（:231），写入真实 `config.json`（`profiles.prod.{apiUrl,controlKey}`），未注入 `amrProfile`，经真实 `apply()` → registry → 真实凭据链（`credentials.ts:480,507-515` 规定 open-design 唯一来源为 AMR `controlKey`）取数；通道 `baseURL` 设为不同域，断言两跳请求全部落在 `apiUrl` 主机、无一命中通道主机，且鉴权头恒为同一文件的 `controlKey`。`credentials` 服务替身返回诱饵 `unused-seam-value`，反向证明凭据确取自带内 AMR 档案。
  4. **实例级用例真驱动调度层**（`apply.spec.ts:117-201`）：经 `PATH_REFRESH` handler → 真实 `apply()` 装配的调度层 → `/state` 投影；断言实例读数键面恰为 `fetchedAt / monthlyRemaining / status / windows`（形状不变）、`windows` 两窗剩余 75/80、`monthlyRemaining` 12、两次刷新 `fetchedAt` 前进、请求 URL 集合恒为固定计费根、头为注入凭据。
  5. **禁止项未新增**：四态并存用例（`scheduler-instances.spec.ts:292-356`）为原用例就地迁移，非新写；四分量撞键用例（:516-529）逐字未动；`scheduler-instances.spec.ts:552-557` 只改注释，未改断言。`src/**` 零 diff，故实例 schema / client 面 diff 为空、无新配置项（需求 1.3 / 3.3 由该事实承接）。
  6. **FYI**：本票 `_Requirements_` 未列 4.3（父指令写作 4.1–4.3 属过举），4.3「不跨厂商回落」由 `billing-base.spec.ts` 的穷举分支用例承接。
- REMEDIATION: 不适用
- SUMMARY: 两处迁移逐条对齐 Overrides 且断言被加强，两条新用例分别真实验证「端点与凭据同源」与「实例级 command-code 固定计费根」，范围与禁止项均无越界。

### 需求承接点清单（1.2–5.2）

| 需求 | 承接点 |
| --- | --- |
| 1.2 | `apply.spec.ts:375` 同源用例（本票新增）：端点取 `apiUrl`、头取同一文件 `controlKey` |
| 1.3 | feature `src/**` diff 仅 `billing-base.ts` + `registry.ts`（`git diff merge-base..HEAD`），无新配置项 |
| 2.1 | `balance.spec.ts:280-288`（`ok` 视图 + 两跳全落 `apiUrl`）、`open-design.spec.ts:179-217`（两窗映射）、本票同源用例 |
| 2.2 | `balance.spec.ts:291-297`（固定根 + `ok`）、`apply.spec.ts:117`（两窗百分比 + `monthlyRemaining`） |
| 2.3 | `balance.spec.ts:298-309`（缺地址落默认、配地址走通道，余额视图） |
| 2.4 | `apply.spec.ts:117` 以既有 `configProviders` 实例刷新即 `ok`，不需重建 |
| 2.5 | `balance.spec.ts:344-354`（401→`unauthorized`、`fetchedAt` 0）、`scheduler-instances.spec.ts:336-337` |
| 2.6 | `balance.spec.ts:344-348`（404→`error`/`http-404`）、`scheduler-instances.spec.ts:338-339`（`http-500` 实例保留） |
| 3.1 | `billing-base.spec.ts` 同域分支、`balance.spec.ts:311-318`、迁移后 deepseek 缺端点零请求（`scheduler-instances.spec.ts:340-351`） |
| 3.2 | `scheduler-instances.spec.ts:516-529`（键含端点分量，改地址即换键）与 `:531-557`（端点直取发现结果、不取配置行）——按本票要求复用未新写 |
| 3.3 | 同 1.3（无新配置项 / client 面零 diff） |
| 4.1 | `apply.spec.ts:301-311`（整表精确 + 零请求）、`balance.spec.ts:320-329`、`scheduler-instances.spec.ts:351` |
| 4.2 | `scheduler-instances.spec.ts:292-356` 六实例一轮刷新互不拖累（复用既有四态用例） |
| 5.2 | `balance.spec.ts:344-348` 404 降级为 `error`，且四态用例证明别家照常（无连带失败） |
