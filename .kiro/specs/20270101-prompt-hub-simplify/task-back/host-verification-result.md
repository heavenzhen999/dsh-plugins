# 真实宿主 GUI 验证结果 · 20270101-prompt-hub-simplify

## 环境

- 宿主：DSH `0.4.0-rc.2`（`/Applications/DeepSeek Harness.app`，2027-01-02 Asia/Shanghai）。
- 实例：隔离 `DSH_HOME=/tmp/dsh-prompt-hub-gui-home`、profile `verify`（web 模板 + 工作树 `dsh-prompt-hub` 构建产物），`http://127.0.0.1:3091`。
- 最终代码状态：HEAD `bd5a358`（`Revert "fix(20270101-prompt-hub-simplify): 关闭浮层时重置筛选状态"`），恢复 `5e566f6` 的既有筛选保留语义；该回退后已重建插件并重新进行 6.1 几何与重开取证、6.2 网页剪藏取证。`6929339` 仅作为已撤销的误改记录，不在最终产物中生效。
- 浏览器：HeadlessChrome 159（真实宿主页面与宿主实际 DOM/事件，不是 jsdom 单测），视口按条目标注（1200×900 / 1200×450 / 1000×800）。除 6.2 单独列出的禁用项外，`message-quotes` 启用。
- 说明：原生桌面 Electron 窗口因电脑使用会话锁定（`sessionLocked=true`）未能操作；6.2 的桌面路径证据为「在真实 Web 宿主页面注入 `window.dshDesktop` 标记并触发插件重新应用」的桌面分支模拟，不等同于原生桌面验证，已在限制中如实登记。
- 验收裁决（用户，2027-01-02）：浏览器层面验证通过即可设定为通过；原生桌面 4.1–4.4 未单独实测不再阻塞本特性交付。本文件仍按实际执行事实把原生桌面登记为未验证，不冒充原生桌面结果。
- 修复前补验实例（2027-01-02 10:54 +08:00，独立临时 `DSH_HOME`（目录名 `dsh-prompt-hub-realhome-20270102`，由 `~/.dsh-plugins-workspace` 克隆）、profile `web`、端口 `51709`，8 个 worktree 插件经 `link:` 协议链接安装；HeadlessChrome 159，视口 1200×813）：复核 6.1/6.2 原未验证项，确认需求 1.3/1.4 的高度重算缺陷，结果见文末「2027-01-02 修复前补验（独立实例 51709，确认高度重算缺陷）」。
- 修复后复验实例（2027-01-02 11:35–11:38 +08:00，独立临时 `DSH_HOME`（目录名 `dsh-prompt-hub-fix-20270102`，由 `~/.dsh-plugins-workspace` 克隆）、profile `web`、端口 `50920`，8 个 worktree 插件经 `link:` 协议链接安装；修复提交 `0bb8c09` 的构建产物；HeadlessChrome 159，初始视口 1200×813）：复验需求 1.3/1.4 修复，结果见文末「2027-01-02 修复后复验（独立实例 50920）」。

## 任务 6.1 词库浮层锚定、高度与共槽的真实验证

