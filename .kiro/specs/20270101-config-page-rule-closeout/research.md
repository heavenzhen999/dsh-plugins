# 调研与差距分析 · 20270101-config-page-rule-closeout

## 概要

- **功能**：`20270101-config-page-rule-closeout`（规则 02 · 配置页规则收口）。
- **调研范围**：扩展既有系统（棕地改造），聚焦规则文本、现有配置页说明文案与依据面；不新增产品功能、宿主能力或页面结构。
- **分析时机**：需求文档已写入，尚待用户人工批准；本次按用户要求在需求后直接执行 `kiro-validate-gap`，结论先供设计与需求复核使用。
- **关键发现**：
  1. `N-02` 的缺项只在两个包：`dsh-ui-plus` 已按草稿切换假态说明（含未注册后果与恢复动作），`dsh-figma-mcp` 与 `dsh-open-design-mcp` 仍共用一句常态说明，且 figma 现有测试把「草稿不影响说明位」钉住了。
  2. `N-04` 的多数旧问题已被 `20261215-config-page-form-revision`、`20261219-config-page-panel-refine` 及其后续实现吸收；真正仍悬空的现行条款是 `R-CONFIG-SECTION-ORDER` 的迁移占位，它与同文件其他条款引用的「两段结构」相冲突。
  3. 旧「文案拼接」线索呈现为一条可能的现行遗漏：open-design 的 `connection-view.ts` 仍把 `testFailedTitle` / `testTimedOut` / `testFailedBody` 多段字典文案用分隔符连成一句；按现行 `R-CONFIG-COPY-DICTIONARY` 的禁止拼句口径，需要设计阶段判为违规并整改，或给出明确例外依据。
  4. `N-11` 当前没有任何包注册 `plugins.row.config`，共享注册器只有整包槽，`SettingsFieldRow` 没有 `idPrefix`；DSH 0.4 限制调查也明确不建议把现有配置迁到行槽。标准与代码之间的不一致可通过「条件适用 + 当前例外」收窄，不需要先造一份无调用方的能力。
  5. 旧承接的「保存 / 启用 / 清除后重拉」未出现在现行标准；现行两段结构已取消独立状态段与「清除」入口，open-design 仍保留保存/切换启用后的状态刷新。该句更可能是被后续规格取代，但需要设计阶段给出明确结论和依据。

## 调研日志

### 1. 启用字段说明位与负例（`N-02`）

- **背景**：`R-CONFIG-ENABLE-GATES` 要求启用字段为假时，说明位写出「工具未注册给模型」并给出打开启用字段并保存的恢复动作；旧台账把它记为文案未落地、负例未复核。
- **参考来源**：`docs/standards/08-配置页.md:166-195`；`docs/todo/20261231-todo项状态汇总.md:33`；三个含启用字段的包。
- **发现**：
  - `dsh-ui-plus` 已有完整形态：`src/client/components/settings/fields.ts:16` 登记常态说明，`settings-card.tsx:31-34` 在草稿为 `'false'` 时切换到 `enabledOffHint`；`tests/client/components/settings/settings-card.spec.tsx:256-285` 断言按草稿切换与恢复动作，i18n 键两语齐备。
  - `dsh-figma-mcp` 的 `fields.ts:11-17` 只登记常态 `hintEnabled`，卡片固定传该 spec；`tests/client/components/settings/settings-card.spec.tsx:410-436` 明确断言「enabled 为假时仍是同一句」「草稿不影响说明位」，会与需求 1 冲突，需要同步改写测试。
  - `dsh-open-design-mcp` 的 `ENABLED_FIELD` 取 `hintEnabled`，`enabledFieldSpecFor`（`fields.ts:41-45`）只处理「插件行关闭导致不可用」的 `disabledReasonKey`，不按启用草稿切换文案；`tests/client/components/settings/parameters-section.spec.tsx:95-208` 的假态与换词断言引用旧键。
  - 三包的 i18n 都有 locale/键集审计（如 figma `tests/client/i18n/locales.spec.ts:76-90`、open-design `tests/client/i18n/locales.spec.ts:46` 附近）；新增假态键时需同步这些精确文案断言。
  - 负例面：当前 `R-CONFIG-ENABLE-GATES` 的「负例复验」仍为未复核。figma 已有保存入参断言（`integration-save.spec.tsx:435-470` 等），open-design 的保存测试主要检查 `rawConfig` 与 `detect` 调用；是否会在「保存写死 `enabled: true`」注入上失败、失败消息是否点名保存入参与草稿不等，还需在实施时实际注入确认。
