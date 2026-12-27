---
VERDICT: APPROVED
TASK: 12.1
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 12.1
- MECHANICAL_RESULTS:
  - Tests: N/A — 纯文档票，`git status --porcelain -uall` 仅两个 untracked `.md`，无代码面可回归（无改动即无可回归，未空跑套件）
  - TBD/TODO grep: CLEAN（`task-back/remap-batch2.md`、`impl-12.1.md` 零命中）
  - Secrets grep: CLEAN（零命中）
  - Static checks: N/A — 未改源码
  - Boundary: WITHIN — 改动面恰为 `task-back/remap-batch2.md`（新建）与 `task-back/impl-12.1.md`（回执）；`requirements.md` / `design.md` / `tasks.md` / `packages/**` 全部未动
  - Boundary audit: CLEAN — 6.1 条目文本未被就地改写（按任务原文留给 12.2），无越界写、无隐藏耦合
  - RED phase: N/A — 非行为类任务
- FINDINGS:

  1. **[Suggestion] `_Requirements` 字段的旧编号未在报告中披露。** 报告第 7 行只声明「既有测试标题里残留的旧编号只作定位用，不回写」，但 `tasks.md` 既有条目的 `_Requirements` 字段本身也带着重编号前的旧号：5.2（`:107`）写 `1.6, 1.7` 而内容对应现 1.10 / 2.3；6.2（`:149`）写 `1.3, 1.5, 1.7` 而内容对应现 1.9 / 1.11；6.3（`:153`）写 `1.1–1.5` 而内容对应现 1.7 / 1.8。这不影响本票的可观察完成（落点按行为文本判定，已独立核实为真），但本报告自称「全量重映射表」，而 12.2 的标题正是「需求重编号与旧口径替换」——三行 `_Requirements` 旧号若不一并列出，12.2 仍需自行重算一遍映射。建议在 §3 补一行点名这三处（不改动它们，只登记），属增值项，不阻塞。

  2. **[Suggestion] §3.2 第 2 条（4.6）的 `it.skip` 兜底需在 12.2 侧收紧。** 报告建议若 14.1 / 14.3 未落地则以 `it.skip` + 依赖标注登记，避免假绿——方向正确；但若父控制器选 A（扩边界），12.2 的「需补断言清零」可被一条永不执行的 skip 用例满足。建议处置为：验收 12.2 时，skip 用例不计入「已清零」，只认改挂 13 / 16.2（推荐路径 B）或真实可执行断言。补充证据：16.2 的票面文本（`tasks.md:331`）已逐字写明「凭据失效后候选表移除该家而实例不判损坏」，即 4.6 后半的断言本就已由 16.2 承载，报告改挂 16.2 的判定成立。

  3. **[FYI] 2.7「已被本批替代」的档位标签与事实略有张力。** 替代来源是 `tasks.md:112`（5.3，2026-11-16 用户拍板「在本 spec 不实现」）与 `docs/limits/cost-panel.md:30` 的登记，二者都属前批（1–11）；12–17 中无任何票替代它。标签本身取自任务原文的三档分类，故不算报告自造；但严格说是「已被既有裁决替代」。另外 `tasks.md:343` 的 17.1 把 2.7 列进聚合覆盖并要求「列出未满足项」，因此 2.7 在收尾票会以「未满足」被报出——报告称「无承接票」就实现而言正确，建议补一句「由 17.1 汇总时以既裁决登记口径判为已裁决替代」，以免 17.1 判 NO-GO。

  4. **[FYI] 7.5 的落点行号偏粗。** 报告指向 `tests/client/components/settings/tokens.spec.ts:231`（该文件唯一的 describe），而浅色 / 深色两档对比度断言实际在 `:312` / `:316`。符合报告第 6 行自述的「describe/it 行」约定，断言本身为实测计算（`:128` 公式、`:137` `CONTRAST_FLOOR = 4.5`、`:158` 过滤失败项），判定「已实现」成立；若 12.2 需引用，用 `:312` / `:316` 更精确。

