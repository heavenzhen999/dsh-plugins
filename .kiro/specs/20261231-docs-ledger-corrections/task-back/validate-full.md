RC=0 ｜ 失败清单：本 spec 文件面 = 无（0 项）；他 spec 中间态 = 无（0 项）

# 特性级校验（任务 8.1 全量套件与覆盖矩阵）

- 校验对象：`20261231-docs-ledger-corrections`，HEAD `337b850`（任务 1.1–7.2 已提交），基线 `6df4c536017c96d37e271238e86d198f3329d578`
- 判定结论：**GO** ｜ 未满足需求 ID：**无**（1.1–7.3 全部满足）
- 判定依据：`pnpm check:all` RC=0（15 项全通过，整改后 21:43 重跑）、`node scripts/check/r-docs/index.mjs` RC=0（整改后重跑），C1–C9 十三条逐契约判据全部实测命中，需求覆盖 26/26 条验收标准有实现位与判定读数
- 冒烟替代说明：本特性交付物全部是仓内 Markdown 文档与台账条目，没有可执行单元、不产生构建产物、无进程可启动，故无运行时冒烟命令可跑。按 `design.md` Testing Strategy「验证按改前存在 → 改后归零/命中成对判定」执行，以「读改后文本 + 文本判据（`grep` 计数与逐行 diff）」代替冒烟；这不是缺件，属设计规定的替代口径。

## 一、机械检查

| 检查 | 命令 | 读数 | 判定 |
| --- | --- | --- | --- |
| A 全量套件 | `pnpm check:all > /tmp/check-all-8.1.log 2>&1; echo RC=$?` | RC=0；`ok` 行 15 条（lint / fmt:check / check:repo / check:pkg / check:code / check:docs / check:test / check:host / check:client / check:config / check:gov(152 条规则) / check:rule-cases / typecheck / test / build）；尾行 `check:all 通过（15 项）` | PASS |
| A′ 文档门禁 | `node scripts/check/r-docs/index.mjs > /tmp/r-docs-8.1.log 2>&1; echo RC=$?` | RC=0；`check:docs通过（扫描 12 项）` | PASS |
| B TBD/TODO/FIXME | `grep -rnE 'TBD\|TODO\|FIXME\|HACK\|XXX'`（12 处改动面 + `task-back/`） | 0 命中 | CLEAN |
| C 硬编码密钥 | `grep -rniE 'password *[:=]\|api_key *[:=]\|secret *[:=]\|token *[:=]'`（同面） | 0 命中 | CLEAN |
| D 原地改写形态 | `git diff --numstat 6df4c53` 逐行核对 12 文件 | 已提交段（`6df4c53..HEAD`）53 insert / 58 delete；含本轮整改的工作区 54 insert / 59 delete（差额 1/1 即 F1 的 `20261206:88` 改判）；全部为就地替换，无「原句保留 + 新增并列段」形态 | CLEAN |

失败分组（任务要求的两组归属）：

- **本 spec 文件面**：0 项。15 项门禁 + r-docs 全部通过，无需归属判定。
- **他 spec 中间态**：0 项。本 worktree 为独立 worktree、`git log --oneline 6df4c53..HEAD` 13 次提交全为本 spec 任务 1.1–7.2，无并行中间态需要按 `docs/规范维护.md` §6.4 登记。

## 二、需求覆盖矩阵（1.1–7.3，26/26 满足）

