# 任务图评审 · R3（独立复评）

评审对象：`notes/tasks-draft.md`（375 行 / 36 张可执行票 + 11 个容器）＋ `requirements.md` / `design.md` / 任务生成规则与模板；基线为本 worktree 实测读数。本轮只核 R2 三个剩余项是否闭环、修复是否引入新矛盾，不做全量重规划。

**结论：PASS**（R2 三项剩余项均闭环；修复未引入阻断级矛盾；三条措辞级观察不影响可执行性）

## 逐项核查

### R1（R2 记录的第一项）5.3 的可观察面已收窄，且与 11.2、_Depends 相容

- 票面已改对：5.3 可观察完成现为「五包 `test` 与 `typecheck` `RC=0`；**本票列出的文件面逐条 0 命中**，且**五包 `src/**`、`tests/**`** 内已删符号与旧子槽名（含注释）0 命中。`packages/**` 与包 `README.md` 的全量判据归 11.2（末两包 tests 归 6.1 / 6.2，包 README 归 10.1 / 10.4）」（tasks-draft.md:107）。
- 收窄后按票自己口径确实可达：五包现有命中**逐一落在 5.3 列出的文件面内**，无票外残留——git-worktree `tests/client/client-index.spec.ts:14,337`、`tests/client/components/settings/settings-register.spec.tsx:27,288,289`；open-design-mcp `tests/client/components/settings/register.spec.tsx:8,25,169,224`；figma-mcp `src/shared/config.ts:45`、`tests/client/components/settings/register.spec.ts:25,226,227`；cost-panel `tests/client/components/settings/settings.spec.tsx:31,1301`；session-notification `src/client/index.ts:10`、`src/client/i18n/index.ts:121`、`tests/client/client-inject.spec.ts:60,556`。
- 与 11.2 相容：11.2 复算面是「旧子槽名在 `packages/**`、`docs/limits/**`、根 `README.md` 0 命中；聚合面标识（注册函数、卡壳、Tab、卡序表）0 命中」（tasks-draft.md:283），是 5.3 的**超集**，两者不冲突；11.2 的 `_Depends: 5.2, 5.3, 9.7, 10.5`（:288）且 10.5 → 10.1–10.4，故 11.2 执行时全部文档面已归零，不存在「5.3 放走、11.2 之前无人承接」的空档。四份文档的旧子槽名命中（ui-plus `README.md`、`docs/limits/{plugin-shared,cost-panel,session-notification}.md`）分别落在 10.1 / 10.2 / 10.3 / 10.4 的 grep 面内。
- 与自身 `_Depends: 5.1`（:109）相容：5.3 只清五包，末两包 tests 留给 6.1 / 6.2（编号在 5 之后），5.3 无需提前依赖 6.x；顺序已隐含 4.1 / 4.2 先行。中间态（末两包 tests 仍 import 已删常量）由编排说明（:9,11）与 5.3 的收窄口径共同兜住，不再出现「5.3 自称全仓归零而实际必命中」。
- 备注（非阻断）：括号里的「包 README 归 10.1 / 10.4」未点 10.2 / 10.3，字面不全（shared、cost-panel、figma-mcp 的 README 分别归 10.2 / 10.3）；归宿本身仍在 11.2，不产生归属空洞。

### R2（R2 记录的第二项）10.2 / 10.4 已补「已删符号零命中」，证据位置落在票内

- 10.2 已补：明细写明 `README.md:41`（能力表行）、`:84`（组件映射表）、`:119`（「三份共享组件」句）与 `docs/limits/plugin-shared.md` 内已删符号就地删除，可观察为「本包 `README.md` 与 `docs/limits/plugin-shared.md` 内已删符号 `grep -c` 各 0」（tasks-draft.md:243-244）。
- 10.4 已补：可观察为「四包 `README.md` 与 `docs/limits/<包>.md` 内已删符号 `grep -c` 各 0」，明细同时点名 `dsh-session-notification/README.md:141`（tasks-draft.md:260-261）。
- 证据位置实测确实落在两张票的文件面内：`packages/dsh-plugin-shared/README.md:41,67,73,84,95,109,119,140,142,143` 与 `docs/limits/plugin-shared.md:11,14,26` 属 10.2；`packages/dsh-session-notification/README.md:141` 与 `docs/limits/session-notification.md:29` 属 10.4。可观察用整文件 `grep -c`，故 41/84/119 之外的行（67/73/95/109/140/142/143）也被同一判据覆盖，不靠逐行点名。
- 符号集与 design.md「共享包删除面」（design.md:373-377）**主体一致**：`SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` 五个符号两票都列。
- 备注（非阻断，两条）：① design 列表另含 `PLUGINS_SETTINGS_CARD_ORDER` 与 `PLUGINS_SETTINGS_TAB_ID`，未进两票的 grep 清单；其中 `PLUGINS_SETTINGS_TAB_ID` **在代码里并不存在**（实名 `HEAVEN_PLUGINS_TAB_ID`，`plugins-settings-seat.ts:30`），属 design 侧命名笔误，且这两个常量随 5.1 整文件删除而消失；`PLUGINS_SETTINGS_CARD_ORDER` 在文档面的唯一出现（shared `README.md:41`）正是 10.2 要整行改写的行，另有 11.2「聚合面标识（含卡序表）0 命中」兜底，故不影响可执行性。② 10.2 的零命中判据与 10.5 的「limits 旧子槽名 0 命中」在 `docs/limits/plugin-shared.md` 有一处重叠，但两者目标值同为 0、10.5 依赖 10.2，不产生「同一判据两处口径分叉」。

