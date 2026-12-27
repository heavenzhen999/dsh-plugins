---
STATUS: DONE
TASK: 9.2
RC: 0
EVIDENCE: task-back/verify-feature-go.md
---

## 变更摘要

- 断言 `FEATURE_GO`（本 feature 可交付）：结论 **`VERIFIED`**。
- 五要件逐项取证，证据全部取自 9.1 的同一份落盘（`task-back/validate-full.md` / `validate-full.log` / `validate-smoke.log`），未重跑全量、未跑 `pnpm smoke`。
- 6.2 条文读法已裁决：**成立**（cost-panel 以 `h3[data-group-title]` 承载分组边界；figma / open-design 无分组边界装置——无分组标题、无线、无容器边框，页级边界由宿主 `pkg-section-title` 承载；6.1 零起止线）。
- 新鲜度成立：证据最晚 mtime `2026-12-12 16:41:32`，其后 `packages/**` 源码改动 0 个文件。
- 9.1 列出的四项已知偏差均判「可接受」，无「需补」的阻断项。
- `RC: 0` 指所引用证据的退出码；本票自身不跑门禁命令。
- 9.2 未改代码、未改 `tasks.md`、未提交。

## 目录

- 要件 1 · 全量套件结果：41-65
- 要件 2 · 运行时冒烟：66-79
- 要件 3 · 需求覆盖（25 条 AC）：80-104
- 要件 4 · 跨任务集成：105-125
- 要件 5 · 设计对齐（9.1 的四项已知偏差逐条判定）：126-138
- 6.2 裁决：139-150
- 新鲜度（证据之后无代码改动）：151-163
- GAPS 与限制：164-170
- 同一证据源（9.3 复核）：171-192

## Verification Result

- STATUS: VERIFIED
- CLAIM_TYPE: FEATURE_GO
- CLAIM: `20261211-config-page-basics` 的 25 条验收标准全部有证据且无未满足项；全量套件与运行时冒烟均 RC=0；跨任务集成与设计端到端对齐无阻断项——本 feature 可交付。
- EVIDENCE: `task-back/validate-full.md`（首行 RC=0 / 失败清单=无 / 结论 GO；末行退出码 0）+ `task-back/validate-full.log`（九项逐项 `ok`，末行「check:all 通过（9 项）」；九包汇总 278 文件 / 5747 例全绿）+ `task-back/validate-smoke.log`（RC=0，8 插件真 boot、零未激活、HTTP 303）+ 下方「要件 1–5」逐条一线证据。
- GAPS: 无阻断缺口。登记（不阻断）：① `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` 第 6 个版本字面量无测试守护；② figma 稿面 `01-figma-mcp.html:372-405` 的段序早于 `requirements.md:37` / `ui-design.md:49`，实现按后者（文档面未重导）；③ `ui-design.md:91` 的 SC-25 映射与 SC-25 稿面不一致，需订正为 `pkg-section-title` + `cfg-form`；ui-plus 不在本批改动面，规格文件不改，只登记（见 6.2 裁决第 7 条）。
- NOTES: 9.3 已把证据路径写回 `tasks.md` 末尾并复核同一份证据（见「同一证据源」节）；9.3 未勾属簿记，不构成 FEATURE_GO 的缺口。

## 证据明细

### 要件 1 · 全量套件结果

| 检查项 | 值 | 一线位置 |
| --- | --- | --- |
| 退出码 | `RC=0` | `task-back/validate-full.md:1`（首行）、`:192`（末行退出码）；`task-back/validate-full.log:1148` |
| 九项门禁 | `ok lint` / `ok fmt:check` / `ok check:repo` / `ok check:standards` / `ok check:gate` / `ok check:git` / `ok typecheck` / `ok test` / `ok build`，末行「check:all 通过（9 项）」 | `task-back/validate-full.log:1138-1146`（末行 `:1148`） |
| 体量 | 278 个测试文件 / 5747 个用例全绿 | 九包汇总行，见下表 |

