---
STATUS: APPROVED
TASK: 9.1
VERDICT: APPROVED
EVIDENCE: task-back/validate-full.md, task-back/validate-full.log, task-back/validate-smoke.log
---

## 变更摘要

- 上轮 4 条整改全部落实且经独立复核：6.2 行据实重写并交 9.2 裁决读法；7.2 改「文档类：人工核对」并逐份给结论；`:15`/结论句的全称断言改为 23 机器 + 1 人工 + 1 机器+条文；`bridge-client.ts:72` 登记为第 6 个版本字面量、`design:129-131` 引述已更正（并进一步指出 `design:140`「零源码改动」已不字面成立）。
- 重跑新鲜度成立：`docs/limits/plugin-shared.md` 16:40:15 → `validate-full.log` 16:41:12 → `validate-smoke.log` 16:41:14 → `validate-full.md` 16:41:32，先改文档、再跑门禁、最后落证据。
- 新一轮全量实测：日志 1148 行、`ok` 恰 9 项、末行「check:all 通过（9 项）」；九包 `Test Files` 求和 278、`Tests` 求和 5747，与自报逐位一致。smoke 9 行、零未激活、HTTP 303。
- `docs/limits/plugin-shared.md` 三处（`:5`/`:17`/`:30`）「两份→三份」改得对：补的正是 `settings/action-row.module.css`，与 `packages/dsh-plugin-shared/README.md:112`/`:152` 及 `shell-css-consistency.spec.ts` 的三份断言、`find src -name '*.css'` 三个实件完全对齐；该文件 diff 实测 4/4 行（版本 blockquote 1/1 + 三处 3/3），与自报吻合。
- GO 不再夸大：6.2 属「实现有据、条文读法待 9.2」，7.2 的「已满足」有人工核对的实质证据（逐份改动行数我用 `git diff --numstat` 全部复核相符，旧形态关键词检索我复跑为零命中，且本轮该人工面自己抓出了一处真失同步）。判 APPROVED。
- 余 2 条 Suggestion（`docs/todo/20261206-补漏清单.md:244` 的历史「当前两份」字样与 B-07 判据方向已反、6.2 行 `:252` 差一行）+ 3 条 FYI，均不改结论。

## 证据明细

### 1. 上轮 4 条整改的逐条核实

| 上轮要求 | 现状 | 核实方式 |
| --- | --- | --- |
| 6.2 行据实重写并显式交出读法裁决 | 已改：cost-panel 成立（`cost-panel-settings-card.tsx:357-358` `<h3 data-group-title>` + `.groupTitle:19-26`）；figma/open-design 判「条件不适用」，依据是 UI 契约分屏映射；`design.md:63` 字面读法交 9.2 | 亲读 `ui-design.md`：SC-22（`:47`）映射 `cfg-section`+`cfg-field is-switch is-stack`+`cfg-hint`+`cfg-action-row`+`pill`/`dot`/`caption`，无 `cfg-group-title`；SC-23（`:64`）同样无；SC-25（`:91`）才有 `cfg-group-title`。三处引用准确。代码侧：figma 卡 `grep '<h[1-6]\|role="heading"'` 零命中，open-design 仅 `:283` 一个卡级 `h3` |
| 7.2 改「文档类：人工核对」并逐份结论 | 已改：`validate-full.md:77` 与 `:80-95` 逐份列 10 项，给改动行数与「一致 / 首轮不一致」结论 | 用 `git diff --numstat <base>` 逐份对：`README.md` 12、`limits/figma-mcp` 9+9、`limits/open-design-mcp` 4+4、`plugin-shared/README` 134、`figma-mcp/README` 63、`open-design-mcp/README` 11、todo `2026-11-26` 6、`2026-12-06` 4 —— 与所述逐位相符；旧形态关键词（`清除配置`/`空 Config`/`空 schema`/`二级组件页`/`组件详情页`/`测试连接`/`立即刷新`）在 `README` + `docs/limits` + 各包 `README` 面复跑为零命中 |
| `:15`/结论句改准确计数 | 已改：`:18` 拆为 23 机器 + 1 人工（7.2）+ 1「机器+条文口径」（6.2），并补注「1.2/1.3 是 DOM/CSS 结构断言，不含像素回归」；6.1 行亦自曝「手工检索、无持久化用例」 | 计数与矩阵逐行清点一致（7.3 门禁、7.1 版本断言、6.1 检索均属机器面；7.2 唯一人工面） |
| 登记第 6 个版本字面量 + 更正 `design:129-131` 引述 | 已改：`:164`/`:179` 写明 `CLIENT_INFO.version` 无测试守护（`version.spec.ts` 不覆盖、`DEP-2` 只对账五处），作为「登记项」；`:165` 更正引述，并主动指出 `design:140`「零源码改动」已不字面成立 | 亲验 `grep CLIENT_INFO tests` 零命中；`design:164` 确为条件式措辞；`ui-plus` 两行注释确实是 `badge/`、`behaviors/` 而非 `src/client/components/settings/` |

