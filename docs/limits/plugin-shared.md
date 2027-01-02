# dsh-plugin-shared 已知限制

> 本文只写本库"会坏在哪、坏了什么表现"，不写消费方式（见 [包 README](../../packages/dsh-plugin-shared/README.md)）。本库的共享组件 `.module.css` 一组件一份自持视觉（当前三份：`components/setting-row.module.css`、
> `settings/settings-field-row.module.css`、`settings/action-row.module.css`）、源码直出，产物按构建期内联进各消费包，因此故障面集中在**共享侧样式与哈希类名**、**官方 token / 槽位字面量**与**宿主配置表单服务的调用契约**三处，任一项变更的默认后果是**视觉走样**、
> **配置卡静默不渲染**或**控制台报错**。

## 依赖的非公开契约

- **上游官方槽名（十三条）**
  - 字面量：`PLUGINS_BUNDLE_CONFIG_SLOT` / `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` / `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` / `CONVERSATION_VIEW_SLOT` / `CONVERSATION_CHAT_NODE_SLOT` / `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` /
    `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` / `CONVERSATION_INPUT_LEFT_SLOT` / `SIDEBAR_FOOTER_ACTION_SLOT` / `CONTEXT_MENU_ICON_SLOT` / `CONVERSATION_INPUT_OVERLAY_SLOT` /
    `CONVERSATION_HERO_OPTIONS_SLOT` / `SHELL_OVERLAY_SLOT`（载体同为 `src/client/contracts/slot-names.ts`，声明者是上游 `ui-plugin-manager` / `ui-conversation` / `ui-layout` / `ui-context-menu`）
  - 失效后果：上游槽改名 / 删槽 → `slots.inject(槽名)` **永不回调** → 消费包对应入口**静默失效**（按包配置页、徽章、用量视图、余额入口、上下文菜单图标、输入框按钮、输入区浮层、hero 选项区、根级浮层、剪藏入口），无报错；其中仅 `CONVERSATION_CHAT_NODE_SLOT` /
    `CONVERSATION_VIEW_SLOT` 本仓当前**零消费方**（常量与 `tests/client/contracts/slot-names.spec.ts` 的十三条钉值保留）；`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 由 `dsh-prompt-hub` 的桌面文本交互与 keyed surface 消费，`CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` 由 `dsh-prompt-hub` 的网页引用胶囊动作消费。守卫边界：钉值只保证本仓常量与表一致，**不保证**上游仍用这些名字
- **官方设计 token 名**
  - 字面量：`src/client/components/base/setting-row.module.css` 引用的 `--dsw-alias-*` 系列（`border-l2` / `label-primary` / `label-tertiary` / `state-error-primary`）
  - 失效后果：官方 token 改名 / 语义变化 → 共享行 chrome **视觉回退**（分隔线 / 文字色失效），无报错
- **共享组件 chrome 的复制块**
  - 字面量：组件的布局 / 视觉只在**本库的组件 module**（`components/setting-row.module.css`、`settings/settings-field-row.module.css`，一组件一份）；消费包**不得**在自身 `.module.css` 里以 `:global(.dsh-plugin-shared-*)` 复制整段 chrome
  - 失效后果：副本与真源并存时改数值只改一侧 → 该包配置行**静默走样**。该复制形态按复制块判据判为违规，**副本存在即报告**（按文件出条目、不带行号）；存量副本清空后该判据读数自然归零
- **宿主 keyed 槽的重复注册语义**
  - 字面量：官方槽 `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'` 是 **keyed** 槽：同一 key（本仓恒为包的 npm 包名）第二次注册**直接抛错**，平台不吞重复
  - 失效后果：注册器若不在入口按 `ctx` 去重 → 同包重复注册抛 `Uncaught Error`（控制台红字），后一次注册不生效。`registerBundleConfigPage` 在入口缓存注销函数保证幂等，重复注册连取数都不再发生。守卫：`tests/client/behaviors/plugins-config-slot.spec.ts` 的「同包重复注册不产生第二条」
    「同包重复注册返回同一个注销函数」两组
