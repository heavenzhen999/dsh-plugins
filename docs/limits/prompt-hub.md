# dsh-prompt-hub 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装（见 [包 README](../../packages/dsh-prompt-hub/README.md)）。

## 依赖的非公开契约

下列宿主面是本包实际消费的依赖；失效后果按实现口径推定。真实宿主运行验证（DSH `0.4.0-rc.2`，2027-01-02）的逐项结论与未验证限制见
`.kiro/specs/20270101-prompt-hub-simplify/task-back/host-verification-result.md`；未验证项不视为已验证，是否阻塞交付按用户验收裁决（本特性用户接受浏览器层面验收，原生桌面未单独实测不阻塞交付）。

- **输入框左侧槽位**
  - 字面量 / 形态：`conversation.input.left`（本包经 `dsh-plugin-shared` 的 `CONVERSATION_INPUT_LEFT_SLOT` 引用，不写本地字面量）
  - 失效后果：槽名变更 → 「提示词」按钮**静默不出现**，无报错
- **输入区浮层槽与 CSS 锚定**
  - 字面量 / 形态：`conversation.input.overlay`（同经 shared 的 `CONVERSATION_INPUT_OVERLAY_SLOT` 引用，不写本地字面量；条目 id `prompt-hub-overlay`、order 12，与按钮各自独立）。面板在槽内就地渲染，由宿主浮层锚点（输入卡片上方零高定位容器）经 CSS `position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:90` 锚定，高度上限由宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)` 计算并写到面板根节点行内 `maxHeight`；打开时 `recomputeSignal` 取浮层订阅的完整宿主输入快照（`useInput` 的 `InputState`，草稿换行、附件增减、提交态变化均换引用），关闭时为 `false`。内容区 `overflow-y:auto` 承接超出滚动，层级 90 低于同槽宿主 slash 菜单的 100。
  - 失效后果：槽名变更 → 浮层**静默不出现**：按钮照常开合，但没有可渲染的面板；宿主定位/锚点样式变更或不再提供卡片上方定位容器 → 面板错位、越界或无法贴住输入卡片；`useAnchoredMaxHeight` 导入缺失/签名变更，或宿主新增不经 `InputState` 发布且不触发 resize/scroll 的卡片高度变化 → 客户端装配失败或高度收口滞后，面板可能遮挡输入卡片或超出视口顶部；无自建定位备用路径
- **删除确认弹窗**
  - 字面量 / 形态：宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `Modal`（headless 承载既有正文、按钮顺序与卡片版式；标题作可读名，遮罩、焦点捕获与 Esc 归宿主，`data-modal-autofocus` 标在「取消」）
  - 失效后果：宿主 Modal 契约变更 → 弹窗失去遮罩/焦点约束或 Esc 不生效；初始焦点标记失配 → 落焦不落在「取消」
- **会话作用域与输入面**
  - 字面量 / 形态：`ctx.sessions` / `ctx.conversation`，均为**可选**服务（经 `ctx.get()` 读，未声明进 `inject`）
  - 失效后果：服务缺席 → 关窗回焦退到该会话的触发按钮，不抛错
- **桌面端文本交互与 keyed surface 槽**
  - 字面量 / 形态：宿主 `uiConversation.interactions.register({ id, onInteraction })`（`uiConversation` 为可选服务，经 `ctx.get('uiConversation')` 读，不写入 `inject`）；keyed 槽 `conversation.chat.text-interaction`（本包经 shared 的 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 引用），槽条目 key 与交互 id 同为 `prompt-hub-clip`；仅当触发为 `contextmenu` 且宿主 `readText()` 非空时才 `preventDefault()` 并 `open()`；聊天区 `contextmenu` 监听、选区范围与内容排除、Esc / 外部点击 / blur 关闭由宿主负责
  - 失效后果：宿主缺 `uiConversation`、缺 `interactions` 或 `register` 非函数 → 桌面端右键剪藏入口**静默不出现**、不抛错，且不注册 keyed surface；提示词按钮、词库与设置卡照常。槽名、id/key 或宿主文本交互契约变化 → 条目无人认领或右键不触发，桌面入口静默失效
- **网页端引用选区胶囊与次级动作槽**
  - 字面量 / 形态：宿主的 `message-quotes` 插件负责引用选区判定、排除与胶囊渲染；本包只把「存为提示词」动作注册到 `conversation.chat.selection-actions`（本包经 shared 的 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 引用），条目 id `prompt-hub-clip`、order 200、locale 取本包 NS；只消费宿主 owner props 的 `readText()` / `clearSelection()` / `dismiss()`，是否呈现胶囊、跨节点/代码块/表格选区接纳、跨来源排除、胶囊层级与布局、Esc/外部点击/滚动关闭均由宿主控制
  - 失效后果：宿主未安装/未启用 `message-quotes`、不呈现引用胶囊、不接纳当前选区或未提供次级动作槽 → 动作**静默缺席**、不创建条目、不抛错；槽名/id/order 或 owner props 变化 → 动作无人认领、取不到选中文本或无法清选区/关胶囊；选区端点在宿主可见区外或选区不被接纳时宿主不呈现胶囊，动作随之不可用
- **桌面运行环境标记**
  - 字面量 / 形态：宿主 preload 在全局注入 `dshDesktop`；本包只做 `'dshDesktop' in globalThis` 的存在性判定来区分桌面端与网页端，不读写其属性值
  - 失效后果：标记改名或消失 → 本包按网页端处理（在引用选区胶囊次级动作槽挂载动作、不注册桌面右键入口）；网页端出现该标记 → 按桌面端处理（注册右键入口、不注册网页动作）。两路入口按环境互斥，不会同时出现
- **剪藏选区排除**
  - 字面量 / 形态：桌面端选区判定与排除由宿主文本交互负责（`[data-text-interaction-source]` 与排除区，本包只消费宿主给出的 `readText()`）；网页端选区接纳与排除全部由宿主引用胶囊负责（`[data-text-interaction-source]` 与引用选区范围），本包只渲染宿主接纳后的次级动作，不自持选区监听、不查询聊天 DOM、不写选区标记，也没有独立选区入口
  - 失效后果：宿主改选区标记或接纳规则 → 本包入口跟随宿主出现或消失，不自行补偿；宿主文本交互/引用胶囊契约变化 → 对应入口静默失效
- **设置区席位**
  - 字面量 / 形态：卡注册进宿主按包配置槽 `plugins.bundle.config`（槽 key = 包名，经 shared `registerBundleConfigPage` 注册；配置命名空间 = profile 条目 id）
  - 失效后果：槽名或槽 key 口径变更 → 设置卡**静默不出现**（按钮开关随之无法从卡里重开）
- **宿主 locale**
  - 字面量 / 形态：`ctx.locale.register(ns, {zh, en})` + `bind(ns)`
  - 失效后果：命名空间被占用 → 装配在字典注册处抛错，整套槽位与设置卡都不注册
- **词库文件**
  - 字面量 / 形态：`~/.dsh/prompt-hub/prompts.json`（本包自有格式，非宿主契约）
  - 失效后果：文件损坏 → 保留原文件不覆盖、以空词库可读态启动并提示路径

## 已知功能缺口

- **润色面已移除**：没有「润色」按钮、`POST /polish`、模型枚举与 provider / model 配置；该能力由别的插件承担。设置卡现为两项配置（「提示词」按钮开关、剪藏入口开关），每项带标签、说明与常驻「恢复默认」。
- **无 `tools/` `commands/` 面**：本包不提供模型工具与人类命令。
- **不读上游数据**：不保证与 `@sunjuntao/dsh-prompt-library` 的词库互通（不读其 SQLite、不向其写数据）。
- **条目行是单行紧凑形态**：标题超长走省略号；标签在单行里超宽时被裁掉，完整标题与标签可点「编辑」在表单里看。
- **删除不可恢复**：行内删除先弹宿主 `Modal` 确认（遮罩或 Esc 取消，初始焦点在「取消」），确认后直接落盘，不进入回收站。
- **剪藏入口按环境互斥**：桌面端只在聊天文本选区右键提供「存为提示词」入口，不挂载网页引用胶囊动作、不显示自绘选区入口；网页端只在宿主持有的引用选区胶囊次级动作区显示「存为提示词」动作，不提供右键入口、不显示自绘选区入口。两端入口只由运行环境与 `clipButtonEnabled` 决定，不为桌面端另设配置开关；网页动作依赖宿主引用胶囊，宿主未提供时不出现。
- **两端来源角色不可判定**：宿主文本交互与引用胶囊 owner props 都只提供选中文本、不提供消息角色；两端剪藏条目都只写采集时间、不写入 `role`，不伪造角色。
- **真实宿主 GUI 验证结论与限制**（2027-01-02，隔离 profile、DSH `0.4.0-rc.2`，详见 [host-verification-result.md](../../.kiro/specs/20270101-prompt-hub-simplify/task-back/host-verification-result.md)）：
  - 已验证：网页端单节点、跨多文本节点、代码块、表格选区均出现可点动作并保存宿主 Markdown；跨来源不出现；动作位于引用动作之后的次级动作槽；成功保存清选区、关胶囊、提示并刷新词库且不改草稿/不打开浮层；失败保留胶囊与选区并报可读错误；剪藏入口开关实时挂摘且不影响「提示词」按钮；`message-quotes` 禁用时静默缺席无报错；网页端无自绘选区入口和右键入口。浮层 1200×900 / 1000×800 / 1200×450 的同宽锚定、内容区滚动、高度上限与窗口缩放随动、与宿主 slash 菜单同槽共存、默认首焦/重开保留本会话搜索与标签筛选、Esc/外点关闭与回焦均验证；同槽菜单层级与不裁切成立。修复前补验（独立实例 51709）确认：会话滚动时卡片位置稳定且浮层保持 gap 8；8100 码点长选区经真实手势（点击起点、滚轮滚到末尾、Shift 点击终点右缘）保存为 8000 码点正文与 40 码点标题并显示截断提示，清选区并移除胶囊；临时测试次级动作提供者（order 150）与引用动作、本包动作按序共存且都可点。
  - 高度重算已修复（2027-01-02 修复后在独立实例 50920 复验）：此前浮层只把打开态布尔值作为宿主 `useAnchoredMaxHeight` 的重算信号，输入卡片展开不触发重算，曾复现面板 `maxHeight` 停留 `378.5px`、`top=-36` 越出视口。现浮层订阅完整宿主输入快照并作信号：Greeting 紧凑卡片打开时 `h=116, top=398.5`、面板 `top=12, bottom=390.5, maxHeight=378.5px, gap=8`；保持打开输入 6 行草稿后卡片 `h=212, top=350.5`，面板 `top=12, bottom=342.5, maxHeight=330.5px, gap=8`；8 行时卡片 `h=260, top=326.5`，面板 `top=12, bottom=318.5, maxHeight=306.5px, gap=8`；收起为短草稿后卡片回 `h=116`，面板回 `top=12, bottom=390.5, maxHeight=378.5px, gap=8`；展开态关闭后重开面板仍 `maxHeight=306.5px, top=12, gap=8`。1000×800 与 1200×450 视口下（8 行草稿卡片 `h=260`）面板分别收口为 `maxHeight=300px`/`125px`、`top=12`、`gap=8`，无横向溢出；消息会话中卡片 `h=100` 打开面板 `maxHeight=663px`，展开到 `h=260` 后收口为 `503px`、`gap=8`；会话滚动 `scrollTop 0→38` 时卡片与面板随动（面板 `bottom 515→493`、`maxHeight 503→481px`、`gap=8`），仍在视口内。附件增减等其它输入态变化会换输入快照引用，已有组件测试覆盖；真实宿主本轮未单独操作附件上传。
  - 原生桌面未单独实测：本轮只启动 Web 页面；真实桌面右键回归仅在真实 Web 宿主中注入桌面标记模拟了桌面分支（出现/保存/成功清理/失败保留/Esc/空选区/跨来源），不等同原生桌面。用户裁决以浏览器层面通过作为本次验收依据，原生桌面未单独实测不阻塞交付；若未来需原生桌面发布，仍应按上述清单补测。补验中的「其它次级动作并存」使用测试专用提供者，不等同生产第三方插件。
- **桌面端键盘唤起与原生右键菜单待人工验证**：宿主以 `clientX === 0 && clientY === 0` 识别键盘 contextmenu（Shift+F10 / 菜单键），本包未提供原生桌面的键盘可达性实测，入口能否被键盘唤出并可达、Tab / Enter / Space / Esc 操作路径与焦点落点/归还是否正常均**待人工验证**；入口打开时原生右键菜单是否被抑制、无选区时原生菜单是否照常出现、是否出现双菜单竞争，同样**待人工验证**（桌面分支模拟中的键盘路径已打开之，但不冒充原生桌面验证）。

## 共存与冲突结论

- **与上游并存**：两个提示词插件同开时，本包的「提示词」按钮排在输入框左侧**独立 item**（`conversation.input.left` 上 order 12，上游占 10 / 11），与上游按钮不重叠、不互相遮挡；浮层占 `conversation.input.overlay` 的 order 12，宿主 slash 菜单常驻同槽 order 0，本包浮层与它同槽共存（菜单层级 100 在浮层 90 之上）。
- **不接管键盘**：本包不做 `#` 触发，不拦截输入框打字、回删与发送；上游的键盘面不受本包影响。
- **不建侧边栏入口**：本包不注册菜单/侧边栏项，避免与上游及官方入口抢位。
- **不抢桌面文本交互 id**：桌面端只注册固定 id `prompt-hub-clip` 的文本交互消费者与同 key 的 keyed surface，不注册其它 id；无选区、跨来源或非聊天内容区域时宿主 `readText()` 为空或 `null`，本包不阻止默认、不打开 surface。网页端不注册桌面文本交互消费者。
- **引用胶囊不抢动作位**：网页端只在 `conversation.chat.selection-actions` 注册条目 id `prompt-hub-clip`、order 200 的动作，不渲染自己的胶囊或选区入口；只在宿主已接纳并呈现引用胶囊时渲染。
- **设置命名空间**：profile 条目 id = `heavenzhen999-dsh-prompt-hub`（`cordis.patch.yml`），设置表单由宿主从 `Config` schema 派生（两项：`promptButtonEnabled`、`clipButtonEnabled`）；与上游的同名能力无命名冲突（本包不写上游设置）。
