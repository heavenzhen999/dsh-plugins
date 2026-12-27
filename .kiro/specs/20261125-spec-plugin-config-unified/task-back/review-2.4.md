## 复核（第一轮）

**Verdict**: NEEDS_WORK

### 票面逐项对照

1. **CFG-11（票面 bullet 1：组件类可指、十类同源、字段样式按 CFG-9 自持不算自造结构组件）——对不上（与 CFG-15 互斥，见必改 1）。**
   手段：在 installed primitives 里逐类取声明（`grep -nE '^\.[a-zA-Z-]+' <PKG>/lib/{Button,Tag,StateDot,Toast,Modal,SegmentedTabs,Menu}.module.css`），并全库扫 `.empty` / `.table` / `progress`；期望：十类中七类逐类有同名类，空态/表格/进度零通用类。读数：七类逐类命中（`.button` / `.tag` / `.dot` / `.toast` / `.dialog` / `.tab` / `.item` / `.list`），`.empty` 只在 TerminalBlock/WebBlock/SearchBlock，表格只有 markdown 内的 `.tableScroll`（另有 `.tableFill`），`progress` 零声明——这一句成立。但 CFG-11 末句「字段样式本身按 `R-2-CL-CFG-9` 自持」与 CFG-15「包内不另立同角色的类」互斥，见硬伤 1。

2. **CFG-12（票面 bullet 2：六档逐档可指、正文档 13、下限 12、不收 11 与 12.5）——对得上。**
   手段：`grep -oE -- '--dsw-font-[a-z0-9-]+-font-size:[[:space:]]*[0-9.]+px'` 取宿主 token 表声明值；期望：六档 `12/13/14/16/20/24` 逐档有声明，`11` 在 token 族但低于下限，`12.5` 在 token 表零声明。读数：px 常量去重 `11(2) / 12(6) / 13(2) / 14(2) / 16(3) / 20(1) / 24(1)`；六档逐档行号 189 / 196 / 203+210 / 224 / 238 / 252；`12.5` 在 token 表 0，宿主页面包 11 处（`.crumb` 等）。条款内 `需求 <数字>` 零命中。

3. **CFG-13（票面 bullet 3：圆角取宿主既有取值、六档全量并入、不得引入未声明取值）——对得上。**
   手段：`grep -nE -- '--dsw-radius-[a-z]+:' ui-theme/src/styles/base.css`，再对宿主全量 `packages/client` 去重；期望：恰六条、无第七支。读数：6 条（`base.css:18–23`：4/8/12/16/20/28），宿主全量去重仍 6 支。`0` / `inherit` 写成例外、`999px` / `50%` 明写「不是档位」，没有被写成档位。

4. **CFG-14（票面 bullet 4：填色取亮档、文字取深档、弱化色不用于文字、token 名取自 host-decl）——对不上（词表不全，实测依据可被一条命令推翻，见必改 2）。**
   手段：`grep -rhoE -- '--dsw-alias-state-[a-z-]+' ui-theme/src/styles/design-platform.css | sort -u`；期望：条款列出的亮档/深档/中间档与宿主声明一一对应。读数：13 支，含 `--dsw-alias-state-done-primary` 与 `--dsw-alias-state-error-secondary`，条款与实测依据均未收（且称 error/idle 只有 `-primary`）。宿主自身用深档写 `border-color`（`fields.module.css:121/130`）、用 `--dsw-alias-label-dimmed` 写 `.input::placeholder`（`Input.module.css:36–37`）：这两处条款已在派生约束里豁免（边框/聚焦环不在判定面、`::placeholder` 除外），**不会误红**，判过。

5. **CFG-15（票面 bullet 5：字段类一套、说明性标签不用字段标签类、通用输入控件只用于非字段场景、两处计数相等）——对不上（与 CFG-11 互斥，见必改 1）；计数条款与 CFG-4 的互指成立。**
   手段：读 CFG-4 条款是否把计数指给 CFG-15、读 CFG-15 是否把按钮态指回 CFG-4；期望：两条逐字互指。读数：`:48`「页面内「字段标签数 = 恢复默认按钮数」的计数相等由 `R-2-CL-CFG-15` 判」；`:194`「复位按钮按 `R-2-CL-CFG-4` 判存在与启用态，本条只判两处计数相等」——成立。8.2 / 8.3 的判据（说明性标签、通用 `Input`）在条款与判定方式里都有落点。8.1 的落点受必改 1 影响。