| 包 | 文件 | 用例 | 日志行 |
| --- | --- | --- | --- |
| dsh-plugin-shared | 23 | 282 | `validate-full.log:77-78` |
| dsh-figma-mcp | 20 | 485 | `:313-314` |
| dsh-open-design-mcp | 25 | 333 | `:330-331` |
| dsh-prompt-hub | 22 | 561 | `:615-616` |
| dsh-open-in-editor | 32 | 645 | `:647-648` |
| dsh-cost-panel | 83 | 2045 | `:706-707` |
| dsh-ui-plus | 15 | 222 | `:773-774` |
| dsh-session-notification | 18 | 261 | `:797-798` |
| dsh-git-worktree | 40 | 913 | `:840-841` |
| 合计 | **278** | **5747** | 逐项相加与 9.1 的汇总一致 |

- 唯一一次全量由 9.1 执行（`pnpm check:all > task-back/validate-full.log 2>&1`）。本票不重跑：`session-hygiene` §2「验证合并与失败漏斗」与 `kiro-heaven-custom` 的「同一验证命令在一个 feature 生命周期内只跑一次全量」都要求三个验证环节读同一份落盘；重跑还会让 9.1 的日志失去与提交的对应关系。
- 该证据满足 `kiro-verify-completion` 的「新鲜」判据：证据产生于当前代码状态之后（见「新鲜度」节）。
- 证据自身的历史：首跑 `check:all` RC=0；首跑 `smoke` 因 PATH 缺 dsh CLI 为 RC=1（环境缺件，9.1 已原样转录于 `validate-full.md:11`）；补 PATH 后重跑 `smoke` RC=0；整改 `docs/limits/plugin-shared.md` 三处份数陈述后，同两条命令再重跑一次并覆盖同一份 `.log`（16:41）。因此首行 RC 与末行退出码同值、九项全 `ok`。

### 要件 2 · 运行时冒烟

| 检查项 | 值 | 一线位置 |
| --- | --- | --- |
| 退出码 | `RC=0`，失败清单=无 | `task-back/validate-smoke.log:9` |
| 启动前提 | dsh `0.2.2-rc.5`；临时 `DSH_HOME` 与仓内 profile 隔离 | `:2` |
| 产物齐全 | 8 个 bundle 包 × `lib/index.js`（声明 `dsh.client` 的双半区包另含 `lib/client.js`） | `:3` |
| 挂载与组合 | 8 个包已链入临时 profile；8 个条目均在 roster 中 | `:5-6` |
| 服务可用 | 服务已启动 URL；**零未激活条目** | `:7` |
| HTTP | 根路径 **303** | `:8` |

- 结论：冒烟证明构建产物到达「服务启动 + HTTP 可达」的第一个可用状态，满足 `FEATURE_GO` 的「运行时冒烟启动结果」要件；不是用测试套件推断出来的。
- 环境注：`pnpm smoke` 的前置条件是 PATH 上有 dsh CLI（`scripts/smoke.mjs:15`、`scripts/plugin-local-shared.mjs:272`），本 worktree 默认 PATH 无它。9.1 首跑因此 RC=1，补本机 CLI 后重跑 RC=0；该缺件属既有环境面（票 1 基线时同样没有 dsh），不是本批代码引入，也不改变「冒烟可跑、产物可用」的结论。

### 要件 3 · 需求覆盖（25 条 AC）

