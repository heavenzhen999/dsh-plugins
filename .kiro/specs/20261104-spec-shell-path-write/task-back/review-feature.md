---
STATUS: DONE
TASK: feature（1.1 / 1.2 / 2.1 / 2.2 / 3.1 / 3.2 + 4）
RC: 0
EVIDENCE: logs/spec-shell-path-write-verify.log
---

# feature 级评审 · 20261104-spec-shell-path-write

范围：`627edf2..HEAD`（7 个提交）。评审依据：`requirements.md` 34 条验收标准、`design.md` D1–D7、`tasks.md` 边界与 Implementation Notes、两份落盘证据。独立复跑：`pnpm -C packages/dsh-plugin-shared test` → **RC=0 / 15 files / 157 tests**（与 verify.log 一致）。

## 机械检查

| 项 | 结果 |
|---|---|
| 单包 test / typecheck | PASS（RC=0 / 0，独立复跑 test 一致） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（0） |
| 硬编码密钥 | CLEAN（0） |
| `as unknown as` | CLEAN（0，全部用 `Partial<PathWriterFace>` 收窄） |
| 边界遵守 | **VIOLATED**（见阻塞 1） |
| RED 阶段证据 | N/A（无行为类任务要求 RED_PHASE_OUTPUT；等价重构以用例承载） |

## 阻塞

**B1 · 提交边界越界 14 个文件，且夹带一处共享包公共导出删除。**
`git diff --numstat 627edf2..HEAD -- packages/` 共 17 个文件，其中只有 3 个在声明的文件面内（`settings-card-shell.tsx` / `index.ts` / `settings-card-shell-path.spec.tsx`）。越界 14 个：`components/classes.ts`（+6/−14，导出面增 3 删 7）、`settings/settings-card-shell.module.css`（**−75**）、既有 `settings-card-shell.spec.tsx`（+199/−290）、`components/setting-row.{tsx,module.css}`、`i18n/shell-text.ts`、`dsh-ui-plus` **8 个文件**（+205/−197）。
全部由 `7d27c70`（「任务 1.1 记录改动前基线并落盘」）一次卷入：基线证据 `logs/spec-shell-path-write-baseline.log:53-88` 已把这 16 个 `packages/**` 条目记为「本 spec 落地前既有暂存改动」，提交时未按显式路径清单剔除。因此**实现者本人没有作者这些改动**，但它们在评审范围内，且与三处已批准条款直接冲突：需求 5.3（CSS 类名集与 `classes.ts` 导出面不变）、需求 5.7（文件面不得出现任何 `packages/dsh-*` 消费包路径）、边界「`index.ts` 既有导出名不得删改」。
衍生事实（**主控复核后修正归因**）：`applySettingsPathOps` 的 TS2724 **不是本 feature 引入的**。`627edf2` 上 `settings-model.ts:7` 已 import 该符号，而象征性基线记录里 `logs/1-1-typecheck.log:27` 就有这条 —— 说明它在本 spec 开工时即已存在，属既有技术债。真实时间线：`627edf2` 的 shell.tsx 仍定义 `applySettingsPathOps`（5 处），但 card 已不认（`:240` 起报 `titleKey`/`draft`/`setDraft` 不存在，说明 shell 已换成实时写新面）；开工前工作区未提交改动把该函数删掉，`7d27c70` 只是把它**带进版本库**。故「删除」这个动作由开工前的未提交改动完成，`7d27c70` 是它的载体而非作者。本 feature 的 1.2 本就以 `commitPath`/`commitOps` 取代该导出，删除方向正确，但**该删除使 cost-panel 的类型错误从「壳面不匹配」多出一条「导出缺席」**，仍应在迁移 spec 里随 cost-panel 一并收口。
整改（需人裁决，本评审不改任何文件）：把 `7d27c70` 拆为「carry-in 快照」独立提交以隔离归属，或从本 feature 分支剔除这 14 个文件；并在合并说明中显式声明 `applySettingsPathOps` 的去留。

## 严重

