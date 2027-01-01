---
VERDICT: APPROVED
TASK: 6
RC: 0
EVIDENCE: task-back/review-6.md
---

## 评审结论

在 `_Boundary: N04AuditAndLedger_` 内，任务 6 的四份待办档、`docs/limits/plugin-shared.md`、`task-back/n04-audit.md`、`task-back/negative-checks.md` 全部与 design.md `N04AuditAndLedger` 的 Responsibility 逐条对得上；`docs/standards/08-配置页.md` 的 13 行改动逐处落在用户授权项内，只动引用归口、行号、事实脚注与「两处槽」措辞，条款判定语义与违规形态未变。文档与治理门禁实跑全绿，计数与行逐一对齐，旧档「只追加」经 `git diff -U0` 机械确认为零删除。结论：**APPROVED**，四条非阻断项建议收尾顺带处理。

**授权范围核实（用户原话：只同步引用、行号与事实脚注，不改条款判定语义）**：`08-配置页.md` 共 8 个 hunk、13 行新增 = 授权清单 7 个位置，无一处越出。
- ① 三处失效事实脚注：`:25`（`R-CONFIG-ACTION-WORDS` 立据核查）改为「仓内已有按包配置页（figma / open-design / ui-plus，均落 `plugins.bundle.config`），本条未按这些页面重放」——判定状态仍是「未核」，只纠正事实；`:312`（`R-CONFIG-REGISTER-MAPPING`）保留「宿主注入对象整包透传 0 处」的期望，只换「无对象可判」的理由；`:517`（`R-CONFIG-WRITE-MODEL`）同法。实测 `grep -rn 'PluginConfigViewProps' packages` 源码零命中、`registerBundleConfigPage(` 8 个注册点，脚注方向正确。
- ② `:273` 归口：由「形态与档位归 `R-CONFIG-SECTION-ORDER`」改为「形态归 SECTION-ORDER、档位句归 `R-CONFIG-STATUS-ACTION`」，与重写后 SECTION-ORDER 的派生约束一致；未改动「不属本条」的判定边界。review-5 提到的同类项 `:488` 经复核确实仍归 SECTION-ORDER（该条判段序与操作行位置），未改属正确取舍。
- ③ `R-CONFIG-STATUS-ACTION` 立据核查只换词典行号：open-design `:92–:97 → :97–:102`、figma `:75/:77–:82 → :70/:72–:77`，逐键核对 `packages/dsh-open-design-mcp/src/client/i18n/index.ts` 与 `packages/dsh-figma-mcp/src/client/i18n/index.ts` 现行中文字典**全部命中**，键名、例句与判定语义未动。
- ④ `R-CONFIG-CARD-ORDER:52` 与 `R-CONFIG-CARD-REGISTER:85/:93` 的「两处按包配置槽」改为「整包槽始终适用 / 行槽仅在存在单行配置需求时适用（见 `R-CONFIG-SLOT-BUNDLE`）」，与需求 5.1–5.2 及 task 5 已落地的 SLOT-BUNDLE 条件适用同口径；违规形态（卡序字面量、`PLUGINS_SETTINGS_CARD_ORDER`、聚合入口等）逐字保留，未放宽。

