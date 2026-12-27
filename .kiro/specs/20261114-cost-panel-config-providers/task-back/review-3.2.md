---
VERDICT: REJECTED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.log
---

## 结论摘要

- 机械门五项全绿：TC/TEST(953)/BUILD/LINT/FMT 均 RC=0（本评审自跑，非采信回执）。
- **评审重点 1（同源）成立**：`src/routes/state.ts:239` 全组装点仅一处 `deps.getActive()`，候选（:260）与 `activeHarnessRoutes`（:269）同出 `active`，无第二次读取。
- **评审重点 2/6（三类输入判别力）成立**：空→`[]` 且键恒在（E1，含序列化文本断言）；单个长度 1（E2）；多个逐项同序（E3）；期望值一律由真源 `parseHarnessSettings` 现算，无硬编码。
- **两次指定变异均转红**：硬编码清单 → 6 用例红；二次 `getActive()` → E5 红。指定两条断言**非恒真**。
- **评审重点 4 不成立（唯一驳因）**：`label` 回落分支零鉴别力——`?? providerId` 换成 `?? 'FALLBACK-MUTANT'` 后 8 用例全绿；且该分支在当前数据域**不可达**（`HARNESS_TO_PANEL` 只映射 3 家，3 家全在 `PROVIDER_LABELS`）。
- 边界无害：未触 `src/behaviors/**`（仅 type-only import）、`src/tools/**`、`shared/config.ts`、`client/settings/**`、`client/panels/**`；`api.ts`/`types.ts` 改动是 2.2 范式延续，未见 4.1 的活（无 `broken` 派生）。
- 零残留已验证：md5 还原一致；`git diff --stat HEAD -- packages/dsh-cost-panel/src` = 4 文件 +81/−5，`git status --porcelain -uall` 与开工前逐行相同。

## 证据明细

### 机械检查

| 检查 | 结果 |
| --- | --- |
| Tests（基线） | PASS `pnpm -C packages/dsh-cost-panel test` RC=0，38 files / 953 tests；复跑同值 |
| TC / BUILD | PASS RC=0 / RC=0 |
| oxlint（src + 新测试目录） | PASS 0 warnings 0 errors（54 files） |
| oxfmt --check | PASS（98 files） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（grep 四文件 + 新 spec，RC=1 无命中） |
| 硬编码密钥 | CLEAN（新测试用 `sk-ONE` 等假值入 yaml 文本，不进产品代码） |
| 边界 | WITHIN（4 src + 2 改测试 + 1 新测试） |
| 边界审计 | CLEAN（`harness-providers.ts` 仅 `import type` 取值；未跨边界新耦合） |
| RED 阶段 | VERIFIED（`impl-3.2.log` RED-1：7 failed/1 passed + `TypeError: … undefined (reading 'map')`；RED-2：TC 16 条 TS error） |

### 变异实验（每次改完 `cp` 原样还原，md5 复核）

| # | 变异 | 结果 | 判别力 |
| --- | --- | --- | --- |
| MUT-1 | `buildProviderCandidates` 改读硬编码 `PANEL_PROVIDERS` | **RC=1，6 failed / 2 passed**（E1/E2/E3/E4/E6/E7 红） | 有 |
| MUT-2 | 组装点 `buildProviderCandidates(deps.getActive())` 二次发现 | **RC=1，1 failed / 7 passed**（E5「只取一次」红） | 有 |
| MUT-3 | `label: PROVIDER_LABELS[providerId] ?? 'FALLBACK-MUTANT'` | **RC=0，8 passed** | **零** |
| MUT-4 | `label: providerId`（完全不查表） | RC=1，2 failed（E2/E3） | 有 |
| MUT-5 | client `normalizeStateView` 去掉 `isProviderCandidate` 过滤 | RC=1，1 failed（store.spec 归一化用例） | 有 |

> MUT-1 首次尝试因 python `assert a in s` 未命中而**未生效**（那次 RC=0 属无效运行，已作废），修正匹配串后重跑取得上述结果。

### 发现清单