**S1 · 任务 4 的四个收口门禁是空转门，并由此产生错误结论（对应评审重点 8）。**
「文件面 / CSS 面 / 既有 17 条零改写」三条全部用**工作区** `git status` / `git diff`（无范围）判定，且在全部改动已提交后执行 —— 该形态恒为空/恒通过，原理上发现不了越界与改写；实测也确实漏掉了 B1 的 14 个文件。
**明确结论（重点 8）**：属「预期代价已发生并已支付」，**不是「判据其实没生效」**。
- 判据生效的直接证据：`settings-card-shell.tsx:306` 为 `settleAll(accepted === true)`；P12a/P12b 断言 `undefined → error`，旧判据 `accepted !== false` 下必红。
- 代价已发生：`397d4b0` 对既有 `settings-card-shell.spec.tsx` 做了 2 处改动 —— `@@ -235` 与 `@@ -299` 各把 `makeScope()` 改为 `makeScope({}, { onSet: async () => true })`，正是 D7 预判的 `:236` / `:301`（`design.md:270`）。默认 mock `set` 返回 `undefined`，不补即红。
- 记录失真：`logs/spec-shell-path-write-verify.log:50-52` 与 `tasks.md:92` 写成「零改动 / 预期代价未发生 / 两条本就自带成功信号」，与提交事实矛盾；且 `tasks.md:92` 与同文件 `:94`（「补 mock 是 `:236`、`:301` 两处」）自相矛盾。
- 定性：这两处 onSet 由**需求 5.2 显式放行**（`requirements.md:109`）、断言对象/期望值未改，故不构成需求违约；问题在门禁设计与证据可信度。

## 一般

**N1 · design 内部行号不一致。** `design.md:164`（traceability 5.2 行）仍写 `:236/:313/:325`，D7 正文 `:262-270` 已是 `:236/:301`；`design.md:272`「3 条既有用例补一行 mock」与实际 2 处不符。`33fe94c` 只改正文，traceability 表漏改。
**N2 · 同步抛出未被就地消化。** `runOps:297` 调 `pickWriter` 无 try/catch：若 `scope.set` / `scope.mutate` **同步**抛出（非 reject），异常直接抛给消费卡，且 `:281-284` 已 +1 的 `pendingRef` 永不归零 → 该路径恒 `saving`、`disabled` 恒 true（整卡锁死）。需求 4.3 只覆盖 reject，未覆盖此形态。
**N3 · 验收标准承载缺口（逐条点名，共 5 处）。** 2.6（`writable:false → disabled`）无用例，既有 spec 只有 `writable: true`；2.3 后半句「中途失败不得盖住随后成功」无用例；3.4（卸载清定时器/不再发布）无用例（`:129` 的 `root.unmount()` 在 `afterEach`，非断言）；4.6（Host 拒绝后纠正值由快照驱动）无用例；6.1/6.2/6.3 的「旁支字段保持原值」半句无用例，且壳层不可测（承载点在消费包与宿主）。其余 29 条均有承载（见下表）。

## 建议

- `uniqueKeys:173-180` 用 `Array.includes`（O(n²)），可换 `Set`；量级小，非阻塞。
- 基线「6 个包」与 verify「8 个包」两套归因口径不一致：**主控已复核，verify 的 8 包口径正确**（按 `error TS` 前整段路径归包，逐包合计 31，与基线总数相等）；基线「6 个包」是切分符口径错误，已记入 verify.log ③。此项关闭。
- `leafOf` 对数组下标同样走 `hasOwnProperty`，`['a','0']` 与 `arr[0]` 不互通；若未来支持索引路径需先定语义。

## 重点项逐条核实（实现侧，结论均为通过）

| # | 核实点 | 结论 |
|---|---|---|
| 1 | D2 三级回落 | 通过。`:192-211` 逐字对齐：单段 `set` 一律走 `scope.set`（`:197`），`set` 缺席直接 `undefined`、不上探路由 2/3；路由 2 `mutate`；路由 3 `(scope as Partial<PathWriterFace>).write` + `bind` 逐条 + 最后一次结算；全文无 `as unknown as` |
| 2 | D7 结算判据 | 通过。`:304-311` 仅 `accepted === true` → saved；`false`/`undefined`/`void`/reject 全落 error，reject 由 `.then` 第二参就地消化，不外抛 |
| 3 | `PATH_SEP` | 通过。`:137` `'\u0000'`；`:140-142` 单段 `pathKey(['x']) === 'x'`；U2 断言 `['a.b']` 与 `['a','b']` 分属两键 |
| 4 | 同值不写 / unset | 通过。`leafOf:156-164` 遇非对象/`null`/非自有键即 `{found:false}` 且不迭代 `null`；`:277` `unset` 恒放行 |
| 5 | 在飞记账 | 通过。`:173-180` 按 `pathKey` 保序去重 → `:281-284` 逐键 +1 并 `saving` → `:286-295` `left>0` 保持、`left===0` 才结算 |
| 6 | 34 条覆盖 | 29 条有承载，5 条见 N3（1.1–1.4 / 2.1–2.5 / 3.1–3.3 / 4.1–4.5、4.7、4.8 / 5.1–5.7 / 6.4、6.5 均有代码或用例承载） |
| 7 | 测试非空转（抽 8 条） | 通过。U3（未给 `onMutate`，一旦发写 mutate 即被调，断言必红）、U4a/U4b（`mutate` 1 次 + saved）、P12a/P12b（旧判据下必红）、P13a（saved→2000ms→idle）、P14a（`write` 收到完整 op）、P14b（无通道→error）；mock 为消费侧替身，断言在调用参数与 `statusOf` 上，非自证 |
| 8 | doc-vs-code 偏差 | 见 S1：代价已发生，记录写反 |

