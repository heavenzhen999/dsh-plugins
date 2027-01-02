# 实现计划

> **执行期前置**：当前工作区已具备 `node_modules`（`node_modules/.bin/vitest` 存在），`node scripts/check/r-docs/index.mjs` 实测 `RC=0`；若在干净工作区开工，先跑 `pnpm install --frozen-lockfile` 再进入 7.2 / 8.1。
>
> **并行说明**：1.2 与 3.1 / 3.2 / 4.1 / 4.2 共用 `docs/limits/*.md`，文件面重叠，故均不标 `(P)`、按顺序执行。只有 5.2 与同组 5.1 的文件面完全不相交，才标 `(P)`；6 要和 5.1/5.2/5.3 的撤回结论逐字一致，声明依赖、不标 `(P)`。
>
> **跨 spec 边界**：`docs/limits/ui-plus.md` 属非规则 07（`20261231-ui-plus-selector-migration`）的文件面，本 spec 不碰；本 spec 的落位计数据此只覆盖下方六份文件。`docs/todo/20261231-todo项状态汇总.md` 由本 spec 作**单写者**，但只回填 N-12 / N-13 两行——N-01、N-14、N-16 等其它 spec 的状态由主控在对应 spec 收口后统一回填，本票不得提前声称完成。各 spec 可能在**各自独立 worktree** 执行：全量门禁与 `git diff` 读数一律按**本 spec 文件面归属**判定，他 spec 的改动不计入、也不阻断本 spec。
>
> 本 spec 的交付物全部是文档与台账改写，无代码面。`tasks-generation.md` §8「只聚焦代码、排除文档任务」的前提是「交付物为代码」；此处按该条的意图（排除部署、用户测试、市场活动）执行，把每处文档改写当作本 spec 的实现单元，并在每个任务里给出可观察的文本判据。

- [ ] 1. 配置卡落位表述统一

- [x] 1.1 配置槽契约的落位句改为宿主 0.4.0 口径
  - 把 `docs/projects/配置页整包配置槽契约.md` 第 10 行的落位描述改写为契约 C1 的措辞，只替换落位子句，保留槽名、适用对象清单与「配置页只有一级」的结论。
  - 不得顺带把「其余文档不得复述本文，只链接本文」改成执行动作——复述关系不在本 spec 边界内。
  - 可观察完成：该文件内 `描述与行列表之间` 计数为 0，`Settings 页签、Components 之前` 计数为 1，其余句子与改前逐字一致（除该子句）。
  - _Boundary: U1 落位改写_
  - _Requirements: 1.1, 1.3_

- [x] 1.2 五份 limits 的落位表述同步到同一措辞
  - 按 design 的文件面表逐处改写：cost-panel 1 处、open-in-editor 2 处、git-worktree 1 处、open-design-mcp 2 处、figma-mcp 1 处；同篇出现多次的必须逐处改到，不得只改首处。
  - 每处只动落位子句，保留槽 key、配置命名空间、卡序由宿主决定、包内不自绘卡头等既有事实。
  - 可观察完成：五份文件各自 `描述与行列表之间|简介与行列表之间` 计数为 0；五份合计 `Settings 页签、Components 之前` 计数为 7；五份与契约文档合计为 8。
  - _Boundary: U1 落位改写_
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 2. 触发面与菜单标识的事实更正

- [x] 2.1 prompt-hub 的 overlay 槽条目说法改为与宿主 slash 菜单共存
  - 把 `docs/limits/prompt-hub.md` 第 57 行的尾句改写为契约 C2：写明宿主 slash 菜单常驻同槽 order 0、本包浮层与它同槽共存。
  - 同段前半句「独立 item、order 12、与上游按钮不重叠」原样保留，不因去掉唯一性说法而删除。
  - 可观察完成：该文件 `该槽只有本包一个条目` 计数为 0；`order 0` 计数为 1；`order 12` 计数仍为 2。
  - _Boundary: U2 overlay 槽共存_
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 2.2 open-in-editor 的宿主工作区菜单项标识改为 workspace.edit
  - 把 `docs/limits/open-in-editor.md` 第 30 行的宿主菜单项 id 由 `workspace.rename` 改为 `workspace.edit`，并按契约 C3 在同处补括注「该菜单项图标键仍为 `workspace.rename`」。
  - 不把图标键一并改成 `workspace.edit`；不改该条目的 target、order 400、resolve 行为与失效后果描述。
  - 可观察完成：该文件 `workspace.edit` 计数为 1 且出现在 order 括注内；`workspace.rename` 计数为 1 且只出现在图标键括注中。
  - _Boundary: U3 宿主菜单项 id_
  - _Requirements: 3.1, 3.2_

