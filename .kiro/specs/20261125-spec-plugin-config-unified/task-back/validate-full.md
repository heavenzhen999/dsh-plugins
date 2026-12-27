# 5.1 全量套件与覆盖矩阵

- `RC=0`；九步全绿。证据：`task-back/verify-full.log`（末行 `check:all 通过（9 项）`）。
- 结论：**`MANUAL_VERIFY_REQUIRED`**。理由与点名见第六节：条款族与三处登记的交付面已闭合，界面实现的承接面 19 屏全部未覆盖，按 `ui-design-gate.md` §八落该结论，承接方登记在 `docs/todo/20261126-配置聚合待迁移.md`。

## 一、全量门禁（九步）

| 步 | 结果 |
| --- | --- |
| lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build | 九项 `ok` |

证据产生于 HEAD `docs(kiro): 20261125 4.2 提交范围核对与白名单纠名`（`1ed31aea`）之后，之后无代码与文档改动；本条断言的新鲜性成立。

## 二、需求 1–16 的实现位与测试位

实现位 = 条款号 + 文件 + 行号（本 feature 的交付物是条款与登记，不是界面实现）；测试位取自 `design.md` 追溯表的「判定载体」列。

| 需求 | 概要 | 实现位（条款 + 文件:行） | 测试位 |
| --- | --- | --- | --- |
| 1 | 配置落包详情页、描述之后条目之前 | CFG-1（docs/standards/2-client-配置项形态.md:14）、CFG-2（docs/standards/2-client-配置项形态.md:24）、CFG-3（docs/standards/2-client-配置项形态.md:34） | 静态：注册键与槽名；spec：页面渲染位置；静态：无自有子槽常量与聚合 Tab 注册；静态：`plugins.row.config` 的 key 形态；spec：停用态下渲染与取值可读 |
| 2 | 每项带「恢复默认」，数量与字段标签相等 | CFG-4（docs/standards/2-client-配置项形态.md:46）、CFG-5（docs/standards/2-client-配置项形态.md:56）、CFG-15（docs/standards/2-client-配置项形态.md:176） | 静态：字面量与计数相等；spec：两态下的禁用属性；spec：点击后未触发写入口；静态：字面量比对 |
| 3 | 无状态徽章，只用按钮启用态表达 | CFG-6（docs/standards/2-client-配置项形态.md:66） | 静态：无徽章字面量；spec：无徽章节点 |
| 4 | 八种形态封闭集 | CFG-7（docs/standards/2-client-配置项形态.md:78）、CFG-8（docs/standards/2-client-配置项形态.md:90） | 静态：控件形态枚举命中白名单；spec：取值域与控件形态一致；spec：不可用态与原因文案；spec：字段数与分组标题出现的关系 |
| 5 | 同形态同几何、标签在上、统一分隔 | CFG-9（docs/standards/2-client-配置项形态.md:100） | 静态：逐项比对宿主字段声明；静态：条款不出现宿主之外的取值来源 |
| 6 | 草稿 + 保存；单保存；失败在左；无放弃 | CFG-10（docs/standards/2-client-配置项形态.md:112） | spec：footer 结构与失败态位置 |
| 7 | 组件须在宿主实现里找到对应声明 | CFG-11（docs/standards/2-client-配置项形态.md:126）、CFG-12（docs/standards/2-client-配置项形态.md:138）、CFG-13（docs/standards/2-client-配置项形态.md:152）、CFG-14（docs/standards/2-client-配置项形态.md:164） | 静态：组件来源目录白名单；静态：无自建结构组件样式；静态：token 用法比对；静态：字号取值集合；静态：圆角取值集合 |
| 8 | 字段类一套；说明标签不用字段类；通用输入非字段专用 | CFG-15（docs/standards/2-client-配置项形态.md:176） | 静态：类名使用与计数相等 |
| 9 | 文案全部取自字典，两类自拟句为例外 | CFG-16（docs/standards/2-client-配置项形态.md:190） | 静态：字面量在字典命中 |
| 10 | MCP 三段固定顺序；测试与状态分两行 | CFG-17（docs/standards/2-client-配置项形态.md:202）、CFG-18（docs/standards/2-client-配置项形态.md:214）、CFG-19（docs/standards/2-client-配置项形态.md:226）、CFG-20（docs/standards/2-client-配置项形态.md:238） | spec：渲染顺序；人工核验（分档属语义判断）；spec：拆分结果与徽章文本相等；人工核验 |
| 11 | 密钥模式遮蔽与切换；集合只列键；原文编辑器不遮蔽 | CFG-21（docs/standards/2-client-配置项形态.md:252） | spec：命中模式后的渲染分支 |
| 12 | 测试用草稿值；失败不动已保存；无连接参数只探环境 | CFG-22（docs/standards/2-client-配置项形态.md:264） | spec：入参断言 |
| 13 | 两层开关独立；保存不改启用；矛盾态禁用并提示；启用字段平级 | CFG-23（docs/standards/2-client-配置项形态.md:276） | spec：保存载荷与矛盾态渲染 |
| 14 | 运行期界面落宿主位、不带复位、命中区下限、状态文案与触发一致 | CFG-24（docs/standards/2-client-配置项形态.md:288） | 静态：槽名与尺寸；人工核验：文案与触发一致 |
| 15 | 条款承载与两处登记；后续 spec 引用条款号 | CFG-1（docs/standards/2-client-配置项形态.md:14）、CFG-25（docs/standards/2-client-配置项形态.md:302） | `check:standards` + 人工核验；人工核验 + `check:standards`；人工核验（提交范围） |
| 16 | 稿子工艺三条 | CFG-25（docs/standards/2-client-配置项形态.md:302） | 人工核验 |