| 项 | 结论 | 实测证据 |
| --- | --- | --- |
| 输入卡片上方同宽锚定 | 通过 | 1200×900：panel `x=380.5,w=712,y=12,h=750,bottom=762`，card `x=380.5,w=712,top=770,h=100`；宽度差 0、左缘差 0、gap 8px。panel `position:absolute; z-index:90`，无 `data-prompt-hub-surface` / `data-panel-placement` 或探针节点；父级为槽内空 div（宽 0，宿主 overlay 锚点内）。 |
| 内容超高仅内容区滚动、不遮挡输入框 | 通过 | 1200×900、28 条词库数据：panel 行内 `maxHeight=750px`；`[data-testid=prompt-hub-panel-content]` `clientHeight=702, scrollHeight=1390, scrollTop=0→688`，滚到底后末条「删除」按钮 `top=717,bottom=747` 完全落在内容区 `59–761` 内；card `top=770`，gap 8px。 |
| 高度限制写入来自 `useAnchoredMaxHeight` | 通过 | 同一已打开面板随视口变化的行内 `maxHeight`：1200×900 为 `750px`、1000×800 为 `650px`、1200×450 为 `300px`，分别等于 card top（770/670/320）−8−12；宿主运行期未抛错（导入路径与 `Modal` 同源可运行）。 |
| 窗口缩放随动 | 通过 | 1000×800：panel `x=168.5,w=712,y=12,h=650,bottom=662`，card `x=168.5,w=712,top=670,h=100`，gap 8；内容区 `clientHeight=602, scrollHeight=1390`；文档 `scrollWidth=clientWidth=1000`。1200×450：panel `x=380.5,w=712,y=12,h=300,bottom=312`，card `x=380.5,w=712,top=320,h=100`，gap 8；内容区 `clientHeight=252, scrollHeight=1390`；文档 `scrollWidth=clientWidth=1200`，无横向溢出。 |
| 输入卡片高度变化随动（多行草稿收展） | **通过**（2027-01-02 修复后复验） | Greeting 紧凑卡片打开时 `h=116, top=398.5`、面板 `maxHeight=378.5px, gap=8`；保持面板打开输入 6 行草稿后卡片 `h=212`，面板 `top=12, bottom=342.5, maxHeight=330.5px, gap=8`；8 行时卡片 `h=260`，面板 `maxHeight=306.5px, gap=8`；收起为短草稿后回 `maxHeight=378.5px, gap=8`；展开态关闭重开仍 `maxHeight=306.5px, top=12, gap=8`。三档视口与会话滚动见修复后复验节。修复前 51709 实例曾复现 `maxHeight=378.5px`、`top=-36`，根因与修复见下文。 |
| 会话滚动随动 | **通过**（2027-01-02 修复前后均复验） | 修复前：消息会话卡片 `top=683,h=100` 时面板 `maxHeight=663px, top=12, bottom=675, gap=8`；滚轮会话 `scrollTop 0→102` 后卡片位置不变、面板几何不变，仍 gap 8 且不越界。修复后：8 行草稿使卡片 `h=260` 时面板 `maxHeight=503px`；滚轮会话 `scrollTop 0→38` 后 card `top 523→501`，panel `bottom 515→493`、`maxHeight 481px`、`top=12`、gap 8，仍在视口内。 |
| 与宿主 slash 菜单同槽共存 | 通过 | 1200×900：面板已打开后输入 `/`，slash listbox `x=384.5,w=704,y=370,h=392,bottom=762` 与 panel `x=380.5,w=712,y=12,h=750,bottom=762` 同时存在；panel `z-index:90`；`elementFromPoint` 在 panel 中心命中 slash 选项容器（`DIV role=presentation`，文本「添加」），宿主菜单在上且可操作。Esc 先关闭 panel、listbox 保留；后续 Esc 关闭 listbox，二者互不阻断。全过程无页面报错。 |
| 关闭 / Esc / 外点 / 回焦 / 重开语义 | 通过 | 最终构建 `bd5a358` 复测：打开面板输入搜索词「HV临时条目」筛出 12 条并点击条目标签 `hv`（12 个标签按钮 `aria-pressed=true`），再打开某条删除确认，焦点在取消按钮；Esc 关闭确认并保留面板与筛选、焦点回删除按钮；再按 Esc 关闭面板，`activeElement` 为 `[data-composer-input="true"]` 输入框。再次点击「提示词」重开：搜索框值仍为「HV临时条目」、12 个 `hv` 标签仍为 `aria-pressed=true`、列表仍为 12 条筛选结果、焦点在 `[data-testid=prompt-hub-search]` 搜索框、无残留删除确认；符合既有「关闭复位表单/临时确认、重开保留本会话搜索与标签筛选、回到列表视图」语义。面板打开时 document click（面板与触发按钮之外）关闭浮层。 |
| 不被输入卡片裁切 | 通过 | 1200×900 / 1000×800 / 1200×450 三档视口 panel 底边均止于 card 顶边上方 8px（762/770、662/670、312/320），panel 跨到消息区上方完整显示；三档内容区均有 `scrollWidth=clientWidth`（710/710），文档无横向溢出。 |