- [ ] 3. 两份 MCP limits 的事实补充

- [x] 3.1 两份 MCP limits 补官方 Connectors 的覆盖面
  - 在 `docs/limits/figma-mcp.md` 与 `docs/limits/open-design-mcp.md` 各自的「共存与冲突结论」节各加一条契约 C4：官方 Connectors 只列 profile 中模块为 `@deepseek-ai/dsh-mcp-manager/server` 的配置行，不列运行时 `mcpManager.register()` 注册的服务器，也不提供工具白名单过滤。
  - 两处句式一致；不新增跨包链接；不写 `plugins.bundle.settings`；不改 `open-design-mcp.md:20` 现有的版本归属表述（「全仓统一值，下界即本仓唯一的宿主兼容基线……都由该基线提供」）。
  - 可观察完成：两份文件各 `dsh-mcp-manager/server` 计数为 1、`mcpManager.register` 计数 ≥1；两份 `plugins.bundle.settings` 计数为 0；`open-design-mcp.md` 的 `都由该基线提供` 计数仍为 1（改前实测 1）。
  - _Boundary: U4 Connectors 覆盖面_
  - _Requirements: 4.1, 4.2, 4.4, 4.5_

- [x] 3.2 figma limits 写明写操作一律放行是主动取舍
  - 在 `docs/limits/figma-mcp.md` 第 115 条（写能力破坏性且不设审批）内就地补契约 C5 的定性：这是主动取舍，`tools/pre-execute` 只保留委托、不拦截本包工具。
  - 不新建条目、不重排该节顺序；原「撤销手段只有 Figma 自身的 undo」等后果句保留。
  - 可观察完成：该文件 `主动取舍` 计数为 1 且落在第 115 条所在段落内；该节条目数（以行首 `- **` 计的条目）与改前一致。
  - _Boundary: U5 figma 放行定性_
  - _Requirements: 4.3_

- [ ] 4. docs/limits 两处现状回填

- [x] 4.1 figma limits 的状态判据条目按实测回填
  - 把 `docs/limits/figma-mcp.md` 第 120-121 行跨行的「未实测，待 S13（E-04 黄档读数）」改为契约 C7：黄档（`plugin-disconnected`＝「桥已起但插件未连」）已于 2026-12-08 实测取到，待取的是绿档「已连接」（`E-01`）。
  - 保留该条目不修理由里的四态枚举与「不逐个核对上游工具清单」的结论；不改同一节其它条目。
  - 可观察完成：该文件 `未实测，待 S13` 与 `E-04 黄档读数` 计数均为 0；含 `2026-12-08` 与 `绿档`；该节条目数与改前一致。
  - _Boundary: U8 limits 状态回填_
  - _Requirements: 6.1, 6.2, 6.4_

- [x] 4.2 cost-panel limits 的额度条宽度按实现回填
  - 把 `docs/limits/cost-panel.md` 第 131-133 行的宽度口径改为契约 C8：额度条卡按 `width: 100%` 跟随槽位、无 `max-width` 护栏（依据 `instance-strip-card.module.css` 的 `width: 100%`）。
  - 保留该条目对折叠态、A-05 裁决与 `20261117-cost-panel-strip-width.md` 的引用；不改同节其它条目。
  - 可观察完成：该文件 `max-width:100%` 计数为 0；`width: 100%` 计数 ≥1；该节条目数与改前一致。
  - _Boundary: U9 limits 宽度回填_
  - _Requirements: 6.3, 6.4_

- [ ] 5. 两级详情页旧台账撤回与台账面锚点失效

