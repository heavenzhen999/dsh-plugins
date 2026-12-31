# dsh-ui-plus 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装（见 [包 README](../../packages/dsh-ui-plus/README.md)）。本包的选择器同时踩两类上游非公开面：核心 CSS 模块生成的**局部类名**，与宿主渲染的**槽标记**（如 `data-slot="sidebar.footer.action"`）。两类都不是公开 API：上游改版后本包**不会报错**，只会**静默失效**——`.armed` 激活类名仍在，几何回到上游值。

## 依赖的非公开契约

### 样式定位

- **脚部槽锚点 `data-slot="sidebar.footer.action"`（宿主渲染的槽标记；本包以 `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)` 从容器侧命中直接含该锚点的容器）**
  - 失效后果：宿主不再渲染该锚点、改名，或把锚点挪到被命中容器的子孙层（不再是**直接子元素**）→ 匹配为空 → 槽排布修正**静默失效**，无任何报错或提示，页脚按钮排回到上游的横向排布（两个 occupant 各挤半宽，4px 行距一并消失）。
  - 人工识别方式：DevTools 选中侧边栏脚部按钮排容器，在 Elements 面板确认它的**直接子元素**里有 `[data-slot="sidebar.footer.action"]`；再看 Computed 的 `flex-direction`，不是 `column` 即该修正已失效。
- **New Session 局部类名 `newSession`（核心 `SidebarRoot.module.css` / `SidebarRoot.tsx` 以 `<hash>_<local>` 产出；定位依据仍是该局部类名，未迁移）**
  - 失效后果：上游改名或移动 → `button[class*='newSession']` 匹配为空 → 按钮高度与外边距修正**静默失效**，无任何报错或提示，几何回到上游值。
  - 人工识别方式：DevTools 选中展开态侧边栏的 New Session 按钮，看 class 是否含 `_newSession` 后缀、Computed 的 `height` 是否为 `30px`、`margin` 是否为 `0px 2px 0px`；任一处不符即该项已失效。
- **logo 行局部类名 `logoRow`（核心 `SidebarRoot.module.css` / `SidebarRoot.tsx` 以 `<hash>_<local>` 产出；没有可替代的槽标记，定位依据仍是该局部类名，未迁移）**
  - 失效后果：上游改名或移动 → `[class*='logoRow']` 匹配为空 → logo 行高度与下边距修正**静默失效**，无任何报错或提示，几何回到上游值。
  - 人工识别方式：DevTools 选中 logo 行容器，看 class 是否含 `_logoRow` 后缀、Computed 的 `height` 是否为 `auto`、`margin-bottom` 是否为 `0`；任一处不符即该项已失效。
- **折叠态类名 `collapsed`（核心侧边栏折叠态变体标记；三条规则都靠 `:not([class*='collapsed'] *)` 排除折叠态）**
  - 失效后果：上游换掉该类名或改折叠态判定 → 三条规则的排除段一并失配 → 折叠 rail 被本包规则改写、几何不再回到上游值（必须保持的 36px / 12px 基线被压掉）；无任何报错或提示。
  - 人工识别方式：把侧边栏收成 rail，DevTools 查 rail 内元素是否仍挂 `_collapsed` 类、Computed 里是否出现本包的 `height: auto` / `margin: 0 2px 0px` / `flex-direction: column`；出现即该项已失效。
- **标签限定：New Session = `button`（logo 行规则不带标签限定）**
  - 失效后果：上游换标签（例如按钮改成 `a`）→ `button[class*='newSession']` 匹配为空 → New Session 一项**静默失效**，无任何报错或提示，几何回到上游值；logo 行规则只按局部类名匹配，上游换标签不影响它。元素限定**不可去掉**：裸 `[class*='newSession']` 会误命中按钮内的文案 `span`。
  - 人工识别方式：DevTools 看展开态 New Session 元素的 tagName 是否为 `button`；换成别的标签而本包未跟随时，该修正的 Computed 值等于上游值。
- **折叠态基线 `height: 36px` / `margin-bottom: 12px`（由上游 `.collapsed` 变体决定）**
  - 失效后果：本包刻意不覆盖折叠态，上游改版后这两个数字随之变化 → 登记数值不再准确（**数值回退**），无任何报错或提示，插件行为本身不受影响。
  - 人工识别方式：DevTools 实测折叠 rail：logo 行 `height` 与 New Session 的下边距、行盒高，与 36px、12px 逐项比对；不符即基线已漂移。
- **首选 `:not()` 选择器失效（宿主 DOM 变动，或环境不支持 Selectors-L4 复杂 `:not()`）**
  - 失效后果：需人工切到次选选择器 `div[class*='logoRow']` / `button[class*='newSession']`（特异度 (0,1,1)：胜展开态、输折叠态，仍零 `!important`）；不切则 logo 行与 New Session 两项**静默失效**，无任何报错或提示，几何回到上游值。
  - 人工识别方式：DevTools 控制台执行 `document.querySelectorAll('[class*=logoRow]:not([class*=collapsed] *)')`——返回空集或抛 `SyntaxError` 即命中该情形；换成无 `:not()` 的次选选择器后再核一次命中。

