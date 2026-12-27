---
VERDICT: APPROVED
TASK: 22.1
EVIDENCE: task-back/fix-22.1.log
---

## 发现

评审者子代理两次中途失败（无回执），本回执由控制器按 `kiro-review` 协议在主上下文执行，输入为实际 `git diff`。

- Tests: PASS — `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` RC=0（61 文件 / 1383 用例）；`typecheck` RC=0；日志 `fix-22.1.log`。
- TBD/TODO grep: CLEAN（改动面零匹配）。
- Secrets grep: CLEAN（仅测试替身常量 `AMR_CONTROL_KEY`，非真实密钥）。
- Static checks: PASS（typecheck RC=0）。
- Boundary: `src/behaviors/{credentials,harness-providers}.ts`、`tests/behaviors/*`、`docs/limits/cost-panel.md` 在 22.1 边界内；`tests/client/three-face-consistency.spec.tsx` 超字面边界，理由是同一裁决（跨实例数值不作约定）要求 tasks 20.1 文本与 D1 断言同批对齐，否则文档与断言互斥。
- Boundary audit: CLEAN — `runChain()` 首行按 provider 分岔到 `amrOnly()`（先于 `settingsOf`/`routesOf`），四家两级来源的循环、顺序、`tried` 去重与短路一字未动，无新增跨边界依赖。
- RED phase: VERIFIED — `impl-22.1.red.log`：11 failed / 1372 passed，失败点即本次改动的断言。

判断检查：
- 真实性：`amrOnly()` 为真实实现路径，非占位；空值/缺档/读错一律 `NO_CREDENTIAL`，不抛错。
- 验收覆盖：发现表留空 + 链首分岔两条都有用例钉住（含「注入同名发现目标仍不读 DSH 面」）。
- requirements 1.3 / 1.12：候选判据与凭据来源口径一致。
- design 一致性：组件节与 System Flows 同口径；本轮已修掉三处旧口径残留（Overview、System Flows 段、边界代价段）。
- 测试质量：坏实现会红（RED 证据 + U4/U5/D1 三条对照）。
- 留档 FYI：Open Design「不参与 DSH 两级」在三个 spec 文件各有断言，重复度偏高，属既有分层，不阻塞。