- [x] 5.1 配置聚合台账的 Figma 两级页条目改判为已撤回
  - 改写 `docs/todo/20261126-配置聚合待迁移.md` 的 §6 SC-01 条目（第 198 行起）与 §7 的八行（第 222 行起）：按契约 C6 三要素就地改判为「已被 `20261211-config-page-basics` 撤回 / 现行口径是一级整包卡 `registerBundleConfigPage` 加卡内 `enabled` 字段 / 后续如要再做两级页须另立 spec」。
  - §7 八行里的 `xx.html#组件详情页` 锚点按契约 C9 改为稿文件名 + 失效标注并指向 `20261211-config-page-basics/design.md`；只动被点名的条目，不动同文件其它 §。
  - 可观察完成：该文件 `#组件详情页` 计数为 0；`20261211-config-page-basics` 计数 ≥9；被改条目内 `未复核`、`待按新锚点复核` 归零；`须另立 spec` 出现。
  - _Boundary: 台账面 20261126（§6 SC-01、§7 八行）_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 5.2 (P) 现状盘点与补漏清单的 Figma 两级页条目改判为已撤回
  - 改写 `docs/todo/20261205-现状四问盘点.md` 的三处：§3.1「真实缺口」的 figma-mcp 条（第 141 行「缺口：两级详情页未实现」）、§4.3 P0 段（第 219-220 行）与 §5 第 3 条（第 240 行），均按 C6 三要素改判，把「未实现」「要么开 spec 接 `DECISION-two-level`」改为已撤回、须另立 spec。
  - 改写 `docs/todo/20261206-补漏清单.md` 的 A-01（第 77 行起，标题与「应然 = 两级导航」段）与 B-01（第 223 行「改指」、第 228 行结论）：按 C6 改判，锚点按 C9 标注失效。
  - 不动同文件其它编号条目；`20261205` 第 220 行的 `#包详情页 + 配置节` 复合锚点随之归零。
  - 可观察完成：两份文件内 `#组件详情页` 与 `#包详情页 + 配置节` 计数均为 0；`20261211-config-page-basics` 在 `20261205` 与 `20261206` 各出现 ≥3 次；`20261205` 内 `两级详情页未实现` 计数为 0；A-01 条目标题不再含「已裁：改实现」。
  - _Boundary: 台账面 20261205（:141、:219-220、:240）与 20261206（A-01、B-01）_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 5.3 汇总台账的 N-12 / N-13 两行按纠偏后的实际状态回填
  - 改写 `docs/todo/20261231-todo项状态汇总.md` 第 44 行（N-12）与第 45 行（N-13）：N-12 行不再写「部分 `ui-design.md` 仍引用已不存在的 `#组件详情页`」，N-13 行不再把 figma 黄档与 cost-panel `max-width` 列为待纠偏。
  - 本 spec 是这份汇总台账的单写者，但只回填这两行；N-01、N-14、N-16 等其它 spec 的状态由主控在对应 spec 收口后统一回填，本票不得提前声称完成，也不改同文件其它编号行。
  - 可观察完成：该文件 `#组件详情页` 计数为 0；N-12 与 N-13 行内出现纠偏结论与落点（`20261211-config-page-basics` 与 `2026-12-08`），`max-width: 100%` 在该行内归零；其它编号行逐字未变。
  - _Boundary: 汇总台账（N-12、N-13 两行）_
  - _Depends: 4.1, 4.2, 5.1, 5.2_
  - _Requirements: 5.1, 5.2, 6.1, 6.3, 7.1_

- [x] 6. 把旧 UI 契约的三处屏锚点改为失效标注
  - 改写 `.kiro/specs/20261203-config-migration-mid/ui-design.md` 第 17-19 行的「稿子节点」列：去掉 `.html#组件详情页`，改为稿文件名 + 契约 C9 失效标注，并同处给出替代真源 `.kiro/specs/20261211-config-page-basics/design.md`。该表只有四列（ID / 名称 / 稿子节点 / 需求覆盖），没有状态/备注列，不得加列或改表头。
  - 该文件的屏清单结构、覆盖矩阵、屏明细与其余屏行一律不动；不改 spec.json、requirements.md、design.md、tasks.md。
  - 可观察完成：该文件 `#组件详情页` 计数为 0，三行各含 `20261211-config-page-basics/design.md` 指针；`git diff` 显示该文件只改到第 17-19 行。
  - 契约 C9 的措辞取自 design 的契约表；本任务须在台账面（5.1 / 5.2 / 5.3）落地后执行，以免同一锚点的失效标注与撤回结论出现两种写法。
  - _Boundary: U7b 旧契约锚点（`20261203` 的 ui-design 第三列）_
  - _Depends: 5.1, 5.2, 5.3_
  - _Requirements: 5.4, 5.5_

- [ ] 7. 口径一致性收口与越界核对