- **影响**：需求 1 可沿用现有 `ConfigFieldSpec.hintKey` 覆盖机制，仅改两个包的字段规格、卡片选择与字典/测试；无需改共享字段行接口。

### 2. 旧配置页与承接事项（`N-04`）

- **背景**：`docs/todo/20261026-规范落地差距.md` §11 与 `docs/todo/20261205-配置页迁移中间批承接.md` §2 记录了 2026-11-28 至 12-05 的差距和承接，后续多份规格已改动配置页，需逐项对照现行事实。
- **参考来源**：上述旧档；`docs/standards/08-配置页.md`；`20261215-config-page-form-revision`、`20261219-config-page-panel-refine` 的 requirements/design/tasks/task-back；当前包源码与测试。
- **逐项初步事实**：

| 旧事项 | 当前证据 | 初步判断 |
| --- | --- | --- |
| `R-CONFIG-SECTION-ORDER` 原型与三段结构 | 现行条款 `08-配置页.md:395-403` 仍是迁移占位「拆分细则待逐条整理」；Figma 与 Open Design 卡都改为 `params → verify` 两段（`settings-card.tsx`；测试如 figma `settings-card.spec.tsx:317-332`、open-design `settings-card.spec.tsx:232-244`）；`R-CONFIG-ACTION-WORDS`、`R-CONFIG-STATUS-ACTION` 与 `R-CONFIG-NO-COVERED-BADGE` 已按两段/描述行书写（`08-配置页.md:5-12,280,451`） | 漏改：条款须现行化，删除三段与独立状态段旧口径；旧「拆分细则」占位也需离开 |
| 启用字段 | 启用字段已在共用字段行、独立于操作行；更细的假态文案与负例见主题 1 | 结构问题已吸收；文案与负例残余由 `N-02` 承接 |
| 测试与保存取值来源 | `08-配置页.md:481-505` 已改写为编辑区型/自动读取型两支；open-design 现有 `postDetect → postTest` 与 `prepareSave` 链（`card-model.ts:136-185`、`register.ts:33-62`、`plugin-config-page.tsx:255-280`）；测试见 `tests/client/components/settings/register.spec.tsx:316-468` 与 `settings-card.spec.tsx:428-560` | 已被现行条款与实现吸收，待逐项登记复核结论 |
| 文案拼接 | 旧的 `errorPrefix` 拼接已不在当前 open-design settings 源码；但 `connection-view.ts:59-61` 仍将多段字典句子（含可选超时句）用 `MIDDLE_DOT` 合成一条描述；现行 `R-CONFIG-COPY-DICTIONARY`（`08-配置页.md:104-112`）明确禁止两段以上字典文案拼成一句，纯分隔符不算拼句的豁免不能自动覆盖整句拼接 | 可能仍有效且遗漏；设计阶段须判为需改（合并为单条带占位符的字典句）还是调整口径并登记。另 `R-CONFIG-NO-STRING-CONCAT` 本身仍是迁移占位，其自动化/细化不在本 spec 范围 |
| 图标按钮命中区 | `packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:206-220` 的 `.badgeCopy` 已是 `24px × 24px`；`dsh-cost-panel` 的运行期命中区有 `runtime-surface.spec.tsx:96-115`；`R-CONFIG-ICON-HIT-AREA` 文本（`08-配置页.md:264-274`）仍为迁移占位 | 旧代码差距已被后续实现吸收；条款占位的自动化/重写不列入本 spec（规则 03 的判定面），但审计结论要记录去向与证据 |
| 保存 / 启用 / 清除后重拉 | 现行 `08-配置页.md` 检索不到该句；20261215/20261219 已确定两段结构与描述行状态承载；open-design 在保存落定与切换启用时调用 `refreshStatus`（`settings-card.tsx:54-63,90-94`）；「清除」入口已移除，rawConfig 只保留内部注册字段；figma 的桥状态与 `enabled` 无关 | 倾向「被后续规格取代/撤回」而非遗漏；设计阶段需把「保留哪些刷新、旧子句不再引用」写明并回填 |
| 旧条款的负例与立据口径 | 多项条款的「负例复验」仍标未复核（全标准统计另属 `N-06`）；本 spec 只处理 `R-CONFIG-ENABLE-GATES` 这一条 | 不扩大到全量复核；其余归规则 03 |