### 配置与表单面

- **宿主整包配置槽 `plugins.bundle.config`（槽 key = 包名，经 shared `registerBundleConfigPage` 注册）**
  - 失效后果：槽名或注册项形状变更 → 设置卡**静默不出现**，无任何报错或提示（总开关随之无法从卡里重开）。
  - 人工识别方式：宿主插件页打开本包包详情页，看描述与行列表之间是否出现本包设置卡；不出现即槽侧已失效。
- **表单组件面：`@deepseek-ai/dsh-client-ui-primitives` 的 `SettingsForm` / `SettingsFormModel` / `SettingsFormShell`**
  - 失效后果：组件面改形状 → 卡的状态与动作映射失效（按结构面声明，tsc 未必报错），可能不出保存行或草稿不生效。
  - 人工识别方式：在卡里改一个配置值，看是否出现保存行、保存后重开卡值是否已变；缺保存行或值不落库即映射已失效。
- **共享字段行样式（字段行由共享 `SettingsFieldRow` 渲染，视觉真源 `setting-row.module.css`）**
  - 失效后果：共享字段行样式变更 → 卡内字段行与其它包的视觉分叉，无任何报错或提示。
  - 人工识别方式：同一个宿主页并列看本包与其它包的配置卡字段行（行高、间距、标签字号）是否一致；不一致即视觉已分叉。
- **client 侧包名依赖边（`package.json` 的 `dsh.client.inject`）**：上游把该字段当**信息性**元数据（预取依赖边，**不参与 apply 时序**）——服务可用性只由 client 入口的服务级注入（`inject = ['slots', 'locale', 'configForms']`）保证。本包该字段列 `@deepseek-ai/dsh-client-locale` /
  `@deepseek-ai/dsh-client-ui-settings` 两行，两包也在 `devDependencies` 里以 `^0.4.0-rc.1` 声明；源码对它们只做 `import type {}` 的模块声明合并（`@deepseek-ai/dsh-client-locale/client`、`@deepseek-ai/dsh-client-ui-settings/client`），不在运行期取值。
  - 失效后果：少列一行时**不报错、不降级**，但按该字段求依赖闭包的装配（如 client 测试运行时）不会带出缺失的行，且**无任何门或单测能发现**（入口 smoke 只咬服务级注入数组，不读 `package.json`）。
  - 人工识别方式：对照 `package.json` 的 `dsh.client.inject` 两行与 `devDependencies` 里同名的两项是否同集合、源码里两处 `import type` 声明合并是否都在；缺一即该依赖边不成立。

## 已知功能缺口（不修的理由）

- **样式修正本身不提供逐项开关**：五条几何与槽排布修正的取值硬编码在 `src/client/behaviors/ui-plus.module.css`，设置卡对它们只有一个 `enabled` 总开关；想只关掉其中一条，只能改源码重建。不逐项拆分的理由：它们属同一组展开态修正（开关关闭时整张表随标签移除，重新打开后按原样生效），
  拆分需要一个注册表与逐项持久化，对本包不划算。
- **不覆盖折叠态**：折叠态由核心 `.collapsed` 变体决定，本包只在展开态生效。不修的理由：折叠 rail 的几何由核心与用户偏好共同决定，覆盖它会在核心改版时变成第二个静默失效点。

## 共存与冲突结论

- 本包与其他 7 个插件包（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree` / `dsh-open-design-mcp` / `dsh-open-in-editor` / `dsh-prompt-hub` / `dsh-session-notification`）
  各自在宿主插件页的**包详情页**出配置卡（`plugins.bundle.config`，槽 key 各自等于包名），互不共享容器；卡序与落位由宿主决定，本包不持卡序常量，也不参与席位协商。
- 本仓其余插件不改写本包选择器所命中的 `logoRow` / `newSession`；`dsh-cost-panel` 是 `sidebar.footer.action` 槽的 **occupant**（自带 `width:100%` 的余额卡，正是这条槽排布规则的受益方），同样不改写选择器，无已知冲突。
- 本包不再依赖 `footArea` / `footerActions` 两个局部类名：脚部一项以槽锚点定位，同名按钮排（提问框）不含该锚点，天然不会被命中。
- 若另一个插件也覆盖同一选择器，胜负取决于样式表注入顺序与特异度，本包**不保证最后生效**；本包零 `!important`，不会压过带 `!important` 的规则。

- 样式契约的消费面：本包零自绘卡壳与自持配置页样式，字段行沿用共享 `SettingsFieldRow` 的视觉真源 `setting-row.module.css`，卡面包装由共享 `PluginConfigPage` 提供；若日后在包内自绘配置页，需自行承担与宿主字段行的视觉一致性，仓库的 CSS 一致性守卫不覆盖这种偏离。