6. **可观察完成 ①（CFG-12 / CFG-13 档位逐档回溯宿主声明，host-decl 的集合能被判定方式行逐项指到）——对得上（有保留）。**
   手段：逐档取 token 名与声明行、取 `base.css` 六档；期望：host-decl 5.1 / 6.1 的每一档都能在宿主源码指到。读数：6 档字号（189/196/203+210/224/238/252）+ 6 档圆角（18–23）全部可指；判定方式以宿主声明为输入（CFG-13 直指 `base.css`），档位清单写在条款内、逐档带 token 名。保留：判定方式行本身不重列六档/六值（清单在条款），见建议 4。

7. **可观察完成 ②（CFG-12 含 CFG-13 / CFG-14 正文内不出现 `需求 <数字>` 规划坐标）——对得上。**
   手段：`grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec' docs/standards/2-client-配置项形态.md`；期望：RC=1、零输出。读数：RC=1、零输出。另 `暂不收录` 零命中。

8. **_Boundary（CFG-11 – CFG-15）——对得上。**
   手段：`grep -nE '^## R-2-CL-CFG-'`；期望：1–15 连续、本票只增 11–15。读数：14/24/34/46/56/66/78/92/104/118/**134/148/164/178/192**（1–15 连续）。手段：`grep -nE '^### '`；期望：A–D 四个组标题、`###` 层级低于 `##` 条款。读数：12/44/76/132。

9. **需求子条覆盖——7.1 / 7.2 / 7.6 / 7.7 对得上；7.4 / 7.5 对不上（词表缺口，见必改 2）；8.2 / 8.3 对得上；8.1 对不上（见必改 1）。**
   手段：逐条把需求子条与条款/判定方式/违规形态对照，取条款内可判的判据；期望：每条都能指到至少一处条款判据且无互斥。读数：7.1 / 7.2 → CFG-11（空态/表格/进度按「无声明即不得出现」处理，与需求 7.1 的「找不到声明不应当出现」同向）；7.6 → CFG-12；7.7 → CFG-13；8.2 / 8.3 → CFG-15；7.4 / 7.5 → CFG-14（主体成立，词表不全）；8.1 → CFG-15（与 CFG-11 末句互斥）。

10. **五段式与「判定方式有期望值」——对得上。**
    手段：`grep -c` 五个段标签，并逐条读 D 组判定方式是否带「期望：」；期望：D 组五条各自五段齐、每条判定方式有期望值；读数：全文件 `**条款**` 15 / `**派生约束**` 5 / `**违规形态**` 5 / `**判定方式**` 15 / `**实测依据**` 15，D 组五条判定方式逐条有「期望：」。D 组无人工核验条款，故无「核对步骤 + 期望值」两项的条目。

11. **纯追加、C 组未被碰——对得上（唯一可得证据形态已核）。**
    手段：`git diff --numstat` + `git diff -U0 | grep '^-' | grep -v '^---' | wc -l` + hunk 头；期望：新增行 >0、删除行 0、唯一 hunk 落在第 41 行。读数：`162 0`、删除 0、唯一 `@@ -40,0 +41,162 @@`。手段：C 组标题/条款位置与 CFG-10 末行；期望：76/78/92/104/118、CFG-10 实测依据止于 128、`:130` 分隔线、`:132` D 组。读数：一致；`wc -l` = 202（162 是 numstat 的新增行数，不是文件总行数）。B/C 未提交，`git diff` 对 HEAD 的单一 hunk 无法单独切出 D——本票「只追加 74 行」由 `202 − 128`（review-2.3 第三轮在同一工作树的 128 行基线）与位置不变佐证。

### 硬伤（必改）

1. **CFG-11 与 CFG-15 对「字段样式」的口径互斥，同一页面会得到两种判法。**
   - 位置：`docs/standards/2-client-配置项形态.md:136`（CFG-11 条款）「字段样式本身按 `R-2-CL-CFG-9` 自持（取值对齐宿主声明），不算自造结构组件。」；`:194`（CFG-15 条款）「配置字段的样式只来自宿主同一组字段类（`settings-form/fields.module.css` 的 `.field` / … 等），单页不得自定义字段样式：字段容器、字段标签、取值控件、字段说明的类都由宿主字段类承载，包内不另立同角色的类。」
   - 为什么是硬伤：照字面，包内自持字段样式、取值等于宿主声明的那套实现在 CFG-9（只判「不等即违规」）与 CFG-11 下合规，在 CFG-15 下却因「包内不另立同角色的类」判违规；CFG-15 的计数条款又写「带包内同角色类的标签节点同样计入，并先按自建字段类判违规」，把 CFG-11 放行的实现直接打成违规。同一结构两条相反结论，判定无唯一解，不是措辞问题。该张力在 `design.md:373`（CFG-11）与 `design.md:426–428`（CFG-15）、`research.md:95`「字段自持（取值对齐宿主声明）」之间已存在，实现者原样落盘、未在回执里登记冲突。
   - 建议改法：二选一，不能并存。推荐（改动最小、且与 requirement 8.1 的「包内不另立同角色的类」一致）把 CFG-11 末句改成纯排除：「字段样式不在本条判定面：类来源归 `R-2-CL-CFG-15`、几何取值归 `R-2-CL-CFG-9`；字段样式不计入本条的结构元素。」删去「自持」二字。若 design 的「字段自持」才是目标，则 CFG-15 须改写为「全仓一套字段类（宿主字段模块或共享字段模块二选一，不得混用）」并回写 design / requirements 8.1 的读法——这是 design 层取舍，不能在标准里两说并存。

2. **CFG-14 的语义色词表漏 `--dsw-alias-state-done-primary`，且「error 与 idle 只有 `-primary`」与宿主实际不符。**
   - 位置：`:180`（条款）「深档是 `--dsw-alias-state-business-primary` / `--dsw-alias-state-success-primary` / `--dsw-alias-state-warn-primary` / `--dsw-alias-state-error-primary` / `--dsw-alias-state-idle-primary`」；`:182`（派生约束）「error 与 idle 只有深档、没有亮档」；`:188`（实测依据）「`error` 与 `idle` 只有 `-primary`」。
   - 为什么是硬伤：宿主 `ui-theme/src/styles/design-platform.css` 实有 `--dsw-alias-state-done-primary`（:287，深色段 :439）与 `--dsw-alias-state-error-secondary`（:289，深色段 :441）；一条 `grep -rhoE -- '--dsw-alias-state-[a-z-]+' … | sort -u` 即推翻「error 与 idle 只有 `-primary`」，属可被一条命令推翻的 token 名读数。条款的「深档是 …」是封闭枚举，done 状态的文字档因此既不进深档清单、也不进任何违规项：实现者按「未列即违规」会把它误红，按清单实现又会漏掉 done 填色的禁止方向；与需求 7.4「作文字取深档」对 done 状态没有落点。`host-decl.md:189/193` 同错，取证底稿的缺口被原样带入条款。
   - 建议改法：深档清单补 `--dsw-alias-state-done-primary`（注明 done 无亮档、不作填色，理由同 error/idle）；把「error 与 idle 只有 `-primary`」改成「error 有 `-primary` / `-secondary`、无 `-tertiary`；idle 只有 `-primary`；另有 done 的 `-primary`」；`:188` 实测依据同步，并把一条可复跑的命令与完整 token 名单写进去。

3. **CFG-11 实测依据「宿主组件只用到 `Switch` 与 … `Menu`」与仓内事实不符，且与本文件 CFG-7 的实测依据自相矛盾。**
   - 位置：`:144`「本仓面：…宿主组件只用到 `Switch` 与经共享下拉组件包装的 `Menu`」；对照 `:88`（CFG-7 实测依据）「…`ModelBadgeMode` 三选一用宿主 ui-primitives 的分段控件（`SegmentedControl`，取值域是有限集合…）」。
   - 为什么是硬伤：`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx:22` 的 import 就是 `{ SegmentedControl, Switch }`（:94 使用），一条 grep 即推翻「只用到 Switch 与 Menu」；这句会把迁移面收窄到两件，漏掉 CFG-7 已判为八种之外的宿主 `SegmentedControl`。同一文件的两处实测依据给出互斥的现状描述，按本族「类名/组件名读数不得被一条命令推翻」的口径记必改。
   - 建议改法：改成按实际列举（如「宿主组件用到 `Switch`、共享下拉包装的 `Menu`；ui-plus 设置卡另用 `SegmentedControl`，按 CFG-7 已判为八种之外」），或明确限定这句只描述「不引分段控件的包」并给出包名单；不要用「只用到」这种全量断言。

### 建议（不阻塞）

1. `:138` / `:144`「表格只有 markdown 文本组件里的滚动容器类（`.tableScroll`）」——同一 `MarkdownText.module.css` 还有 `.tableFill`（:239 `.tableFill table`）。「无通用表格类」的结论不受影响，但「只有」可被一条 grep 推翻；建议写成「`.tableScroll` / `.tableFill`，均随 `MarkdownText` 渲染、不可单独取用」。
2. `:152`「`11` 档…界面文案不用它」——宿主机内确有 11px 的界面文字（`Tag.module.css:10` 的 `.tag`、`Menu.module.css:144/205/246` 的 11px、`ShortcutKeys.module.css:20` 的 tooltip）。正文已规定宿主组件内部声明不回溯，不会误判；但建议删去「界面文案不用它」，只留「低于本条下限 12」这一条判据，免得读者以为宿主没有 11px 界面文字。
3. `:186`（CFG-14 判定方式）「`color` 命中任一 `*-tertiary` 即违规」与同段「可读文字档 `--dsw-alias-label-primary` / `-secondary` / `-tertiary` … 不在违规面」自相矛盾：按首句机械实现会把它自己规定的 `--dsw-alias-label-tertiary`（宿主 `.hint` / `.input:disabled` 的取法）判红，靠后半句例外才救回。建议把首句限定为 `--dsw-alias-state-*-tertiary`（label-* 例外随之可删），一条判据只留一个读法。
4. `:158`（CFG-12）/`:172`（CFG-13）的判定方式要读宿主 `ui-theme` 的 `gradient-shadow-text.css` / `base.css`，但该包不在本仓 `node_modules`（`ls node_modules/.pnpm | grep ui-theme` 零命中；已安装包内也没有 `--dsw-font-*` / `--dsw-radius-*` 声明），条款未写宿主源的解析规则。建议补一句宿主源取法（环境变量 / 宿主 checkout 路径约定，读不到即非零退出码），或把六档抄本落进仓内夹具、以抄本为输入并保留「抄本 == 宿主声明」的核对步骤；否则门禁在无宿主 checkout 的环境里恒非零。
5. `:136`（CFG-11 条款）「按钮、标签、状态点、提示条、空态、表格、弹窗、Tab、菜单、进度一律取宿主渲染」与 `:138` 派生约束「空态、表格、进度…不得出现在配置页」读起来相反。建议把条款首句拆成「七类取宿主渲染；空态/表格/进度在宿主补齐通用类前不得出现在配置页」，别让「一律」误导读者去找宿主的空态组件。
6. `:194`（CFG-15）的计数对象只写「配置项节点内的字段标签」，未点名 CFG-7 的「只读展示」项是否各计一个标签/一个复位按钮；若沿用 CFG-4「每项常驻按钮」则一致，但只读展示项复位无意义。建议在 D 或 B 侧点名，免迁移时因只读项无按钮被判计数不等。
7. `:7`（抬头「判定方式口径」）仍只写 A 组的「注册点槽名字面量与 key 形态 + 渲染位置/重复注册/停用态取值」；D 组的样式面扫描（字号/圆角/语义色/字段类）与 CFG-15 的计数用例未被括注覆盖。建议留给 2.7 全族收口时改述，本票不阻塞。

### 前提核对（读数原文）

- 编号：`grep -nE '^## R-2-CL-CFG-'` → 15 行，位置 14 / 24 / 34 / 46 / 56 / 66 / 78 / 92 / 104 / 118 / **134 / 148 / 164 / 178 / 192**，1–15 连续；D 组五条在 134–202。
- 组标题：`grep -nE '^### '` → 12 / 44 / 76 / 132（A/B/C/D），`##` 条款在 14 起，层级正确（`###` 先于其条款、低于条款标题）。
- 行数口径：`wc -l` = **202**；`git diff --numstat` = **`162 0`**（162 是新增行数，不是文件总行数）；`git diff -U0 | grep '^-' | grep -v '^---' | wc -l` = **0**；hunk 唯一 = **`@@ -40,0 +41,162 @@`**。
- C 组未动：`### C 形态与写入` :76；CFG-7/8/9/10 :78/92/104/118；CFG-10 实测依据止于 :128；:130 `---`；:132 `### D`。2.4 只从 129 之后追加 74 行（202 − 128）。注意：B/C 组未提交，`git diff` 对 HEAD 的单一 hunk 不能单独切出 D；C 未变由位置稳定 + review-2.3 第三轮在同一工作树记录的 76–128 / 202 行佐证。
- 禁词：`grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec|暂不收录'` → **RC=1、零输出**。
- 段标签：`^\*\*条款\*\*` 15、`^\*\*派生约束\*\*` 5、`^\*\*违规形态\*\*` 5、`^\*\*判定方式\*\*` 15、`^\*\*实测依据\*\*` 15；抬头 `^> ` 6 行。
- 宿主字号：`grep -nE -- '--dsw-font-(xl-24|l-20|base-16|m-18|s-14|xs-13|xxs-12|xxxs-11)-font-size:'` → 189 / 196 / 203 / 210 / 224 / 238 / 252 / 266；px 常量去重 11(2) / 12(6) / 13(2) / 14(2) / 16(3) / 20(1) / 24(1)；token 表 30 条，`12.5` 0 条，页面包 11 处。
- 宿主圆角：`grep -nE -- '--dsw-radius-[a-z]+:' ui-theme/src/styles/base.css` → 6 条（18–23：4/8/12/16/20/28）；`grep -rho -- '--dsw-radius-[a-z-]+:' packages/client | sort -u` → 仍 6 支（无第七支）。
- primitives：37 个 CSS（recursive）；`.button` / `.tag` / `.dot` / `.toast` / `.dialog` / `.tab` / `.item` / `.list` 逐类存在；`.empty` 只在 TerminalBlock / WebBlock / SearchBlock；表格类只有 `MarkdownText.module.css` 的 `.tableScroll` 与 `.tableFill`；`progress` 零声明。
- 语义色：`grep -rhoE -- '--dsw-alias-state-[a-z-]+' design-platform.css | sort -u` → 13 支，含 **`--dsw-alias-state-done-primary`**、**`--dsw-alias-state-error-secondary`**；`warn-label`、`label-dimmed` 存在。宿主 `fields.module.css:121/130` 以深档写 `border-color`；`Input.module.css:36–37` 的 `.input::placeholder` 用 `--dsw-alias-label-dimmed`。
- 字段类：`fields.module.css` 的 `.label` 与 `.input` 均 `font-size: 13px`；`Input.module.css` 的 `.input` 是 14px（不同件，条款已区分）；`.field` / `.head` / `.labelGroup` / `.help` / `.hint` / `.invalid` / `.badges` / `.reset` 逐类存在。`lib/index.js:6801` `props.overridden ? … css$24.badges`（复位/覆盖分支以偏离为渲染条件）。
- 仓内读数：`ui-plus-settings-card.tsx:22` `import { SegmentedControl, Switch }`（:94 使用）；`Tag.module.css:10` 11px、`Menu.module.css:144/159` 11/10px；cost-panel `.overlay` / `.sheet` + `role="dialog"`（route-panel:546、add-provider-dialog:131）；cost-panel 空态节点（`cost-panel-settings-card.tsx:450` `data-instance-empty`）；`--dcp-fs-10/-11/-12/-13/-15/-20/-28` 与 `--dcp-radius:10px / -sm:6px / -pill:999px` 定义吻合；`background: var(--dsw-alias-state-warn-secondary)`（:203）、`.advancedLabel` / `.tierLabel` 的 `label-dimmed`（:62/:210）。
- 门禁：`pnpm check:standards` → **RC=1**，唯一失败仍是「主题文件未在 `docs/standards/README.md` §1 登记」（归 3.1），无新增失败。
- 工作树：`git status --porcelain` → 仅标准文件 ` M` + `task-back/*.md` 未跟踪；无代码改动。

### 本票未判范围

- CFG-1 – CFG-10 的条款内容（C 组只验位置/未变，不重判；B 组不在本票判定面）。
- `requirements 5.4` 与 design CFG-9 的措辞冲突（review-2.3 已登记，留给收口票）。
- 门禁实现（3.2）、README 登记（3.1）、旧条款改写（3.3）、`docs/todo` 落差登记（3.4）。
- E / F / G 组（2.5 / 2.6 / 2.7）。
- 宿主或已安装 primitives 版本升级后的重放（本轮按 host-decl 记录的 `0.1.7-rc.2` 与当前宿主 checkout 读数）。
- CFG-14 的非 token 色值（hex / 私有色板）是否应纳入判定面——条款已写明不判，属 design 口径，本票不判。

---

派发信息：`model=deepseek-v4.1-flash`、`reasoning_effort=high`（由 lead 经 `cost_route_pick` 路由，条目 `opencode-go-2`）。

## 复核（第二轮）

**Verdict**: ACCEPT

### 四项短核

1. **必改 1（CFG-11 / CFG-15 互斥）——已解，同一段字段样式只剩一个结论。**
   读数：`:136` 现文「字段面的类来源归 `R-2-CL-CFG-15`、几何与取值归 `R-2-CL-CFG-9`，本条只排除字段面、不授予包内自持字段类，字段类是否可由包内承载按 `R-2-CL-CFG-15` 判」；`grep -n '字段样式本身'` → 0。CFG-11 条款内「自持」只剩两处——「布局容器的类可以自持」（布局容器）与「不授予包内自持字段类」（否定句）；D 组其余「自持」（`:144` / `:160` / `:174` / `:202`）都在实测依据里描述现状（「尚未按本条收口，属待迁移现状」），不是许可。`requirements.md:92` 原文「配置字段的样式应当来自同一组字段类，单页不应当自定义字段样式。」——支持把字段类来源交给 CFG-15；CFG-15 一字未改（宿主同一组字段类）。重判「包内自持字段类、取值对齐宿主」的实现：CFG-11 排除、CFG-15 违规，同向，没有第二个结论。✓

2. **必改 2（语义色族谱）——逐支对上宿主，不多不少。**
   读数（`design-platform.css` 亮 277–297、暗 429–449，各 13 支、全表 26 条）：`business` = `-primary`（277/429）+ `-tertiary`（278/430）；`success` = `-primary`（291/443）+ `-secondary`（292/444）+ `-tertiary`（293/445）；`warn` = `-label`（294/446）+ `-primary`（295/447）+ `-secondary`（296/448）+ `-tertiary`（297/449）；`error` = `-primary`（288/440）+ `-secondary`（289/441）；`idle` = `-primary`（290/442）；`done` = `-primary`（287/439）。条款 `:180` 的「亮档恰三支 / 深档六支 + warn-label / `-secondary` 只在 success、warn、error / `error`、`idle`、`done` 无亮档」逐项对上；`:188` 实测依据的行号逐支对上（暗色段含 `done :439`、`error-secondary :441`）。多一支、少一支都没有。✓

3. **必改 2 的新判定模式——三件都不误红。**
   - `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:179`：`border-color: var(--dsw-alias-state-error-secondary, rgba(229, 72, 77, 0.45));`；`:186` 写「属性名按整体匹配，`border-color` / `border-*-color` 不计入 `color`」→ 不判违规。同块 `color: var(--dsw-alias-state-error-primary…)` 是深档作文字，合规。
   - `--dsw-alias-label-tertiary` 作 `color` = **22 处**（`grep -rn --include=*.css 'color: var(--dsw-alias-label-tertiary' packages/*/src | wc -l`）；新判定的两个模式都带 `state-` 前缀（`--dsw-alias-state-*-tertiary` / `--dsw-alias-state-*-secondary`），`label-*` 不匹配（`:186` ③）→ 0 命中，不判红。
   - 宿主 ANSI：`packages/client/ui-primitives/src/ansi.ts:50` 为 `'255,85,85': 'var(--dsw-alias-state-error-secondary)'`，是 JS 运行时映射、不是 CSS 声明；`:182` 已写明它「不是配置页样式面的声明」，判定扫 CSS → 不判红。✓

4. **必改 3 与五条建议——落地；精度残留见建议 1 / 3 / 4，跨组收口见建议 2。**
   - `:144` 逐条回文件：`ui-plus-settings-card.tsx:22`（`import { SegmentedControl, Switch }`）、`select.tsx:9`（`Menu`）、`manager-modal-holder.tsx:20`（`Toast`）三处复跑命中；「只用到」grep → 0。
   - `:152` `11` 档已改成「配置页样式面不取 `11` 档…（宿主组件内部另有 11px 声明，按本条「宿主组件内部的字号不回溯」不判，也不因此成为配置页可用的档位）」；「界面文案不用它」0。
   - `:138` / `:144` `.tableFill` 已补；关系写成「同一节点按是否宽表二选一」，实际 `lib/index.js:11220` 是 `clsx(markdownCss.tableScroll, wide ? "md-table-wide" : markdownCss.tableFill)`——节点恒带 `.tableScroll`，非宽表另带 `.tableFill`、宽表带 `md-table-wide`，建议改精确（见建议 3）。
   - `:158` 两级宿主源规则（`require.resolve('@deepseek-ai/dsh-client-ui-theme/package.json')` → 宿主 checkout `packages/client/ui-theme/src/styles/`；包名我核为 `@deepseek-ai/dsh-client-ui-theme`，正确）；`:172` / `:186` 引用同一条。第二级 checkout 根「由执行者给出」未命名（见建议 4）。
   - `:136` 条款方向与 `:138` 派生约束一致（七类取宿主 / 三类不得出现）；「一律取宿主渲染」grep → 0。
   - `:194` / `:198` / `:200` 三处都写只读展示项不计数、不要求按钮，口径内部一致；但与 CFG-4 `:48`「每一个配置项各自带一个文字按钮」的字面未收口，且 `:200` 的「不含只读展示项」只写在标签侧（见建议 1 / 2）。

### 新发现问题

**必改：无。**

**建议（不阻塞，按条登记）：**

1. **CFG-15 判定方式的按钮侧漏掉只读展示项的排除（窄漏判口）。** `:200` 写「数字段标签节点数（不含只读展示项）与…复位按钮节点数，断言相等」——排除只加在标签侧；`:194` 的「只读展示项不进这两个计数」要求按钮侧同样排除。按 `:200` 字面实现：一个只读展示项被配上复位按钮（`:198` 已列为违规）会抬高按钮数，可与某个可写字段漏按钮相互抵消，计数相等而漏判；`:200` 也没有一条「只读展示项节点内无复位按钮」的静态检查来兜住 `:198` 的第二项。建议 `:200` 改成「…复位按钮节点数（不含只读展示项上的按钮）」，并补一条「只读展示项节点内不得出现复位按钮」的静态断言。常规路径不漏判（有可写字段无按钮 → 1 ≠ 0）。
2. **CFG-15 的只读展示口径与 CFG-4 的字面未互指。** CFG-4 `:48`「每一个配置项各自带一个文字按钮…」没有除外；CFG-15 `:194` 说只读展示项「不要求配复位按钮」，又说「复位按钮按 `R-2-CL-CFG-4` 判存在与启用态」。按字面：一个只读展示项不配按钮会被 CFG-4 判红、被 CFG-15 判过；同一页两条相反结论。语义上这个除外是对的（只读展示项没有可复位取值），但需要在 CFG-4 加一句「只读展示项除外，计数与按钮要求按 `R-2-CL-CFG-15`」，或在 CFG-15 的委派句显式写「只读展示项除外」。落在 B 组 / 2.7 收口，本票不阻塞；登记时不要只写「新定口径」而不动 CFG-4。
3. **`.tableFill` 与 `.tableScroll` 的关系可再精确一格。** `:138` / `:144`「（`.tableScroll` 与 `.tableFill`，同一节点按是否宽表二选一）」——`lib/index.js:11220` 的实际形态是 `.tableScroll` 恒在、`md-table-wide` 与 `.tableFill` 二选一。建议改成「同一节点恒带 `.tableScroll`，非宽表另带 `.tableFill`、宽表带 `md-table-wide`」。结论（两个都是 `MarkdownText` 私有、不能单独取用）不变。
4. **宿主源第二级的 checkout 根仍要执行者口头给出。** `:158` 的 ①/② 顺位成立，但 ② 写「checkout 根由执行者在判定时给出，不写进条款」——判定可以跑，但无人值守门禁仍缺一个输入。建议在门禁实现票（3.2）里补一个环境变量名或仓内约定路径，条款只引用它；否则 `pnpm check:all` 在无宿主 checkout 的机器上仍要人工传参。

### 前提核对

- 形状：复核时点（D 在 132–204、E 在 206–274）`wc -l` = **274**、hunk = **`@@ -40,0 +41,234 @@`**；本回执落盘前 F 组并发追加（`### F` :278、CFG-21–24 :280/294/308/322），当前 `wc -l` = **332**、`git diff --numstat` = **292 0**、删除行仍 **0**、hunk 仍唯一 = **`@@ -40,0 +41,292 @@`**（仍在追加区；D/E 行号与引文不受影响，E 段 206–274 的 sha256 未变）。
- 编号：复核时点 `grep -nE '^## R-2-CL-CFG-'` → 14/24/34/46/56/66/78/92/104/118/134/148/164/178/192/208/222/236/250/264（1–20 连续）；F 追加后为 **280/294/308/322**，**1–24 连续**；`grep -nE '^### '` → 12/44/76/132/206/**278**（A–F，层级正确）。
- D 组边界：`### D` :132；CFG-11–15 :134/148/164/178/192；CFG-15 实测依据止于 :202；`:204` `---`；`### E` :206，CFG-16 :208（E 段 206–274）；`### F` :278，CFG-21–24 :280/294/308/322。F 追加不改 D/E 的行号与原文。
- A 未动：复核时点 `git diff -U0` 只有 `@@ -40,0 +41,234 @@`、F 追加后仍只有 `@@ -40,0 +41,292 @@`，无删除行、无第二 hunk → 已提交的 40 行（抬头 + A 组）未改。B/C 未动：锚点 `:48`（CFG-4 条款）、`:88`（CFG-7 实测依据）、`:128`（CFG-10 实测依据）、`:130` `---`、`:132` `### D` 与第一轮读过的正文一致；review-2.3 第三轮记录的 76/78/92/104/118/128 位置也一致。E 未动：`sed -n '206,274p' | shasum -a 256` = **`ccb81338ee94201b750859dd398a38b7dcd97e96a0f54d7ab5d4258df738edb9`**，与 review-2.5 复核点的 E 段 hash 逐字相同；impl-2.5 记录 E 自 :206、CFG-16 :208、274 行。注意：B/C/E 都没有 D 整改前的独立快照，这三组的「未动」由位置不变 + 锚点/正文一致 + review-2.5 的 hash 佐证，不能像 A 组那样由已提交基线证明。
- 禁词：`grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec|暂不收录'` → **RC=1、零输出**。
- 门禁：`pnpm check:standards` → **RC=1**，唯一失败仍是「主题文件未在 `docs/standards/README.md` §1 登记」。
- 语义色：`design-platform.css` 亮 277–297、暗 429–449 各 13 支、共 26 条（每族枚举见四项短核 2）。
- 判定面读数：裸 grep `color:` + `state-*-secondary` 只命中 `prompt-hub-panel.module.css:179` 的 `border-color:`（属性名整体匹配后不计入 `color`）；`--dsw-alias-label-tertiary` 作 `color` 22 处，新模式下 0 命中；`color: var(--dsw-alias-label-dimmed)` 19 处（其中含 `::placeholder` 的取法，按 `:186` 除外）；`background: var(--dsw-alias-state-*-primary)` 1 处（`worktree-panel.module.css:171`，面板不在配置页样式面）。
- 其它读数：`ui-plus-settings-card.tsx:22`、`select.tsx:9`、`manager-modal-holder.tsx:20` 三处 import 命中；`ui-theme/package.json:2` `"name": "@deepseek-ai/dsh-client-ui-theme"`；`lib/index.js:11220` 的 `clsx(...)` 原文；`ansi.ts:50` 原文。
- 工作树：`git status --porcelain` 只有标准文件 ` M` + `task-back/*.md` 未跟踪；无代码改动。

### 本票未判范围

- CFG-16 – CFG-20（E 组，2.5 的票）的条款内容；只验 E 未被 D 整改牵连（位置 / hash），不判 E 的质量（review-2.5 已有独立结论）。
- F 组（CFG-21–24，2.6 的票）在复核期间并发追加（`### F` :278、CFG-21–24 :280/294/308/322），不在本票判定面；D 组按 132–204 的原文引文核对，E 段 206–274 的 hash 未变，F 追加不影响四项短核。
- CFG-1 – CFG-10 的条款内容（B/C 只做未动的事实验证，不重判）。
- CFG-4 的 B 组内容改动（建议 2 的落点）不在本票写权限内；按收口票或 2.7 处理。
- 门禁实现（3.2）、README 登记（3.1）、旧条款改写（3.3）、`docs/todo`（3.4）。

---

派发信息：`model=deepseek-v4.1-flash`、`reasoning_effort=high`（由 lead 经 `cost_route_pick` 路由，条目 `opencode-go-2`）。