- **影响**：`N-04` 的交付主体是「逐项结论 + 同步现行条款/登记 + 处理仍有效遗漏」。`R-CONFIG-SECTION-ORDER` 条款重写与 open-design 结果句拼句修复可能是本 spec 的实际改动面；其余以证据登记为主，不能把已经不存在的三段/重拉/清除要求写回去。

### 3. 行配置槽与字段 id 前缀（`N-11`）

- **背景**：`R-CONFIG-SLOT-BUNDLE` 要求整包（`plugins.bundle.config`）与单行（`plugins.row.config`）两处按包配置槽，同时共享面没有行槽常量/注册分支，字段行也没有 id 前缀。
- **参考来源**：`docs/standards/08-配置页.md:423-440`；`docs/todo/20261231-todo项状态汇总.md:37`；`docs/todo/20261203-配置页迁移差异.md` D-06；`docs/todo/20261230-0.4.0-限制升级调查.md:24,35-36,62`。
- **发现**：
  - `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:8` 只有 `PLUGINS_BUNDLE_CONFIG_SLOT`；`behaviors/plugins-config-slot.ts:60-90` 只有 `registerBundleConfigPage` 并只注入整包槽；全仓源码查不到 `plugins.row.config` 注册。
  - `SettingsFieldRow` 的 `fieldId` 直接取 `spec.field`（`settings-field-row.tsx:375` 起），`SettingsFieldRowProps` 无 `idPrefix`；但字段名在整包内本来唯一，当前无行槽可冲突。
  - 2026-12-30 的 DSH 0.4 限制调查结论：本仓每包一条 patch 行、不迁 `plugins.row.config`（行页且无 subscribe）；明确把「迁 `settings.section` / `plugins.row.config`」列为不推荐替代方案。宿主仍存在该槽，但本仓没有消费方。
  - 标准当前把「未发生的能力」写成现行要求，门禁的「当前无对象可判」脚注已经过期（`08-配置页.md:436` 仍写当前无按包配置页，实际已有 8 个整包配置页）。
- **影响**：选项见下。若选条件适用，只需改条款与登记，不新增 `slot-names` 常量、共享注册器分支与 `idPrefix`；整包配置的现有 8 包注册与测试不受影响。若选补齐能力，需要改共享契约、注册器、字段行 id 生成与多个测试，且没有产品调用方。

### 4. 验证与约束面

- **参考来源**：`AGENTS.md`；`docs/门禁规范.md`；`package.json` 根脚本；既有四份 20261231 规格的收尾证据。
- **发现**：本仓规则面要求规则、判据、负例与登记同批一致；`pnpm check:all` 覆盖 15 项、`pnpm smoke` 做 8 插件启动冒烟。当前 worktree（`worktree/auto-b1203fc3`，`470d934`）工作区干净，前次全量门禁已通过。
- **约束**：不能为本 spec 新增 UI 屏级结构；只改文案/规则时 `ui_design.required=false` 应有理由；不得夹带 `N-05`/`N-06`/`N-15` 的自动化与全仓复核。
- **影响**：改动主体是文档、两个包（figma/open-design）的字段说明与测试，以及可能的一处 open-design 连接视图文案；单包测试与全量门禁可覆盖，无需运行时真机或外部环境。

## 需求-资产映射与差距标签

