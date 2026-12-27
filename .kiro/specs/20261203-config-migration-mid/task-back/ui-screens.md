# T7.3 三屏核对要点逐条对照 —— 实机读数

判据原文取自 `ui-design.md` 的三张屏的「核对要点」小节（SC-01 八条 / SC-06 六条 / SC-09 五条，共 19 条），条目编号与原文顺序一一对应，未改写口径、未合并或拆分。结论分三档：**通过** / **未通过** / **未核过**；每条都给实机读数（DOM 几何、`getComputedStyle`、文件 md5）或引用 7.2 已落盘的同宿主实测（`task-back/verify-host.md`）。

## 一、环境读数

| 项 | 读数 |
| --- | --- |
| 宿主地址 | `http://127.0.0.1:3081/`（进程 `node --import tsx/esm apps/cli/src/bin.ts web --no-open --port 3081`，pid 83999，`DSH_HOME=~/.dsh-plugins-workspace`） |
| 浏览器页 | chrome-devtools MCP **pageId=1**（票面写「已有 pageId=2 停在 3081」，实测该标签页已不存在：`list_pages` 只剩一枚 `about:blank`，故在 pageId=1 上重新导航到 3081；因浏览器启动参数丢了 `?token=`，按 `browser-auth.ts` 的持久化 `client-connection/browser-session` 授权补建同源会话 cookie 后进入，属本机同一授权面，未改宿主进程与 DSH_HOME） |
| 三包版本 | `dsh-figma-mcp` v0.5.0 / `dsh-open-in-editor` v0.13.0 / `dsh-git-worktree` v0.15.0（页头「当前版本」逐字读数，与 `verify-host.md` 的装包读数一致） |
| 核对时间 | 2026-12-05 11:59–12:09（Asia/Shanghai） |
| 配置文件 | `~/.dsh-plugins-workspace/profiles/web/cordis.patch.yml`，核对前 md5 `67d75575d88f85d5bd06c6659285d330`（10158 字节，323 行，mtime `Dec 5 11:55`） |
| 截图存盘 | 不可用：`take_screenshot` 带 `filePath` 一律被 MCP 的 workspace root 拒绝（`Access denied: … is not within any of the configured workspace roots`，绝对与相对路径均试过）。本票证据因此全部为 DOM 读数 + 命令输出，未写任何图片文件（`task-back/logs/screens/` 为空目录） |
| 取数手法 | `evaluate_script` 定向查询：`[data-settings-field-row]` / `[data-settings-field-label]` / `[data-settings-reset]` / `[data-settings-field-shell]` / `[role="switch"]` 的 `aria-checked`、`disabled`、`getBoundingClientRect()`；卡内 `section` 序；`getComputedStyle` 取档位色。未用 `take_snapshot` |

## 二、SC-01 · figma-mcp · 配置页（八条）

卡片读数基准：卡 `top=881, left=328, w=824, h=328`（单位 px，视口坐标）；字段行 `[data-settings-field-row]` 一枚；卡内 `data-settings-field-label` 1 枚、`data-settings-reset` 1 枚；卡内 `section` 三枚。