| 需求 | 实现位（改后） | 判定命令 | 读数 | 判定 |
| --- | --- | --- | --- | --- |
| 1.1 | `docs/limits/cost-panel.md:135`、`open-in-editor.md:12`/`:77`、`git-worktree.md:20`、`open-design-mcp.md:34`/`:43`、`figma-mcp.md:129`、`docs/projects/配置页整包配置槽契约.md:10` | 六文件 `grep -c 'Settings 页签、Components 之前'` | 1+2+1+2+1+1 = **8**，分布恰为六份文件 | 满足 |
| 1.2 | `open-in-editor.md` 两处、`open-design-mcp.md` 两处均改 | 同上按文件计数 | 各 2 处，非只改首处 | 满足 |
| 1.3 | 六份文档全文 | `grep -c '描述与行列表之间\|简介与行列表之间'` 逐文件 | 六份各 **0** | 满足 |
| 1.4 | 同上 8 处改动行 | `git diff 6df4c53..HEAD -- docs/limits docs/projects` 逐行 | 改动行内 `plugins.bundle.config` 槽 key、命名空间 NS、卡序由宿主决定、包内不传卡片标识均原样保留 | 满足 |
| 2.1 | `docs/limits/prompt-hub.md:57` | `grep -n 'order 0' prompt-hub.md` | 1 行，写明「宿主 slash 菜单常驻同槽 order 0，本包浮层与它同槽共存」 | 满足 |
| 2.2 | 同处 | `grep -c '该槽只有本包一个条目'` | **0** | 满足 |
| 2.3 | 同段前半句 | `grep -c 'order 12'` / `grep -c '不重叠'` | 2 / 保留（「与上游按钮不重叠、不互相遮挡」原句在位） | 满足 |
| 3.1 | `docs/limits/open-in-editor.md:30` | `grep -c 'workspace.edit'` | **1**，位于 order 括注内 | 满足 |
| 3.2 | 同处图标键括注 | `grep -c 'workspace.rename'` | **1**，仅出现在图标键括注 | 满足 |
| 4.1 | `figma-mcp.md:131`、`open-design-mcp.md:45` | `grep -c 'dsh-mcp-manager/server'` | 1 / 1 | 满足 |
| 4.2 | 同上两条目 | `grep -c 'mcpManager.register'` | 1 / 3（≥1），同句含「不列运行时注册的服务器、不提供工具白名单过滤」 | 满足 |
| 4.3 | `figma-mcp.md:115` | `grep -c '主动取舍'` | **1**，落在写能力条所在段落 | 满足 |
| 4.4 | 两份 MCP limits | `grep -c 'plugins.bundle.settings'` | 0 / 0（未新增该表述） | 满足 |
| 4.5 | `open-design-mcp.md:20` 区段 | `grep -c '都由该基线提供'`；`git diff -U0 -- open-design-mcp.md \| grep -c '都由该基线提供'` | 1；diff 命中 **0**（未被改写） | 满足 |
| 5.1 | `docs/todo/20261126-配置聚合待迁移.md:198`、`:226`–`:261`（§7 八行）；`20261205-现状四问盘点.md:141`、`:219`、`:240`；`20261206-补漏清单.md:77`/`:84`、`:88`（整改补入）、`:217`/`:222`；`20261231-todo项状态汇总.md:44` | `grep -c '已被 \`20261211-config-page-basics\` 撤回'`（按 20261126 / 20261205 / 20261206 / 汇总台账顺序） | **9 / 3 / 4 / 2**（均 ≥ 被改条目数；同面 `grep -c '撤回'` 为 17 / 5 / 9 / 6，两者不可混用） | 满足 |
| 5.2 | 上述被改条目区间 | `awk` 取区间后 `grep -c '待落\|未实现\|未复核'` | `20261205:138-145`=0、`20261205:215-245`=0、`20261206:77-95`=0、`20261206:214-232`=0；`20261126` 的 4 处命中经定位为 SC-10/12/15/16（他包「运行期界面」条目，不在本 spec 边界，design「Out of Boundary·已撤回条目所在盘点文档的其余条目」） | 满足 |
| 5.3 | 三份台账 + 汇总台账 | `grep -c '须另立 spec'` | 9 / 3 / 4 / 1（合计 17 ≥ 3） | 满足 |
| 5.4 | `.kiro/specs/20261203-config-migration-mid/ui-design.md:17-19`；台账各条目同处 | 三行 `grep -c '20261211-config-page-basics/design.md'`；台账 `grep -c '该锚点已失效：原二级页由 \`20261211-config-page-basics\` 撤回'` | 3 行各含指针；失效标注 20261126=9、20261205=1、20261206=1、汇总=1 | 满足 |
| 5.5 | 全仓 | `grep -rn '#组件详情页' docs/ .kiro/specs/ \| grep -v '^\.kiro/specs/20261231-docs-ledger-corrections/' \| grep -v '/task-back/' \| wc -l`；`grep -c '#包详情页 + 配置节' 20261205` | **0**；复合锚点 **0** | 满足 |
| 6.1 | `docs/limits/figma-mcp.md:120` | `grep -n '2026-12-08' figma-mcp.md` / `grep -c '绿档'` | 1 行，写明黄档 2026-12-08 实测取到、绿档待 `E-01`；`绿档`=1 | 满足 |
| 6.2 | 同处 | `grep -c '未实测，待 S13'` / `grep -c 'E-04 黄档读数'` | **0** / **0** | 满足 |
| 6.3 | `docs/limits/cost-panel.md:132` | `grep -c 'width: 100%'` / `grep -c 'max-width:100%'` | **1** / **0** | 满足 |
| 6.4 | 两处条目的「不修的理由」「后果」 | 逐文件 base↔HEAD 计数 | 不修的理由 17/7/7/3/1/0 全部不变；后果仅 `figma-mcp` 18→19、`open-design-mcp` 9→10，+1 落在 U4 新增的 Connectors 条目自身，非对既有条目的替代 | 满足 |
| 7.1 | C4 两份、C9 五处；F1 整改点 `20261206:88` | `grep -o` 提取 C4 句后字符串比对；C9 句式 `grep -c`；五份被改文档 `grep -cE '描述与行列表之间\|简介与行列表之间'` | C4 **逐字相同**；C9 失效标注句式五处一致（20261126/20261205/20261206/汇总/20261203）；五份被改文档旧落位句各 **0**（含 F1 整改后的 `20261206`） | 满足 |
| 7.2 | 改动面 12 文件 | `git -c core.quotepath=false diff --name-only 6df4c53..HEAD \| grep -v '^\.kiro/specs/20261231-docs-ledger-corrections/' \| wc -l`；`grep -cE '^(docs/standards/\|scripts/\|packages/\|docs/projects/internal-contracts/)'` | **12**（= File Structure Plan 去重 12，逐条同名）；敏感面交集 **0** | 满足 |
| 7.3 | 六份 limits | 同上 6.4 的形态计数 + diff 逐行 | 全部就地改写，无新增并列段落 | 满足 |

