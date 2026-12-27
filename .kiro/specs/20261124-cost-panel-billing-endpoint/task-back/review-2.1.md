---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.1
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 tests/behaviors/balance/billing-base.spec.ts` → RC=0，14 passed）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Static checks: PASS（`pnpm -C packages/dsh-cost-panel typecheck` → RC=0；改动文件无 type-only import 当值用、无未解析全局、无新增运行时依赖）
  - Boundary: WITHIN（仅新增 `src/behaviors/balance/billing-base.ts`、`tests/behaviors/balance/billing-base.spec.ts`；`registry.ts`、五个适配器、既有测试、`docs/**`、`tasks.md` 零改动；HEAD 仍为 `460f8b9d`，未建提交）
  - Boundary audit: CLEAN（规则层不读 env、不触网络、不缓存；仅 type-only 引用 `amr-config.ts`，对文件系统零运行时耦合；未把下游行为推入本层）
  - RED phase: VERIFIED（`impl-2.1.log` 首节：`Cannot find module .../billing-base.ts`，0 test，与任务验收相关而非脚手架）
- FINDINGS:
  1. **[Suggestion] 归一实现双份真源**：`billing-base.ts:34-38` 的 `normalizedBase` 与 `registry.ts:162-166` 的 `normalizeBaseUrl` 语义重复。design.md:223 前置条件已声明「`channelBaseUrl` 已由调用方归一」，故本函数内这段属冗余防线；3.1 接线后 registry 先归一，此处对通道地址一支成为不可达分支。两份在极端输入上还不完全等价（`normalizeBaseUrl` 对 `'/'`、`'//'` 返回 `''`，本模块返回 `null`）。建议在 3.1 收口为单一归一（保留 registry 一处，本函数依赖前置条件），并同步 design.md:223 的前置条件表述。
  2. **[FYI] 多做的归一不构成行为偏差**：design.md:224-225 的后置条件与不变量本身要求「`deepseek`/`opencode-go` 原样返回通道地址」「不返回带尾斜杠」「不返回空白串」。对满足前置条件的输入，归一恒等；对空白/尾斜杠输入，实现取「空白归 `null`、去尾斜杠」，与不变量一致，未改写任何规则归属。实现者自报的 concern 判为不阻塞。
  3. **[FYI] 穷举守护是真的**：`PANEL_PROVIDERS`（`src/shared/types.ts:53-59`）恰为 5 项、`ReadingSchemeId = PanelProviderId`；`billing-base.ts:70-74` 末支 `const exhaustive: never = scheme`，新增方案时该行编译期报错（typecheck 已过，证明当前五支全覆盖）。五条规则与 design.md:224 逐条对齐；两个常量字面量与 design.md:204/207 逐字一致。
  4. **[FYI] 「只 open-design 读档案」靠 spy 计数守护，不是走读**：`spec:139-146` 对 4 个非 AMR 方案各调 2 次后断言 `calls() === 0`；`spec:104-108` 对 open-design 断言 `calls() === 1`。若将来把读取提前到分派之外（eager 读取），这两条会直接变红，守护有效。
  5. **[Suggestion] 两处测试可更实**：`spec:110-115`「缺失分支不抛错」只做 `not.toThrow()`，未同时断言返回值（同文件其它用例已覆盖 `null` 语义，故非缺口）；`spec:49-54` 的常量断言与分派用例（:71、:88）字面量重复，可留作 design 值锁定。均非阻塞。
  6. **[FYI] `default` 支返回 `undefined` 的缝隙属设计既定**：`billing-base.ts:73` `return exhaustive` 在运行时（`as ReadingSchemeId` 强转进入）返回 `undefined`，与 `string | null` 声明有缝；该写法为 design.md:229 明文指定，唯一进入路径是强转，非本任务缺陷。
  7. **[FYI] 读取器抛错未在本函数兜底，符合分工**：spec:225「不抛错」由读取器契约承载（`amr-config.ts:119` 永不抛错，读不到即 `null`），design.md:213 亦把「读取失败应返回 null」定在读取器侧。
  8. **[FYI] 需求覆盖与测试真实性**：需求 1.1（按方案定端点，不一律用通道地址）由 `spec:61-90` 五支断言承载；需求 3.1（同域原样、跟随通道地址）由 `spec:62-67` 承载；需求 4.3（不跨厂商回落）由 `spec:148-152` 承载（open-design 无档案不借默认、command-code 无通道地址仍用自家常量）。破坏分派（如 open-design 改读通道地址、openrouter 去掉回落、command-code 改返回通道地址）均会使对应断言失败，测试不是 happy path 壳。
- SUMMARY: 五条规则穷举、`never` 守护、零调用断言、缺失分支与不变量均落地且与 design 逐字对齐，门禁复跑 RC=0、边界内无越界；唯一偏差（多做归一）属防御性归零、非行为漂移，建议随 3.1 收口为单一归一。
