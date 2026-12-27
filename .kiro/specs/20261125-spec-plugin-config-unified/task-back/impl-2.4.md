# 票 2.4 实现回执（CFG-11 – CFG-15）

**票号**：2.4 追加 D 组：组件来源与样式档位
**执行日期**：2026-11-27
**工作目录**：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4`
**落点文件**：`docs/standards/2-client-配置项形态.md`（只在末尾追加 D 组，抬头 / A 组 / B 组 / C 组零改动）
**结果**：READY_FOR_REVIEW（未提交、未推远端）

## 一、逐条落点与可重放方式

| 条款 | 落点 | 覆盖的验收标准 | 判定方式的可重放方式 |
|---|---|---|---|
| R-2-CL-CFG-11 · 组件一律取宿主类声明，不分两套 | `docs/standards/2-client-配置项形态.md:134` | 7.1、7.2 | 静态三段：① 按节点形态定位结构元素节点（`button` 与 `role="button"`、`Tag` 的 `.tag`、`StateDot` 的 `.dot`、`Toast` 的 `.toast`、`Modal` 的 `.dialog`、`SegmentedTabs` 的 `.tab`、`Menu` 的 `.item` / `.list`）；② 节点来源必须是宿主组件，原生标签加包内类名即违规；③ 节点类名须在宿主样式声明里有同名类。再断言空态、表格、进度三类节点零处（宿主组件库现无通用类）。 |
| R-2-CL-CFG-12 · 字号只落六档：正文档 13、下限 12 | `:148` | 7.6 | 静态：逐条取 `font-size` 声明，px 直接比对、变量逐层解析到定义值后比对；断言 ∈ {12,13,14,16,20,24}、无小于 12 的取值、六档 token 声明齐在；正文档（配置项标签与取值控件节点）断言 13。 |
| R-2-CL-CFG-13 · 圆角档位取宿主声明的全量集合 | `:164` | 7.7 | 静态两段：① 读宿主 `base.css` 的 `--dsw-radius-*` 声明得档位集合，断言六档齐在；② 逐条取配置页样式面 `border-radius` / `border-*-radius`，px 与解析后的变量值比对 ∈ {4,8,12,16,20,28}，`0` 与 `inherit` 跳过。 |
| R-2-CL-CFG-14 · 语义色双档与弱化色用法 | `:178` | 7.4、7.5 | 静态：取 `color` 与 `background` / `background-color` / `fill` 声明，按 token 名判档位——`color` 命中 `*-tertiary` / `*-secondary` / `--dsw-alias-label-dimmed` 即违规（`::placeholder` 除外），填色命中 `*-primary` / `*-secondary` / `warn-label` 即违规；包内别名按解析后的 token 名判。 |
| R-2-CL-CFG-15 · 字段类一套，计数相等 | `:192` | 8.1、8.2、8.3 | 静态 + 用例：① 字段容器/标签/控件/说明节点的类归属必须是宿主字段模块；② 每个带字段标签类的节点落在配置项节点内；③ 配置项节点内的取值控件不得是通用 `Input`；④ 渲染配置页，数字段标签节点数与按 CFG-4 常驻渲染的「恢复默认」按钮节点数，断言相等。 |

requirements 覆盖：7.1 / 7.2 → CFG-11；7.6 → CFG-12；7.7 → CFG-13；7.4 / 7.5 → CFG-14；8.1 / 8.2 / 8.3 → CFG-15。九条全部有对应约束落点。

## 二、自验证据（命令与结果原文）

### 1. 条款序号连续、四个组标题

```text
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md
14:## R-2-CL-CFG-1 · 配置页一律落宿主按包配置槽
24:## R-2-CL-CFG-2 · 聚合配置页与自有配置子槽一律废除
34:## R-2-CL-CFG-3 · 停用态下配置页仍渲染且取到已保存取值
46:## R-2-CL-CFG-4 · 每项配置各带一个「恢复默认」文字按钮
56:## R-2-CL-CFG-5 · 复位只改草稿，点击后不写盘
66:## R-2-CL-CFG-6 · 配置页不出现状态徽章
78:## R-2-CL-CFG-7 · 八种字段形态的封闭集
92:## R-2-CL-CFG-8 · 分组标题的使用门槛
104:## R-2-CL-CFG-9 · 字段几何与取值以宿主字段声明为唯一来源
118:## R-2-CL-CFG-10 · 写入模型：草稿与单个保存
134:## R-2-CL-CFG-11 · 组件一律取宿主类声明，不分两套
148:## R-2-CL-CFG-12 · 字号只落六档：正文档 13、下限 12
164:## R-2-CL-CFG-13 · 圆角档位取宿主声明的全量集合
178:## R-2-CL-CFG-14 · 语义色双档与弱化色用法
192:## R-2-CL-CFG-15 · 字段类一套，计数相等