| 编号 | 判据原文摘句 | 结论 | 证据（读数） | requirements 追溯 |
| --- | --- | --- | --- | --- |
| SC-01 ① | 字段只有「启用」一项，标签在字段上方，右侧有「恢复默认」文字按钮；默认态（`false`）时该按钮禁用 | **未通过** | 条目数与禁用态成立、两处位置不成立：① 字段行 1 枚（字段名 `启用`，`role="switch"`，`aria-checked="true"`）；② **标签不在字段上方**——`[data-settings-field-label]` rect `top=884, left=328, 32×18`，开关 rect `top=881, left=360, 36×20`：两者同一行、标签在控件**左侧**（标签右缘 360 = 开关左缘 360，纵向差 3px 为文字基线居中）；③ **复位按钮不在右侧**——`[data-settings-reset]` rect `top=958, left=328, 68×28`，位于字段壳（`top=881..942`）下方 16px、与标签同左缘；④ 默认态禁用成立：拨到 `aria-checked="false"`（= 默认值）后 `reset.disabled=true`，拨回 `true` 后 `reset.disabled=false` | 5.1、5.2、7.1、7.3 |
| SC-01 ② | 页面不出现「已覆盖」「已更新」类徽章；字段标签数 = 1 = 复位按钮数 | **通过** | 标签数 1、复位按钮数 1（`querySelectorAll` 计数相等）；卡内叶子节点中 `已覆盖`/`已更新` 命中 **0**，空徽章节点 0；全文唯一「已覆盖」出现在包描述正文的引号内（「卡不渲染「已覆盖」徽章」），不在卡内、非徽章节点 | 6.1、6.2、5.1 |
| SC-01 ③ | 段落顺序为「参数（启用字段 + 使用前置指引）→ 验证（测试按钮）→ 状态（徽章 + 说明句）」，三段齐全、无段标题 | **通过** | 卡内 `section` 三枚按 DOM 序：S1 `top=881..1082`（字段行 + `.guide`「使用前置」块 `990..1082`）→ S2 `top=1086..1154`（`.verifyRow` + `.testHint`）→ S3 `top=1158..1209`（`.statusRow` + `.statusSummary`）；卡内 `h1–h5` / `strong` / `b` 零节点，三段均无段标题（「使用前置」是 S1 内 `.guideTitle`，即需求 8.9 的说明块标题，不是段标题） | 8.1、7.1、8.9 |
| SC-01 ④ | 「测试」按钮行与状态行分两行呈现，不同属一个行容器；未点测试前不出现测试结果 | **通过** | 「测试连接」按钮在 S2 的 `.verifyRow` 内（`top=1086, h=40`），状态徽章在 S3 的 `.statusRow` 内（`top=1168, h=19`）：分属不同 `section`、不同行容器，纵向相距 82px。点前 S2 子节点 = `[.verifyRow:测试连接, P.testHint]`（无结果节点）；点后 S2 子节点 = `[.verifyRow, P.testResult:「连接失败（bridge-down）：探测超时（15000ms）」]`。点前已存在的「桥未启动」属状态段档位（挂载重拉一次桥档读数，`design.md:192,279`），不是测试结果 | 8.2 |
| SC-01 ⑤ | 拨动启用字段或点「恢复默认」都只改草稿，底部保存前不写盘；保存后启用取值才生效 | **通过** | 本屏草稿半段实测：`true→false→true` 两拨 + 中间点一次「恢复默认」，`cordis.patch.yml` md5 全程 `67d75575d88f85d5bd06c6659285d330`、mtime 仍 `Dec 5 11:55`（核对前即此值）；底部「保存」键 `disabled` 随脏标记变化（初始 `true` → 拨动后 `false` → 拨回 `true`）。写盘半段引 7.2 `1.4`：同宿主 `SettingsForm` 在 git-worktree 页实测「点保存 → 文件只多一行 `config: showSessionBadge: false` → 重开读同值」；本屏为不触碰持久化**未点保存** | 4.1、4.2、5.3 |
| SC-01 ⑥ | 状态徽章文案是状态句首分句（按「：」「，」「（」最早出现处切），说明句给出「动作 + 对象」的下一步 | **通过** | 渲染对：徽章 `桥未启动` + 说明句 `开关已开但桥进程没起来，重新启用本插件后再回到本卡查看。`（`.statusBadge` / `.statusSummary`）。两者以「：」拼接即完整状态句，最早分隔符落在这对边界 → 徽章 = 首分句；说明句给出动作「重新启用本插件」+ 对象「本插件」，并给出回看位「回到本卡」 | 8.7 |
| SC-01 ⑦ | 依赖未安装与桥未启动两种失败各自可见，不合并成一个标记；四档取值用 `-ink` 字色，填色档不兼职文字 | **未核过** | 可观察的一半已符合：当前档位 `data-status-badge="red"`，徽章字色 `rgb(249, 250, 251)`（中性 ink），状态点填色 `rgb(242, 90, 90)`（红）——**填色档未兼职文字**；「测试中」瞬态（点后 0.5s 读数：徽章 `测试中`、按钮 `测试中…` 且 `disabled`）为灰档，字色同为 `rgb(249, 250, 251)`。未核部分：①「依赖未安装」需摘掉 `@figwright/mcp` 才可见，本票不动安装面；②绿档（`ready`）与黄档（`plugin-disconnected`）需真实 Figma 桥接入，环境不可达；故「两种失败各自可见」只核到「桥未启动」一种，「四档取色」只核到红、灰两档 | 8.6、8.8 |
| SC-01 ⑧ | 底部只有「保存」一个操作按钮；保存失败文案在底部左侧 | **通过** | 卡底行 DOM 子节点只有 `[BUTTON:保存]`（卡内其余按钮——每字段一枚「恢复默认」、`测试连接`——在字段行/S1、S2 内，不进底行）；失败文案位置引 7.2 `4.4`：注入写失败后底行首子节点为 `P._failed_ft7vz_23`（`left=328`），保存键 `left=1096`，同行内文案在左、键在右 | 4.3、4.4 |