| 需求 | AC 数 | 覆盖结论 | 证据类型 | 矩阵位置（`validate-full.md`） |
| --- | --- | --- | --- | --- |
| 1 · 布尔字段的控件位置 | 3 | 3/3 | 机器（DOM / CSS 结构断言） | `:20-26` |
| 2 · 操作行的动作与状态 | 4 | 4/4 | 机器 | `:28-35` |
| 3 · figma 配置页收敛到一级 | 4 | 4/4 | 机器 | `:37-44` |
| 4 · figma 的写入模型 | 5 | 5/5 | 机器 | `:46-54` |
| 5 · open-design 页的显示 | 4 | 4/4 | 机器 | `:56-63` |
| 6 · 配置页不出现分组起止线 | 2 | 2/2 | 6.1 机器；6.2 机器（cost-panel）+ 条文读法（figma / open-design） | `:65-70` |
| 7 · 版本与文档收口 | 3 | 3/3 | 机器 ×2 + 人工 ×1（7.2 文档面） | `:72-95` |
| 合计 | **25** | **25/25，未满足项 0** | 23 机器 + 1 人工 + 1「机器 + 条文口径」 | `:18` |

抽查 3 条（本票自己复核实现位存在；不复跑其用例，用例结果以要件 1 的全量证据为准）：

1. **1.1**：`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:566-594`（本票实读）——复位键在 `:566` 构造一次；行根 `:577-594` 按 `spec.kind === 'boolean'` 分叉：布尔行先渲染 `css.rowHead`（`headLabel` + `resetInline`），再渲染 `field`（开关在字段壳内），最后**不再**渲染绝对定位的 `.reset`。开关因此落在字段名所在行的下一行。✓
2. **4.5**：`packages/dsh-figma-mcp/src/index.ts:174-203`（本票实读）——`toolsEnabled()` 读 `config.enabled.get()`；`syncTools()` 门为假时 `disposeTools()`、门为真且未注册时 `registerTools()`（dispose-before-register）；路由依赖 `routeDeps`（`:205-209`）与路由注册独立于门。✓
3. **2.4**：`packages/dsh-plugin-shared/src/client/index.ts:37` 是唯一 barrel 导出；三张卡分别从同一 barrel import——`figma-mcp-settings-card.tsx:31`、`open-design-mcp-settings-card.tsx:38`、`cost-panel-settings-card.tsx:24`；本票实测 `grep -rn 'data-action-row' packages/*/src | grep -v dsh-plugin-shared` = 0 行（无人自绘锚点）。✓

覆盖口径说明：

- 1.2 / 1.3 的机器证据是 DOM 与 CSS 结构断言，不含像素级视觉回归（像素比对在 `requirements.md:10` 的范围外）。
- 7.2 是人工核对：`R-2-CM-SHARE-4` 只对账 import，`check:standards` 只判规范文档自身形态，均不读运行文档正文；核对范围与逐份结论见 `validate-full.md:80-95`。首轮发现 `docs/limits/plugin-shared.md:5`/`:17`/`:30` 三处「当前两份」失同步，9.1 已就地改为「当前三份」并复核通过。
- 6.2 的覆盖结论取决于条文读法，裁决见「6.2 裁决」节。

### 要件 4 · 跨任务集成

**需求 2.4 · 三页同一 `ActionRow`**

- 单一实现：`packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`（103 行）与 `action-row.module.css`；单一导出 `src/client/index.ts:37`。
- 三处消费同一 barrel（抽查 3 已逐行核实）；`src` 内无人自绘 `[data-action-row]`（0 行）。
- 样式不复制：cost-panel 原自建 `.actionRow` 已在 7 号票随复用改造删除（`validate-full.md:105` 的 diff 取证）。
- 测试互证：`action-row.spec.tsx` 组件级四组；figma `figma-mcp-settings-card.spec.tsx:580`；open-design `settings-card.spec.tsx:201`；cost-panel `settings.spec.tsx:1137`（`validate-full.md:107`）。
- 结论：同一导出、同一份样式，不是三份长得像的实现。✓

**figma · 「卡 → 注册 → 服务端门控」同一条链（引票 5.4 的集成用例）**

