---
STATUS: DONE
TASK: 6.1
RC: 1
EVIDENCE: task-back/impl-6.1.log
---

## 变更摘要

- 新增 `packages/dsh-cost-panel/tests/behaviors/channel-members-e2e.spec.ts`（3 例，真实装配 `apply()`）：发现 → 候选/不可选互斥且互补 → 真实 `POST /instances` 建两条同方案实例 → `POST /refresh` 首轮取数 → `/state` 实例投影（读数 + 各自阈值 + 卡片档位）→ 通道消失转损坏。
- 两条可观察项各一条判别用例：① 同方案两通道的读数与卡片档位各按自己的阈值判（把甲的阈值换到乙的读数上才转 hot）；② 删掉通道乙后只有乙的实例 `broken:true`、读数位 `disabled`、零请求，甲照常取数且仍在候选表。
- 承接红点 7 条全部转绿，**零源码改动**：`tests/behaviors/apply.spec.ts`（2 条）与 `tests/behaviors/credential-chain.spec.ts`（5 条）的 fixture/断言的根因是它们仍按 4.x 之前的「按方案名当通道名 + 方案自带默认端点」口径写（端点/凭据现在只取实例绑定的通道）。改为：无发现结果→断言 `error/no-endpoint`（不再 `no-credentials`）；补 `llm-pi-ai.providers.<通道>.baseURL`；B1 走实例形态（`deepseek-official` + 方案 `deepseek`）；M2/M3 的 `providers[]` 凭据投影改锚与方案同名的通道 `command-code`；AMR 两条（I1/I2）补通道端点，I2 另备一条可解析通道以证明「零请求」是该通道自己的结论。

## 证据明细

- RED（留档）：`npx vitest run tests/behaviors/channel-members-e2e.spec.ts` → RC=0（新用例首轮即绿：1.1–5.3 已把链路接好，本票无新增实现缺口，故 RED 取自承接红点）；`npx vitest run tests/behaviors/apply.spec.ts tests/behaviors/credential-chain.spec.ts` → RC=1，`Tests 7 failed | 14 passed (21)`，日志 `task-back/impl-6.1.red-legacy.log`。
- 未引入运行时开关（与 3.3 / 4.1 / 5.1 同口径）：「摘开关」= 无条件执行，下面的全量运行即终局状态。
- `pnpm -C packages/dsh-cost-panel test` → RC=1，`Test Files 6 failed | 70 passed (76)`、`Tests 44 failed | 1838 passed (1882)`；相对基线 51 条/8 文件：**消除 7 条 / 2 文件，新增 0 条**（`apply` 2/2、`credential-chain` 5/5 转绿），新用例 3/3 绿。
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=2，15 条，与基线同数且**全部落在 6.3 承接面**（`src/index.ts`×1、`src/routes/route.ts`×4、`tests/routes/*`×10，均为 `resolveRouteTier`/`HARNESS_TO_PANEL`/旧 `activePanels` fixture），本次改动的三个测试文件零类型错。
- `pnpm fmt` → `pnpm fmt:check` → RC=0。
- 剩余 44 条红点全部属 6.3：`route.spec`(24)、`index`(10)、`route-integration`(4)、`refresh-instances`(3)、`state-credential-follow`(2)、`instances`(1)。
- 未改动：client 展示逻辑（5.x）、候选判据（4.1）、下游额度路由（6.3）、`tasks.md`；无新增依赖、无 `any`。