- 实现位：16 个需求主号全部落到具体条款与行号，缺项 0；需求 15 的实现位是三处登记文件本身（见第四节），需求 15.5 是 `Out of Boundary`（提交范围），以 4.2 的核对结论为证据。
- 测试位：25 条的判定方式齐备（静态 / `*.spec.ts` / 人工核验，分诊见 `verify-clauses.md` 第一节）；人工核验四条已重放（同文件第二节）。
- **未满足项（1）**：`R-2-CL-CFG-` 族的自动断言尚未落地——`docs/门禁规范.md:32` 该行状态为「待落地」，判定手段一栏写的是「`check-repo.mjs` 的配置字段扫描段（待补）」。也就是说本族当前的实时把关只有「族登记 + 抬头检查」（`check:standards`），逐条判据要等扫描段补齐后才由门禁执行。这是本 spec 设计内的状态（条款先行、门禁随实现承接落地），不是遗漏。

## 三、跨任务一致性核对

1. **落点口径唯一**：`CFG-1`（`2-client-配置项形态.md:14`）判「配置页落 `plugins.bundle.config` / `plugins.row.config`」，`SURFACE-1′`（`2-client-设置卡与面板形态.md:12`）判「设置卡注册入口只有这一条路」，后者正文三处显式引用 `R-2-CL-CFG-1` 并把槽与 key 形态「按 `R-2-CL-CFG-1` 判」交给前者，两处不并存两种说法。
2. **聚合废除口径唯一**：`CFG-2`（:24）判「聚合配置页与自有配置子槽一律废除」，`SURFACE-1′` 判「不得经聚合注册点注册」，两者判的是同一废案的「页面不存在」与「入口只有一条路」两面，无互相代判、无相反要求。
3. **「恢复默认」的两条反向约束不矛盾**：`CFG-4`（:46）要求配置页每个配置项常驻「恢复默认」，`CFG-24`（:290、:296）要求运行期界面不出现「恢复默认」按钮或该文案。两条判面不同（配置条目的组件树 vs 运行期界面），且 `CFG-24` 的违规形态明确指向「运行期界面里出现」，不覆盖配置页；`CFG-6`（:66）另把「已覆盖」徽章从配置页清出，与 `CFG-4` 的启用态表达互不重叠。

## 四、设计端到端对齐

| `design.md` 的交付面 | 产物落点 | 状态 |
| --- | --- | --- |
| CFG-1 – CFG-25 | `docs/standards/2-client-配置项形态.md`（308 行，25 条） | 齐备，四件齐备对账见 `verify-clauses.md` |
| SURFACE-1′ / 2′ / 3′ | `docs/standards/2-client-设置卡与面板形态.md:12` / `:22` / `:32` | 已改写（3.3） |
| 标准索引登记（3.1） | `docs/standards/README.md` | 已登记 |
| 门禁归属表登记（3.2） | `docs/门禁规范.md:32` | 已登记，状态「待落地」 |
| 落差登记（3.4） | `docs/todo/20261126-配置聚合待迁移.md`（83 行） | 七处登记面齐备 |

## 五、UI 门三处对齐（19 屏 × `_UI:` 标注 × 已改实现文件）

三处对照的读数：`ui-design.md` 在册 19 屏（SC-01 – SC-19）；`tasks.md` 的 `_UI: SC-<n>` 标注 0 处（全文唯一命中在第 5 行的头部说明文字「故无 `_UI: SC-<n>_`」里，是叙述不是标注）；本 spec 改动的实现文件 0 个（`git diff --name-only $(git merge-base master HEAD)..HEAD -- packages scripts` 输出为空，见 `verify-scope.md`）。