### 6.1 限制与未满足项

- **输入卡片高度重算已修复并复验通过**（修复提交 `0bb8c09`，需求 1.3/1.4）：此前浮层只把打开态布尔值作为宿主 `useAnchoredMaxHeight` 的重算信号，卡片展开不触发重算（2027-01-02 修复前复验确认 `maxHeight=378.5px`、`top=-36`）；现浮层订阅完整宿主输入快照并作为 `heightSignal` 交给面板，卡片展开/收起时宿主 hook 因 `signal` 变化重新收口。修复后实测见文末「2027-01-02 修复后复验（独立实例 50920）」。
- 高度重算依赖宿主输入快照覆盖所有导致卡片高度变化的状态（`InputState` 的草稿、附件、提交态等）；真实宿主本轮验证了多行草稿 6/8 行展开、收起、重开、1000×800 与 1200×450 视口缩放、消息会话卡片展开与会话滚动，未单独操作真实附件上传，附件等其它输入态变化仅由组件测试验证信号换引用。若宿主新增不经 `InputState` 发布且不触发 resize/scroll 的卡片高度变化，仍可能滞后。
- 原生桌面 Electron 窗口首轮因 `sessionLocked=true` 未能操作、本轮只按要求验证 Web 页面，见 6.2 限制登记；网页真实宿主路径已测。
- 现场读数来自隔离宿主页面，相关截图仅用于本轮核对、未随规格入库；任何未验证项均未宣称通过。

## 任务 6.2 网页端选区剪藏与桌面右键回归的真实验证

### 环境与操作说明

- 网页端：`dshDesktop` 未定义，`message-quotes` 启用；在会话首条消息的 `data-text-interaction-source` 内构造单节点/富文本、代码块、表格与跨节点 DOM 后，用真实宿主页面选区、`selectionchange`/`mouseup`/`pointerdown`/`contextmenu` 事件驱动。跨来源使用第一条与第二条消息的真实来源边界。
- 宿主给网页剪藏动作的文本为 Markdown 序列化；下表「正文」指 `capture` 保存结果，跨节点选中原文用 `getSelection().toString()` 对照内容完整。
- 长选区与滚动的未能实测部分已如实标「未验证」/限制，不以程序化点击隐藏按钮冒充用户可点击。