| 需求 | 现有资产 | 差距 |
| --- | --- | --- |
| 1 启用字段假态说明 | `R-CONFIG-ENABLE-GATES`（`08-配置页.md:166-195`）；ui-plus 已实现形态；共享 `ConfigFieldSpec`/`SettingsFieldRow` | **Missing**：figma、open-design 的假态键与草稿切换；两包测试/i18n 断言需改；ui-plus 仅需回归 |
| 2 启用闸负例复验 | 标准负例段（`:182`）；figma/open-design 现有保存与启用测试 | **Unknown/Missing**：需实际注入确认测试是否捕获常量写死；失败消息与标准条款名/入参点名需核对；条款「未复核」须回填 |
| 3 旧事项逐项对账 | 旧档两处；现行 08 标准；各后续规格 task-back 与当前代码/测试 | **Missing**：无一张逐项结论表；部分旧状态与现行事实冲突（SECTION-ORDER 占位、COPY 拼句可能遗漏） |
| 4 SECTION-ORDER 现行化 | 现行条款占位（`:395-403`）；两段结构的实现与测试；相邻条款的双段引用 | **Missing**：条款未按现行两段改写；`N-04` 要求清除迁移占位与旧三段口径 |
| 5 行槽条件适用与例外 | 条款（`:423-440`）；整包注册器与 8 包注册；0.4 调查结论 | **Constraint**：全仓无行槽消费方且 DSH 0.4 不建议迁行槽；**Missing**：条款条件化与例外登记 |
| 6 一致性/门禁 | `pnpm check:all`、`pnpm smoke`；规则面流程与收尾校验 | **Constraint**：不夹带自动化、复核总门禁与规格状态回填；需在本批留可复核证据 |

## 实施方式选项

### 方案 A：扩展现有字段规格与规则文本（推荐）

- 在 figma/open-design 的字段表中为 `enabled` 增加假态 `hintKey`，卡片按当前草稿覆盖 spec（复用 ui-plus 已有模式）；同步中英文字典、组件与 locale 测试。
- 更新 `R-CONFIG-ENABLE-GATES` 的负例复核记录；更新 `R-CONFIG-SECTION-ORDER` 为现行两段结构；收窄 `R-CONFIG-SLOT-BUNDLE` 的行槽适用条件并登记例外；新建一份可见的 `N-04` 逐项对账记录并回填总台账。
- 若确认拼句违规，在 open-design `connection-view.ts` 把失败句收为单条字典模板（含占位符），同步字典与测试。
- **优点**：改动局部、沿用既有字段覆盖机制与 ui-plus 现成模式，不新增共享 API 或无消费方能力。
- **取舍**：文案规则在三个包各有一处少量选择逻辑，没有集中到共享层；对账文档需人工维护，但本 spec 仅为临时一次收口，规则 03 再自动化的负担不增加。

### 方案 B：集中到共享字段行按值选假态键

- 修改共享 `SettingsFieldRow` 或 `ConfigFieldSpec`，让布尔字段可根据草稿在常态/假态 hint 键之间切换，三包共用。
- **优点**：避免三个包重复小逻辑，未来启用字段自动获得一致行为。
- **取舍**：这是共享 UI 字段组件的接口变更，影响面大于本 spec 需求；需要设计新的字段规格字段/默认键约定与跨包测试，当前只有三处消费且 ui-plus 已稳定实现，投入产出比低。

### 方案 C：补齐单行配置槽与 id 前缀，按现行标准双槽落地

- 新增 `plugins.row.config` 常量、行槽注册分支、`idPrefix` 以及对应测试。
- **优点**：标准不需要收窄，未来行配置需求可直接接入。
- **取舍**：没有任何产品需求消费；DSH 0.4 明确不建议迁向行配置；会引入未使用的公共能力与额外验证面，属于过度设计。

### 方案 D（混合）：A + 共享层最小辅助

- 仅当 A 在两个包重复逻辑超过可接受范围时，再抽一个极小的取值选键辅助；不新建行槽能力。
- **优点**：保持标准与实现一致的同时控制重复。
- **取舍**：仍需共享包改动；当前证据不足以证明重复值得抽公共层。

## 设计阶段待决与调研项