## 三、SC-06 · open-in-editor · 配置页（六条）

卡片读数基准：字段行 3 枚（三枚全为布尔 `role="switch"`）；卡内标签 3 枚、复位按钮 3 枚；卡内无版本号文本（`/v0\.\d+\.\d+/` 不命中）。

| 编号 | 判据原文摘句 | 结论 | 证据（读数） | requirements 追溯 |
| --- | --- | --- | --- | --- |
| SC-06 ① | 字段数为 3，等于该包配置项数；不出现展示类或版本类条目 | **通过** | 字段行 3 枚：`覆盖会话打开菜单`（`aria-checked=true`）/`工作区菜单打开行`（`false`）/`注入编辑器行`（`false`，随第二项联动禁用）；三枚全为布尔开关，无只读展示行、无版本类条目，卡内 `v0.13.0` 零命中（版本只在页头「当前版本」） | 7.1、2.1 |
| SC-06 ② | 每项各带「恢复默认」文字按钮，等于默认值时禁用；字段标签数 = 3 = 复位按钮数 | **通过** | 标签 3 = 复位 3；逐项禁用态：第 1 项 `checked=true`（=默认 true）→ `reset.disabled=true`；第 2 项 `checked=false`（偏离默认）→ `reset.disabled=false`；第 3 项 `checked=false` 且 `reset.disabled=true`——该项禁用来自**不可用态整体锁定**（`[data-settings-field-shell][data-disabled="true"]`、`[role="switch"].disabled`），不是「等于默认值」判定，判据要求的「每项各带 + 默认值禁用」在可编辑两项上精确成立 | 5.1、5.2 |
| SC-06 ③ | 标签在字段上方，页面无「已覆盖」「已更新」类徽章 | **未通过** | 徽章半边成立：卡内 `已覆盖`/`已更新` 叶子命中 0。位置半边不成立：三行均为同行布局——`labelTopVsSwitchTop=3`（标签与开关顶差 3px，属基线居中）、`labelLeftOfSwitch=0`（标签右缘正好贴开关左缘）：`覆盖会话打开菜单` label `top=906,left=328` vs switch `top=903,left=456`；`工作区菜单打开行` `top=1033/1030`；`注入编辑器行` `top=1138/1135`。即标签在控件**左侧**、不在上方 | 7.3、6.1 |
| SC-06 ④ | 「工作区菜单」为假时第三项呈现不可用态并给出原因；重新打开后恢复可编辑，草稿不被清空 | **通过** | 初始（`showWorkspaceMenu=false`）：第 3 项 shell `data-disabled=true`、开关 `disabled`、原因句「「工作区菜单打开行」未打开，该选项不可用；先打开「工作区菜单打开行」，再来设置这里。」；把第 2 项拨到 `true`（草稿态）→ 第 3 项 shell `data-disabled=false`、开关可编辑、`aria-checked` 仍 `false`（**草稿未清空**）、原因句换回常规说明「在工作区菜单中注入本包的编辑器行（含 Qoder 行）；关闭…」；再把第 2 项拨回 `false` → 第 3 项回到禁用态与原因句 | 9.1、9.2、7.6 |
| SC-06 ⑤ | 改动先入草稿，点「保存」才写盘；底部只有「保存」 | **通过** | 拨第 2 项：`cordis.patch.yml` md5 全程 `67d75575…`、mtime 未变（未写盘），底部「保存」键 `disabled` 由 `true`→`false`，回拨后回 `true`；卡底行 DOM 子节点只有 `[BUTTON:保存]` | 4.1、4.2、4.3 |
| SC-06 ⑥ | 文案逐条可在该包字典查到；卡片渲染在包描述之后、该包条目列表之前 | **通过** | 字典逐条命中 `packages/dsh-open-in-editor/src/client/i18n/index.ts:188-196`：`showMenuItemsLabel:'覆盖会话打开菜单'`、`showWorkspaceMenuLabel:'工作区菜单打开行'`、`showWorkspaceEditorRowsLabel:'注入编辑器行'`、两条 `…Description` 与 `showWorkspaceEditorRowsDisabledReason:'「{field}」未打开，该选项不可用；先打开「{field}」，再来设置这里。'`（与实机渲染逐字一致，`{field}` 由运行时填入同一字典串）；落位引 7.2 `1.1`（描述 `285–871` → 卡 `903–1288` → 「包含的组件」`1320`，`compareDocumentPosition` 为 描述→卡→列表） | 11.1、1.1 |

