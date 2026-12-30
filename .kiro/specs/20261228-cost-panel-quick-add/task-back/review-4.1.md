---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 评审基础

- 未重跑 `pnpm check:all`（按 `kiro-heaven-custom`「同一验证命令只跑一次全量、三环节读同一份证据」），全部结论读 `task-back/validate-full.log` 与 `task-back/validate-full.md`。
- 独立核对（不采信实现者结论、逐项自验）：证据与文件树对应关系、四份文档改动是否与实现一致、27 条需求矩阵抽核 8 条、UI 三处对齐、表述漂移是否成立、边界与未提交状态。
- 抽核方式：`git diff` + `git status --porcelain` + 直读 `src/**` 与 `tests/**` 被引用的行区间，不依赖回执自述。抽核覆盖 1.1（`settings.spec.tsx:2553` Q1 全文）、2.2–2.6（`quick-add.spec.ts` 六项身份映射、官方地址改写、端点表无 Open Design 行、规范化拒绝项、多命中）、2.1/2.4（`state-provider-candidates.spec.ts:241/271/278`）、3.1–3.6（`quick-add-dialog.spec.tsx:95/119/131/144/190`）、4.1–4.5（`settings-card.tsx:521-572` 全文 + Q4 全文）、5.4（Q4 数据面）、4.6（`add-instance-chain.spec.tsx:267/303` N1/N2）。

## 机械检查

| 检查 | 结果 | 依据 |
| --- | --- | --- |
| 1 回归安全 | PASS | 证据 RC=0 / `# exit: 0`（`validate-full.log` 首行、末行），15/15 `ok`（第 907–921 行），290 文件 / 5797 例；本包 90 文件 / 2142 例（第 298–299 行）——与回执数字逐项一致 |
| 2 占位标记 | CLEAN | 6 个改动 / 新增文件（README ×2、limits、contracts、todo、两份回执）`TBD|FIXME|HACK|XXX|TODO` 0 匹配 |
| 3 硬编码密钥 | CLEAN | 四份文档密钥模式 0 匹配 |
| 4 边界遵守 | WITHIN | `git status --porcelain`：`M` 仅 4 份文档，`??` 仅 todo + `task-back/validate-full.md` + `task-back/impl-4.1.md`；源码 / 测试 / `tasks.md` / `design.md` / `ui-design.md` 零改动；无提交（HEAD 仍 280ce93） |
| 5 RED 阶段证据 | N/A | 本票为特性级校验与文档收口，无行为改动；机械证据为全量门禁 RC=0，与「行为类任务需 RED」不同类 |
| 6 运行时敏感静态检查 | PASS | 证据内 `lint` / `typecheck` / `check:code` / `check:repo` / `check:docs` 全 `ok`，`check:docs` 覆盖 R-DOCS-BILINGUAL（中英 README 镜像） |
| 10.5 边界审计 | CLEAN | 无跨边界协作被塞进本票；文档改动正是 4.1 任务正文要求的「按 design.md 文件结构清单收口」，todo 登记也是 4.1 正文要求的动作 |

### 证据与最终文件树对应（关键判据）

- `HEAD=280ce93`（证据首行）与当前 `git rev-parse HEAD` 一致；证据之后无任何提交（`git log -1` 仍 280ce93，提交时间 01:17:29）。
- 文档收口时间在证据之前：README ×2 / limits = 01:24:59，todo = 01:25:22，contracts = 01:25:40，均早于证据完成时间 01:28:21（`完成于 2026-12-28T17:28:21Z`）。**todo 属 docs，已在 `check:all` 之前写好**，满足「文档收口完成前不产生全量证据」。
- 证据之后只新增两份只读核对回执（`validate-full.md` 01:29:49、`impl-4.1.md` 01:30:05），`.log` 按约定不跟踪（`*.log` 未出现在 `git status`）。
- 结论：证据对应当前最终文件树，无「证据后改文件」的时间窗。

### 文档收口核对（实现 / 测试 / 文档三处）