- 卡侧：`figma-mcp-settings-card.tsx:241-246` 拨开关只 `actions.edit('enabled', …)` / `actions.reset`，不写盘。
- 注册侧：`src/client/components/settings/register.ts:50-57` 唯一 `registerBundleConfigPage`；字段表 `:42` 只含 `enabled`。
- 服务端：`src/index.ts:174-203` 按 `config.enabled` 挂 / 摘 5 个 `figma_*`，订阅 `loader/volatile-update` 重挂，路由不门控。
- 跨两端取证：`packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx:628-684`（本票实读）——假态 `liveTools=[]`、两条路由在册且从未注销（`:641-643`）；拨开关 `mutateCalls=0`（`:658`）；保存后 `mutateCalls=1`、`saved.enabled=true`（`:666-667`）、5 个工具重注册（`:669-671`）、volatile 订阅与审批钩子各恰 1（`:673-675`）、重挂后路由仍在（`:677-678`）。同一用例覆盖需求 4.1 / 4.5 的接口处。
- 服务端单侧另有门控三态用例：`packages/dsh-figma-mcp/tests/tools/index.spec.ts:343`（describe「工具注册的服务端门控（需求 4.5）」；三例在 `:354` / `:368` / `:387`：假 → 0 个工具但路由可答；真 → 假 dispose；假 → 真重注册）。
- 结论：4 号票（服务端门控）与 5 号票（客户端卡）在同一条通知链上咬合，没有一侧单独成立。✓

**open-design 的连带集成**：同步动作经 `actions.edit` 回填草稿、`CommitChannel` 已删（`card-source-face.spec.ts:60` 零命中、`parameters-section.spec.tsx:198` 用例），见 `validate-full.md:109`。✓

### 要件 5 · 设计对齐（9.1 的四项已知偏差逐条判定）

| # | 条目 | 事实 | 判定 | 依据 |
| --- | --- | --- | --- | --- |
| 1 | `design.md:63`「分组边界一律改由标题承载」 | 字面比 6.2 宽：6.2 有条件句，63 没有 | **可接受** | 它是 means-rule（边界由标题承载、不用线或边框），不是 existence-rule（每页必须有分组标题）。三元组事实：唯一有分组边界的页（cost-panel）以 `<h3 data-group-title>` 承载（`cost-panel-settings-card.tsx:356-361`）；figma / open-design 无分组边界（`ui-design.md:47`/`:64` 映射无 `cfg-group-title`；稿面 `01`/`02` 全文件 0 处）。字面广读的后果见「6.2 裁决」第 5 条。 |
| 2 | `design.md:164` 对 `parse-preview.tsx` 的条件式措辞 | 写「该组件若仍渲染键值行须一并改」，实际整体删除（-96 行，用例同批删） | **可接受** | 处置从「改」升级为「删」，行为面由删达成且更强：`card-source-face.spec.ts:76` 断言 `parse-preview` / `kvRow` 零命中，无死组件；无需求缺口。design 是已批准产物，不改，措辞失真登记（`validate-full.md:169` 同判）。 |
| 3 | `design.md:140`「有布尔字段的三个零源码改动即生效」 | ui-plus 两处 css 文件头注释 `v0.6.0` → `v0.16.0`（`packages/dsh-ui-plus/src/client/components/badge/badge.module.css:1`、`packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:1`）打破「零源码改动」字面 | **可接受** | 两行都是注释，零行为、零样式、零 DOM，属版本收口的机械连带；design 的本意（行为面无需改动）仍成立。`design.md:129-131` 的「本批不改」限定的是 `src/client/components/settings/` 目录，被打破的是 `:140` 那一句的措辞（`validate-full.md:165` 已更正引述）。 |
| 4 | `bridge-client.ts:72` 第 6 个版本字面量 | `CLIENT_INFO.version` 本批改为 `'0.16.0'`（本票实读 `:72`），不在 `design.md:155` 的「版本身份五处」内，`tests/version.spec.ts` 与 `R-2-CM-DEP-2` 均不覆盖 | **可接受（登记）** | 本轮取值正确、与 0.16.0 一致；不属需求 7.1 点名的 lockstep 点位，故不构成该 AC 的缺口。风险是将来漂移不报红 → 后续并入版本身份点位或补一条断言，不阻断本批。 |

