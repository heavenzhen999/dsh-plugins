---
VERDICT: APPROVED
TASK: 1.4 补齐设计稿的六态覆盖与双宽度证据
RC: 0
EVIDENCE: design/open-design-mcp/{card-states.html,card-expanded.html,components.css}；评审自跑 check_design 五屏 × 390/1280 ×（浅色 + 深色）四组共 20 次测量全部零问题
---

# 任务 1.4 评审（独立核实）

判据来源：`tasks.md:34-42`、`requirements.md:62-68`（6.1/6.2）、`design.md:567-606`、`task-back/api-findings.md` 第 2/3/7 项。
实现者报告 `task-back/impl-1.4.md` 仅作上下文，**不作为证据**；下列结论全部由评审自己从 `git diff`、文件内容、渲染截图与自跑 `check_design` 得出。

## 发现明细

| # | 级别 | 发现 | 位置 |
|---|---|---|---|
| 1 | Suggestion | 解析预览「命令」行的样例取值指向 Electron Helper 二进制 `…/Open Design Helper.app/Contents/MacOS/Open Design Helper`，与 `api-findings.md` 第 7 项记录的 `command = inputs.execPath`（packaged 下 `/Applications/Open Design.app/Contents/MacOS/Open Design`，本机 53008 B 属实）不一致。两个路径在本机都存在，故不是死链，但上游记录是 spec 侧唯一权威。票面第 38 行的核对项只规定行目与该行的三条取值规则（参数全量、env 只列键名、ignored 无则「无」），未规定「命令」取值，故不构成本票缺口；取值订正归 4.2（与同屏粘贴框样例同步改，保持「草稿 → 预览」一致） | card-expanded.html:56、:77 |
| 2 | Suggestion | `card-mobile.html` 粘贴样例 env 只有 2 键（`OD_SIDECAR_CLIENT_ENDPOINT`、`ELECTRON_RUN_AS_NODE`），缺 `OD_DATA_DIR`；展开屏样例是 3 键。当前该屏不渲染键值块，故不产生「预览与草稿矛盾」；一旦 4.2 给手机端补键值块即成自相矛盾，需先对齐样例 | card-mobile.html 粘贴框 vs card-expanded.html:61-65 |
| 3 | FYI | `_Boundary:_` 的字面清单（tasks.md:41）未列 `components.css`，但票面正文 tasks.md:35 明写「五屏与 `tokens.css`、`components.css` 已落盘；结构、布局与屏数量的变更归本票」，六种徽标形态的分辨必然要落到 CSS 变体。判为**票面正文授权**、不属越界，记此以免后续把它当溢出改动 | tasks.md:35、:41 |
| 4 | FYI | tasks.md:37 称「配置无法解析」落在 `card-states.html` **第六张卡**，实际是六卡中的**第三张**（:73-94）。需求 6.2 只要求该态出现，顺序无判据，属票面文字漂移，不改稿 | card-states.html:73-94 vs tasks.md:37 |
| 5 | FYI | `.badge.is-off .dot` 写在基础规则 `.badge .dot` **之前**，靠特异性（0-3-0 > 0-2-0）胜出；当前渲染正确，但顺序反直觉，后续若有人给 `.badge .dot` 增权会静默失效。非阻塞 | components.css:147-155 |
| 6 | FYI | 无 RED 阶段证据：本票不写行为代码，`packages/**`、测试文件零改动，RED 不适用；等价机械证据 = `check_design` 双宽度双主题零问题 + 徽标/行数/`<title>` 的 grep 枚举 | — |

**无 Critical / Important 级发现。**

## 逐条核实

### 1. 六态是否逐屏真在、六种徽标是否肉眼可辨 —— 成立

- 六卡全在 `card-states.html`，逐段核对：空态 :28-47（徽标 :38 `未配置`）、已配置已停用 :49-71（:59）、配置无法解析 :73-94（:83）、连接中 :96-115（:106）、已连接 :117-139（:127）、连接失败 :141-163（:151）。`requirements.md:67` 六项逐一对应，无缺。
- 展开态结果区三态在 `card-testing.html`：`is-pending` :50（`spinner` :51）、`is-ok` :80、`is-fail` :121；重复触发禁用是两处独立 `disabled`（:42 标题行、:48 面板），与 tasks.md:37「含重复触发被禁用的样子」吻合。
- 形态分辨不是只改 class 名：空态 `.badge` 为**实线、无 dot 元素**；已停用本次加 `.badge.is-off` = `border-style: dashed` + `<span class="dot">` 且 `.dot` 改 `background: transparent` + `box-shadow: inset 0 0 0 1.5px currentColor`（空心环）。三种属性级差异（边框线型、有无元素、实心/空心），非命名级差异。
- 自看渲染像素印证（`look_design`）：浅色 1280 全六卡 → 未配置无点实线、已停用空心环虚线、unparsed 琥珀实心点、连接中转圈、已连接绿色实心点、失败红色实心点，六者互不混淆；深色 390 复看，空心环与虚线在深色下同样可见（`--muted` 环于 `--surface-2` 上）。空态与已停用的差异在两种主题两种宽度下都能一眼认出。

### 2. 七行键值内容 —— 成立（附发现 1）