## 四、SC-09 · git-worktree · 配置页（五条）

卡片读数基准：字段行 4 枚（全为布尔开关）；卡内标签 4 枚、复位按钮 4 枚；四个 `aria-checked` 全为 `true`（= 默认全开）。

| 编号 | 判据原文摘句 | 结论 | 证据（读数） | requirements 追溯 |
| --- | --- | --- | --- | --- |
| SC-09 ① | 字段数为 4，等于该包配置项数；键序与包内开关表一致 | **通过** | 字段行 4 枚，渲染序 = `worktree 徽章` → `「⋯」菜单分叉入口` → `新建会话页武装入口` → `侧栏「Worktree 管理」行`，与 `packages/dsh-git-worktree/src/shared/worktree-switches.ts:13-18` 的 `WORKTREE_SWITCH_KEYS`（`showSessionBadge` / `showForkEntries` / `showArmingPanel` / `showWorkspaceMenuRow`，注释明写「顺序即设置卡渲染顺序」）逐键对应 | 7.1、3.1 |
| SC-09 ② | 每项各带「恢复默认」文字按钮，等于默认值时禁用；字段标签数 = 4 = 复位按钮数 | **通过** | 标签 4 = 复位 4；四项取值全为 `true`（= `WORKTREE_SWITCH_DEFAULTS` 全开），四个 `[data-settings-reset]` 的 `disabled` 全为 `true`——「等于默认值即禁用」四项全部命中 | 5.1、5.2 |
| SC-09 ③ | 标签在字段上方，页面无「已覆盖」「已更新」类徽章 | **未通过** | 徽章半边成立：卡内命中 0。位置半边不成立：四行同为同行布局，`labelTopVsSwitchTop=3`、`labelLeftOfSwitch=0`（四行读数一致）；例：`worktree 徽章` label `top=906,left=328,100×18` vs switch `top=903,left=428,36×20`；`「⋯」菜单分叉入口` `top=1011/1008, left=328/472`；`新建会话页武装入口` `top=1116/1113`；`侧栏「Worktree 管理」行` `top=1221/1218, 328/511`。标签在控件左侧、不在上方 | 7.3、6.1 |
| SC-09 ④ | 改动先入草稿，点「保存」才写盘；保存失败文案在底部左侧 | **通过** | 本屏草稿半段实测：把 `worktree 徽章` 拨到 `false`，md5 仍 `67d75575…`、mtime 未变，底部「保存」由 `disabled` 变可点；拨回 `true` 后复归 `disabled`。写盘半段引 7.2 `1.4`（**同一屏**实测：点保存后文件只多 `config: showSessionBadge: false`，重开读同值）；失败文案位置引 7.2 `4.4`（底行首子节点文案在 `left=328`、保存键在 `left=1096`，同一 flex 行内文案在左） | 4.1、4.2、4.4 |
| SC-09 ⑤ | 文案逐条可在该包字典查到；卡片渲染在包描述之后、该包条目列表之前 | **通过** | 字典命中 `packages/dsh-git-worktree/src/client/i18n/index.ts:207-214`：`showSessionBadgeLabel:'worktree 徽章'`、`showForkEntriesLabel:'「⋯」菜单分叉入口'`、`showArmingPanelLabel:'新建会话页武装入口'`、`showWorkspaceMenuRowLabel:'侧栏「Worktree 管理」行'` 及对应两条 `…Description`（与实机渲染逐字相同）；落位引 7.2 `1.1`（描述 `285–871` → 卡 `903–1371` → 「包含的组件」`1403`） | 11.1、1.1 |