1. **`N-02` 文案落地方式**：A（包内覆盖）还是 B（共享字段行按值选键）；需设计阶段确认并在组件测试中分别覆盖已保存态与草稿态。
2. **负例复验的可重复性**：以哪种注入方式与测试文件（figma 或 open-design，或两者）复核 `R-CONFIG-ENABLE-GATES`；若现有断言只检查写入次数而不检查入参 `enabled` 与草稿的关系，需补最小断言或判据。
3. **拼句判定**：确认 `connection-view.ts` 的 `testFailedTitle` + `testTimedOut` + `testFailedBody` 组合是否按 `R-CONFIG-COPY-DICTIONARY` 违规；若违规，确定是收为单条字典模板还是按可辩护的口径登记为例外（倾向整改，不扩豁免）。
4. **重拉子句去向**：确认旧「保存 / 启用 / 清除后重拉」在现行两段结构下的效力；设计文件与对账记录需写明「保留哪些刷新（open-design 保存/启用后刷新）、哪些已随清除入口和状态段退场」的结论与证据。
5. **对账结论的落点与粒度**：是新增 `task-back/n04-audit.md`、在 `docs/todo/20261231-todo项状态汇总.md` 的 N-04 行追加结论，还是二者都写；要让证据可追踪且不重复维护同一事实。
6. **规则 03 边界**：`R-CONFIG-ICON-HIT-AREA`、`R-CONFIG-NO-STRING-CONCAT` 等仍为迁移占位的条款不在本 spec 自动化；对账记录中只写本次核实到的旧差距去向，并在总台账保留未自动化口径的告知。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| A 扩展现有组件与文本 | 按包增加假态键/选择、改条款、补台账 | 局部、低风险、与既有模式一致 | 三包各有少量选择逻辑；依赖人工条款复核 | 与现有 ui-plus 实现和 0.4 调查一致 |
| B 共享层按值选键 | 把假态选择提升到共享字段行 | 三包一致、可复用 | 共享组件接口变更、影响面扩大 | 仅在重复成本值得时选 |
| C 补齐双槽能力 | 实现未使用的行槽与 id 前缀 | 标准不需收窄 | 无消费方、过度设计、与 0.4 不迁结论冲突 | 不建议 |
| D A + 最小共享辅助 | 主体按 A，必要时抽小辅助 | 平衡 | 仍触及共享包 | 视实现重复度决定 |

## 风险与缓解

- **风险 1**：把 `N-04` 的逐项复核扩大成全标准负例/自动化重写，越界进入规则 03。**缓解**：对账只覆盖被 `N-04` 点名的事项；其余条款占位只记录去向与证据，明确不自动化。
- **风险 2**：为了通过负例复验修改既有保存语义或字段行结构。**缓解**：优先使用现有组件测试与最小断言；不得改动 `R-CONFIG-ENABLE-GATES` 的既有保存语义与字段结构。
- **风险 3**：拼句整改扩大为跨包文案重构，或错误地把分隔符拼接当成豁免。**缓解**：只处理对账确认的 open-design 失败句；先按现行条款逐字判，必要时在设计中记录判断依据，不顺手改其它已批准文案。
- **风险 4**：对账文档与总台账、标准三处各写一份不一致的结论。**缓解**：在设计中指定单一落点与引用关系，收口时用检索/评审逐项对照。
- **风险 5**：改动共享行槽范围或新增能力引发无谓回归。**缓解**：采用条件适用方案，不加常量/注册分支/`idPrefix`，仅改条款与登记。

## 参考资料