**必须独立核实的五项，逐项结论**：
1. **台账按实际结果（成立）**。头部状态日期已加「规则 02 的收口结果」；§1「29 份 / 17 份无独立遗留 / 12 份有残留 / 10 组（3+5+2）」与表格实测一致（§6 表行 29、残留列「无」17 行；`grep -c` 得 N 行 3、E 行 5、P 行 2）；§3.1 删 N-02/N-04/N-11 后恰剩 N-05/N-06/N-15 三行且标题改「（3 组）」；§4.6 新增五条（规则 02 识别与提交、N-02、N-04、N-11、闭口摘要），闭口摘要写明 `R-CONFIG-ICON-HIT-AREA` 等占位归规则 03、旧 N-04 的命中区差距已由现行实现满足；§5.2 由 5 条增至 8 条（新增三段/独立状态段、重拉、行槽必填三条）；§6 四行残留列已摘掉已关闭 N 编号、保留 E/P 与 N-05/N-06/N-15，并把说明行改为「4.5 与 4.6」；§7 移除规则 02 并在表前标注已收口、后两条重新编号，无过期下一步；§8 未预写本轮读数，只加「收尾回填（待）」并把本轮改动面记入变更边界。已关闭编号在全文件只以「已关闭 / 见 4.6」形态出现，无一条仍挂在待处理清单里。
2. **三份旧档只追加（成立）**。`git diff -U0` 对三份旧档的删除行计数 = 0（`20261026` +2、`20261203` +1、`20261205` +2），原句「两处按包配置槽在 `packages/*/src` 面零使用」「冲突目前不可达」「卡内没有保存信号，宿主持有」均仍在；新增内容全部带 2027-01-01 日期与「复核 / 收口」措辞，`20261026` 的注记位置在 §11 标题与来源块之后、条目之前，符合 design.md:342。
3. **`docs/limits/plugin-shared.md` 登记（成立）**。新增条目落在「已知功能缺口（不修的理由）」内（`:52`），写明不提供行槽注册分支与 `SettingsFieldRow.idPrefix`、理由（当前无单行需求、共享注册器只服整包槽、`slot-names.ts` 只导出 `PLUGINS_BUNDLE_CONFIG_SLOT`）、不构成违规的判据与准入门槛（key `<包名>#<行 id>` + 字段 id 唯一性能力及验证），与 `R-CONFIG-SLOT-BUNDLE` 现行文本逐句一致；`grep 'row.config|idPrefix' docs/limits/plugin-shared.md` 可检索。
4. **授权同步正确且语义未改（成立）**，见上一段逐项；残留检索：`docs/` 下已无现行「仓内尚无按包配置页」，唯一命中是 `08-配置页.md:426` 的 `R-CONFIG-SLOT-BUNDLE′` 原口径括注（追溯刻度，按规范维护可保留）；其余「当前无对象可判」三处分别对应零凭据控件、复位能力未落地，与本轮事实无关且未被误改。
5. **门禁实跑通过**：`pnpm check:docs` RC=0（扫描 12 项）、`pnpm check:gov` RC=0（152 条规则）；按指令未跑 `pnpm check:all`。

**非阻断发现（不构成驳回，建议收尾顺带处理）**
- **Finding 1（Suggestion）§4.6 闭口摘要的取证句易被读成套用证据**：`20261231-todo项状态汇总.md:102` 写「旧 N-04 里的图标命中区差距本身已由现行实现满足（会话徽章复制按钮 `.badgeCopy` 已 24×24，命中区用例在 `dsh-cost-panel` 的 `runtime-surface.spec.tsx`）」。前半句与 `.badgeCopy` 24×24 均实测为真（`dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:207-214`），但 `dsh-cost-panel` 的 `runtime-surface.spec.tsx:96-114` 命中的是侧栏条与空态按钮，**不是 `.badgeCopy` 的专项用例**——`n04-audit.md` §2.6 已显式注明「`.badgeCopy` 本身没有专项命中区用例」，台账压缩时丢掉了该限定。建议删去该括注，或补「（非 `.badgeCopy` 专项，见审计 §2.6）」。
- **Finding 2（Suggestion）`08-配置页.md:312` 的「全仓零命中」口径过大**：`PluginConfigViewProps` 在 `docs/**` 有 4 处出现（含同一条 `:304`/`:316` 与 `docs/todo/20261203-配置页迁移差异.md:92`），只有 `packages/**` 源码与测试是零命中（`:316` 已给出精确命令）。建议改为「包内源码零命中」，避免维护者按字面 grep 全仓后反推条款失效。
- **Finding 3（Suggestion）`n04-audit.md` §3 的证据列被本轮改动带偏**：该行结论列已改为「审计时未登记；任务 6 已登记」，但证据列仍写「`docs/limits/plugin-shared.md:47-53` 的『已知功能缺口』四条为 `:49`、`:51`、`:52`、`:53`；无行槽注册分支 / `idPrefix` 条目」。新条目已占 `:52`，原 `exports`、字段类两条已顺移到 `:53`/`:54`，条目数由 4 变 5，结论列与证据列现在指向相反事实。建议把证据列标为审计时读数并注明登记后为该节第 5 条。
- **Finding 4（FYI）两处轻量不一致**：① 四份档里对新证据的引用写成裸相对路径 `task-back/n04-audit.md`，而同文件 §4.5 既有写法是 `.kiro/specs/<spec>/task-back/validate-full.md`；语义上可由同句的 spec 名拼出，不阻断，但建议按既有写法补齐以保持「引用可定位」的一致性。② `20261203-配置页迁移差异.md` 新增行把「收口」写成「结口」，属错字。③ `impl-6.md` §2 声称「`task-back/*.md` 已无『待任务 5 / 待任务 6』」，历史回执 `impl-5.md:50` 仍写「留待任务 6」——按「历史回执不回写」的口径可接受，但该断言的字面略有夸大。

