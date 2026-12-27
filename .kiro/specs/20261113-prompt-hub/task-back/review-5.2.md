---
STATUS: DONE
TASK: 5.2
VERDICT: APPROVED
EVIDENCE: task-back/impl-5.2.md、impl-5.2.log、impl-5.2-mutant.log、impl-5.2-red.log
---

# 评审 · 5.2 (P) i18n 字典与键类型（第 2 轮，整改后复评）

## Review Verdict

- VERDICT: APPROVED
- TASK: 5.2
- MECHANICAL_RESULTS:
  - Tests: PASS（读落盘 `impl-5.2.log`：`Test Files 11 passed`、`Tests 452 passed (452)`，本票 `locales.spec.ts (276 tests)`，`RC=0`；未重跑全量）
  - TBD/TODO grep: CLEAN · Secrets grep: CLEAN · 裸 `§` 零命中
  - Static checks: PASS（日志内 `oxfmt` / `tsc -b` / `oxlint` 三行 `RC=0`；上轮定向复跑同形）
  - Boundary: 仍越界 2 文件（`client/index.ts`、`client/contracts/css-modules.d.ts`，零命中判据所需，FYI 维持）
  - Boundary audit: CLEAN（`i18n/index.ts` 仅新增 `import type { PromptHubErrorCode }`，type-only、无运行期边）
  - RED phase: VERIFIED（上轮断言级 `8 failed | 265 passed`）+ 本轮双变异 `MUTANT1_RC=1` / `MUTANT2_TSC_RC=1`
- FINDINGS:
  1. 上轮 `Important` ①② 均已核销；`Suggestion` ③④ 也已落地并独立验证。
  2. `Suggestion`（非阻塞，遗留）——「零中文」判据把注释算入，使 `src/client` 用英文注释而同包 13 个 `src/{behaviors,routes,shared}/*` 仍中文；属判据措辞问题，不归本票。
  3. `FYI`（遗留）——design 无文案表，措辞真源实为 requirements 引号原文 + `design.md:232/375/510/561` 原位句；建议收口时补 design 文案小节或改本类票的措辞条款。
- REMEDIATION: 无（放行）。
- SUMMARY: 三处焦点全部实测成立——启动按钮键落在 7.1 可读位置、需求 4.6 兜底无残留冲突、错误码咬合在 `tsc` 而非测试处报红，且映射表未被用作渲染入口。

## 0. 复评摘要

改动面（`git status --porcelain`）：与上轮相同——`M src/client/index.ts`、`M src/client/contracts/css-modules.d.ts`、新增 `src/client/i18n/`、`tests/client/`；三份 spec 文档**未改**（`git status --porcelain` 三文件零输出）。**仍未提交**（控制器批次收口事项，不计实现缺陷）。

证据新鲜度：源改动 `04:13:50`（spec）/ `04:14:04`（i18n），变异日志 `04:14:06`，门禁日志 `04:14:14` → 门禁晚于末次源改动。

键面自核（脚本解析 `KEY` 块）：65 键，`panel.`14 / `form.`13 / `clip.`4 / `polish.`9 / `settings.`8 / `error.`13 / `empty.`4，与回执逐项一致；`[KEY.` 值行 130 条（zh/en 各 65）。

## 1. 焦点一：启动按钮键的位置与命名

- **落点**：`src/client/i18n/index.ts:31` `panelLauncherLabel: 'panel.launcherLabel'`，是 `KEY` 的**第一个**面板键；`zh:160`=`提示词`、`en:242`=`Prompts`。
- **注释指明消费方**（`:30`）：「「提示词」启动按钮的槽位可读名称（消费方：`panels/prompt-hub-launcher.tsx` 的 `name`）」，与 `tasks.md:226`（7.1「断言注册元数据 name/id/order」）的断言面对齐。
- **7.1 读得到**：7.1 的 `_Boundary: client/panels/prompt-hub-launcher_` 允许它 `import { KEY }`（只读）+ 经重启的 `t()`（`design.md:483` 的 props 契约）取 `KEY.panelLauncherLabel`；i18n 键面唯一，无第二处定义。
- **「不复用 `panel.title`」不打架**：`panelTitle`=`提示词库` 服务 `role="dialog"` 的 aria-label（`design.md:471`、`tasks.md:176` 断言 aria-label），`panelLauncherLabel`=`提示词` 服务按钮名（需求 1.1 逐字「提示词」按钮）。两者语义面不同、分属两个断言，复用一个反而会让 6.2 的 aria-label 与 7.1 的 `name` 抢同一串；分区纪律（本文件「不跨段借用」）不被破坏。润色侧对称面已有 `polish.run`=`润色` 可作按钮名，缺口已补齐为对称。

## 2. 焦点二：需求 4.6 的兜底语义是否留下冲突键

- `formTitleFallback` 在 `KEY` / `zh` / `en` 三处**全部消失**：`rg 'formTitleFallback'` 在 `src/`、`tests/` 零命中。
- 全量扫「把无标题当列表兜底」的表述：`rg '无标题|untitled|标题兜底'` 在包内 `src/`、`tests/` 零命中（仅 `design.md:283` 追溯表的「标题兜底」小节名，属 spec 元信息）。
- 4.6 的实现面另有其主：`src/shared/prompt-entry.ts` 的 `normalizeEntry` 产出 `displayTitle`（需求 4.6），`tests/shared/prompt-entry.spec.ts:160-172`「派生 · 显示标题兜底（需求 4.6）」两条用例钉住「正文首行前 40 字符、不回写 title」。字典侧不再有自己的兜底文案 → **无冲突键、无双真源**。
- 键面变化与回执一致：`form.` 由 14 降为 13、`panel.` 由 13 升为 14，总数仍 65。