- **中英镜像**：`README.md:69` 与 `README.en.md:84` 为同一句的逐句镜像——入口并存、先重读后开窗、匹配三档（官方身份 / 自定义仅精确命中 / 中转·空·歧义不列）、默认全选可取消、按列表顺序逐条创建、全部成功关窗刷新、部分失败留窗点名可重试、空选与提交中不可提交、取消不改配置。语义与 `settings-card.tsx:504-518`（开窗前 `reload()`、`quickAddOpeningRef` 闸）、`:521-572`（顺序创建、`added`/`failed` 聚合、`added>0` 才 `reload`、`failed.length===0` 才关窗）、`quick-add-dialog.tsx:57-60`（默认全选、`canSubmit`）逐条对得上。
- **`/state` 语义**：`docs/projects/internal-contracts/cost-panel.md` 的「可选键 / host 恒下发（空差集 `[]`，键恒在）/ 只含 `providerId`+`label`+`kind` / 顺序 = 候选表顺序 / 旧 host 归 `[]`」五项，分别对应 `protocol.ts` 的 `StateResponse.quickAddSuggestions?`、`state.ts:222-229` 恒写入、`quick-add.ts:120` 只 push 三键、`:112` 按 `candidates` 迭代、`api.ts:271-273` 归一与逐行谓词。无新旧并存表述。
- **limits 据实登记**：`docs/limits/cost-panel.md:179` 新增的限制条目准确复述匹配面（`OFFICIAL_CHANNEL_KINDS` 六项、`OFFICIAL_ENDPOINT_RULES` 五条、`normalizeEndpointBase` 的 https/无凭据/无查询串·片断约束），后果与不修理由与代码一致，且与相邻既有条目（端点由方案决定）口径衔接。
- **就地改写**：四处均为在既有条目内插入 / 改写（`git diff` 4 文件、+11/−1 行），无「原文保留 + 新增一段说明」的新旧并存。
- **未改的两处文档**：`docs/项目结构.md` 与 `.repo-lint.yaml` 实测均无 cost-panel 条目（`grep -c 'cost-panel'` = 0），本特性也未新增目录层级——「无需改动」成立。

### UI 三处对齐与漂移记录

- `ui-design.md:17-18` 屏清单 → `tasks.md` 的 `_UI:` 4 处（2.4 = SC-2；3.1 / 3.2 / 4.1 = SC-1, SC-2）→ 实现 `settings-card.tsx:700-725` + `quick-add-dialog.tsx` + `settings-card.tsx:743-757`，三处无缺口。
- 覆盖矩阵 27 条需求被「屏 × 状态」全覆盖（9 + 14 + 加载中 4.3 + 空 1.4/3.4 + 错误 4.4/4.5，去重后恰 27 条），无「矩阵有、屏清单没有」的屏 ID。
- 四项漂移**均成立**，逐条复核：`design.md:145` 确写 `StateView` 增加必填（实测 `domain.ts:131-140` 仍 `extends StateResponse`，必填在 `store.ts:45`；且与同文件 `design.md:467`「客户端归一后必填数组」自相矛盾）；`design.md:409` 确写「建议放在手动按钮之前」（实测浅 L384 / 深 L639 与实现均手动在前）；`ui-design.md:52` 确为宽 480 样张；稿面行号实测 `.spec-btn-row` = L384 / L639，五个样张从 L1090 起、标题节点 L1092–1342——与两份回执的实测值逐字相同。四者都只在文档表述面，改它属 `kiro-spec-*` 的活，4.1 只登记是正确处置。

## FINDINGS