$ grep -nE '^### ' docs/standards/2-client-配置项形态.md
12:### A 落点与注册
44:### B 复位与状态
76:### C 形态与写入
132:### D 组件与样式
```

序号 1–15 连续；组标题四个，`### D 组件与样式` 与设计的分组名逐字相同。D 组五条各自五段式齐全（`grep -c '^\*\*派生约束\*\*'` = 5、`^\*\*违规形态\*\*` = 5）。

### 2. 禁词零命中

```text
$ grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec' docs/standards/2-client-配置项形态.md
（无输出）
RC=1
```

### 3. 纯追加（本票只加 74 行）

```text
$ git diff --numstat
162	0	"docs/standards/2-client-配置项形态.md"

$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^-' | grep -v '^---' | wc -l
       0

$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^@@'
@@ -40,0 +41,162 @@
```

HEAD 侧该文件 40 行（抬头 + A 组），B / C / D 三组同处一个纯新增 hunk，其中 B、C 为票 2.2 / 2.3 的未提交内容；本票新增 74 行（`wc -l` 由 128 → 202），删除行 0。抬头的逐字核对：追加前 128 行与追加后前 128 行 `diff` → 无差异。

### 4. 规范自检门

```text
$ pnpm check:standards
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
RC=1
```

仍只失败 1 条（归票 3.1 的登记项），无新增失败项；未改其它文件去凑绿。

### 5. CFG-12 六档逐档回溯（宿主 `ui-theme` 的字号 token 表）

```text
$ grep -oE -- '--dsw-font-[a-z0-9-]+-font-size:[[:space:]]*[0-9.]+px' $TOK | sed -E 's/.*:[[:space:]]*//' | sort -n | uniq
11px 12px 13px 14px 16px 20px 24px

$ grep -nE -- '--dsw-font-(xl-24|l-20|base-16|m-18|s-14|xs-13|xxs-12)-font-size:' $TOK
189:  --dsw-font-xl-24-font-size: 24px;
196:  --dsw-font-l-20-font-size: 20px;
203:  --dsw-font-m-18-font-size: 16px;
210:  --dsw-font-base-16-font-size: 16px;
224:  --dsw-font-s-14-font-size: 14px;
238:  --dsw-font-xs-13-font-size: 13px;
252:  --dsw-font-xxs-12-font-size: 12px;
```

档位集合 = token 族 px 常量声明值的去重集合，取 ≥12 的六档；`24` → 189、`20` → 196、`16` → 203 / 210、`14` → 224、`13` → 238、`12` → 252，逐档可指。`11` 有声明（266 / 273）但低于下限 12；`12.5` 在 token 表里零声明（`grep -cE 'font-size:[[:space:]]*12\.5px'` → `0`），只在宿主页面包的 `.crumb` 类上以字面量出现（`ui-plugin-market/.../DiscoverSection.module.css:242` 类定义、`:252` 使用）。

### 6. CFG-13 六档逐档回溯（宿主 `base.css`）

```text
$ grep -nE -- '--dsw-radius-[a-z]+:' packages/client/ui-theme/src/styles/base.css
18:  --dsw-radius-xs: 4px;
19:  --dsw-radius-sm: 8px;
20:  --dsw-radius-md: 12px;
21:  --dsw-radius-lg: 16px;
22:  --dsw-radius-xl: 20px;
23:  --dsw-radius-panel: 28px;

$ rg -n --no-filename -g '*.css' -- '--dsw-radius-[a-z-]+:' packages/client | sed -E 's/^ +//' | sort -u
18:  --dsw-radius-xs: 4px;
19:  --dsw-radius-sm: 8px;
20:  --dsw-radius-md: 12px;
21:  --dsw-radius-lg: 16px;
22:  --dsw-radius-xl: 20px;
23:  --dsw-radius-panel: 28px;
```