结论：四项均判「可接受」，无「需补」的阻断项；实现与 `design.md` 的目录、组件职责与段序逐条一致（`validate-full.md:132-160` 的逐条表；本票另实读了卡的段序原文 `figma-mcp-settings-card.tsx:232-288` 与 `cost-panel-settings-card.tsx:356-361`）。

**文档面旁注（不属上表四项、不改变判定）**：figma 稿面 `01-figma-mcp.html:372-405`（两个 canvas 同形，另一处 `:574-607`）的可见段序是 参数 → 验证 → 状态 → 使用前置，而 `requirements.md:37` 与 `ui-design.md:49` 规定 参数 → 使用前置 → 验证 → 状态；实现按后者（`figma-mcp-settings-card.tsx:232-288` 实读）。该稿面快照早于本轮条款与契约（版本标签仍为 `v0.6.0`，`01:362`），属文档面未重导，登记给 spec 所有者；实现侧无需改动。

### 6.2 裁决

**结论：成立。** 需求 6.2 在本批实现上满足，无缺件、无「需补」项；`design.md:63` 的字面广读不成立（第 5 条）。

1. **条款原文**：`requirements.md:68` 是条件句——「当页面按分组建块时，它应当以分组标题承载分组边界，不另加线条或容器边框作为分组标识」。前半句只在「页面按分组建块」时触发；后半句（不以线 / 边框作分组标识）与需求 6.1 的零起止线一并覆盖。
2. **正例页（cost-panel）成立**：`cost-panel-settings-card.tsx:356-361` 在 `instanceFieldCount > 5` 时渲染 `<h3 className={css.groupTitle} data-group-title="">`（标题取 `settingsProvidersTitle`）；`.groupTitle` 在 `cost-panel-settings-card.module.css:19-26`。该卡的分组边框已撤（本票实测 `cost-panel-settings-card.module.css` 无 `border-top`）；保留的线是行间 / 弹层结构线（`route-panel.module.css:63`、`:371` 与 `shared/settings-field-row.module.css:60`），逐条见 `validate-full.md:115-124` 的「分组边界」8 行表。
3. **figma / open-design 的条件不适用**：已批准的 UI 契约里这两屏本就不映射分组标题——`ui-design.md:47`（SC-22）映射 `cfg-section` + `cfg-field is-switch is-stack` + `cfg-hint` + `cfg-action-row` + `pill`/`dot`/`caption`；`ui-design.md:64`（SC-23）映射 `cfg-form` + 字段 + `cfg-hint` + `cfg-action-row`×2 + `cluster`；两处都没有 `cfg-group-title`。稿面同向：`01-figma-mcp.html`、`02-open-design-mcp.html` 全文件 `cfg-group-title` 零命中（本票实测 0），两页的页面级标题是宿主壳层的 `pkg-section-title`「配置」（`01:370`、`02:154`）。代码与两者一致：figma 卡全文无 `h1`-`h6`（`:279` 只有 `role="status"`），open-design 只有卡级 `h3:283` 与 `probe-result.tsx` 的结果标题。两页因此不存在「分组边界」，条件句不触发。
4. **负半句独立成立**：本票实测 `grep -rnE '配置开始|配置结束|section-divider|role="separator"' packages/*/src` = 0 行；`cost-panel-settings-card.module.css` 与 `route-panel.module.css` 的 `border-top` 只剩行间 / 弹层结构线（第 2 条）。需求 6.1 与 6.2 后半句均满足。
5. **若按 `design.md:63` 字面读会怎样**：把「分组边界一律改由标题承载」读成「每个页面都必须有分组标题」，则 figma 的三段（参数 / 验证 / 状态）与 open-design 的三段都要各补一个分组标题。这与已批准的 `ui-design.md:47` / `:64`（映射里没有 `cfg-group-title`）、稿面（无该元素）、以及需求 3.1 对四部分的定义都冲突；按本仓事实源口径（`requirements.md:5`「稿面是形态的事实源，条款是判据的事实源」），该读法不成立。`design.md:63` 只能按 means-rule 读——「存在分组边界时由标题承载，不用线或容器边框」——与 6.2 同义，故无实现偏差；措辞精度登记在要件 5 第 1 行。
6. **裁决面**：本批改动的三个配置面（figma / open-design / cost-panel）与 cost-panel 的分组边界。`design.md:129-131` 声明「本批不改」的五包不在 6.2 的实现位核查面，本票不为它们新增判定。
7. **旁证与边界**：`ui-design.md:91`（SC-25）映射了 `cfg-group-title`，但该屏稿面 `04-ui-plus.html:152-180` 的「配置」是宿主壳层 `pkg-section-title`，其下是 `cfg-form` + 两行 `cfg-field`，全文件既无 `cfg-section` 也无 `cfg-group-title`；代码（`ui-plus-settings-card.tsx`，本批零改动）同样无分组标题。故 `:91` 不能当作「哪些页有分组标题」的索引，只作词汇旁证；该文本面差异不属本批四项偏差，登记给 spec 所有者，不影响本裁决。