1. **Suggestion（表述覆盖）**：`packages/dsh-cost-panel/README.md:69` / `README.en.md:84` 描述了入口、匹配、选择、创建与失败链路，但漏掉三处用户可观察行为：①需求 2.1 的排除条件「已经建过实例的通道不再出现」（只写了「能确定匹配」）；②需求 3.1 的「每行显示通道名 + 自动匹配到的读数方案名」；③需求 3.4 的空态（「暂无可快速添加的通道 / 请通过手动添加配置实例」，且不出现提交按钮）。技术上由 contracts 文档的候选判据与 `quick-add-dialog.tsx:145-149` 兜住，故不构成三处矛盾，只是用户面文档对这三条需求无落点。
2. **Suggestion（引用精度）**：漂移项 3 的位置写作 `ui-design.md:16`（见 `validate-full.md` §7、`docs/todo/20261229-cost-panel-quick-add收口遗留项.md` 2.5），实测 `:16` 是表头分隔行，被指的两条内容在 `:17`（SC-1）与 `:18`（SC-2）。漂移事实本身与实测值完全正确，只是行号错位两行。
3. **Suggestion（引用精度）**：`validate-full.md` §8 与 todo 2.6 称中文文案由 `quick-add-locales.spec.ts` 的「Q1–Q4」承担；该文件实测 6 例且不带 Q 编号（键集合 `:46`、zh 逐字 `:52`、占位符契约 `:60`、部分失败填充 `:69`、全部失败填充 `:78`、创建中填充 `:87`）。读者按 Q 编号找不到对应断言，建议改引行号。
4. **Suggestion（标签引用）**：「新增实例」在 `README.md:69` 与 `README.en.md:84` 以引号形式出现，实际 UI 标签是「新增 Config Provider」/`Add Config Provider`（`i18n/index.ts:273/422`，也是 SC-1 核对要点 1 要求保持的文案）。同文档 `:66` 既有句也沿用「新增实例」，属既有措辞惯例而非本票新错，但本票既在收口该段，顺手统一更稳。
5. **Suggestion（结论记法，判断项）**：结论 `MANUAL_VERIFY_REQUIRED` 本身**正确，不过松也不过严**——无失败项故非 `NO-GO`；`tasks.md:84` 把「运行时冒烟」列为 4.2 的独立要件、3.2 的六条运行时路径缺 1 条，故 `GO` 不成立。但「唯一未满足项 = 需求 4.4」的记法偏严：`requirements.md:56` 的 4.4 是行为判据，实现（`settings-card.tsx:538-544`、`:569`）与组件测试（`settings.spec.tsx:2666` Q4 已断言「首轮三条各试一次、重试只提交失败项」、`:2754` Q6）都已证明，回执自己在 `validate-full.md:73` 也写「不是功能缺失」。把「运行时证据缺件」记成「需求未满足」，会让 4.2 的 `UNMET` 行继承一个需求缺口结论，日后只补运行时证据时看起来像「修好了一条需求」。建议改为「4.4 无未满足项；特性级缺件 = 4.4 的运行时冒烟证据（3.2 阻断）」，结论仍 `MANUAL_VERIFY_REQUIRED`。反过来，若按 4.1 正文「点名全部未满足需求 ID」的字面要求，把 4.4 写进表也说得通——故只作建议，不构成拒绝理由。
6. **FYI（证据继承）**：矩阵中 5.3（`three-face-consistency.spec.tsx`、`sidebar-strip-panel.spec.tsx`）与 5.4 的测试位是既有断言继承，不是本特性新增用例；因快速添加复用了同一条 `POST /instances` 与同一份 `/state` 搬运，结论「满足」成立，但矩阵未区分「本特性新证据」与「继承证据」，后续若要证明 5.3，需要靠 3.2 的运行时「新实例出现在侧栏」这条。

### 判断检查补充

- **真实性（7）**：四份文档是真实生产文档，非占位；矩阵引用行号抽核 20 余处，除上述两处精度问题外全部命中（`Q1–Q7` 2553/2589/2619/2666/2722/2754/2799、`J*` 95/119/131/144/155/173/190/213/230、`N1/N2` 267/303、`state` S4/Q1–Q7 219/241/260/271/278/293/312、i18n 151-166 / 307-318）。
- **验收标准覆盖（8）**：4.1 的四个可观察完成项逐条成立——`validate-full.md` 存在且结论属三选一、点名未满足项；一次全量证据且落盘；矩阵 + 三处对齐 + 差异登记；证据之后只读。
- **requirements / design 一致性（9、10）**：27 条需求的实现位与测试位抽核未见「有测试无实现」或「宣称满足但断言不证明行为」的情况；设计 File Structure Plan 逐项落点（唯一例外已登记），`instance-collection.ts` / `add-provider-dialog.tsx` 确未动（`git diff` 该任务无此二者）。
- **测试质量（11）**：抽读的 Q1 / Q4 / J1 / J2 / N1 / quick-add 身份映射均为行为断言（DOM 父节点关系、payload 逐字、`created` 序列、勾选态、告警文案填充），非搭架子；破坏实现会失败。
- **错误处理（12）**：本票不改代码；被描述的失败路径（部分失败留窗、全部失败不重读、重读失败时本地兜底集合）与 `settings-card.tsx:538-569` 一致，无「文档说有、实现没有」。