- **宿主设置 scope 的方法接收者**
  - 字面量：`ctx.configForms.get(namespace)` 返回 `ConfigFormController` **类实例**：`set` / `mutate` 是原型方法，方法体经 `this` 取下游实例状态
  - 失效后果：取成裸函数再调用 → 丢 `this` → 同步抛 `TypeError: Cannot read properties of undefined (reading 'mutate')`；包装组件已落 `saving` 标记，异常又跳过结算 → `disabled` 恒真、**整卡灰到刷新**。守卫边界：现有用例的 scope 替身是对象字面量，无法复现原型方法接收者丢失；
    该类实例只存在于宿主运行期，改动「取 scope → 发写」的通道时须人工复核调用形态（一律经实例属性调用，不解构方法）
- **守卫测试的读取对象**
  - 字面量：`tests/client/components/shell-css-consistency.spec.ts` 直接读磁盘上的共享包**组件 module**（一组件一份，当前三份）与消费包 `.module.css` 原文，并把带对外键面那份 module 的顶层类名集与 `components/classes.ts` 的导出键集双向比对
  - 失效后果：主工作区有未提交改动时，守卫只反映**工作区现状**，不代表已提交基线（判绿不等价于远端基线一致）

### 共享件对外契约（本仓公开导出）

消费包从 `@heavenzhen999/dsh-plugin-shared/client` 导入的以下形态是本仓内部契约，按类型在编译期绑定；改形不跟随消费包 → 类型检查失败或界面形态错位：

- **动作行 `split` 形态**：`ActionRow` 的 props（`ActionRowProps`）是 `inline` / `split` 判别联合；`split` 分支要求 `title`、`description`、`statusTier`、`action`，渲染同一操作行根内左列标题行与带状态点的描述行、右侧唯一动作按钮（按钮文案 / 禁用位由
  `ActionRowAction` 传入，组件不内建状态文案、不写盘、不改草稿）。默认 `inline` 分支保持既有 DOM 与样式入口；`split` 必填字段属类型层约束，组件无运行期缺省兜底（`action` 缺失时 `actionButton` 访问 `action.disabled` 直接抛错）。
- **滑块字段规格与字段行**：`ConfigFieldKind` 含 `slider`，`ConfigFieldSpec` 含 `SliderFieldSpec`（必填 `defaultValue` / `min` / `max`，可选读数后缀 `unit`）；`parseDraft` 按数字范围校验，`isEditableFieldSpec` / `defaultValuesOf` /
  `hostFieldSpecsOf` / `isAtDefault` / `isDraftAtDefault` 覆盖该形态。`SettingsFieldRow` 的 native 分支渲染 `input[type="range"]`（`min` / `max` / 草稿值 / 禁用态）与读数节点（当前值 + `unit`），拖动只经 `onEdit` 交新数值字符串到宿主字段文本，
  复位沿用共享复位按钮；空 / 非法草稿的读数回落已保存值再回落默认值。宿主字段类借用失败只影响字段壳、标签、说明的样式回退（`borrowFieldClasses` 借不到返回 `{}`）；滑块控件、读数节点与复位按钮分别走共享样式与共享 `SettingsResetButton`，不由宿主字段类决定。`SliderFieldSpec` 的 `min` / `max` 为类型必填，
  值域缺失属类型 / 规格声明层错误，不是运行期渲染分支。
- **保存前准备 `prepareSave`**：`PluginConfigPage` / `registerBundleConfigPage` 的 `BundleConfigPageOptions` 与 `PluginConfigPageProps` 可选 `prepareSave?: SavePreparer`，返回 `SavePreparation`（`proceed`，成功时可带
  `edits`：字段名 → 草稿文本）；`proceed: false` 跳过宿主保存（写入调用 0 次），`proceed: true` 先把 `edits` 写入宿主字段草稿再调用宿主保存；页内用在途标志防重入，准备函数抛错同样跳过保存。缺省 `prepareSave` 时保存流程与顺序不变；`edits` 键不在注册字段表内 → 草稿写不进去；失败文案由插件自行在卡内呈现，
  共享包不内置插件文案。

## 已知功能缺口（不修的理由）