### 新鲜度（证据之后无代码改动）

| 检查项 | 值 |
| --- | --- |
| 证据最晚 mtime | `task-back/validate-full.md` = `2026-12-12 16:41:32`（全量）；`task-back/validate-smoke.log` = `16:41:14`（冒烟） |
| `packages/**` 晚于该时刻的文件 | **0**（实测 `find packages -type f -newermt '2026-12-12 16:41:32' -not -path '*/node_modules/*' -not -path '*/lib/*'` = 0 行） |
| 最后一次触碰 `packages/*/src` 的提交 | `e21c6fb7`（`16:21:50`，九包版本 lockstep），早于证据 |
| 证据之后全仓新文件 | 2 个：`tasks.md`（`16:43:21`，9.1 勾选）与 `task-back/review-9.1.md`（`16:43`），都是 spec 面文档 |
| HEAD | `a6a04f74`「test(config-page-basics): 全量套件与需求覆盖矩阵」，改动面 = `review-9.1.md` / `validate-full.md` / `tasks.md` / `docs/limits/plugin-shared.md`；其中 docs 改动 mtime `16:40:15`，**早于**证据重跑，已被该证据覆盖 |
| 工作区（写入本文件前） | `git status --porcelain` 为空 |

结论：证据产生于当前代码状态之后，代码自证据之后未动，满足「新鲜」判据，不需要重跑；本票也未重跑。`packages/*/lib` 的时间戳会晚于证据（`check:all` 的 `build` 步在运行中自行重建），那是本批产物而非源码改动。

### GAPS 与限制

- 无阻断缺口，无「需补」的设计偏差。
- 登记（不阻断）：① `bridge-client.ts:72` 第 6 个版本字面量无测试守护（要件 5 表第 4 条）；② figma 稿面段序未随条款重导（要件 5 旁注）；③ `ui-design.md:91` 的 SC-25 映射与 SC-25 稿面不一致，需订正为 `pkg-section-title` + `cfg-form`；ui-plus 不在本批改动面，规格文件不改，只登记（6.2 裁决第 7 条）。
- 限制：9.2 按票面只复核 25 条 AC 的覆盖结论与上述四个设计偏差条目，不做像素比对（像素比对在需求范围外），不重跑全量，不跑 `pnpm smoke`。
- 9.3 已把唯一全量证据路径与复跑口径写回 `tasks.md` 末尾的 `## 证据` 节；同一证据源复核见「同一证据源」节，未再跑全量或冒烟。

### 同一证据源（9.3 复核）