- `docs/standards/08-配置页.md`（`R-CONFIG-ENABLE-GATES`、`R-CONFIG-SECTION-ORDER`、`R-CONFIG-SLOT-BUNDLE`、`R-CONFIG-COPY-DICTIONARY` 等）
- `docs/todo/20261026-规范落地差距.md` §11、`docs/todo/20261203-配置页迁移差异.md` D-06、`docs/todo/20261205-配置页迁移中间批承接.md` §2、`docs/todo/20261231-todo项状态汇总.md` §3.1
- `docs/todo/20261230-0.4.0-限制升级调查.md` 的配置槽与不迁移结论
- `.kiro/specs/20261215-config-page-form-revision/`、`.kiro/specs/20261219-config-page-panel-refine/` 的 requirements/design/tasks/task-back
- `packages/dsh-ui-plus/src/client/components/settings/{fields.ts,settings-card.tsx}` 与对应测试（已合规参考形态）
- `packages/dsh-figma-mcp/src/client/components/settings/{fields.ts,settings-card.tsx}`、`packages/dsh-open-design-mcp/src/client/components/settings/{fields.ts,settings-card.tsx,connection-view.ts,register.ts}`
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`、`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`

## 设计综合与决策记录

**咨询的技能与指引**：`session-hygiene`、`kiro-heaven-custom`、`kiro-spec-requirements`、`kiro-spec-design`、`kiro-validate-gap`；`.kiro/settings/rules/` 的 `ears-format.md`、`requirements-review-gate.md`、`gap-analysis.md`、`design-principles.md`、`design-discovery-light.md`、`design-synthesis.md`、`design-review-gate.md`、`ui-design-gate.md`；`.kiro/settings/templates/specs/design.md`、`research.md`、`requirements.md`。

### 泛化

- `N-02`、`N-04`、`N-11` 的共同底层问题是「标准/旧台账写的事实」与「当前实现和后续已批准规格的事实」不一致。通用做法是建立可追溯的对账与直接修正，而不是引入新机制或新抽象。
- 启用字段假态说明是可复用的既有模式（`ConfigFieldSpec.hintKey` + 按草稿覆盖），不是需要新建共享组件的问题。

### 自建与采纳

- **采纳** `dsh-ui-plus` 的假态说明形态与现有 `ConfigFieldSpec` 覆盖机制；不新建共享字段行能力。
- **采纳** `20261215`/`20261219` 已批准的两段结构作为 `R-CONFIG-SECTION-ORDER` 的当前事实；不复活旧三段、独立状态段或清除入口。
- **采纳** 0.4 限制调查的不迁行槽结论；不造无消费方的行槽注册器或 `idPrefix`。
- **不采纳** 新建通用文案组合辅助或规则审计框架：当前只有两处包内小改与一次对账，直接使用既有文件即可。

### 简化

- 不新增共享 API、不新增包、不改 `slot-names.ts` 常量数、不改宿主侧代码。
- 只改两包（figma / open-design）的启用说明与测试；ui-plus 仅回归核对。
- 对账的明细留在本 spec 的 `task-back/n04-audit.md`，面向维护者的长期事实只写入现行标准与总待办台账，旧记录只追加历史说明，避免多源复制。
- 不把 `N-05`/`N-06`/`N-15` 的自动化提前拉到本 spec。

### 决策

1. **`N-02` 文案落法**：在两个包各自的 `fields.ts` 增加按启用草稿覆盖 `hintKey` 的纯函数（figma 新建 `enabledFieldSpecFor(draft)`；open-design 扩展现有 `enabledFieldSpecFor(pluginRowEnabled, draft)`）；新增包内假态字典键（`hintEnabledOff` / `settings.field.enabled.offHint` 形态，中英各一），卡片按 `state.field('enabled').text` 选用。ui-plus 不重复实现，只跑回归。这样复用现有 `SettingsFieldRow` 的 `spec.hintKey` 取词与不可用原因优先级，不改变共享组件。
2. **`N-02` 负例**：在真实保存边界做临时注入（共享 `PluginConfigPage.onSave` 等价位置强制 `enabled: true`，或在测试桩中等价），运行 open-design 的保存用例；在既有保存断言上补足可读失败消息，使其同时点名 `R-CONFIG-ENABLE-GATES`、`enabled` 与草稿不等。注入验证后撤销并确认工作区无残留；标准负例记录改为当前保存边界的做法与日期，不再把注入位置写成已不存在的卡内保存代码。
3. **`N-04` 对账落点**：详细矩阵与逐项依据放 `task-back/n04-audit.md`；总台账 `docs/todo/20261231-todo项状态汇总.md` 的 N-02/N-04/N-11 行和汇总计数作现行结论；旧 `20261026` §11 与 `20261205` §2 只追加日期化的复核/失效说明，保留历史原文。长期现行口径只由标准和三处登记表达，不复制完整矩阵。
4. **`R-CONFIG-SECTION-ORDER` 现行化**：按两段（`params` → `verify`）重写条款正文、判定方式与不判边界；删除迁移占位与三段/独立状态段口径；写明「保存/启用/清除后重拉」已被后续两段结构与状态承载取代，不再是通用现行要求；`清除`入口已退场，open-design 保留的保存/启用后状态刷新仅作为既有实现记录，不升格为通用规则。负例用临时追加第三段/调换段序的注入验证，并把复核结论写入该条。
5. **`N-04` 拼句整改**：确认 open-design `probeSentenceOf` 当前由多段字典句子加分隔符拼接，违反现行 `R-CONFIG-COPY-DICTIONARY` 的禁拼句口径。设计改为按 `timedOut` 二选一：`testFailedSentence` 与 `testFailedTimeoutSentence` 两条自包含字典模板，内部只用 `fill` 插值 `{stage}`（阶段标签键）与 `{message}`（运行时原因）；移除已不再需要的 `testFailedTitle` / `testFailedBody` / `testTimedOut` 键，保留 `testStageConnect` / `testStageList` 作为 `{stage}` 的词。更新 `connection-view` 单测、组件测试与 i18n 键清单断言。条款字段 `R-CONFIG-NO-STRING-CONCAT` 本身仍为占位，自动化/细化延后规则 03；本 spec 只修此次核出的实际违规并记录。
6. **`N-11` 行槽口径**：把 `R-CONFIG-SLOT-BUNDLE` 中的 `plugins.row.config` 及行配置 key/字段唯一标识要求改为「存在单行配置需求时适用」，并写明当前默认只实现整包槽；移除「当前无对象可判：仓内尚无按包配置页」的过时脚注，改为当前 8 包整包配置适用与行槽分支不提供。例外同时记入 `docs/limits/plugin-shared.md` 的已知功能缺口（不实现行槽注册与 `idPrefix` 的具体理由与未来准入条件），不新增槽名常量或代码分支。
7. **验证口径**：两个改动包跑各自全量测试（vitest 无过滤参数，按包运行）；全量 `pnpm check:all` 与 `pnpm smoke` 在收尾运行并把日志落 `task-back`；`check:docs` 与仓库规则也须通过。无屏级布局变化，`ui_design.required=false`；“保存/启用/清除后重拉”的结论与 open-design 现状均进入 N-04 审计，不另起功能票。

### 设计校验结论（kiro-validate-design，2027-01-01）

- **结论：GO**。29/29 条验收标准均有设计落点；边界、文件结构、组件到文件映射、接口与测试策略完整，未发现阻断项。
- **关键关切**：无。非阻断提醒两条：负例注入点已从旧卡内保存代码迁到当前保存边界，实施时按 `NegativeCheckEvidence` 记录实际失败输出；`R-CONFIG-ICON-HIT-AREA` 等占位条款的自动化仍登记给规则 03，收尾时不得误写成已在本 spec 完成。
- **下一步**：进入 `/kiro-spec-tasks 20270101-config-page-rule-closeout` 生成实现任务。

### 任务图合理性评审（kiro-spec-tasks，2027-01-01，independent）

- **首轮 NEEDS_FIXES**：缺少依赖安装与改动前基线的 Foundation 前置；台账任务被要求预写尚未产生的 §8 最终门禁读数；收尾重复运行全量测试。
- **修复**：新增首项任务完成 `pnpm install --frozen-lockfile` 与改动前基线并重排编号；§8 最终读数移交收尾在门禁后回填；全量测试只取 `pnpm check:all` 的测试步骤，回填 §8 后仅重跑 `pnpm check:docs` 验证最终文档。设计同步调整 `CloseoutVerification` 与 `N04AuditAndLedger` 的签名归属。
- **复评 PASS**：三项阻断已消除；`2.1`/`2.2` 跨包并行安全，`2.3` 依赖 `2.2` 正确，收尾三票形态符合模板。

## 下一步

差距分析完成；进入设计阶段前需先由用户确认需求（或在设计技能带 `-y` 时按流程代批准）。设计阶段应输出 `design.md` 后运行 `kiro-validate-design`，得到 `GO` 后再进入任务生成。
