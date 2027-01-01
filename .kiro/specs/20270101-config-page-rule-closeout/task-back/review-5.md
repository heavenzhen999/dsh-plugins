---
VERDICT: APPROVED
TASK: 5
RC: 0
EVIDENCE: task-back/review-5.md
---

## 评审结论

在任务声明的 `_Boundary: StandardClauses_` 内，任务 5 完成：三条条款与 design.md `StandardClauses`、requirements 2.4–2.5 / 3.3–3.5 / 4.1–4.5 / 5.1–5.5 / 6.1 逐项对得上，行为要求未被削弱，机械门禁全绿。三处跨条款过时脚注不构成本任务阻断项，但须父控制器裁决/登记（Finding 1）；另一处引用归口（Finding 2）同属需裁决项。

**Finding 1（Important，需父控制器裁决/登记）三处「仓内尚无按包配置页」脚注**
`:25`（`R-CONFIG-ACTION-WORDS` 立据核查）、`:312`（`R-CONFIG-REGISTER-MAPPING` 判定方式）、`:517`（`R-CONFIG-WRITE-MODEL` 判定方式）仍写「仓内尚无按包配置页」/「当前无对象可判」。现行事实已不成立：我实测 `figma`、`open-design`、`ui-plus`、`cost-panel`、`git-worktree`、`open-in-editor`、`prompt-hub` 均落 `plugins.bundle.config`。
判断：**不构成任务 5 的阻断项，不需驳回**。理由三条：① 它们属别的条款正文，tasks.md:57「只改上述三条…保留其余条款的占位与原意」与 design.md:310「不改动…其他条款正文」把改它们明确排除；驳回等于要求实现者在无授权下越界，与 `_Boundary: StandardClauses_` 冲突。② 任务 5 的可观察完成（tasks.md:58）只要求三条条款的条款/范围/判定方式/负例彼此一致 → 与审计和负例记录一致 → 文档检查通过；三条内部已无该过时句，`pnpm check:docs` RC=0。③ requirement 3.3 / 6.4 对这类残留给的合法出口是「明确登记为范围外挂账并写承接」，不是就地改。但它仍是真实残留且未被登记：`n04-audit.md` 无这三处的记录，任务 6 的 `_Boundary` 是 `N04AuditAndLedger`（台账与三份旧档），不含 `08-配置页.md`，故父控制器若不显式扩展授权或落登记，它们会随 spec 收口一起留下。具体风险是规则载体内部对同一事实两说（`:423`/`:430` 说现存整包配置页在 figma、open-design，`:312`/`:517` 说仓内尚无按包配置页），与 requirement 3.4「不应当在两个现行位置留下相互矛盾的状态」直接相抵。建议二选一：开一次同类的引用同步批（用户已对 `R-CONFIG-STATUS-ACTION` 给过一次同类授权），或写进总台账 §4.6 作范围外挂账并指明承接。

**Finding 2（Important，需裁决）`:273` 的归口已与重写后的适用范围不符**
`R-CONFIG-NO-COVERED-BADGE` 写「连接状态由验证段操作行的描述行状态点与状态句承载（形态与档位归 `R-CONFIG-SECTION-ORDER`）」，而重写后 SECTION-ORDER 的 `**派生约束**` 明确「状态档位句须含可执行动作归 `R-CONFIG-STATUS-ACTION`」，故把「档位」归它已不符 requirement 4.5 的「引用处…适用范围应当与修订后一致」。实现者已在 impl-5 §5 CONCERN 4 登记此点（值得肯定），但报告里用的是改前行号 `:280`，改后为 `:273`，引用需校正。同类轻量项：`:488`「测试按钮的位置与结果区的段序（归 `R-CONFIG-SECTION-ORDER`）」。对照：`:5-6`、`:12`、`:18` 三处引用已与修订后一致，全范围无「旧三段」口径的现行引用。