`check:all` / `smoke` 的结论在 `task-back/` 下的每一处出现，逐处归类（「同一份」= 读 9.1 产出的 `task-back/validate-full.log` / `task-back/validate-smoke.log`）：

| 位置 | 结论 | 归类 |
| --- | --- | --- |
| `validate-full.md:1` | 首行 `RC=0`、失败清单=无、结论 `GO`（九项 `ok`；冒烟 RC=0） | 证据本体（唯一全量落盘） |
| `validate-full.md:7-9` | `check:all` `RC=0`、`smoke` `RC=0`；「两次运行的关系」写明 16:31 首轮与 16:41 重跑覆盖同一 `.log` | 同一份的两轮，见下 |
| `validate-full.md:11` | 首跑 `smoke` RC=1（PATH 缺 dsh CLI），补 PATH 后重跑 RC=0；首跑输出按原样转录 | 同一份；环境补齐所致 |
| `validate-full.md:76` / `:78` / `:183-184` / `:190` / `:192` | 7.1 的 `ok check:repo`、7.3 门禁、各要件一线证据、红项统计、末行退出码，均指向两份 `.log` | 同一份 |
| `verify-feature-go.md:12` / `:35` / `:46` / `:62` / `:64` / `:70` / `:78` / `:155` / `:162` / `:168` | 五要件、新鲜度、限制各句均引 9.1 落盘，明写未重跑 | 同一份 |
| `review-9.1.md:5` / `:11-12` / `:32-33` / `:43` / `:46` | EVIDENCE 行与机械读数（1148 行、九项 `ok`、278/5747、smoke 9 行、首末行）均读同一 `.log` | 同一份（读 log） |
| `review-9.1.md:79-80` / `:85-86` | 首跑 smoke 的 RC=1 无独立落盘；首轮 check:all 已被覆盖、以本轮日志为准 | 同一份 |
| `review-9.2.md:12` / `:16` / `:25` / `:35-36` / `:65` | 明写「读 9.1 落盘，不重跑」；全量与冒烟读数逐条摘自同一 `.log` | 同一份 |
| `review-6.md:37` | 只作前向约束「须在 9.1 的 check:all 之前落地」，另述本票 `check:repo` RC=1 | 非全量结论；票内自查 |
| `review-5.3.md:41` | 只论证 fmt 红项的归属，不含运行结论 | 非全量结论 |
| `impl-*.md` / `tasks-review-*.md` | `check:all` / `smoke` 0 处（impl 只有单包 `test` / `typecheck` 的 `/tmp/*.log`） | 无 |

- **9.1 内部的两轮不是两份证据源**：首轮 16:31（`check:all` RC=0；`smoke` 首跑 RC=1）之后，7.2 整改改动了 `docs/limits/plugin-shared.md`（16:40:15），按「证据须晚于最后一次改动」于 16:41 用同两条命令重跑并覆盖同一份 `.log`；`smoke` 的 RC=1 是 PATH 缺 dsh CLI，补 PATH 后重跑。两次重跑的触发条件都成立（证据后改动 / 环境缺件），落盘面仍是同一份 `.log`，不产生第二份全量证据。首轮读数已不可复核（`review-9.1.md:85-86` 已登记），引用以本轮为准。
- **其余票的机械面不是全量门禁**：各任务票自跑的是单包 `test` / `typecheck` / `oxfmt` / `oxlint` 与 `node scripts/check-repo.mjs`（票内门禁）；票 8.1 另有一次九包 `pnpm -C packages/<pkg> test` 循环（只有 test 段，无 lint / fmt:check / check:repo / check:standards / check:gate / check:git / build 段，不是 `check:all`）。没有任何票另跑 `pnpm check:all` 或 `pnpm smoke`。
- **结论：单一证据源成立。** 9.2 与逐任务评审引用的全量 / 冒烟结论全部来自 9.1 的 `task-back/validate-full.log` 与 `task-back/validate-smoke.log`；9.1、9.2、9.3 之间没有各自跑一次。