## 三、跨任务一致性（文档 / 台账 / 旧 UI 契约三处）

| 契约事实 | 文档面 | 台账面 | 旧 UI 契约面 | 结论 |
| --- | --- | --- | --- | --- |
| 配置卡落位 | 六份 8 处同一句 C1 | — | — | 无新旧并存（旧句归零 0/6） |
| 两级页已撤回 | `docs/limits/**` 无相反表述 | 三份台账 + 汇总台账 C6 三要素齐备（撤回 / 现行口径一级整包卡 + `enabled` / 须另立 spec） | `20261203` ui-design 第三列 C9 失效标注 + 替代真源指针 | 三处一致，无「台账已撤回、旧契约仍写待落」的矛盾 |
| 二级页锚点 | 文档面 0 命中 | 台账内锚点改失效标注（同句式） | 三行改稿文件名 + 失效标注 | C9 句式五处逐字一致 |
| Connectors 覆盖面 | `figma-mcp.md:131` 与 `open-design-mcp.md:45` | — | — | 两份逐字相同（字符串比对相等） |

判定：跨任务集成 **一致**。共享事实（落位句、撤回结论、锚点失效句、Connectors 句）各自只有一种表述，未出现 Task A 改新、Task B 留旧的情形。

## 四、设计端到端对齐