| 项 | 结论 | 实测证据 |
| --- | --- | --- |
| 单节点选区出现动作 | 通过 | 选中「第一段：单节点文本与 **粗体节点** 以及 `行内代码节点` 组合。」后，宿主 `[data-selection-action-bar]` 显示「引用文本\n存为提示词」，`[data-testid=prompt-hub-selection-clip-action]` 存在且 `aria-busy=false`。 |
| 跨多个文本节点选区 | 通过 | 选区从首段首字符到第二段末尾（跨 `<strong>`、`<code>`、代码块、表格、后续段落），`getSelection().toString()` 长度 111，胶囊可见且动作存在；保存正文为宿主 Markdown（含 `**…**`、`` `…` ``、围栏代码、表格），首尾及全部文本无丢失，采集时间 `capturedAt` 为 ISO 时间。 |
| 代码块选区 | 通过 | 仅选中代码块文本 `const alpha = 1\nconst beta = 2`，胶囊可见（`visibility=visible`）且动作存在；保存正文为三反引号围栏包裹的 `const alpha = 1\nconst beta = 2`，标题按「首个有内容行前 40 码点」得到三个反引号字符（`"```"`），采集时间存在。 |
| 表格选区 | 通过 | 选中表格数据单元 `表格单元一\t表格单元二\n表格单元三\t表格单元四`，胶囊可见且动作存在；保存正文为 Markdown 表格 `| 列A | 列B |\n| - | - |\n| 表格单元一 | 表格单元二 |\n| 表格单元三 | 表格单元四 |`，标题 `| 列A | 列B |`，采集时间存在。 |
| 跨来源选区不出现 | 通过 | 从第一条消息的后续段落跨到第二条消息「来源二：跨来源选区验证消息」，`getSelection().toString()` 长度 262；宿主无引用胶囊（`[role/selection bar]` 不存在），`prompt-hub-selection-clip-action` 不存在，词库条数保持 28 未增。 |
| 动作位置/顺序、与引用动作并存可点 | 通过 | `[data-selection-action-bar]` 子节点顺序：`BUTTON`「引用文本」→ `DIV[data-slot="conversation.chat.selection-actions"]`（内含本包动作）。点击「引用文本」后草稿出现对应 Markdown 引用、胶囊关闭；再次选区后点「存为提示词」可保存。动作位于宿主胶囊次级动作槽内，不是独立容器。 |
| 与其它次级动作并存 | **通过**（2027-01-02 补验，测试提供者） | 隔离 profile 临时装入第二个提供者 `@rv-test/dsh-selection-coexist-probe`（order 150，id `rv-other-selection-action`）；真实选区下胶囊文本为「引用文本 / 其它动作探针 / 存为提示词」，槽子项按 order 依次为测试提供者、本包。真实点击探针返回 `{clicks:1,textLength:80,hasClearSelection:true,hasDismiss:true}`，选区仍为 44 字符且本包动作仍可见；随后点击本包动作保存成功。测试提供者是测试夹具，不等同于生产第三方插件。 |
| 长文本（8100 码点）真实手势保存与截断 | **通过**（2027-01-02 补验） | 真实点击首字符 → 滚轮滚到底（`scrollTop=3888`，`scrollHeight=4625,clientHeight=737`）→ Shift 点击末字符右缘：`selection.toString().length=8100`（anchor=0, focus=8100），`[data-selection-action-bar]` 与动作 `visibility=visible`（action `x=893.5,y=494,w=86,h=28`）。真实点击动作后：提示「已存为提示词 / 已截断为前 8000 字符」（`role=status`）、选区清空、胶囊/动作移除、面板未打开、草稿未变，条目 29→30；新条目 title 为 40 个「长」、body 为 8000 个「长」、`source` 仅 `capturedAt`。 |
| 滚动 / 取消选区 / Esc / 外点关闭与清理 | 通过 | 有可滚动量（`scrollHeight=2084, clientHeight=824`）时选区胶囊可见；滚动 `scrollTop 0→140` 后宿主将 `[data-selection-action-bar]` 设为 `visibility:hidden`，动作在其内同样 `visibility:hidden`，无独立浮层残留；清空选区后 bar 与动作均从 DOM 移除。Esc 后 bar/动作从 DOM 移除、选区保留（`selectionLen=13`）；在输入框上 `pointerdown` 外点后 bar/动作从 DOM 移除、选区保留（`selectionLen=13`）；清空选区后 bar/动作移除。 |
| 常规选区保存结果、成功提示、清选区关胶囊、刷新词库、不改草稿、不打开面板 | 通过 | 单节点保存：词库条数 24→25；保存标题/正文正确、`source.capturedAt=2027-01-01T16:54:38.170Z`；50ms 时 `[data-testid=prompt-hub-clip-toast]` 文本「已存为提示词」、`role=status`；点击后选区为空、bar 从 DOM 移除、`prompt-hub-panel` 未打开、输入框草稿前后完全一致。随后点击「提示词」打开面板，面板含刚保存条目（刷新生效）。 |
| 保存失败保留胶囊与选区并提示、不建伪条目 | 通过 | 模拟 `POST /api/dsh-prompt-hub/prompts` 拒绝：保存前后词库条数均 28；`prompt-hub-clip-toast` 文本「网络不可达，请稍后重试」、`role=alert`；bar 仍显示「引用文本\n存为提示词」且 `visibility=visible`，动作存在、`aria-busy=false`，选区长度 29 保留。 |
| 剪藏入口开关实时挂摘且不影响提示词按钮 | 通过 | 设置页将「剪藏入口」关闭并保存后回到会话：选区胶囊仍显示「引用文本」，`prompt-hub-selection-clip-action` 不存在，`提示词` 按钮仍存在；重新打开并保存后：胶囊显示「引用文本\n存为提示词」，动作存在且可见，`提示词` 按钮仍存在；全程未刷新页面/重启宿主。 |
| 禁用 `message-quotes` 时静默缺席无报错 | 通过 | 隔离 profile 临时禁用 `message-quotes` 并重启后：选中文本长度 17，`[data-selection-action-bar]` 不存在、网页动作/桌面动作/浮层标记均不存在；提示词面板仍可打开；页面控制台仅有宿主既有的 `form field element should have an id or name attribute` 提示，无本包异常。 |
| 网页端无自绘浮标、无右键入口 | 通过 | 网页会话选中文本出现胶囊时 `[data-prompt-hub-surface]` 计数 0；对选区派发右键 `contextmenu` 后 `prompt-hub-clip-action-desktop` 不存在、`conversation.chat.text-interaction` keyed 槽不存在、无独立浮层，`dshDesktop` 为 `undefined`。 |
| 真实桌面端右键回归（出现/保存/成功/失败/空选区与跨来源/无胶囊动作） | 未验证 | 原生桌面 Electron 窗口无法在 `sessionLocked=true` 下操作，不能用网页端替代声称通过；辅助桌面分支模拟结果见下节，限制保留。 |