- **消费包不必再自带那段 CSS**：行视觉已由共享组件自身的 `setting-row.module.css` 承担，消费包只需 import `SettingRow` 或 `classes` 即可拿到完整视觉；消费包若仍在自身 `.module.css` 里复制 `:global(.dsh-plugin-shared-*)`，即按复制块判据判为违规。曾经的「tagId 在多包间重复注入」
  理由已实测证伪：虚 id 取 `<包名>/<css 文件名>`，跨包天然不冲突。
- **`Switch` 不导出**：需要 `Switch` 的消费包直接用官方 `@deepseek-ai/dsh-client-ui-primitives`。后果：本库无法统一 `Switch` 的视觉。
- **不提供行槽注册分支与 `SettingsFieldRow.idPrefix`（N-11，2027-01-01 登记）**：`plugins.row.config` 单行配置槽在本仓没有消费方——共享注册器 `registerBundleConfigPage` 只服务整包槽 `plugins.bundle.config`（`src/client/contracts/slot-names.ts` 只导出 `PLUGINS_BUNDLE_CONFIG_SLOT`），`SettingsFieldRow` 也不提供字段 id 前缀能力（DOM id 直接取字段名）。不修的理由：当前无单行配置需求，标准 `R-CONFIG-SLOT-BUNDLE` 已把行槽、行槽注册器与 `idPrefix` 收窄为「存在单行配置需求时适用」，缺这两项不构成违规，也不判现存整包配置页违规。准入门槛：出现首个单行配置需求时，须先补齐行槽注册（key 取 `<包名>#<行 id>`）与字段 id 唯一性能力并验证通过，才允许在该实现中注册单行配置页；补齐前不得宣称已支持单行配置。
- **`exports` 仅 `.` 与 `./client` 两条**：不提供 `./src/*` 深链，消费方无法按文件粒度引用。不修的理由：深链会让内部文件变成对外契约，重构时无法收敛。
- **字段类靠运行期借用宿主（A-09，2026-12-08 已落）**：布尔 / 下拉 / 滑块 / 多行四种形态宿主没有字段组件，`SettingsFieldRow` 自绘容器、标签、说明并用宿主 `Switch` / 原生 `select` / `input[type="range"]` / `textarea`（滑块控件与读数走共享样式，不借用宿主输入类），字段壳 / 标签 / 说明 /
  输入控件的类由 `src/client/components/settings/host-field-classes.ts` 在运行期向宿主字段模块借用（六个角色同组才借）。会坏在哪：宿主改类名排布（`_<local>_<hash>_<行号>` 与 `<hash>_<local>` 两种都认）或删掉 `labelGroup` 角色时借不到，于是逐角色退回包内兜底——字段壳
  `.fieldFallback`
  与借用前同值，标签回到继承的 16px / 400、下拉 / 多行控件回 UA 原样，滑块控件与读数仍走共享样式，形状不崩但偏离设计稿标准的取值；`host-field-classes.spec.ts` 与「六角色齐备才借」的判据守这个面。宿主导出字段类（比后缀猜测干净）到位后应撤掉借用。实测（3083 隔离实例、1200 宽）：标签 13px / 500 / 19.5、说明 12px /
  18、`select` 34 / 12 / 13、`textarea` 按内容 78 / 圆角 12 / 字号 13，与宿主 `.label` / `.hint` / `.input` 逐项同值；多行按已定口径只覆盖 `height` 与纵向内衬；开关控件样式来自宿主组件本身，不借用字段类，故无对应读数。

## 共存与冲突结论

- **单向依赖**：插件 → 共享库；本库不依赖任何插件包的实现。唯一例外是 `tests/**` 的回归用例读两个消费包的 locale 字典（测试期，不影响运行期）。
- **消费方为 8 个插件包**：`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree` / `dsh-open-design-mcp` / `dsh-open-in-editor` / `dsh-prompt-hub` / `dsh-session-notification` / `dsh-ui-plus`；
  新增消费包**无需**登记进任何 CSS 清单：共享视觉统一由本库的组件 module 自持（一组件一份，当前三份：`components/setting-row.module.css`、`settings/settings-field-row.module.css`、`settings/action-row.module.css`），消费包只要不在自身 `.module.css` 里复制
  `:global(.dsh-plugin-shared-*)` 即自动合规（由复制块判据判定）。