宿主全量样式里 `--dsw-radius-*` 只有这六支、没有第七支；条款写的集合 = 宿主声明集合，未剔除任一档，`xl`（包内零引用）仍在集合内。

### 7. host-decl.md 与判定方式行的逐项对应（可观察完成）

| host-decl 的节 | 内容 | 本条落点 |
|---|---|---|
| 五 · 5.1 六档 | `12 / 13 / 14 / 16 / 20 / 24` 与 token 名 | CFG-12 条款的逐档清单 + 判定方式「六档按固定名单断言，不由包内引用集合反推」 |
| 五 · 5.2 不收项 | `11`、`.crumb` 的 `12.5` | CFG-12 条款第二段（低于下限 / 非 token 声明） |
| 六 · 6.1 圆角六档 | `4 / 8 / 12 / 16 / 20 / 28` | CFG-13 条款的逐档清单 + 判定方式 ①（读 `base.css` 得集合） |
| 七 语义色 | 填色亮档 `*-tertiary`、文字深档 `*-primary`、`--dsw-alias-label-dimmed` | CFG-14 条款的 token 清单 + 判定方式的档位归属判据 |

本文件里的档位集合来自宿主声明（上两节的命令可重放），不是本文件自拟的清单；两条的判定方式都带「缺档即非零退出码报错」。

### 8. 判定面字面预跑（写条款之前先跑，确认不误红）

写任何判定方式之前，四条静态判据都按字面在仓内跑过；下列读数同时是条款「实测依据」的取证。