## 五、未通过 / 未核过清单与承接

| 条目 | 档位 | 事实 | 承接去处 | 重放命令 |
| --- | --- | --- | --- | --- |
| SC-01 ① | **未通过** | 字段数与默认态禁用成立；「标签在字段上方」「右侧有恢复默认」两处位置不成立（标签在同一行左侧、按钮在字段下方 16px、与标签同左缘） | `docs/todo/20261203-配置页迁移差异.md` 第 1 节 **`D-04`**（共享字段行缺 `settings-field-row.module.css`，行内布局整体缺席；该条建议另立规则面 spec，连同第四份 CSS 与 `SHARED_MODULES`/`classes.ts`/`limits` 的「三份」表述一起落地）。**本批不补设计**；并入 8.1 未满足清单 | 进 `@heavenzhen999/dsh-figma-mcp` 详情页 → 读 `[data-settings-field-label]`、`[role="switch"]`、`[data-settings-reset]` 的 `getBoundingClientRect()`：标签与开关 `top` 差 ≈3px、标签右缘 = 开关左缘；复位键 `top` > 字段壳 `bottom` |
| SC-06 ③ | **未通过** | 徽章半边通过；「标签在字段上方」不成立（三行均为标签在控件左侧同行） | 同上 **`D-04`**；并入 8.1 未满足清单 | 进 `@heavenzhen999/dsh-open-in-editor` 详情页 → 逐行比 `[data-settings-field-label]` 与 `[role="switch"]` 的 rect：三行 `labelLeftOfSwitch=0`、`labelTopVsSwitchTop=3` |
| SC-09 ③ | **未通过** | 徽章半边通过；「标签在字段上方」不成立（四行均为标签在控件左侧同行） | 同上 **`D-04`**；并入 8.1 未满足清单 | 进 `@heavenzhen999/dsh-git-worktree` 详情页 → 逐行比同一对 rect：四行 `labelLeftOfSwitch=0`、`labelTopVsSwitchTop=3` |
| SC-01 ⑦ | **未核过** | 「桥未启动」可见且红档字色/填色分离成立；「依赖未安装」与绿/黄两档在现环境不可达 | 属**环境构造缺口**，`docs/todo/20261203-配置页迁移差异.md` 第 2 节 SC-01 ⑦ 行只登记了源码口径（`card-model.ts:109-127` + shared `status-tier.ts:24-43`），未登记实机缺口 → 本票记未核过并**并入 8.1 未满足清单**，由后续批（真实 Figma 环境或未安装 `@figwright/mcp` 的环境）补核，不记通过 | ①依赖未安装：`mv ~/.dsh-plugins-workspace/profiles/web/node_modules/@figwright/mcp{,.bak}` → 重开该页 → 期望徽章为「依赖未安装」而非「桥未启动」→ `mv` 还原；②绿/黄档：接上 Figma 桌面版并在目标文件运行 Figwright 插件后点「测试连接」，读 `[data-status-badge]` 属性（`green`/`yellow`）与徽章 `color`、状态点填色 |