### R3（R2 记录的第三项）需求 10.1「结构异常」在 design 有判据、在 8.2 有用例、断言落点可执行

- design 有判据：`design.md:370`「结构异常（合法 JSON 但缺 `state`、字段类型不符、`state` 在四态闭集外）：取数面不做形状校验，原样下发；卡面 `bridgeStatusBranchOf` 的默认分支落灰档『未知』，断言落在该分支，不新增校验代码」——与实现现状一致（`card-api.ts:58-65` 只做 `'error' in data` 判据，无形状校验）。
- 8.2 有用例：tasks-draft.md:177 写明三类结构异常「取数面不校验、原样下发」，并指定「以替身 `api` 返回缺 `state` 的快照渲染卡，断言状态段落灰档且取 `settings.status.unknown` / `.unknownSummary` 双键（`bridgeStatusBranchOf` 默认分支），不为此扩导出面」。
- 断言落点可执行，且不越界：`bridgeStatusBranchOf` 是 `figma-mcp-settings-card.tsx:121` 的模块私有函数，经 `statusBranchOf`（:168）在渲染时调用，`state` 越出闭集即落 `:150-152` 默认分支（gray + `statusUnknown` / `statusUnknownSummary`）；卡面把档位写成 `data-status-row`（:310）、说明句写成 `data-status-summary`（:318-320），两键值在 `src/client/i18n/index.ts:68,70` 就是 `settings.status.unknown` / `settings.status.unknownSummary`。既有用例已具备「注入替身 `api` + 读 `data-status-row`/`data-status-summary`」的脚手架（`tests/client/components/settings/figma-mcp-settings-card.spec.tsx:247-269,485-506`），且现有分支用例只覆盖四态闭集内与 snapshot-pending / no-surface（:437-506），默认分支未被覆盖，8.2 是真增量、不是重复。全程只需在用例内对异常快照做一次类型收窄，不需要扩导出面、不需要增形状校验代码。
- 备注（非阻断）：需求 10.1 原文「无响应、超时、结构异常各分类」中的「超时」在本实现里与网络异常同路径（`fetch` 拒绝 → `catch` → `null`），8.2 的「网络异常返回 `null`」覆盖其可断言形态；这是 design 已表明的现状口径，不构成新缺口。

### 顺带确认（修复未破坏既有形态）

- 需求覆盖：60 条验收标准 ID 逐票 `_Requirements` 并集（剔除 12.1 通栏）missing=`[]`、extra=`[]`；1 号票的 `1.1,4.1,5.1,5.3,12.1`、5.3 的 `4.1,4.3,4.5` 均在并集内。12.1 的 `_Requirements` 仍为完整 60 条。
- `(P)` 与 `_Depends`：21 张 `(P)` 票每张都有 `_Boundary`，`(P)` 组内不共享文件面（2.x 两包、3.x 两包、4.x 两包、6.x 两包、7.1–7.3 三包、9.1–9.6 各包、10.1–10.4 无重叠）；跨边界 `(P)` 均带显式 `_Depends`（4.1→3.1、4.2→3.2、6.1→4.1、6.2→4.2）；7.4 仍无 `(P)` 且 `_Depends: 7.2`（:163）；8.2→8.1、9.7→9.1–9.6、10.5→10.1–10.4、11.1→6.1,6.2、11.2→5.2,5.3,9.7,10.5、11.3→11.2 未改坏。
- 收尾三票：12.1 / 12.2 / 12.3 形态与模板一致（顺序固定、无 `(P)`、无 `- [ ]*`、未并入其它任务；12.1 出结论并点名 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED`，12.2 判能否说成 GO，12.3 核证据复用），未核过项仍接进 12.1 的结论判定（:307）。

## 剩余项

无（阻断项 0 条）；上列三条仅为措辞级精度观察，不影响票面可执行性与依赖图成立，不要求整改。

## 结论

PASS。R2 的三项剩余项（5.3 判面收窄、10.2 / 10.4 补已删符号零命中、需求 10.1 结构异常的设计判据与 8.2 用例）均已落到票面且按工作树实测可执行；收窄后的 5.3 与 11.2 的判据及 `_Depends` 相容，文档归属无空洞。60 条需求 ID 并集、(P)/`_Depends` 结构、收尾三票形态均未被本轮修复改动而受损。可直接据此写 `tasks.md`。
