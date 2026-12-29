# dsh-ui-plus 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装（见 [包 README](../../packages/dsh-ui-plus/README.md)）。本包靠核心 CSS 模块的**局部类名**做选择器匹配，这些类名不是公开 API：上游改版后本包**不会报错**，只会**静默失效**——`<style>` 标签仍在，几何回到上游值。

## 依赖的非公开契约

- **core class 局部名 `logoRow`、`newSession`、`footArea`、`footerActions`（核心 `SidebarRoot.module.css` / `SidebarRoot.tsx` 以 `<hash>_<local>` 产出）**
  - 失效后果：上游改名或移动 → `[class*=...]` 匹配为空 → 对应微调**静默失效**，无任何提示
- **类名撞车：全仓有**两处** `.footerActions` —— 核心侧边栏脚部槽，与 `ui-user-questions/QuestionComposer` 的横向按钮排**
  - 失效后果：槽排布规则因此必须限定祖先 `footArea >`（全仓仅核心 `SidebarRoot` 使用该名）。上游若改掉 `footArea`，该条**静默失效**（occupant 挤回一行，4px 行距一并消失）；反向风险为零 —— 提问框的 `.footerActions` 没有 `footArea` 祖先，**不可能**被本包改到
- **标签限定：logo 行 = `div`、New Session = `button`**
  - 失效后果：上游换标签（例如按钮改成 `a`）→ 该项**静默失效**。元素限定**不可去掉**：裸 `[class*="newSession"]` 会误命中按钮内的文案 `span`
- **折叠态基线 `height: 36px` / `margin-bottom: 12px`（由上游 `.collapsed` 变体决定）**
  - 失效后果：本包刻意不覆盖折叠态；上游改版后这两个数字随之变化，基线不再准确（判据：DevTools 实测折叠 rail），插件行为本身不受影响（**数值回退**）
- **首选 `:not()` 选择器失效（宿主 DOM 变动，或环境不支持 Selectors-L4 复杂 `:not()`）**
  - 失效后果：需人工切到次选选择器 `div[class*="logoRow"]` / `button[class*="newSession"]`（特异度 (0,1,1)：胜展开态、输折叠态，仍零 `!important`）；不切则该项**静默失效**
- **宿主整包配置槽与表单面（`plugins.bundle.config` 槽 key = 包名，经 shared `registerBundleConfigPage` 注册；`@deepseek-ai/dsh-client-ui-primitives` 的 `SettingsForm` / `SettingsFormModel` / `SettingsFormShell`；字段行由共享
  `SettingsFieldRow` 渲染，视觉真源 `setting-row.module.css`）**
  - 失效后果：槽名或注册项形状变更 → 设置卡**静默不出现**（总开关随之无法从卡里重开）；表单组件面改形状 → 卡的状态与动作映射失效（按结构面声明，tsc 未必报错），可能不出保存行或草稿不生效；共享字段行样式变更 → 卡内字段行与其它包的视觉分叉
- **client 侧包名依赖边（`package.json` 的 `dsh.client.inject`）**
  - 失效后果：上游把该字段当**信息性**元数据（预取依赖边，**不参与 apply 时序**）——服务可用性只由 client 入口的服务级注入（`inject = ['slots', 'locale', 'configForms']`）保证。本包该字段列 `@deepseek-ai/dsh-client-locale` /
    `@deepseek-ai/dsh-client-ui-settings` 两行，两包也在 `devDependencies` 里钉住宿主基线（`0.3.0-rc.1`）；源码对它们只做 `import type {}` 的模块声明合并（`@deepseek-ai/dsh-client-locale/client`、`@deepseek-ai/dsh-client-ui-settings/client`），不在运行期取值。少列一行时
    **不报错、不降级**，但按该字段求依赖闭包的装配（如 client 测试运行时）不会带出缺失的行，且**无任何门或单测能发现**（入口 smoke 只咬服务级注入数组，不读 `package.json`）

## 已知功能缺口（不修的理由）

- **样式修正本身不提供逐项开关**：五条几何与槽排布修正的取值硬编码在 `src/client/behaviors/styles.ts`，设置卡对它们只有一个 `enabled` 总开关；想只关掉其中一条，只能改源码重建。不逐项拆分的理由：它们属同一组展开态修正（开关关闭时整张表随标签移除，重新打开后按原样生效），
  拆分需要一个注册表与逐项持久化，对本包不划算。
- **不覆盖折叠态**：折叠态由核心 `.collapsed` 变体决定，本包只在展开态生效。不修的理由：折叠 rail 的几何由核心与用户偏好共同决定，覆盖它会在核心改版时变成第二个静默失效点。

## 共存与冲突结论

- 本包与其他 7 个插件包（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree` / `dsh-open-design-mcp` / `dsh-open-in-editor` / `dsh-prompt-hub` / `dsh-session-notification`）
  各自在宿主插件页的**包详情页**出配置卡（`plugins.bundle.config`，槽 key 各自等于包名），互不共享容器；卡序与落位由宿主决定，本包不持卡序常量，也不参与席位协商。
- 本仓其余插件不改写 `logoRow` / `newSession` / `footerActions`；`dsh-cost-panel` 是该脚部槽的 **occupant**（自带 `width:100%` 的余额卡，正是这条槽排布规则的受益方），同样不改写选择器，无已知冲突。
- 若另一个插件也覆盖同一选择器，胜负取决于样式表注入顺序与特异度，本包**不保证最后生效**；本包零 `!important`，不会压过带 `!important` 的规则。

- 样式契约的消费面：本包零自绘卡壳与自持配置页样式，字段行沿用共享 `SettingsFieldRow` 的视觉真源 `setting-row.module.css`，卡面包装由共享 `PluginConfigPage` 提供；若日后在包内自绘配置页，需自行承担与宿主字段行的视觉一致性，仓库的 CSS 一致性守卫不覆盖这种偏离。