### 桌面分支模拟（辅助证据，不等同真实桌面）

在真实 Web 宿主页面注入 `window.dshDesktop = {}` 并触发插件重新应用后，可观察到桌面分支；以下仅证明桌面分支代码在真实宿主 DOM 下的行为，不改变上节「真实桌面端回归未验证」的结论。

| 项（桌面分支模拟） | 结论 | 实测证据 |
| --- | --- | --- |
| 不注册胶囊动作、不显示独立浮标 | 通过 | 选中「第一段：桌面分支验证选区。」时 `[data-selection-action-bar]` 仅「引用文本」，`prompt-hub-selection-clip-action` 不存在、`[data-prompt-hub-surface]` 计数 0；`contextmenu` 打开的是 `conversation.chat.text-interaction` keyed 槽。 |
| 右键出现「存为提示词」并成功保存 | 通过 | 对选区触发 `contextmenu`（键盘路径 `clientX=0, clientY=0`）：keyed 槽存在，`[data-testid=prompt-hub-clip-action-desktop]` 文本「存为提示词」。点击后词库条数 23→24，标题/正文「第一段：桌面分支验证选区。」，`source.capturedAt=2027-01-01T16:53:41.009Z`，提示「已存为提示词」`role=status`；随后选区为空、桌面动作与 keyed 槽均消失、bar 关闭。 |
| 失败保留 surface 与选区并提示 | 通过 | 模拟保存失败：条数 24→24，`prompt-hub-clip-toast`「网络不可达，请稍后重试」`role=alert`，选区保留「第二段：桌面分支失败保留验证。」，桌面动作仍在、`aria-busy=false`、keyed 槽仍在。 |
| Esc/空选区/跨来源不出现 | 通过 | Esc 后桌面动作消失、选区保留 15 字符；清空选区后对消息派发 `contextmenu`，桌面动作/keyed 槽均不存在；跨来源选区（长度 258）派发 `contextmenu` 后桌面动作/keyed 槽均不存在。 |

### 6.2 限制与未满足项

- 原生桌面 Electron 窗口首轮未操作（`sessionLocked=true`），本轮按要求只验证 Web 页面；真实桌面右键回归仍为未验证，桌面分支模拟不冒充原生桌面结果。
- 与「其它次级动作并存」由 2027-01-02 补验中的测试专用提供者验证（真实槽提供者，但非同生产第三方插件）。
- 8100 码点长选区已由 2027-01-02 补验的真实手势（点击起点 → 滚轮滚到末尾 → Shift 点击终点右缘）通过；此前「程序化全选时端点离屏导致胶囊隐藏」的形态不再作为未验证限制。
- 滚动时宿主以 `visibility:hidden` 隐藏整个胶囊及其中的动作，保留已挂载 DOM；清空选区/取消/外点/Esc 后宿主移除 bar（动作随之移除），未见独立残留浮层。
- 首轮现场读数来自隔离宿主页面，没有单独截图/原始日志文件落盘；补验的现场截图保存于本轮临时环境、未随规格入库。