1. **[Important] `label` 回落行为无断言，且该分支不可达。**
   `src/routes/state.ts:74` 写 `PROVIDER_LABELS[providerId] ?? providerId`；`PROVIDER_LABELS` 为 `Partial<Record<PanelProviderId, string>>`（`src/shared/types.ts:39`），而该表**已覆盖全部 5 个** `PanelProviderId`（:40-44）。候选的 `providerId` 来自 `active.activePanels`，其值域 = `HARNESS_TO_PANEL`（`src/behaviors/harness-providers.ts:40-44`）的 3 家，3 家全在表内。故 `?? providerId` 在现行数据域内**恒不触发**。
   对应 `tests/routes/state-provider-candidates.spec.ts:72-77` 的 `expectedCandidates()` 照抄了同一表达式 `PROVIDER_LABELS[providerId] ?? providerId`——期望值与实现同构，MUT-3 证明改坏该分支不翻红。任务评审重点 4「未登记时的回落行为有断言」未获满足。
   **整改（二选一，由实现者定，推荐 A）**：
   A. 删除不可达回落，`label: PROVIDER_LABELS[providerId]`，并把 `src/shared/protocol.ts:211` 与 `src/routes/state.ts:73` 的「未登记时回落 providerId 原文」注释**就地改写**为「表已覆盖全部面板 provider，无处回落」；若仍要为前向兼容留回落，则在 `shared/types.ts` 让表对回落的不可达性显式（如注释注明覆盖性），删除 `Partial` 造成的假想分支。
   B. 保留回落并补一条直调 `buildProviderCandidates` 的用例（构造非登记 `activePanels` 项）——但该路径无法由真源 `parseHarnessSettings` 产出，属伪造输入，需在用例头注记「仅覆盖防御分支」，不得计入「与真源逐项一致」。
2. **[Suggestion]** `buildProviderCandidates`（`src/routes/state.ts:70`）为 `export`，但仓内除本文件 :260 外无引用（测试走 HTTP handler 而非直调）。若不为 B 方案留缝，收回非导出。
3. **[FYI]** 「顺序」这一维在当前映射下不可区分：`activeRoutes` 字典序（`deepseek-official` < `opencode-go` < `openrouter`）与 `PANEL_PROVIDERS` 顺序恰好一致，故 E3 无法鉴别「按 route 序 vs 按面板全序」。这是真源的选择而非本票缺陷，仅记录不追责；若将来映射名与面板序分叉，建议补一条能分叉的 fixture。
4. **[FYI]** 「候选与 5.4 求交同源」目前是**结构性**承诺而非运行时耦合：`instances[*].broken` 尚未实现（`src/shared/types.ts:309` 明确 `broken` 不在形状内），当前 `active` 在 handler 作用域单点持有，后续 5.4 在同一作用域求交即可延续 E5 的守门。设计侧 `design.md` 第 295-298 行「`harness-providers.ts` 发现结果是否已通过 `/state` 暴露」的 Open Question 已由本票闭合（`activeHarnessRoutes` 既有 + 新增 `providerCandidates`）。

### 不构成缺陷的核对项

- 需求 1.4（无可选 provider 时说明缺项并禁用确认）：属 6.1 弹窗任务（`tasks.md:136`「候选为空时在弹窗内说明缺哪一项并保持确认关态」），本票只负责把空候选如实下发为 `[]`，键恒在已由 E1 保证。
- 需求 4.1（源 provider 消失标记已损坏）：本票不改 `instances[*]` 投影，`broken` 派生归后续任务；未顺手做 4.1 的活，边界干净。
- `src/client/behaviors/api.ts` 的 `isProviderCandidate` 允许空串 label（注释说明渲染侧回落 `providerId`）：当前无消费方，属 6.x 的预留，MUT-5 证明过滤本身有断言，可接受。
- `src/shared/types.ts` 将 `providerCandidates` 收为必填 + `normalizeStateView` 兜底：与 `instances` 完全同形的 2.2 范式延续，`store.spec.ts:327-339` 覆盖「旧 host 缺键 → []」与「非法项丢弃」两种情形。