## REMEDIATION

无必需整改（`APPROVED`）。建议项按优先级在 4.2 / 4.3 收口时顺手处理：

1. FINDING 5（记法）：把 `validate-full.md` §3 与两份回执的「未满足需求 4.4」改成「4.4 测试已覆盖、运行时冒烟缺件」，`UNMET` 行同步；结论不变。
2. FINDING 1（README 补三处）：`README.md:69` / `README.en.md:84` 就地补「已建过实例的通道不再出现」「每行显示通道名与读数方案名」「无候选时给空态引导且不出现提交按钮」，中英逐句镜像（R-DOCS-BILINGUAL 要求两侧同步改）。
3. FINDING 2 / 3（引用精度）：`validate-full.md` §7 与 todo 2.5 的 `ui-design.md:16` 改 `:17`/`:18`；§8 与 todo 2.6 的「Q1–Q4」改该文件行号（46/52/60/69）。
4. FINDING 4（标签）：两处 README 的「新增实例」改为「新增 Config Provider」/`Add Config Provider`。
5. FINDING 6（可选）：矩阵给 5.3 / 5.4 的既有用例标注「继承证据」，避免后续误读为本特性新增断言。

## Review Verdict

```md
- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（读同一份证据 task-back/validate-full.log，未重跑；RC=0、# exit: 0、15/15 ok 第 907–921 行、290 文件 / 5797 例、本包 90 / 2142 例第 298–299 行）
  - TBD/TODO grep: CLEAN（0 matches，6 个改动 / 新增文件）
  - Secrets grep: CLEAN（0 matches）
  - Static checks: PASS（证据内 lint / typecheck / check:code / check:repo / check:docs 全 ok）
  - Boundary: WITHIN（仅 4 份文档 + docs/todo + 2 份 task-back 回执；未改源码 / 测试 / tasks.md / design.md / ui-design.md；未提交）
  - Boundary audit: CLEAN（文档收口与 todo 登记均属 4.1 正文授权动作，无隐藏耦合）
  - RED phase: N/A（校验与文档收口票，无行为改动）
- FINDINGS:
  1. README ×2 对需求 2.1 的排除条件、3.1 的行内展示、3.4 的空态三处用户可观察行为无表述（Suggestion）
  2. 漂移项 3 引 `ui-design.md:16`，实为 `:17`/`:18`（Suggestion）
  3. `quick-add-locales.spec.ts` 无 Q1–Q4 编号，回执按编号引用（Suggestion）
  4. README ×2 引号内的「新增实例」与实际标签「新增 Config Provider」不符（Suggestion，既有措辞惯例）
  5. 「唯一未满足项 = 需求 4.4」记法偏严，宜改记「测试已覆盖、运行时冒烟缺件」；结论 MANUAL_VERIFY_REQUIRED 本身正确（Suggestion，判断项）
  6. 5.3 / 5.4 的测试位为既有用例继承，矩阵未标注（FYI）
- REMEDIATION: 无必需整改。建议项见正文 REMEDIATION 1–5，可在 4.2 / 4.3 收口时一并处理。
- SUMMARY: 证据与最终文件树严格对应（文档与 todo 均早于 check:all）、27 条需求矩阵与 UI 三处对齐抽核无误、边界与未提交状态干净，MANUAL_VERIFY_REQUIRED 的结论成立；仅余文档表述覆盖与引用精度上的建议级问题。
```