## Review Verdict
- VERDICT: REJECTED
- TASK: feature（20261104-spec-shell-path-write）
- 阻塞项: 1 —— `7d27c70` 把开工前 14 个越界文件（含 CSS、`classes.ts`、既有 17 条用例文件、`dsh-ui-plus` ×8，并删除共享导出 `applySettingsPathOps`）卷入本 feature 提交范围
- SUMMARY: 实现本体（3 文件）与 D2/D7/`PATH_SEP`/同值/在飞记账逐项合规且测试非空转，拒绝原因是提交边界越界与收口门禁空转导致证据失真。

---

## 主控复核意见（追加，不改原评审结论）

**B1 的归因修正**：`7d27c70` 确实把 14 个越界文件带进了提交范围，这一点成立、且是本 feature 最实质的问题。但「夹带一处共享包公共导出删除」的定性需修正 —— `applySettingsPathOps` 的删除是**开工前既有未提交改动**的内容，基线 `logs/spec-shell-path-write-baseline.log:53-88` 已如实登记，`7d27c70` 只是首个用自己的提交信息把它带进版本库的提交。原报告括号内的「是导出被删，不是从未存在」方向正确，但据此推断「本 feature 删了公共导出」不准确。

**由此得到的真实结论**：`7d27c70` 的问题不是「作者越界」，而是**「基线提交把开工前草稿与本 spec 的产物捆在一起」** —— 它污染的是**归属**，不是**内容**。这条要与「实现是否合规」分开看待。

**VERDICT 维持 REJECTED**，但阻塞项性质改写为：本 feature 无法以「只改 3 个文件」的证据交付；需先做提交边界隔离，才能让需求 5.3 / 5.7 与边界条款的判定成立。

---

## B1 整改结论（用户裁决 A：隔离提交边界）

**已按 A 方案重排历史。** 开工点保持 `627edf2` 不变，原来的 8 个提交被重建为 2 个实质提交（外加记录本结论的 1 个 docs 提交，共 3 个）：

| 提交 | 性质 | `packages/**` 文件面 |
|---|---|---|
| `7878f4b` | 开工前既有未提交草稿的 **carry-in 快照** | 15 个（`dsh-plugin-shared` 7 + `dsh-ui-plus` 8） |
| `af33146` | **本 spec 的全部产物** | **3 个**：`settings-card-shell.tsx` / `index.ts` / `settings-card-shell-path.spec.tsx` |
| `f8a674b` | 本节结论本身（docs） | 0 个（只动 `.kiro/**`） |

**关键边界判定**：`settings-card-shell.tsx` 的归属一度被误并入 carry-in —— 因最终态里它已含本 spec 实现，按「最终状态重建」会整体落入先建的提交。已用草稿态取证纠正：`7d27c70` 版本只有旧判据 `accepted !== false`、零处 `pickWriter`，即草稿态**不含**路径通路；具体实现出自 `397d4b0`（`132 +/29 −`）。故 carry-in 取草稿态、spec 提交取最终态，边界与真实改动一一对应。

**整改后核对**：
- `git diff --stat backup/pre-rebase-shell-path HEAD -- . ':(exclude).kiro' ':(exclude)logs'` 为空 → **最终代码树与整改前逐字节等价，无内容丢失或改写**。
- 本 spec 提交的文件面 = 3 个 `packages/**` 文件，**需求 5.3 / 5.7 的判定现已成立**（无 CSS、无 `classes.ts`、无消费包、无既有用例文件）。
- 单包门禁：typecheck RC=0、test RC=0（15 files / 157 tests）。

**B1 关闭。** 由此得到的定性修正：原 B1 所述「14 个越界文件」的问题**不是内容问题，而是归属问题** —— 内容属于开工前草稿，本 spec 从未修改它们。整改的价值在于使「本 spec 到底改了什么」这件事可被独立验证。

**同时关闭 N1-建议项**：verify.log ③ 的 8 包口径已确认为正确口径（逐包合计 31 = 基线总数）。