## 2027-01-02 修复前补验（独立实例 51709，确认高度重算缺陷）

- 环境：独立临时 `DSH_HOME`（由 `~/.dsh-plugins-workspace` 克隆，目录名 `dsh-prompt-hub-realhome-20270102`）、profile `web`、端口 `51709`（启动时探测未被占用）；`dsh` 0.4.0-rc.2；HeadlessChrome 159，视口 1200×813。8 个 worktree 插件以 `dsh plugin --profile web add link:<absolute package dir>` 安装（生成 profile 依赖 `link:` 指向当前 worktree 的 8 个包；未使用 `local:link:`，该写法在本机 pnpm 11.28.5 被报为无效包名）。
- 词库数据：补验前复制环境已有 1 条；通过本机 `/api/dsh-prompt-hub/prompts` 新建 28 条 `RV 测试条目` 供面板高度检查（总数 29），长选区与共存保存分别增至 30、31。均为隔离副本内的测试数据。
- 浮层几何（需求 1.3/1.4）：
  - 初始打开：card `x=380.5, top=398.5, w=712, h=116`；panel `x=380.5, top=12, bottom=390.5, w=712, h=378.5, position:absolute, z-index:90`；inline/计算 `maxHeight=378.5px`；gap=8；content `clientHeight=331, scrollHeight=1438, scrollWidth=clientWidth=705`；29 条词目；dialog `role=dialog, aria-modal=false`。
  - **输入卡片展开（未通过）**：保持面板打开，聚焦 `[data-composer-input]`，用 CDP `Input.insertText` 输入 6 行草稿（不触发 pointerdown 外点关闭）；card 变为 `top=350.5, h=212`，panel `bottom=342.5`（仍 gap 8），但 `maxHeight` 仍为 `378.5px`、高度 `378.5px`、`top=-36`。截图可见面板顶部搜索区与首行被裁掉；视口高 813。根因：宿主 `useAnchoredMaxHeight` 的 `useLayoutEffect` 依赖 `[ref,cap,signal,margin]`，fit 由 `window resize` 与捕获阶段 `scroll` 触发，不观察卡片尺寸；本包传入 `signal=snapshot.open`，卡片展开不会重算。该失败在 Greeting 紧凑卡片下稳定复现。
  - 以已展开卡片（`h=212, top=350.5`）重新打开面板：`maxHeight=330.5px, top=12, bottom=342.5, gap=8, h=330.5`，content `clientHeight=283, scrollHeight=1438`。
  - 面板打开时收起草稿回紧凑卡片：card `top=398.5,h=116`，panel `top=60,bottom=390.5,h=330.5,maxHeight=330.5px,gap=8`（`maxHeight` 未增大到 378.5，但仍在视口内）。
  - 消息会话（卡片 `top=683,h=100`）打开面板：`maxHeight=663px, top=12, bottom=675, gap=8`；滚轮滚动会话 `scrollTop 0→102` 后 card/panel 几何不变，仍 within viewport；面板内滚动 `contentScrollTop 0→919` 正常。该会话中卡片展开到 `h=212`（`top=571`）时 `maxHeight` 变为 `551px`（伴随 window 捕获 scroll 事件），说明重算依赖 scroll 事件而非卡片尺寸变化，不能消除紧凑卡片场景的失败。