### 2. 重跑到证据的新鲜度

```
16:40:15 docs/limits/plugin-shared.md  （最后一次文档改动）
16:41:12 validate-full.log             （重跑 check:all）
16:41:14 validate-smoke.log            （重跑 smoke）
16:41:32 validate-full.md              （证据落盘）
```
符合 kiro-heaven-custom「证据产生于当前代码状态的最后一次改动之后」。`git status --porcelain`：除 `task-back/` 两份未跟踪证据外，仅 `docs/limits/plugin-shared.md` 一处修改——与证据自称「本票唯一的越界改动，除此未动任何文件」一致。

### 3. 新一轮全量的机械读数

| 项 | 读数 | 结论 |
| --- | --- | --- |
| 日志行数 | `wc -l` = 1148（自报 1148） | 一致 |
| 九项 | `grep -c '^ok '` = 9；尾段 `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build` + 「check:all 通过（9 项）」 | 一致 |
| 测试体量 | `Test Files` 求和 278、`Tests … passed` 求和 5747 | 与自报 278/5747 一致 |
| 冒烟 | 9 行、`8 个条目均在 roster 中`、`零未激活条目`、`HTTP 可达：根路径 303`、末行「失败清单=无」 | 一致 |
| 首末行 | `:1` = `RC=0 ｜ 失败清单：无 …｜ 结论：GO（6.2 的条文读法由 9.2 裁决）`；`:192` = 两条退出码 | 齐备 |

### 4. `docs/limits/plugin-shared.md` 三处改动的口径核对

- 三份清单（`:5`、`:17`、`:30`）现均为 `components/setting-row.module.css`、`settings/settings-field-row.module.css`、`settings/action-row.module.css`，与 `packages/dsh-plugin-shared/README.md:112`、`:152` 的清单同项同序。
- 实件核对：`find packages/dsh-plugin-shared/src -name '*.css'` 恰三份；`shell-css-consistency.spec.ts:96-104` 断言 `['client/components/setting-row.module.css', 'client/settings/action-row.module.css', 'client/settings/settings-field-row.module.css']`（排序后），集合相同。
- 无新口径错：该文件内已无「两份」残留；`:17` 的「一组件一份，当前三份」与守卫测试读取对象一致；未顺手改动无关段落（diff 仅 3 行 + 版本 blockquote 历史行）。

### 5. 6.2 的诚实性判定（重点 ③）

写法**诚实且可执行**，没有替 9.2 下结论，理由：
1. 它给出了可直接复核的事实（卡内无标题元素、open-design 只有卡级 h3），而不是「测试过了」；
2. 它把「AC 条件是否成立」的依据落到已批准的 UI 契约分屏映射（我已逐屏核对：只有 SC-25 有 `cfg-group-title`），这是 requirements 层面的证据，而不是 design 层面的想当然；
3. 它与 design 的冲突被单独点名（`design.md:63`「一律改由标题承载」），并在三处（`:1`、`:18`、`:182-183`、`:190`）一致声明读完法归 9.2，本票只交裁决输入。
唯一的表述风险：矩阵格里已写「条件不适用」这一判断，末尾却说「读法交 9.2」——读者可能把「条件不适用」当成终局。建议（非阻断）在该格把「条件不适用」改为「按 UI 契约判为条件不适用（若按 design:63 字面读法则 6.2 不成立）」，与末尾裁决句对齐。