```text
# CFG-12：六档之外的取值（包内自定义刻度按定义值解析）
dsh-cost-panel/.../cost-panel-settings-card.module.css:61  ->  11px
（同类命中另有该文件 156 / 192 / 202 / 209 / 217 / 388 / 634 行）
dsh-plugin-shared/.../settings-card-shell.module.css:67  ->  15px
去重后的档位外取值：11px、15px

# CFG-13：六档之外的圆角（`--dcp-radius*` 解析为 10px / 6px / 999px，0 跳过）
   7 10px    1 14px    3 50%    16 6px    7 999px

# CFG-14：判定面命中
dsh-cost-panel/...:203  background: var(--dsw-alias-state-warn-secondary);   # 中间档作填色
dsh-cost-panel/...:62   color: var(--dsw-alias-label-dimmed);               # .advancedLabel
dsh-cost-panel/...:210  color: var(--dsw-alias-label-dimmed);               # .tierLabel
dsh-cost-panel/...:83   color: var(--dsw-alias-label-dimmed);               # .input::placeholder（判据外）
其余深档命中均为 color（成功 / 警告 / 错误的提示文字），符合本档角色

# CFG-15：字段标签节点 vs 复位按钮
字段标签节点：cost-panel 的 .label / .fieldLabel / .subLabel、open-design 的 .label（`<label className={styles.label}>`）
恢复默认按钮：`grep -rn '恢复默认' packages/*/src --include=*.ts --include=*.tsx | wc -l` → 0
```

预跑拦下的误红方向（这三处是收窄判定面的直接原因，条款内已写明）：

1. **边框不在语义色判定面**：宿主自身在 `fields.module.css:121` 与 `Input.module.css:13` 以深档声明 `border-color`（无效态 `:130` 用 error 深档），仓内 open-design 的 `:438` / `:442` 同向；若把边框算作「填色」，宿主的合规写法会被判红。
2. **`::placeholder` 不在文字判定面**：宿主 `Input.module.css:36` 的 `.input::placeholder` 用 `--dsw-alias-label-dimmed`；仓内 cost-panel 的 `.input::placeholder` 照抄该取法，若判成「弱化色作文字」即误红。
3. **宿主组件内部的字号 / 圆角不回溯**：宿主 `Menu.module.css` 有 `font-size: 10px` 字面量、`Switch` / `Tag` 有 `999px` 与 `50%` 的成形圆角，都是宿主自带的组件内声明；判定只取配置页样式面，不回溯宿主样式表。

## 三、口径说明（写进条款的关键取舍）

1. **CFG-11 的「组件」定义**：条款把它定为十类结构元素（按钮、标签、状态点、提示条、空态、表格、弹窗、Tab、菜单、进度），并逐字定义「标签」= `Tag` 组件（不是字段标签）、「提示条」= `Toast` 组件（字段内提示归字段类）；纯布局容器与字段面控件不在判定面。这样既覆盖「字段与结构元素不分两套」，又不会把卡片的行、列、外框判成「自造组件」。
2. **CFG-11 的三类缺口**：空态、表格、进度在宿主组件库没有可复用的通用类（`.empty` 只出现在终端/网页/检索三个内容块、表格只有 markdown 文本组件里的 `.tableScroll`、进度零声明），按需求 7.1 的「找不到对应声明的组件不应当出现在配置页上」落成「配置页不得以包内节点自建，宿主补齐后按宿主取」。
3. **CFG-12 不收 11 与 12.5 的判据**：`11` 低于本条下限 12（下限是条款正文的判据取值），`12.5` 不是 token 声明（token 表里零声明，只是页面包里的字面量），两者都不入档位集合；没有写「暂不收录」这类无判据措辞。
4. **CFG-13 的 `0` 与 `inherit`**：`0` 表示不设圆角、不是档位选择；`inherit` 不产生新取值、由父节点承担档位判定。两者在判定里跳过，条款正文写明（见第四节）。
5. **CFG-14 的属性分工**：按「文字 = `color`，填色 = `background` / `background-color` / `fill`」判，边框与聚焦环不在判定面；判定对象收在 `--dsw-alias-state-*` 与 `--dsw-alias-label-*` 两类 token 的使用位置，非 token 色值的来源不判（设计只规定语义色的两档角色）。
6. **CFG-15 的计数对象**：写成「配置页渲染树里的字段标签节点」（配置项节点内承载标签文案的节点），带包内同角色类的标签节点同样计入并先按「自建字段类」判违规。若按「宿主 `.label` 类的出现次数」数，迁移期会出现 0 个标签类 × 0 个按钮 = 假性相等，漏掉「有字段无按钮」；现有定义避免了这个空转。
7. **与 CFG-4 的互指**：计数相等只判「两处数目相等」，按钮的文案、存在与启用态仍由 `R-2-CL-CFG-4` 判；CFG-4 的条款里本来就把计数相等指给 `R-2-CL-CFG-15`，两条互指、互不代判。宿主字段组件的复位分支「偏离才出按钮」，与 CFG-4 的常驻要求不相容，故计数以按 CFG-4 渲染的常驻按钮为准——这一句写进了 CFG-15 的实测依据。

## 四、偏差与遗留

1. **票面把来源锚定在 `@deepseek-ai/dsh-client-ui-primitives`，但空态 / 表格 / 进度不在该库**：票面要求「每个组件都能在宿主 primitives 的样式声明里找到对应类」，并把这十类并列。实测该库为按钮（`.button`）、标签（`.tag`）、状态点（`.dot`）、提示条（`.toast`）、弹窗（`.dialog`）、Tab（`.tab`）、菜单（`.item` / `.list`）声明了同名类，但空态、表格、进度没有通用类（详见第二节第 8 节）。条款的处理：七类按 primitives 判；三类按需求 7.1 的「找不到对应声明即不得出现」写成「配置页不得以包内节点自建，宿主补齐后按宿主取」，并在条款正文写明。**这是对票面字面的收窄，未自造宿主类**；若后续要允许配置页出现空态/表格/进度，需先在宿主组件库补通用件（或回设计补条文），本票不拍板。
2. **CFG-11 的「每个组件」收到十类结构元素**：纯布局容器（行、列、卡片外框、间距容器）与字段面控件（输入、下拉、开关）不在本条判定面——宿主没有布局件，布局不构成「第二套结构元素」；字段面控件由 `R-2-CL-CFG-9` / `R-2-CL-CFG-15` 判（条款正文已写明）。若不收，任何卡片外框都会被判「类名不可指」。
3. **CFG-13 的 `0` 与 `inherit` 例外**：设计只写「圆角取值 ⊆ 宿主 `--dsw-radius-*` 声明集合」，字面上不含 `0` / `inherit`。为避免把「方角」和「继承父取值」判成档位外的自造值，条款写明这两者跳过（`inherit` 由父节点承担判定），属为避免误红的收窄。
4. **CFG-14 判定面按属性收窄，且不判非 token 色值**：边框、聚焦环、`::placeholder` 不在判定面（宿主自身就这么写）；包内自造的十六进制色值 / 私有色板不在本条判定面（设计只规定语义色 token 的两档角色，未规定色值来源）。这两处都在条款正文写明，属防止把宿主同向写法判红的收窄。
5. **CFG-12 对动态字号从严**：非 1 的相对倍数、`calc()` 或解析不出静态 px 的 `var()` 声明按「档位外取值」判违规（配置页字号不随内容字号设置浮动）。当前仓内配置页样式面没有这类声明，不影响现行读数；这条从严在条款的判定方式里写明了理由。
6. **现行为「待迁移」而非「已合规」**：CFG-12 / 13 / 14 / 15 的实测依据都记的是迁移前读数（包内自持刻度、圆角变量、中间档作填色、弱化色作文字、包内字段类、复位按钮零命中）。条款定义的是目标态，未把现行实现写成合规样例。
7. **无 NEEDS_CONTEXT**：票面、设计与宿主取证之间未发现必须停手的冲突；上述偏差都是口径收窄或对需求 7.1 的字面读法，已在条款正文与本节写明。

## 整改（复核第一轮）

整改条数：**必改 3/3、建议 5/5**。改动全部落在 D 组（`:132`–`:202`），替换的原文都取自该段；A/B/C/E 逐字未动，E 组仍自 `:206` 起、CFG-16 仍 `:208` 起。文件仍 **274 行**——本轮全部是行内改写，未增删行。

### 1. 逐条对照

**必改 1 · CFG-11 的「字段样式自持」与 CFG-15 互斥**
- 改法：删掉「字段样式本身按 `R-2-CL-CFG-9` 自持（取值对齐宿主声明），不算自造结构组件」整句；条款改成纯排除——「字段面（字段容器、字段标签、取值控件、字段说明）不在判定面：…字段面的类来源归 `R-2-CL-CFG-15`、几何与取值归 `R-2-CL-CFG-9`，本条只排除字段面、不授予包内自持字段类，字段类是否可由包内承载按 `R-2-CL-CFG-15` 判」。没有在 CFG-11 重述 CFG-15 的要求，CFG-15 一字未改。
- 新行号：`:136`。
- 预跑：`grep -c '字段样式本身'` → `0`；`:136` 内「自持」只剩两处，一处是布局容器（「布局容器的类可以自持」）、一处是否定句（「不授予包内自持字段类」）。按字面重判「包内自持字段类、取值对齐宿主」的实现：CFG-11 判排除（不再放行），CFG-15 判违规，两处同向。

**必改 2 · CFG-14 的 token 族谱**
- 改法：条款亮档（`-tertiary`）恰三支、深档（`-primary`）六支（补 `--dsw-alias-state-done-primary`），写明 `-secondary` 只在 success / warn / error 三族、`error` / `idle` / `done` 无亮档故不作填色；派生约束删掉「error 与 idle 只有深档」并补宿主 ANSI 边界；判定方式把两个模式收成 `--dsw-alias-state-*-tertiary` / `--dsw-alias-state-*-secondary`（填色侧同理带 `state-` 前缀），`label-*` 明确不在模式内，并补「属性名整体匹配」；实测依据按四段族谱逐支列行号、并记暗色段同 13 支。
- 新行号：条款 `:180`、派生约束 `:182`、判定方式 `:186`、实测依据 `:188`。
- 预跑（改后按字面跑）：
  - 族谱：`grep -rhoE -- '--dsw-alias-state-[a-z-]+' <宿主源>/design-platform.css | sort -u` → 13 支，含 `done-primary`（:287 / 暗色 :439）与 `error-secondary`（:289 / 暗色 :441）；`business` 二支、`success` 三支、`warn` 三支 + `-label`、`error` 二支、`idle` 一支、`done` 一支。
  - 新正则落包内：`color` 命中 `state-*-tertiary` → 0；`color` 命中 `state-*-secondary` → 0；`color` 命中 `label-dimmed` → 16（含 cost-panel 的 `.advancedLabel` / `.tierLabel`，已记入实测依据）；填色命中 `state-*-primary` → 1（`worktree-panel.module.css:171`，面板不在配置页样式面）；填色命中 `state-*-secondary` → 1（`cost-panel:203`，即实测依据记的那处违规）；填色命中 `state-warn-label` → 0。
  - 不误红：`color: var(--dsw-alias-label-tertiary)` 22 处（`packages/*/src`），新模式下 0 命中（旧句「任一 `*-tertiary`」字面上 22 全中，只靠例外句救回）；`border-color: var(--dsw-alias-state-error-secondary, …)`（`prompt-hub-panel.module.css:179`）因属性名整体匹配不计入 `color`——这条是本轮预跑发现后写进判定方式的（`border-color` 会以子串命中 `color:`，不锚定属性名会误红 1 处）；宿主 `fields.module.css:121/130` 以深档写边框，同理由派生约束排除。
  - ANSI：`ui-primitives` 的 `src/ansi.ts:50` 是 JS 运行时取色（`'255,85,85': 'var(--dsw-alias-state-error-secondary)'`），不是样式声明，新正则扫不到，条款自洽。

**必改 3 · 「只用到 Switch 与 Menu」**
- 改法：删掉全量断言，改按包列举并逐条回文件核对：`dsh-ui-plus` 设置卡 import `SegmentedControl` 与 `Switch`（`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx:22`，`SegmentedControl` 按 `R-2-CL-CFG-7` 已判为八种之外）；`Menu` 经共享下拉组件包装（`packages/dsh-plugin-shared/src/client/components/base/select.tsx:9`）；`dsh-git-worktree` 的提示面用宿主 `Toast`（`packages/dsh-git-worktree/src/client/components/panels/manager-modal-holder.tsx:20`）。
- 新行号：`:144`。
- 预跑：`grep -c '只用到'` → `0`；三处逐条核对命中（`:22` 即 `import { SegmentedControl, Switch }`；`select.tsx:9` 即 `import { …, Menu }`；holder `:20` 即 `import { Toast }`）。

**建议 1 · `11` 档那句**
- 改法：删「界面文案不用它」，改为「配置页样式面不取 `11` 档，故不入档位集合」，并括注宿主组件内部另有 11px 声明、按「宿主组件内部的字号不回溯」不判、也不因此成为可用档位。
- 新行号：`:152`。
- 预跑：宿主组件内 11px 共 8 处（`Tag:10`、`Menu:144/205/246`、`ShortcutKeys:20`、`CodeBlock:48`、`JsonBlock:29`、`MarkdownText:274`），条款已承认这些事实并排除在判定面外；`grep -c '界面文案不用它'` → `0`。

**建议 2 · `.tableFill`**
- 改法：`:138` 与 `:144` 两处把「滚动容器类（`.tableScroll`）」改成「容器类（`.tableScroll` 与 `.tableFill`，同一节点按是否宽表二选一）」。
- 新行号：`:138`、`:144`。
- 预跑：`grep -rn 'tableFill' <primitives>/lib` → `MarkdownText.module.css:239`（`.tableFill table`）与 `lib/index.js:11220`（`clsx(markdownCss.tableScroll, wide ? "md-table-wide" : markdownCss.tableFill)`），确认同节点二选一；两块都是 `MarkdownText` 私有声明，「宿主组件库无通用表格类」的结论不变。

**建议 3 · 宿主源解析规则**
- 改法：CFG-12 判定方式写两级顺位——① `require.resolve('@deepseek-ai/dsh-client-ui-theme/package.json')` 命中则取其包内样式文件；② 未安装（`MODULE_NOT_FOUND`）时读宿主 checkout 的 `packages/client/ui-theme/src/styles/`（字号 token 在 `gradient-shadow-text.css`、圆角在 `base.css`、语义色在 `design-platform.css`；checkout 根由执行者在判定时给出、不写进条款）；两处都读不到即以非零退出码报错、不得静默放行。CFG-13 / CFG-14 的宿主源按 `R-2-CL-CFG-12` 引用，不各写一份。
- 新行号：`:158`（规则本体）、`:172`（CFG-13 引用）、`:186`（CFG-14 引用）。
- 预跑：`require.resolve` → `MODULE_NOT_FOUND`（本 worktree 确实没装 theme 包，原条款执行第一步就卡住）；checkout 三文件齐（`ls …/{base.css,gradient-shadow-text.css,design-platform.css}` → 3）；字号 token 行 189 / 196 / 203 / 210 / 224 / 238 / 252 / 266（`12` 在 `:252`、`11` 在 `:266`），圆角 18–23。

**建议 4 · 条款与派生约束的方向**
- 改法：条款首句拆成「十类结构元素——按钮、标签、状态点、提示条、弹窗、Tab、菜单七类取宿主渲染；空态、表格、进度三类在宿主组件库没有通用类，宿主补齐前不得出现在配置页」，与派生约束同向。
- 新行号：`:136`。
- 预跑：`grep -c '一律取宿主渲染'` → `0`；条款与派生约束现在都写「七类取宿主 / 三类不得出现」。

**建议 5 · CFG-15 只读展示项计数口径**
- 改法：条款加「只读展示项不进这两个计数、也不要求配复位按钮」并给理由；违规形态加一条；判定方式用例的计数对象加「（不含只读展示项）」。
- 新行号：`:194`、`:198`、`:200`。
- 预跑：按新字面构造两个用例——① 有字段无按钮：标签数 1、按钮 0 → 判不等（判据不变）；② 一页只有只读展示：标签数 0、按钮 0 → 判相等（旧口径会要求给只读展示配按钮，反而判违规）。

### 2. 只读展示项口径（本轮新定，单独登记）

- 口径：只读展示项**不计入**「字段标签节点数」，也**不要求**配「恢复默认」按钮。
- 理由：复位按钮的语义是「把可写取值恢复到默认」，只读展示项不承载可写取值（`R-2-CL-CFG-7` 对它的定义就是「不渲染可编辑控件、以文本节点呈现取值且不提供编辑入口」），计入等于强制给每个只读展示配一个点了没有作用的按钮；反过来，只要页面有只读展示项，「漏一个按钮」的判据就会永久成立，计数用例失去可判性。
- 影响：① 计数判据不变（标签数 = 按钮数），只是两侧同时排除只读展示项；② 与 `R-2-CL-CFG-4` 不冲突——CFG-4 的「每项各带一个按钮」按「有取值可写」的配置项理解，本条把只读展示项显式划出；③ 迁移时两头都不能走偏：不得以「该页只有只读展示」为由省掉按钮，也不得给只读展示补按钮凑数。

### 3. 自验（原文摘）

```
$ grep -nE '^## R-2-CL-CFG-' → 14 / 24 / 34 / 46 / 56 / 66 / 78 / 92 / 104 / 118 / 134 / 148 / 164 / 178 / 192 / 208 / 222 / 236 / 250 / 264（1–20 连续）
$ grep -nE '^### ' → 12 A / 44 B / 76 C / 132 D / 206 E（次序与层级正确）
$ wc -l → 274（本轮改动全部行内，行数未变）
$ git diff --numstat → 234 0（新增 234 行对 HEAD：D 组 71 行 + 他人的 E 组，均未提交）
$ git diff -U0 | grep '^-' | grep -v '^---' | wc -l → 0；hunk 唯一 = @@ -40,0 +41,234 @@
$ 禁词 grep（.kiro / tasks.md / design.md / 需求 数字 / _Requirements / 按设计 / 按 spec / 暂不收录）→ RC=1、零输出
$ pnpm check:standards → RC=1，唯一失败仍是「主题文件未在 docs/standards/README.md §1 登记」（归 3.1）
```

改动面：D 组 `:132`–`:202`；E 组 `:206` 起、CFG-16 `:208` 起，逐字未动。

model=deepseek-v4.1-flash
reasoning_effort=high
