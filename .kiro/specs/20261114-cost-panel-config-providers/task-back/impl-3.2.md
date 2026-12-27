STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- **整改选方案 1（删掉回退分支）**：`buildProviderCandidates` 里 `PROVIDER_LABELS[providerId] ?? providerId` → 先收敛为完备类型 `const labels: Record<PanelProviderId, string> = PROVIDER_LABELS as Record<PanelProviderId, string>`，再 `label: labels[providerId]`，**无 `??` 分支**。判据：`PROVIDER_LABELS` 虽声明为 `Partial`，但键集恒等于 `PANEL_PROVIDERS`，由既有 `tests/shared/types.spec.ts:64` 的真源断言钉住；回退分支运行时不可达。
- `protocol.ts` 的 `label` 注释同步去掉「未登记时回落」说法（改为「键集完备，恒无回落」）。
- **测试自我确认已消除**：`expectedCandidates()` 不再复制实现表达式，改为直接查真源表 `PROVIDER_LABELS`，并对「真源表缺该 provider」加一条前置断言（缺行即转红，而非静默 `??`）。
- **变异自证（MUT-C）**：`label` 改常量串 `'FALLBACK-MUTANT'` → 整改后 **E2/E3 转红（2 failed）**；整改前该变异 8 例全绿，证明评审缺陷成立。已还原，`grep FALLBACK-MUTANT` 零残留。
- 五条验收全 RC=0：typecheck / test（953 passed，38 files）/ build / lint / fmt:check。还原后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` = 4 文件 +84/−5；`git status --porcelain -uall` 仅本任务的 6 改 + 1 新测试 + 2 篇 task-back 文档（无残留）。
- 未改 `harness-providers.ts` 等真源面，不改 tasks.md，不提交。

## 证据明细

整改前后对照（同一 MUT-C 变异）：

| 状态 | `label` 取值 | MUT-C 结果 |
| --- | --- | --- |
| 整改前 | `PROVIDER_LABELS[id] ?? id` | 8 例全绿（**判别力缺失**，评审缺陷） |
| 整改后 | `labels[id]`（完备类型，无分支） | **2 failed / 6 passed**（E2、E3 转红） |

保留的判别力（评审重点 1/2/6 与 MUT-A/MUT-B 结论不变）：

| 用例 | 判别点 |
| --- | --- |
| E0 | 类型面：`StateView['providerCandidates']` 必填 |
| E1 | 空发现 → `[]`，序列化文本含 `"providerCandidates"` 键 |
| E2/E3 | 发现一个/两个 → 逐项等于真源 `parseHarnessSettings` 产出，label 直接查 `PROVIDER_LABELS` |
| E4 | 未映射路由（`deepseek-modlens`）不冒充候选 |
| E5 | 一次组装只调 `getActive` 一次（无第二来源） |
| E6 | 换发现输入 → 候选与 `activeHarnessRoutes` 同时变化 |
| E7 | 对每个 `PANEL_PROVIDERS` 成员：候选含它 === 发现结果含它 |

自证变异（历史，均已还原）：MUT-A 硬编码清单 → 6 例转红；MUT-B 二次 `getActive()` → E5 转红；MUT-C label 常量串 → 整改后 E2/E3 转红。

完整日志（含整改轮实测输出）见 `task-back/impl-3.2.log`。