### 6. 7.2「已满足」的证据强度（重点 ④）

判定：**够支撑「已满足」**，且是本次唯一可称「强」的人工证据面：
- 覆盖面：`docs/limits` 9 份 + 根 README + 6 份包 README + 2 份 todo，逐份给「改动行数 + 结论」，改动行数我用 `--numstat` 全部复核相符（这排除了「照抄旧结论」的可能）；
- 交叉检索：旧形态关键词在限定检索面复跑零命中（我复跑一致），并区分了 `plugins.row.config` 在 shared README 的合法残留；
- **自证非虚**：本轮该人工面自己抓出了 `docs/limits/plugin-shared.md` 三处真失同步——这是「人工核对确实做了」的最强信号，也说明门禁确实不覆盖这一面（`R-2-CM-SHARE-4` 只对账 import、`check:standards` 只判规范文档 S1–S6）。
- 边界：它不可机器复现，同类漂移仍可能复发；因此「已满足」只对本批成立，不应被后续引用为「文档面已被门禁覆盖」。

### 7. 本轮 Findings

**Suggestion 1 · `docs/todo/20261206-补漏清单.md:244` 仍留「当前两份」，且证据对它的定性不准**
- 该行位于已关闭条目 B-07（`### B-07`，`:251` 已写「结论（2026-12-08）：已落」）的「定位」里，是历史语境，不是「未关项」；证据 `:94` 写「后者 `:244` 仍把 … 列为未关项」与事实不符。
- 顺带风险：B-07 的判据是 `grep -c '三份\|四份' docs/limits/plugin-shared.md` = 0，本批起该文件必须含「三份」，判据方向已反。建议 9.2/9.3 收口时把该行与判据一并就地改写（或追加一次带日期的结论），否则未来照旧判据复跑会误判。

**Suggestion 2 · 6.2 行 `:252` 差一行**
证据写「`:252` 是 `<div data-guide>`」；实测 `data-guide` 容器在 `:251`，`:252` 是该容器内的标题 `div`。不影响「全文无 `h1`-`h6`」这一实质断言，改一个行号即可。

**FYI 1 · 首跑冒烟的 RC=1 仍无独立落盘物**
本轮改为「按原样转录」（`validate-full.md:10` 转录三条失败输出）。转录内容与 `smoke.mjs` 的既有报错文本一致、可信，但它不是证据文件；若 9.2 要引用「环境性失败」，建议保留一份失败日志或只叙述事实、不引用退出码。

**FYI 2 · 越界改动予以追认**
`docs/limits/plugin-shared.md` 是票 8.2 的产物，被 9.1 修正；理由成立（7.2 的真实缺件，不修则 7.2 不能「已满足」），且已披露、重跑复核、仅此一处（`git status` 可证）。影响：票 8.2 的「已满足」记录变成事后修正，提交说明与 9.2 报告须写明「由 9.1 补正」，否则 8.2 的账面对不上。

**FYI 3 · 「两次 check:all 与两次 smoke 均 RC=0」中的第一次已不可复核**
首轮 `.log` 被本轮覆盖（证据自述「按票面只保留一份」），第一轮读数只剩上一版证据文件。不影响本轮结论（本轮日志独立可验），但该句属不可复核陈述，9.2 引用时应以本轮日志为准。

### 8. 结论

25 条 AC 证据链完整（23 机器 + 1 人工 + 1 机器+条文），机械读数逐项复核成立，整改项全部落实，上一轮两条 Critical/Important 已闭合；剩余 2 Suggestion + 3 FYI 均不改变 GO 的成立条件。**APPROVED**。