## 3. 焦点三：错误码咬合真伪（红在哪一步、映射表是否被误用）

**咬合是 `tsc` 级**。我在 `/tmp` 复制整份 `src/` 后做了两组破坏性编译（仓内 `tsc --noEmit --strict --moduleResolution bundler --allowImportingTsExtensions`，用完即删，工作区零污染）：

| 破坏 | 期望 | 实测 |
|---|---|---|
| 基线 | 绿 | `BASE_RC=0` |
| **协议加码不补键**：`PromptHubErrorCode` 增 `'quota-exceeded'` | 编译期红 | `i18n/index.ts(155,3)` `TS1360 … Property '"quota-exceeded"' is missing in type … but required in type 'Readonly<Record<PromptHubErrorCode, PromptHubKey>>'`，`RC=2`（同时 `protocol.ts(102,14)` 的 `PROMPT_HUB_STATUS_BY_CODE` 也报同型错——协议侧自己的满键表） |
| 映射漏一支：删 `timeout: KEY.errorTimeout` | 编译期红 | `i18n/index.ts(154,3)` `TS1360 … Property 'timeout' is missing`，`RC=2` |

即：协议加一码而不补映射，**先红在 `tsc`**（`satisfies` 的 `Record<PromptHubErrorCode, …>` 缺键）；映射指向不存在的键则红在取值侧（映射值类型是 `PromptHubKey`，只有 `KEY` 里真实存在的键才可作右值）。运行期那 3 条用例（`locales.spec.ts:106-122`）是**兜底而非唯一防线**，但它们多锁了一道：码表键集与 `PROMPT_HUB_STATUS_BY_CODE` 比对、映射落到 zh/en 都存在、13 支不重复（防两码共用一条文案）。

**映射表未被误用为渲染入口**：`rg 'ERROR_KEY_BY_CODE'` 在 `src/` 只有定义处（`i18n/index.ts:141`）一处，无任何组件/入口引用；值是字符串键（`"error.timeout"` 这类），不是 `t()` 结果、不带 React 依赖，也不进 `src/client/index.ts` 的注册体（那里只 `NS, en, zh`）。将来面板照 `t(ERROR_KEY_BY_CODE[code] as PromptHubKey)` 用即设计口径，模块本身不含渲染行为。

## 4. 其余核销项

| 上轮发现 | 级别 | 本轮状态 | 证据 |
|---|---|---|---|
| ① 缺「提示词」启动按钮键 | Important | **已核销** | `i18n/index.ts:31/160/242`，注释指明消费方；`rg panelLauncherLabel` 三处（KEY + zh + en） |
| ② `formTitleFallback` 语义与需求 4.6 冲突 | Important | **已核销** | 三处删除，零残留；4.6 由 `normalizeEntry.displayTitle` + `prompt-entry.spec.ts:160-172` 承载 |
| ③ `error.*` 与错误码无咬合 | Suggestion | **已落地** | `ERROR_KEY_BY_CODE satisfies Readonly<Record<PromptHubErrorCode, PromptHubKey>>` + 3 条运行期用例；上表实证 `tsc` 级报红 |
| ④ RED「非空」组缺键抛 `TypeError` | Suggestion | **已落地** | `locales.spec.ts:98-99`（另在 `:75` `:80` `:89` 同法）先 `expect(zh/en).toHaveProperty(key)` 再取值 → 缺键报 `AssertionError` 并带「zh 缺 X」信息 |
| ⑤ 边界越界 2 文件 | FYI | 维持 | 零命中判据所需，行为零改动 |
| ⑥ 零中文判据把注释算入 → 仓内注释语言裂缝 | FYI | 维持 | `rg -l "[一-龥]" src --glob '!**/i18n/**'` 仍 13 文件（`behaviors|routes|shared|index|version`），`src/client` 全英文 |
| ⑦ design 无文案表 | FYI | 维持 | `design.md:436-518` 无逐字文案；本票取 requirements 引号原文 + 三处 design 原位句 |
| ⑧ design `:484` 简写 vs 需求 6.2 全称 | FYI | 维持 | 字典取需求全称（`替换草稿 / 复制结果 / 放弃`），正确 |

## 5. 变异与门禁（读落盘，不重跑全量）

- 变异 1：删 `en[KEY.panelLauncherLabel]` → `MUTANT1_RC=1` → `RESTORED_1_OK`。
- 变异 2：删映射 `timeout` 支 → `MUTANT2_TSC_RC=1`（`tsc` 报红，与我在 §3 的独立实验同型）→ `RESTORED_2_OK` / `RESTORED_TSC_RC=0` / `RESTORED_VITEST_RC=0`。
- 还原彻底性：现文件 65 键齐、两侧各 65 值、映射 13 支齐；还原后 `tsc` 与 `vitest` 双 `RC=0`，且门禁日志（`04:14:14`）晚于末次源改动。
- 门禁：`pnpm -C packages/dsh-prompt-hub test` → `452 passed`、`RC=0`；`oxfmt` / `tsc -b` / `oxlint` 三行 `RC=0`；零中文 `rg` `RC=1`（无匹配的正常退出码）。

**一句话**：两处 Important 已核销、两处 Suggestion 已落地，编译期咬合实测红在 `tsc`、映射表只作数据不作渲染入口，4.6 兜底不再有字典侧竞争真源 → **APPROVED**。