**Finding 3（Suggestion）SLOT-BUNDLE 判定方式的 `idPrefix` 读数写法易误判**
`:430` 写「`SettingsFieldRow` 的 `idPrefix` 当前各命中 0 处」，实测 `grep -rn idPrefix packages/**/src/client/**` 有 3 命中，全在 `dsh-session-notification/src/client/components/settings/quiet-hours-editor.tsx` 的局部 prop（不是 `SettingsFieldRow` 的能力），按字面「命中 0 处」维护者全文检索会误判。建议改写为「`SettingsFieldRow` 不提供 `idPrefix` 能力（`SettingsFieldRow` 与 `idPrefix` 同现 0 处）」。同句中 `PLUGINS_ROW_CONFIG_SLOT` 实测 `packages/**` 0 命中，与条款一致。

**Finding 4（FYI）指向的登记项尚未落地**
`:423` 指向 `docs/limits/plugin-shared.md` 的「已知功能缺口（不修的理由）」，我核对该节存在但**没有**行槽注册分支与 `idPrefix` 条目；登记属任务 6，落地前该指针是前向引用。实现者已在 CONCERN 6 记录，与 tasks.md:65 的分工一致，不另计缺陷。

**Finding 5（FYI）负例记录里的一处行号不准**
`task-back/negative-checks.md:46` 记 figma 同口径断言在 `settings-card.spec.tsx`「第 265、269 行」，实测该两行是 `sections()` / `sectionOf()` 辅助函数定义，不是断言；条款采用的 `:350-354` 才是断言位（逐行确认）。以条款为准；旧记录属任务 3 产物，不在本任务边界，建议收尾时校正。

**Finding 6（FYI）ENABLE-GATES 判定方式 ① 第一轮确无独立用例**
我列了 `dsh-open-design-mcp/tests/.../register.spec.tsx` 全部 16 条用例名核对，无「未编辑启用字段时入参不带 `enabled`」的独立断言；最近的是 `:320` 起的「保存前重读最新配置」（草稿 `false` → 入参 `enabled:false`）。条款按 design.md:307「不得降级措辞」如实记为「本栏不写成已重放」，符合 requirement 2.5；补齐属代码面后续任务。

**授权扩展核实**：`R-CONFIG-STATUS-ACTION` 的两处改动（`:443` 条款内例句键名、`:467-471` 立据核查的键名/例句/行号）按 hunk 逐条核对，只动引用与例子，判定语义、违规形态、派生约束未改，与用户授权原话一致，不视为越界。

## 证据