- 长选区（需求 3.4，通过）：将真实消息的 `data-text-interaction-source` 内替换为 8100 个「长」字符的段落；`scrollHeight=4625, clientHeight=737`。真实点击首字符（`x=403.5,y=332.5`）放置 caret，滚轮滚到底（`scrollTop=3888`），Shift 点击末字符右缘（`x=900,y=476.5`，`modifiers=8`）后 `selection.toString().length=8100`（anchor=0, focus=8100）；`[data-selection-action-bar]` 可见（`x=821.5,y=493,w=158,h=30`），动作 `x=893.5,y=494,w=86,h=28` 可见可点。点击后 toast 文本「已存为提示词\n已截断为前 8000 字符」、`role=status`；selectionLen=0、bar/action 移除、panel 未打开、composer 空；词库 29→30；新条目 titleLength=40、bodyLength=8000（全「长」）、source=`{capturedAt:"2027-01-02T03:01:18.889Z"}`（无 role）。
- 其它次级动作共存（需求 3.4，通过，测试提供者）：在隔离副本的 `conversation.chat.selection-actions` 中增加测试提供者 `@rv-test/dsh-selection-coexist-probe`（id `rv-other-selection-action`、order 150；经 `link:` 装入副本 profile，不修改工作树源码）。真实选区下 bar 文本「引用文本 / 其它动作探针 / 存为提示词」；槽子项为 `[rv-test probe, @heavenzhen999/dsh-prompt-hub]`；两者均可见。真实点击探针：`window.__rvOtherSelectionAction={clicks:1,textLength:80,hasClearSelection:true,hasDismiss:true}`，选区仍 44 字符、bar 与本包动作仍可见；再真实点击本包动作：toast「已存为提示词」`role=status`、选区清空、bar/动作/探针移除、词库 30→31；新条目 title 为「```」、bodyLength=80（本次选区覆盖到的代码块/表格 Markdown），`source.capturedAt=2027-01-02T03:03:10.059Z`。测试提供者只用于隔离 profile 的共存验证，不是生产插件。
- 未验证项：原生桌面 Electron 的 4.1–4.4 场景未单独操作（本轮只启动 Web 页面）；4.3/4.4 的原生桌面不注册胶囊动作、无独立浮标、双端互斥、桌面端开关挂摘仍待实测。按用户 2027-01-02 裁决，以浏览器层面通过验收，上述未单独实测项不阻塞本次交付。

## 2027-01-02 修复后复验（独立实例 50920）

- 环境：独立临时 `DSH_HOME`（由 `~/.dsh-plugins-workspace` 克隆，目录名 `dsh-prompt-hub-fix-20270102`）、profile `web`、端口 `50920`；`dsh` 0.4.0-rc.2；HeadlessChrome 159，初始 inner 视口 1200×813；8 个 worktree 插件经 `link:` 链接，其中 `@heavenzhen999/dsh-prompt-hub` 指向修复提交 `0bb8c09` 的 worktree，复验前已执行 `pnpm -C packages/dsh-prompt-hub build`。
- 词库数据：复制环境原有 1 条；通过本机 `/api/dsh-prompt-hub/prompts` 新建 28 条 `FIX 测试条目`（总数 29），均为隔离副本内测试数据。
- 修复点（代码见 `0bb8c09`）：`PromptHubOverlay` 用宿主 `useInput` 订阅完整输入快照（`INPUT_SIGNAL_SELECTOR` 返回 `InputState` 本身），读取 `input.draft` 并把整个快照作为 `heightSignal` 传给 `PromptHubPanel`；面板的 `recomputeSignal` 在打开时为 `heightSignal`（缺省退回 `true`）、关闭时为 `false`，交给宿主 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)`。宿主 hook 的 `useLayoutEffect` 依赖 `[ref,cap,signal,margin]`，因此草稿换行、附件增减、提交态等输入快照变化会立即重新计算 `maxHeight`，不需要等 window scroll 或重新打开；未新增探针、`ResizeObserver`、window 事件监听或 portal（需求 1.6 边界保持）。
- Greeting 紧凑卡片（29 条词目）：
  - 初始打开：card `top=398.5, bottom=514.5, h=116`；panel `top=12, bottom=390.5, h=378.5, maxHeight=378.5px, gap=8, position=absolute, z-index=90`；content `clientHeight=331, scrollHeight=1438, scrollWidth=clientWidth=705`；29 条词目；搜索框获得焦点。
  - 保持面板打开输入 6 行草稿（聚焦 `[data-composer-input]` 后用真实 `Input.insertText`）：card `top=350.5, bottom=562.5, h=212`；panel `top=12, bottom=342.5, h=330.5, maxHeight=330.5px, gap=8`，`withinViewport=true`，content `clientHeight=283, scrollHeight=1438`。与修复前同场景（`top=-36, maxHeight=378.5px`）相比，顶部不再越出视口。
  - 收起为短草稿（聚焦输入框并用 `document.execCommand('selectAll')` + `insertText('短草稿')`）：card `top=398.5, h=116`；panel `top=12, bottom=390.5, h=378.5, maxHeight=378.5px, gap=8`；content `clientHeight=331, scrollHeight=1438`。高度上限随收起回增，修复前遗留的 `330.5px` 旧值不再出现。
  - 展开为 8 行草稿（聚焦后选中并 `Input.insertText`）：card `top=326.5, bottom=586.5, h=260`；panel `top=12, bottom=318.5, h=306.5, maxHeight=306.5px, gap=8`，`withinViewport=true`；content `clientHeight=259, scrollHeight=1438`。
  - 展开态关闭并重开：真实点击触发按钮关闭后 `panelOpen=false`，草稿仍 8 行；再次真实点击触发按钮打开，card `top=326.5, h=260`；panel `top=12, bottom=318.5, h=306.5, maxHeight=306.5px, gap=8`，焦点在 `prompt-hub-search`。