- [x] 7.1 跨文档口径一致性核对
  - 核对六份配置槽文档的落位措辞完全一致：命中集合恰为六份文件、合计 8 处；`docs/limits/ui-plus.md` 属非规则 07 的文件面、不在本 spec 判定集合内（若该文件出现 C1 措辞，只登记为跨 spec 观测项，不算本 spec 违规）。
  - 核对同一事实在各文档间不出现新旧并存：`docs/limits/**` 内不再有旧落位句；**被改条目内**不再有待落/未复核结论（同文件其它包条目不在判定面）；两份 MCP 的 Connectors 句逐字一致。
  - 全仓锚点汇总（需求 5.5）：`grep -rn '#组件详情页' docs/ .kiro/specs/` 的结果先剔除前缀 `.kiro/specs/20261231-docs-ledger-corrections/`（本 spec 自身的任务文本与取证引用）与 `.kiro/specs/**/task-back/**` 回执，剩余命中集合为空。该模式同时覆盖 `xx.html#组件详情页` 与裸 `#组件详情页` 两种写法（`20261206:228` 与汇总台账 N-12 行属裸形态）。
  - 可观察完成：一条 grep 命令给出上述计数并全部符合期望，读数记录到任务回执。
  - _Boundary: 跨 U1–U9 一致性_
  - _Requirements: 1.3, 7.1_

- [x] 7.2 越界核对与门禁回归
  - 取 `git diff --name-only <任务起点>..HEAD` 的改动文件集合，先剔除本 spec 自身产物前缀 `.kiro/specs/20261231-docs-ledger-corrections/`（`tasks.md`、`task-back/*` 属交付物、不计入改动面），剩余集合应等于 design `File Structure Plan` 去重后的 **12 个被改文件**；该集合与 `docs/standards/**`、`scripts/**`、`packages/**`、`docs/projects/internal-contracts/**` 的交集必须为空。
  - 若与他人共享同一 worktree，先按文件面归属剔除他 spec 的改动再比对，不得把他人提交算作本 spec 越界。
  - 确认每处被改条目仍保留原有「不修的理由」「后果」登记形态，未被新增并列段落替代。
  - 可观察完成：越界集合为空；`node scripts/check/r-docs/index.mjs` 与 `pnpm check:all` 的失败项经逐项归属判定后、属本 spec 文件面的失败为 0（他 spec 的并行中间态失败按 `docs/规范维护.md` §6.4 在同一条回执登记，不计入本 spec 阻断）；两项读数记录到任务回执。
  - _Boundary: 跨 U1–U9 越界与回归_
  - _Requirements: 7.2, 7.3_

- [ ] 8. 收尾：特性级校验

- [x] 8.1 全量套件与覆盖矩阵
  - 跑一次 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单（按「本 spec 文件面 / 他 spec 中间态」两组归属），末行为退出码
  - 逐条给出需求 ID 的实现位（改后的文档与行）与判定命令，列出未满足项
  - 跨任务一致性核对：同一契约在文档、台账与旧 UI 契约三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的 U1–U9 与 C1–C9 在改动中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3_

- [x] 8.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后改动面无变更；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量门禁结果、需求覆盖、跨任务一致性、设计对齐；文档类特性无运行时冒烟，该要件以「读改后文本」代替并写明替代理由
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 8.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐契约计数按需附上
  - 确认 8.1、8.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## 验证证据

| 证据 | 内容 | 读数 |
| --- | --- | --- |
| `task-back/validate-full.md` | 8.1 全量门禁与需求覆盖矩阵（1.1–7.3，26/26）、跨任务一致性、设计 U1–U9 / C1–C9 / File Structure Plan 对齐 | 首行 `RC=0`、失败清单 0/0；末行 `exit code: 0`；判定 `GO` |
| `task-back/verify-completion.md` | 8.2 `FEATURE_GO` 完成断言与六项要件逐条一线证据 | `STATUS: VERIFIED`、`GAPS: 无`；读同一份 8.1 证据，未重跑全量 |
| `task-back/verify-8.3.md` | 8.3 证据落盘与复核：同一证据归属链、C1–C9 逐契约计数复跑、复跑命令与结果 | 首行 `RC=0`、失败清单 0/0；末行 `exit code: 0` |

复跑命令（期望 `RC=0`）：

- `pnpm check:all` — 全量门禁，期望 `check:all 通过（15 项）`，证据读数取自 `/tmp/check-all-8.1.log`（`21:43`），代码与文档面自证据产生后无变更，不重复跑全量
- `node scripts/check/r-docs/index.mjs` — 文档门禁，期望 `check:docs通过（扫描 12 项）`