## 证据

1. **diff 范围与边界**：`git status --porcelain` = 8 个已跟踪文档（`docs/todo` 四份、`docs/limits/plugin-shared.md`、`docs/standards/08-配置页.md`、`task-back/n04-audit.md`、`task-back/negative-checks.md`）+ 未跟踪 `task-back/impl-6.md`；`git diff --stat` 合计 62 插入 / 45 删除。无代码、无测试、无共享包 API、无 `tasks.md`、无 `plugins.row.config` 代码改动 → Boundary **WITHIN**；唯一跨边界文件是 `08-配置页.md`，即用户本轮显式授权项。起始 HEAD `ed5a9f9`，未提交 git。
2. **机械检查**：改动行无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`（0 命中）；无 key/token/secret/口令类字面量（0 命中）；无本机绝对路径（`/Users/`、`/home/`、`.dsh/worktree` 均 0 命中）；RED 阶段 N/A（文档与台账任务，行为类断言已由任务 3 负例记录承载）。
3. **门禁（本人实跑，落盘 `/tmp/r6-docs.log`、`/tmp/r6-gov.log`）**：`pnpm check:docs` → `RC=0`（`check:docs通过（扫描 12 项）`）；`pnpm check:gov` → `RC=0`（`check:gov通过（152 条规则、最近提交「收口三条配置页标准条款」）`）。按要求未运行 `pnpm check:all`。
4. **计数复算**：§6 表行 `awk` 计数 29；残留列取值分布 `无`=17、其余合计 12；§3 `grep -c '^| N-'`=3、`'^| E-'`=5、`'^| P-'`=2 → 10 = 3+5+2；§4 小节 4.1–4.6、§5 小节 5.1–5.3、§5.2 条目 8。全文件无「13 组」「6 组」等旧计数残留。
5. **旧档「只追加」机械核对**：`git diff -U0 -- <三份旧档> | grep -E '^[+-]' | grep -v '^[+-][+-]' | grep '^-' | wc -l` → `0`。
6. **标准行号现势抽查（全部命中）**：open-design 字典 `i18n/index.ts:97-102` 六键（idle/disabled/unparsed/connecting/connected/failed）与条款逐字一致；figma 字典 `:70-77` 七键一致；条款所引 13 处行号全部对得上现行文件，无偏移。
7. **台账事实抽查（全部成立）**：`registerBundleConfigPage(` 8 个注册点（§1「8 个插件」）；`dsh-ui-plus` `draftSpecOf`（`settings-card.tsx:31-34`）按草稿 `'false'` 选 `enabledOffHint`（`i18n:39`），台账「三个配置页均按草稿选词、保存前切换」成立；`.badgeCopy` `width/height:24px` 成立；`dsh-cost-panel/tests/client/components/panels/runtime-surface.spec.tsx:96-114` 存在但对象是侧栏条/空态按钮（见 Finding 1）。
8. **复核指针抽查（全部命中）**：`negative-checks.md` 校正后的 figma 断言位 `settings-card.spec.tsx:350–354` 实为「段清单 `['params','verify']`、`status` 为 null、逐段唯一」（`:350`/`:351`/`:353-354`），替换前的 `:265`/`:269` 确为 `sections()`/`sectionOf()` 辅助定义；`n04-audit.md` §2.7 的 open-design 三处刷新（`settings-card.tsx:54-56`/`:58-63`/`:90-93`）与 figma 仅挂载/探测两处，与台账 §5.2 与旧承接簿注记同结论。
9. **`n04-audit.md` 同步性质核实**：14 行改动 = 首段 1 行状态说明 + 13 处「任务 X 将…」改「已」/「未登记」改「审计时未登记；任务 6 已登记」，七项结论标签、证据指针与「移交规则 03」挂账表未改 → 无实质结论改写（Finding 3 指出的证据列陈旧除外，属编辑遗漏而非改判）。
10. **实现者报告核实**：`impl-6.md` 的 7 个授权位置、13 个改动行、计数读数与门禁读数与实测一致；其 §7 自报的三项遗留风险（`:426` 原口径括注、`impl-5` 六项 CONCERN 归属、三处条款仍记未重放）经核实无夸大或隐瞒。