- 窗口缩放（8 行草稿、卡片 `h=260`，面板保持打开；同一 CDP 会话内设置视口后测量）：
  - 1000×800：inner `1000×800`；card `x=168.5, top=320, bottom=580, w=712, h=260`；panel `x=168.5, top=12, bottom=312, w=712, h=300, maxHeight=300px`；gap=8，within viewport，无横向溢出；content `clientHeight=252, scrollWidth=clientWidth=705`。
  - 1200×450：inner `1200×450`；card `x=380.5, top=145, bottom=405, w=712, h=260`；panel `x=380.5, top=12, bottom=137, w=712, h=125, maxHeight=125px`；gap=8，within viewport，无横向溢出；content `clientHeight=77, scrollWidth=clientWidth=705`。
- 消息会话（点击侧栏「OK 确认回复 (5)」）：card 初始 `top=683, bottom=783, h=100`；打开面板 panel `top=12, bottom=675, maxHeight=663px, gap=8`。保持面板打开，聚焦输入框并用真实 `Input.insertText` 输入 8 行：card `top=523, bottom=783, h=260`；panel `top=12, bottom=515, maxHeight=503px, gap=8`，within viewport；content `clientHeight=455, scrollHeight=1438`。向 `[data-conversation-scroll]` 注入 2000px 测试占位使内容可滚动（`scrollHeight=775, clientHeight=737`），在面板外侧真实滚轮滚动 3×400：`scrollTop 0→38`；card `top 523→501, bottom 783→761`；panel `bottom 515→493, top=12, maxHeight 503→481px, gap=8`，within viewport；面板内滚动 `contentScrollTop=0`，无独立残留。
- 自动化回归：新增 overlay 行为测试先失败（`AssertionError: expected true not to be true`，即输入快照变化前后高度信号均为 `true`）；修复后聚焦 4 个测试文件 88 例通过、`tests/index.spec.ts` 37 例通过、`pnpm -C packages/dsh-prompt-hub typecheck` RC=0；修复提交 `0bb8c09` 的提交钩子运行 `pnpm check:all` RC=0（15/15，9 包 304 文件 6247 例，prompt-hub 30 文件 720 例）；`pnpm smoke` RC=0（8 bundle 产物、零未激活、HTTP 303）。
- 残留边界：真实宿主未单独操作附件上传；组件测试以完整输入快照换引用覆盖草稿变化与 `attachmentIds` 变化，宿主实现中附件增减会发布新的 `InputState`，但未在真实页面实测该形态。原生桌面 4.1–4.4 仍未操作。