## 六、环境还原

- **配置文件未变**：核对前 md5 `67d75575d88f85d5bd06c6659285d330`（10158 字节、323 行、mtime `Dec 5 11:55`）；核对后 md5 同值、字节数与 mtime 同值，与核对前备份（`/tmp/cordis.patch.before-7.3.yml`）`md5 -q` 逐位相同。
- **未点过「保存」**：三屏的草稿改动全部在返回列表前回拨到已保存值（保存键均复归 `disabled`），故未产生任何 `config:` 段写入；`cordis.patch.yml` 里 `heavenzhen999-dsh-figma-mcp` 块仍是核对前的 `enabled: true`（`:314-317`），git-worktree 无新增键。
- **改过但未保存的草稿**（离开前均已回拨）：① figma `启用` `true→false→true`（中间点一次「恢复默认」，在 draft=默认时该键为禁用态、无副作用）；② open-in-editor `工作区菜单打开行` `false→true→false`；③ git-worktree `worktree 徽章` `true→false→true`。
- **测试动作**：figma 页点过一次「测试连接」（草稿态、空请求体、不写配置），结果为 `连接失败（bridge-down）：探测超时（15000ms）`，状态段读数未变；该动作只起临时桥实例，未落盘。
- **未动的东西**：`packages/**`、`docs/**`、宿主进程与 `DSH_HOME`、`tasks.md` 勾选（未打勾）；未跑 `pnpm check:all`。

## 七、票面与既有登记的矛盾（不改判据口径，只记事实）

1. **既有登记里「标签在上方已成立」与实机几何不一致**：`docs/todo/20261203-配置页迁移差异.md` 第 2.1 节 SC-02 ① 行（结论写「差异见 D-04」）以源码行为据，称「标签在上方、按钮常驻且默认态禁用都已成立」；三屏实机读数是标签与控件**同一行、标签在左侧**（`labelLeftOfSwitch=0`、`labelTopVsSwitchTop=3`，三屏 1+3+4 行读数一致）。`D-04` 行本身的后半句「字段行的行内布局整体缺席」与实机一致。本票按实机几何判 ①/③ 为未通过，判据原文不动；第 2.1 节那句「标签在上方已成立」宜在承接该条的规则面 spec 里就地更正。
2. **票面给的浏览器页不存在**：票面写「已有标签页 `pageId=2` 就停在 3081」，实测 `list_pages` 只有 `about:blank`（pageId=1），原标签页与它的 `?token=` 均已丢失；本票在 pageId=1 上按本机持久化 browser-session 授权面重建会话后进入同一宿主（未重启宿主、未改 `DSH_HOME`）。证据面因此只有 DOM 读数与命令输出，无截图。
3. **`ui-design.md` 的 SC-01 ① 与包描述文案相反**（非判据面，仅登记）：该包 README/描述正文写「每项右侧常驻「恢复默认」文字按钮」，实机复位键在字段下方；按票面「不做稿子与 `ui-design.md` 的文本一致性比对」，此项不单独出结论，只作 ① 的旁证。