- `grep -c 'class="kv-row"' card-expanded.html` = **7**；`kv-key` 依次为 命令 / 参数 / 环境变量 / 脚本 / 数据目录 / 端点 / 被忽略的条目，与 `design.md:578` 七项逐字对应。
- 参数行 `…/prebundled/daemon/daemon-cli.mjs mcp` = `args[0]` 脚本 + `args[1] mcp`，为全量（`api-findings.md` 第 7 项 `args = [inputs.cliPath, "mcp"]`）。
- 环境变量行只列三个键名、无 `:` 与取值，且与同屏粘贴框 :61-65 的三键（`OD_DATA_DIR` / `OD_SIDECAR_CLIENT_ENDPOINT` / `ELECTRON_RUN_AS_NODE`）逐一对应 → 满足「只列键名、不显示值」。
- 被忽略的条目 = 「无」（`ignored` 空时口径）。
- **删 `OD_MCP_BOOTSTRAP_COMMAND` 正确**：`api-findings.md` 第 7 项列的上游五键为 `command` / `args` / `env.OD_DATA_DIR` / `env.OD_SIDECAR_CLIENT_ENDPOINT` / `ELECTRON_RUN_AS_NODE`，全库无 `OD_MCP_BOOTSTRAP_COMMAND` 的出处；同屏粘贴框也无该键。`design.md:578` 要求 `parsed` 随 `draft` 重算，保留幻影键会让预览与草稿对不上，删除是必要订正。
- **脚本行与参数行重复已真修掉**：修前 :80 与 :78 逐字相同（均含尾部 `mcp`），修后脚本行为纯脚本路径、参数行保留全量，两行语义不再重叠；`look_design` .kv @390 截图中「脚本」行确实不含 `mcp`、七行无截断。

### 3. 自跑 `check_design` —— 零问题，且无「为凑零问题而弱化信息」

- 自跑（浅色）`sizes=["390x844","1280x800"]`：五屏 × 两尺寸，**零问题**；页面高 844/800、844/800、1241/1030、1423/1054、1137/924，与实现者报告的数字逐个相同（自取而非采信）。站内跳转 1+1+1+1+2 = 6 个全部可开。
- 另加实现者未做的**深色同尺寸复跑**：同样五屏 × 两尺寸零问题、页面高逐值一致。
- 无弱化信息：本票 diff 仅 `+7 / -4` 行，全部落在「徽标类名 +2 个 CSS 规则 + 两处取值字符串 + 一行注释」，不存在把表格改单行、调低对比度、缩小元素之类的凑数动作；图标尺寸、字号、行高、间距无一改动（`components.css` 只新增 :147-149 两条 `.badge.is-off` 规则与 :344 一处注释字样）。
- 窄屏遮挡另行排除：深色 390 的 `card-states` 截图显示六卡徽标在窄屏会各自换行（已连接/连接失败换行、其余同行），属内容宽度驱动的既有折行，无重叠无截断，非本票引入。

### 4. 改动面 —— 三条设计稿文件 + 一条回执，符号票边界正文

- `git status --porcelain -uall`：`M design/open-design-mcp/card-expanded.html`、`M design/open-design-mcp/card-states.html`、`M design/open-design-mcp/components.css`、`?? .kiro/specs/.../task-back/impl-1.4.md`。仅此四项。
- `packages/**` 零改动、`tasks.md` 零改动、`tokens.css` 零改动、`docs/standards/2-client-Figma设计稿.md` 零改动（同一命令一次取全）。
- **未引入未登记的视觉资产**：`components.css` 新增规则只用 `border-style: dashed` 与 `box-shadow: ... currentColor`，`currentColor` 取 `.badge` 既有的 `var(--muted)`，背景改 `transparent`；全文件未出现新色值字面量，`tokens.css` 未增 token。`--muted`（#6b6b73 / #a1a1aa 深色）与 `--line` 均已登记。

### 5. 五屏 `<title>` 统一 —— 成立

`grep '<title>' *.html`：`open-design-mcp - 折叠态` / `- 展开态` / `- 手机` / `- 折叠态六态` / `- 结果区三态`，五屏全为 `open-design-mcp - <屏名>`，零例外，与 tasks.md:36 逐字口径一致。

### 6. `card-mobile.html` 不渲染七行键值 —— **不构成 6.2 缺口，由 4.2 承接**

- 需求 6.2 的可观察对象是「注册侧六态 + 展开态结果区三态」，手机形态不在其列举内；tasks.md:36 明确把「展开态」映射到 `card-expanded.html`，第 38 行的「展开态解析预览区核对为七行键值」因此指向 `card-expanded.html`，该屏已满足。
- `design.md:578` 的「共七项（与设计稿展开态的键值块一致）」同样只锚到展开态一屏。
- 故手机端是否也要展示七行属**结构/形态取舍**（新增结构，tasks.md:35 归「结构变更」但无需求的强制），不是 6.2 覆盖缺口；若后续要求手机端也展示，作独立结构变更走 4.2 的「实现 vs 稿」对照时裁决即可。附带提醒见发现 2（手机样例 env 缺一键，补键值块前须先对齐）。

### 机械检查结论

- 验证命令：`check_design`（390×844、1280×800，浅色 + 深色，五屏）→ 四组零问题；采用的自建枚举证据 `grep -c 'class="kv-row"'` = 7、`grep '<title>'` = 5 条统一、徽标类名 6 条互异。
- 占位标记：改动三文件无 `TBD/TODO/FIXME/HACK/XXX`（命中项仅为 `tokens.css` 链接字符串的误配，已排除）。
- 密钥：无新增凭据；出现的 `~/...`、sock 摘要均为设计样例路径，且为改动前既有内容。
- 测试套件：`packages/**` 与测试文件零改动，全量套件对本票无判据意义，未跑（不重复消耗门禁）；本票验证面由 `check_design` 承担。
- 边界审计：无跨边界隐藏耦合——只改设计台静态稿的类名/取值/注释，未引入新屏、未改屏数量、未触发任何包侧依赖。
- RED 阶段：N/A（设计稿票，无行为代码）。