| 单元 / 契约 | 落点（改后） | 落点核验 |
| --- | --- | --- |
| U1 落位改写 | 8 处 / 6 文件（见 1.1） | ✅ 计数 8 |
| U2 overlay 槽 | `prompt-hub.md:57` | ✅ order 0 入位、唯一性说法归零、order 12 保留 |
| U3 菜单项 id | `open-in-editor.md:30` | ✅ `workspace.edit`/`workspace.rename` 各 1 |
| U4 Connectors | `figma-mcp.md:131`、`open-design-mcp.md:45` | ✅ 两处各 +1 条目 |
| U5 放行定性 | `figma-mcp.md:115` | ✅ 「主动取舍」就地补入该条 |
| U6 台账改判 | 三份台账 + 汇总台账 N-12 | ✅ 三要素齐备 |
| U7a 台账锚点 | `docs/todo/**` 4 文件 | ✅ `#组件详情页` 0、复合锚点 0 |
| U7b 旧契约锚点 | `20261203/ui-design.md:17-19` | ✅ 3 行均含替代真源指针，`#组件详情页` 0 |
| U8 limits 回填 | `figma-mcp.md:120` | ✅ 黄档已取 / 绿档待取 |
| U9 宽度回填 | `cost-panel.md:132` | ✅ `width: 100%`、无 `max-width` |
| C1 | 6 文件 8 处 | ✅ 逐字采用 |
| C2 | `prompt-hub.md:57` | ✅ |
| C3 | `open-in-editor.md:30` | ✅（措辞落在既有外层括注内，语义与契约一致；见「观测项」） |
| C4 | 两份 MCP 共存节 | ✅ 逐字相同 |
| C5 | `figma-mcp.md:115` | ✅ |
| C6 | 三份台账 + 汇总 | ✅ 三要素 |
| C7 | `figma-mcp.md:120` | ✅ |
| C8 | `cost-panel.md:132` | ✅ |
| C9 | 台账 4 文件 + `20261203` 3 行 | ✅ 句式统一 |

- **File Structure Plan vs 实际**：design 表 22 行按文件去重 12 个；`git diff --name-only 6df4c53..HEAD` 剔除本 spec 前缀后恰 **12 行**，逐条对应 U1–U9（cost-panel / figma-mcp / git-worktree / open-design-mcp / open-in-editor / prompt-hub / 配置页整包配置槽契约 / 20261126 / 20261205 / 20261206 / 20261231 汇总 / 20261203 ui-design）→ **match**。
- **Testing Strategy 对齐**：13 项逐契约判据已逐条实测（C1 拆两级、C6 拆两条）；锚点汇总判据、一致性判据（六份固定集合 + 跨 spec 观测项口径）、共享工作区判据、越界判据、回归判据均按 design 表述执行 → **match**。
- **架构漂移 / 依赖方向**：无新增引用面（未新增跨包链接、未新增文件），事实只从真源单向流入文档 → 无漂移。

## 五、边界审计

| 边界项 | 判据 | 读数 |
| --- | --- | --- |
| `docs/standards/**` 未改 | 敏感面交集 | 0 |
| `scripts/**` 未改 | 同上 | 0 |
| `packages/**` 未改 | 同上 | 0 |
| `docs/projects/internal-contracts/**` 未改 | 同上 | 0 |
| 不新增/删除文件 | `git diff --name-status 6df4c53` | 12 项全为 `M`，无 `A`/`D`（本 spec 自身产物除外） |
| 整改不扩面 | `git diff --name-only 6df4c53 \| grep -v '^\.kiro/specs/20261231-docs-ledger-corrections/'` | 仍 **12** 文件；整改仅动 `docs/todo/20261206-补漏清单.md:88` 一行（+1/−1），未新增文件、未碰其余 11 份 |
| Out of Boundary 台账其余条目 | 逐 diff 行 | `20261126` 仅 SC-01 与 §7 八行；`20261205` 仅 :141/:219-220/:240；`20261206` 仅 A-01/B-01；汇总台账仅 N-12/N-13 两行 |
| 旧 spec 契约改动范围 | `git diff -- 20261203/ui-design.md` | 仅 :17-19 三行（+3/-3），表头与其余行未动 |
| `ui-plus.md` / `plugin-shared.md` 未碰 | 文件面 | 不在 12 文件内 |

