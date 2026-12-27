# dsh-prompt-hub 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装（见 [包 README](../../packages/dsh-prompt-hub/README.md)）。

## 依赖的非公开契约

下列宿主面是本包实际消费的依赖；失效后果都已实测或按实现口径推定：

- **输入框左侧槽位**
  - 字面量 / 形态：`conversation.input.left`（本包经 `dsh-plugin-shared` 的 `CONVERSATION_INPUT_LEFT_SLOT` 引用，不写本地字面量）
  - 失效后果：槽名变更 → 「提示词」按钮**静默不出现**，无报错
- **输入区浮层槽**
  - 字面量 / 形态：`conversation.input.overlay`（同经 shared 的 `CONVERSATION_INPUT_OVERLAY_SLOT` 引用，不写本地字面量；条目 id `prompt-hub-overlay`、order 12，与按钮各自独立）
  - 失效后果：槽名变更 → 浮层**静默不出现**：按钮照常开合，但没有可渲染的面板
- **槽探针锚点**
  - 字面量 / 形态：浮层条目自渲染的探针元素实测矩形（`getBoundingClientRect` 的左缘、宽度、上缘）+ `ResizeObserver` 观察探针与父容器 + window 的 `resize` / `scroll`（捕获）——不查宿主私有标记、不读宿主 CSS 变量
  - 失效后果：探针缺失、宽度不为正或数值非有限 → 面板**不渲染**，浮层此时不可用；宿主改内部 DOM 或 CSS 变量不影响定位
- **删除确认弹窗**
  - 字面量 / 形态：宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `Modal`（headless 承载既有正文、按钮顺序与卡片版式；标题作可读名，遮罩、焦点捕获与 Esc 归宿主，`data-modal-autofocus` 标在「取消」）
  - 失效后果：宿主 Modal 契约变更 → 弹窗失去遮罩/焦点约束或 Esc 不生效；初始焦点标记失配 → 落焦不落在「取消」
- **会话作用域与输入面**
  - 字面量 / 形态：`ctx.sessions` / `ctx.conversation`，均为**可选**服务（经 `ctx.get()` 读，未声明进 `inject`）
  - 失效后果：服务缺席 → 关窗回焦退到该会话的触发按钮，不抛错
- **剪藏选区排除**
  - 字面量 / 形态：本包自持 `[data-composer-seat]`（输入区座位）、`[data-composer-card]`（卡片本体）与自身 portal 标记 `[data-prompt-hub-surface]`；选区三个端点都落在 `[data-conversation-scroll]` 内才出浮标；这套标记只服务于剪藏排除，不参与浮层定位
  - 失效后果：宿主改这些标记 → 剪藏入口在会话区不再出现，或输入区与本包浮层内选中误弹浮标；浮层定位不受影响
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

- **润色面已移除**：没有「润色」按钮、`POST /polish`、模型枚举与 provider / model 配置；该能力由别的插件承担。设置卡只剩「提示词」按钮开关一项。
- **无 `tools/` `commands/` 面**：本包不提供模型工具与人类命令。
- **不读上游数据**：不保证与 `@sunjuntao/dsh-prompt-library` 的词库互通（不读其 SQLite、不向其写数据）。
- **条目行是单行紧凑形态**：标题超长走省略号；标签在单行里超宽时被裁掉，完整标题与标签可点「编辑」在表单里看。
- **删除不可恢复**：行内删除先弹宿主 `Modal` 确认（遮罩或 Esc 取消，初始焦点在「取消」），确认后直接落盘，不进入回收站。
- **浮层无降级面板**：探针量不到有效几何时面板直接不渲染，浮层此时不可用。

## 共存与冲突结论

- **与上游并存**：两个提示词插件同开时，本包的「提示词」按钮排在输入框左侧**独立 item**（`conversation.input.left` 上 order 12，上游占 10 / 11），与上游按钮不重叠、不互相遮挡；浮层占 `conversation.input.overlay` 的 order 12，该槽只有本包一个条目。
- **不接管键盘**：本包不做 `#` 触发，不拦截输入框打字、回删与发送；上游的键盘面不受本包影响。
- **不建侧边栏入口**：本包不注册菜单/侧边栏项，避免与上游及官方入口抢位。
- **设置命名空间**：profile 条目 id = `heavenzhen999-dsh-prompt-hub`（`cordis.patch.yml`），设置表单由宿主从 `Config` schema 派生（只有 `promptButtonEnabled`）；与上游的同名能力无命名冲突（本包不写上游设置）。