- 独立核实记录（不采信实现者自检输出，全部重算）：
  - **43 个 ID 重算**：从 `requirements.md` 的 `### 需求 N：` + 有序列表项自建集合，得 43 条，与报告 §1 表首列 43 行**逐项相同**，缺失 0 / 多余 0 / 重复 0。
  - **三档互斥且无遗漏**：§2.1（1.3 / 1.5 / 1.6）+ §2.2（1.4 / 4.6）+ §2.3（2.7）= 6 项，与表内 43 行取差得 37 项「已实现」，无跨档重复，6 + 37 = 43。
  - **落点抽验 16 处，全部真实且语义对得上**：`settings.spec.tsx:1207`（A4 点开弹窗）、`add-provider-dialog.spec.tsx:162/199/223/251/313`（C1 关态 / C4 / C5 缺项点名 / C6 / D5）、`add-instance-chain.spec.tsx:302/348`（N1 / N2）、`instance-label.spec.ts:85`（默认命名）、`config-provider-card.spec.tsx:185/637`（C2 前缀只读 / 损坏态禁编辑）、`instance-strip-card.spec.tsx:227`（高度恒定）、`state-provider-candidates.spec.ts:187/225/231`（E2–E4 / E5+E7 / E6）、`store.spec.ts:617`、`settings.spec.tsx:855/642/1333`。**未发现编造落点。**
  - **缺口判定可核**：`src/routes/state.ts:77` 确为 `active.activePanels.map(...)`、`:311` 确为唯一的候选表产出点（无凭据过滤）→ 1.3 / 1.6 与 14.1 的缺口成立；`rg providerUnavailable src tests` 确为零命中 → 1.5 完全未实现成立；`src/behaviors/harness-providers.ts:40` `HARNESS_TO_PANEL` 确为映射表、`:242` 损坏判定确只判 `activePanels.includes` → 4.6 前半同源成立；`rg 'llm-deepseek-account|account' tests/behaviors/harness-providers.spec.ts` 零命中，而发现面只读三命名空间（`:8-9`，账号命名空间不参与）→ 1.4「行为已排除、断言缺失」成立，判定准确。
  - **与 research.md 交叉一致**：`research.md:64-69` 的 known / selectable 两层决策正文即点名需求 1.3 / 1.4 / 1.5 / 1.6 / 4.6，与报告的三档判定一一对应，无自创口径。
  - **对 12.2 可执行性**（本票核心交付价值）：§3.2 给到「补哪条断言 + 落在哪个测试文件 + fixture 该放什么 + 反向自证 + 未落地时如何避免假绿」，非复述需求文本，**可执行**；§3.1 的 6.1 替换文本与连带一处测试标题措辞同步（`add-provider-dialog.spec.tsx:199`）也已定位到行。
  - **边界冲突上报正确**：`tasks.md:268` 12.2 的 `_Boundary` 确为 `client/settings, tests/client/settings`，而 §3.2 两条断言落在 `tests/behaviors/` 与 `tests/routes/`，确在边界外；报告未擅自扩边界也未静默改写 12.2 验收口径，而是列为待裁决项——符合评审协议的「停止 / 上报表」情形。倾向方案 B（改挂 13 / 16.2）经核实成立：13 的 `_Requirements` 含 1.4（`tasks.md:279`），16.2 的 `_Requirements` 含 1.6 与 4.6（`tasks.md:334`），14.3 含 4.6（`tasks.md:302`），14.1 含 1.3 与 1.6（`tasks.md:288`），14.2 / 15.1 / 15.2 含 1.5（`tasks.md:296/312/318`）——报告给出的每条移交任务号与票面 `_Requirements` 完全吻合，无编造承接票。

- SUMMARY: 43 个需求 ID 逐条有真实落点或档位归类（16 处落点抽验无一编造、6 项缺口均已在源码中复现成因），只读核对未越界，缺口清单对 12.2 可执行；仅余 2 条 Suggestion 与 2 条 FYI，无阻塞项。

## REMEDIATION

（不适用：APPROVED。声明序号 1、2 属增值建议，可在 12.2 开工前顺手补齐，不影响本票成立。）