判定：**无边界溢漏**。未复用「为让集成更容易」的下游绕法，未引入设计未声明的新共享依赖。

## 六、阻塞任务与 Implementation Notes

- `_Blocked:_` 标记：`grep -c '_Blocked:_' tasks.md` = **0**，无阻塞任务。
- `## Implementation Notes` 节：**不存在**（`grep -c` = 0），无横切遗留结论待处理。
- 任务完成度：叶子任务 1.1–7.2 全部 `[x]`；未勾选项为 8.1 / 8.2 / 8.3（本校验及后续两票本身）与 7 个分组标题行，非缺口。

## 七、观测项（不阻断）

1. **F1 整改后读数**（`docs/todo/20261206-补漏清单.md:88`，改后为 `结论（2026-12-31 改判；原 2026-12-08 的「已落」作废）`）：该文件 `grep -cE '描述与行列表之间|简介与行列表之间'` = **0**（改前 1）；`grep -c 'Settings 页签、Components 之前'` = **1**；条目内「参数段只有 `enabled`」「字段草稿与底部保存行归宿主」「桥仍懒挂载」三处既有事实原样保留，无新增并列段落；该文件「不修的理由」0→0、「后果」4→4 不变；`node scripts/check/r-docs/index.mjs` RC=0。
2. `docs/limits/open-in-editor.md:30` 的 C3 落在既有外层括注内，形成嵌套括注 `（位于宿主 \`workspace.edit\` 100 / \`workspace.delete\` 300 之后（该菜单项图标键仍为 \`workspace.rename\`））`。语义与契约 C3 一致、需求 3.1/3.2 判据均命中；纯排版观感问题，属任务 2.2 已评审接受范围，不影响本特性 GO。
3. `20261126-配置聚合待迁移.md` 的 SC-10/12/15/16 仍含「未复核」，属他包「运行期界面」条目，在 design「Out of Boundary」范围内，按判据不计入本 spec。
4. **F3 跨 spec 观测**：`docs/todo/20261203-配置页迁移差异.md:149` 仍写「整包节由宿主渲染在包描述与行列表之间」（0.4.0 前的落位表述）。该文件属 `20261203-config-migration-mid` 的差异记录，不在本 spec 12 文件面（design Out of Boundary），按需求 7.2 不改；仅登记为跨 spec 观测项。
5. 同类残留（同属边界外，仅登记）：`packages/dsh-figma-mcp/README.md:32` 与 `packages/dsh-open-design-mcp/README.md:24` 仍写「描述与行列表之间的那张卡」；该两处属 `packages/**` 代码面，design Out of Boundary 明确排除，本 spec 不动。

## 八、结论

- **DECISION: GO**
- 未满足需求 ID：**无**
- 需求覆盖：26/26 条验收标准（1.1–7.3）均有改后文档位置与实测判定读数
- 设计对齐：U1–U9 十项、C1–C9 九条契约、File Structure Plan 12 文件、Testing Strategy 六类判据全部落点
- 整改轮次（第 1 轮，评审 `review-8.1.md` REJECTED 后）：F1 改 `docs/todo/20261206-补漏清单.md:88`（A-01 结论行按 B-01 同形改判 + 落 C1 句）、F2 修本文件 §二 5.1 行命令与读数对齐；F3/F4 为 FYI，登记于 §七，不改面
- 证据新鲜度：全部读数产生于整改后的工作区状态（HEAD `337b850` + 一处未提交整改 `20261206:88`）；`pnpm check:all` 于整改后重跑 RC=0（15 项全通过，`/tmp/check-all-8.1.log` mtime 21:43），`node scripts/check/r-docs/index.mjs` 于整改后重跑 RC=0。此后改动面未再变更，8.3 可直接读本证据，无需重跑全量

exit code: 0