1. **diff 范围与边界**：`git diff` 只 5 个 hunk —— 3 个属三条目标条款（`:182` 负例复验与立据核查、`:388-400` SECTION-ORDER 整条、`:422-434` SLOT-BUNDLE 条款/判定/负例），2 个属 `R-CONFIG-STATUS-ACTION`（授权项）；其余条款零改动。`git status --porcelain` 只有 `M docs/standards/08-配置页.md` 与未跟踪的 `impl-5.md` → Boundary **WITHIN**（溢出仅授权项）。无新增 `TBD/TODO/FIXME/HACK/XXX`，无凭据。
2. **机械门禁（本人实跑）**：`pnpm check:docs` RC=0（扫描 12 项）；`pnpm check:gov` RC=0（152 条规则）。独立复跑两包测试：`dsh-figma-mcp` RC=0（21 files / 494 tests）、`dsh-open-design-mcp` RC=0（24 files / 303 tests），与条款立据核查所记读数逐字一致。未跑 `pnpm check:all`（收尾唯一一次全量，按任务要求）。
3. **条款引用行号现势抽查（全部命中）**：`dsh-plugin-shared/.../plugin-config-page.tsx:254-275` 的 `FormConfigPage.onSave`（`prepareSave` edits → `actions.save()`），可复现注入点；`dsh-ui-plus` `enabledOffHint` `i18n:39`、`settings-card.tsx:33`、用例 `ui-plus-fields.spec.ts:108-111`；`dsh-figma-mcp` `hintEnabledOff` `i18n:63`、`enabledFieldSpecFor` `fields.ts:26`（`trim()==='false'` 选假态）、用例 `settings-card.spec.tsx:449-450`、英文 `:701`；`dsh-open-design-mcp` `hintEnabledOff` `i18n:112`、`enabledFieldSpecFor` `fields.ts:41-46`（先选态、再叠行关不可用）、用例 `parameters-section.spec.tsx:176-206`。
4. **段结构事实**：figma `settings-card.tsx:79`(`params`) / `:97`(`verify`)；open-design `:30` 常量 `SECTION_ATTR`、`:108`(`parameters`) / `:124`(`verify`)；全仓 `variant="split"` 只这两包（`dsh-plugin-shared/.../action-row.tsx` 为定义方）→「MCP 类当前为 figma 与 open-design」成立。段断言：figma `settings-card.spec.tsx:342-354`（`['params','verify']`、`status` 为 null、逐段唯一、父节点为卡根），open-design `register.spec.tsx:259-266`（`['parameters','verify']` + 1 条字段行）、`settings-card.spec.tsx:236-242`（同源状态不重复、段互不包含）。两包段属性值不同（`params` / `parameters`）为实际呈现，条款按需求 4.2 分别书写并在立据核查显式记为对 design 字面量的展开，非静默替换。
5. **保存语义用例**：open-design `register.spec.tsx` `:320` 起「保存前重读最新配置」，`:337-344` 断言 `ops[0]` 含 `{ op:'set', path:['enabled'], value:false }` 且 `read().enabled === false`；与条款「草稿 `false` → 入参 `enabled:false`」一致。
6. **行槽现状**：`PLUGINS_ROW_CONFIG_SLOT` 在 `packages/**` 0 命中；`plugins.row.config` 代码 0 命中；多个包经 `registerBundleConfigPage` / `PLUGINS_BUNDLE_CONFIG_SLOT`（`dsh-plugin-shared/src/client/contracts/slot-names.ts:8`）落 `plugins.bundle.config` → 条款「当前无行槽能力、无包注册行槽」为真。
7. **文案检索**：`grep -rn '工具未注册' packages scripts` = 10 行（含 `dsh-ui-plus/lib/client.js`、`lib/client.js.map` 两行），与条款所记「10 行」一致，旧「0 行」读数确已作废。
8. **过时表述检索**（范围 `docs/standards`、`docs/limits`、`docs/门禁规范.md`、`.repo-lint.yaml`）：`三段` 5 命中，均非现行要求（`:8`/`:390` 原口径括注、`:345` 复位「分三段」、`:398` 负例注入描述、`docs/limits/figma-mcp.md:24` 路径三段式）；`双槽` 1 命中（`:431` 禁止并存读数，非必填要求）；`尚无/无按包配置页` 4 命中（`:426` 原口径 + `:25`/`:312`/`:517`，见 Finding 1）。
9. **负例记录一致性**：`negative-checks.md` 的日期、被测命令、注入位置、失败摘要、撤销方式与撤销后回归读数，与条款 `负例复验` 两段逐项一致；ENABLE-GATES「RC=1、1 failed | 302 passed (303)」与 303 总数自洽，SECTION-ORDER「2 failed | 22 passed（文件）、5 failed | 298 passed（用例）」与 24/303 总数自洽，撤销后均 RC=0 / 24 files / 303 tests 同基线。
10. **requirement 2.5 未被削弱**：ENABLE-GATES 的 `**条款**`（`:168-171`）与 `**派生约束**` / `**判定方式**`（`:173-180`）在本 diff 中全是上下文行，零改动；只改了 `负例复验` 与 `立据核查` 两栏。
11. **审计登记面**：`n04-audit.md` 中未登记 Finding 1 的三处脚注与 Finding 2 的归口问题（该文件只在 :71 把 `R-CONFIG-WRITE-MODEL` 当作「保存入口只在宿主」的依据引用），故这些残留目前只有 `impl-5.md` §5 一处记录 —— 这是父控制器裁决/登记时需要落点的地方。