| 屏 | 归属 | 契约位置 | `_UI:` 标注 | 已改实现文件 | 结论 |
| --- | --- | --- | --- | --- | --- |
| SC-01 | figma-mcp · 配置页 | `01-figma-mcp.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：figma-mcp 迁移 spec） |
| SC-02 | open-design-mcp · 配置页 | `02-open-design-mcp.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：open-design-mcp 迁移 spec） |
| SC-03 | session-notification · 配置页 | `03-session-notification.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：session-notification 迁移 spec） |
| SC-04 | ui-plus · 配置页 | `04-ui-plus.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：ui-plus 迁移 spec） |
| SC-06 | open-in-editor · 配置页 | `06-open-in-editor.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：open-in-editor 迁移 spec） |
| SC-07 | cost-panel · 配置页 | `07-cost-panel.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：cost-panel 迁移 spec） |
| SC-08 | prompt-hub · 配置页 | `08-prompt-hub.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：prompt-hub 迁移 spec） |
| SC-09 | git-worktree · 配置页 | `09-git-worktree.html#包详情页 + 配置节` | 0 | 0 | 未覆盖（承接：git-worktree 迁移 spec） |
| SC-10 | ui-plus · 运行期界面 | `04-ui-plus.html#运行期界面` | 0 | 0 | 未覆盖（承接：ui-plus 迁移 spec） |
| SC-12 | open-in-editor · 运行期界面 | `06-open-in-editor.html#运行期界面` | 0 | 0 | 未覆盖（承接：open-in-editor 迁移 spec） |
| SC-13 | cost-panel · 运行期界面 | `07-cost-panel.html#运行期界面` | 0 | 0 | 未覆盖（承接：cost-panel 迁移 spec） |
| SC-14 | cost-panel · 实例详情 | `07-cost-panel.html#实例详情` | 0 | 0 | 未覆盖（承接：cost-panel 迁移 spec） |
| SC-15 | prompt-hub · 运行期界面 | `08-prompt-hub.html#运行期界面` | 0 | 0 | 未覆盖（承接：prompt-hub 迁移 spec） |
| SC-16 | git-worktree · 运行期界面 | `09-git-worktree.html#运行期界面` | 0 | 0 | 未覆盖（承接：git-worktree 迁移 spec） |
| SC-17 | git-worktree · Worktree 管理 | `09-git-worktree.html#Worktree 管理` | 0 | 0 | 未覆盖（承接：git-worktree 迁移 spec） |
| SC-18 | git-worktree · 删除确认 | `09-git-worktree.html#删除确认` | 0 | 0 | 未覆盖（承接：git-worktree 迁移 spec） |
| SC-19 | git-worktree · 删除全部结果 | `09-git-worktree.html#删除全部结果` | 0 | 0 | 未覆盖（承接：git-worktree 迁移 spec） |

- 19 行全部有结论，0 屏空缺；19 屏全部「未覆盖」，与任务书预期的结果一致。
- 按 `.kiro/settings/rules/ui-design-gate.md` §八，三处对照出现未覆盖屏即落 `MANUAL_VERIFY_REQUIRED`，并在 `docs/todo/20261126-配置聚合待迁移.md` 有对应的承接登记行（3.4 已登记，含 19 屏编号与「实现由各插件迁移 spec 承接」）。

## 六、结论

`MANUAL_VERIFY_REQUIRED`。未满足项两条，都不构成本 spec 的交付缺陷，但都会让「本 feature 可交付」这个断言不能直接判 GO：

1. **界面实现承接未开始**：19 屏（SC-01 – SC-19）全部未覆盖，本 spec 的 `Out of Boundary` 明确不含配置页实现与稿子本体，故按 UI 门规则落人工核验，承接方逐屏登记在 `docs/todo/20261126-配置聚合待迁移.md`。点名的需求域：1（配置页落点与呈现）、2（恢复默认按钮与计数）、3（无覆盖徽章）、4（字段形态）、5（几何与分隔）、6（草稿与保存）、8（字段类与说明标签）、9（文案取字典）、10（MCP 三段落点与状态句）、13（两层启用开关）、14（运行期界面）——这些需求的判据都落在界面实现上，实现未开始即无法由门禁或人工核验取得绿证。
2. **本族自动断言待落地**：`R-2-CL-CFG-` 行在 `docs/门禁规范.md:32` 的状态是「待落地」，逐条判据现在只有条款文本与人工核验，没有 `check-repo.mjs` 的扫描段兜底。补段属于门禁实现工作，由后续承接任务完成。
