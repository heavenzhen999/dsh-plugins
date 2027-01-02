# 内部契约：dsh-ui-plus

> 定位：界面增强插件 `dsh-ui-plus` 的内部实现与契约细节——侧边栏样式修正的选择器与激活机制、配置内部契约、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 样式修正：选择器与激活机制

现行实现是**静态 CSS Module**（`ui-plus.module.css` 随 client 构建打包，经 CSS Modules 生成局部类名），不创建运行期 `<style>` 标签；激活类名 `ARMED_CLASS` 挂在 `<html>` 元素上（`document.documentElement`），只有带该激活作用域的三组规则生效。开关由 client 入口在 apply
期按初始 `enabled` 调用 `installUiPlusStyles` 挂载、卸载时摘除激活类名；设置卡保存后经 `setUiPlusStylesEnabled` 命令式同步。关闭时激活类名被摘掉，全部修正回退上游值；有 DOM 的测试固化 `document.querySelectorAll('style').length === 0`。

选择器表（选择器列逐字抄自 `ui-plus.module.css`，均带 `.armed` 激活作用域前缀；`.armed` 为 CSS Modules 生成的局部类名）：

| 目标 | 选择器 | 迁移状态 | 声明 |
| --- | --- | --- | --- |
| 侧边栏 logo 行：高度与下边距 | `.armed [class*='logoRow']:not([class*='collapsed'] *)` | 未迁移（无可替代的槽锚点，仍依赖上游局部类名 `logoRow`） | `height: auto` + `margin-bottom: 0` |
| New Session 按钮：高度、外边距与内边距 | `.armed button[class*='newSession']:not([class*='collapsed'] *)` | 未迁移（槽内占用者形态未证实，仍依赖上游局部类名 `newSession`） | `height: 30px` + `margin: 0 2px 0px` + `padding: 4px 16px`（30−8=22=行盒高） |
| 脚部动作槽排布（`sidebar.footer.action`） | `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)` | 已迁移（以宿主槽锚点定位） | `flex-direction: column` + `gap: 4px` |

脚部一行为什么必须是纵向：该槽自身是横向 flex，且每个 occupant 自带 `width:100%`，两个 occupant 并排会各挤半宽；`flex-direction: column` 让「一插件一排」，`gap: 4px` 给上下两排之间留 4px 行距（单 occupant 时 `gap` 无效果）。间距挂在被命中的容器上而非它的祖先节点，避免连带推开 Settings 区。

脚部一行为什么从容器侧命中：`sidebar.footer.action` 槽锚点是被命中容器的**直接子元素**（不是容器自身），故由外向内用 `:has(> …)` 命中；提问框的横向按钮排不含该锚点，不会被连带命中，折叠态由 `:not()` 段排除。

每一项依赖失效后的后果与人工识别方式见失效登记面 [dsh-ui-plus 已知限制](../../limits/ui-plus.md)，本文不重复抄录。

- **零 `!important`**：靠特异度取胜，三条规则的复合特异度逐条为：logo 行 (0,3,0)（`.armed` + `[class*='logoRow']` + `:not()` 段内的属性选择器）、New Session (0,3,1)（同上再加命中段的 `button` 元素选择器，第三位 +1）、脚部槽排布 (0,3,0)（`.armed` + `:has()` 取其括号内 `[data-slot='sidebar.footer.action']` 参数的特异度 + `:not()` 段内的属性选择器）。不使用 `!important` 还因为会同时压过核心 `.collapsed .logoRow` / `.collapsed .newSession` 变体，破坏折叠 rail 的几何（必须保持上游的 36px / 12px）。折叠态下选择器不匹配，
  核心 `.collapsed` 变体原样生效。
- **零硬编码 hash**：只用 `[class*=...]` 后缀匹配命中核心 DOM（hash 由上游源文件绝对路径决定，升级可能变化）。
- **总控**：样式修正只有设置卡的 `enabled` 总开关（默认开），没有逐项开关（取值硬编码在 `ui-plus.module.css`）；关闭时全部修正如数回退上游值。

## 2 配置内部契约

- **命名空间**：`heavenzhen999-dsh-ui-plus`（= `src/client/i18n/index.ts` 的 `NS`，也是 profile 条目 id、client 侧 `configForms.get(NS)` 与注册项 `locale` 的同一字符串，手工 lockstep）；包名 `@heavenzhen999/dsh-ui-plus`（=
  `cordis.patch.yml` 插入行 `name` = `package.json` 的 `name`）。
- **Host schema**（`src/host/behaviors/config.ts`）：单键 `enabled`（`boolean`），带 `.volatile()`（漏标不进设置表单）；非法值拒收。
- **默认值来源**：`src/shared/config.ts` 的 `CONFIG_DEFAULTS` 是唯一真源；`ConfigSchema` 的 `.default(...)`、设置卡字段表与入口读快照的回退均引用它，不写第二份字面量。
- **配置页注册**：client 经共享 `registerBundleConfigPage` 挂到宿主 `plugins.bundle.config`（槽 key = 包名 `@heavenzhen999/dsh-ui-plus`，卡序与落位由宿主决定，包内不写 order）；注册项含 `packageName` / `namespace` / `fields` / `card`。卡在
  `ctx.effect` 注册，缺 `configForms` 时仍注册（页面按字段默认值成页）。
- **字段表**：`UIPLUS_FIELDS` 恰一项 `enabled`（`kind: 'boolean'`），带 `labelKey` / `hintKey` 与 `defaultValue`（取自 `CONFIG_DEFAULTS`）；文案只落 `zh` / `en` 字典，源码不写中文文案。
- **卡面**：走共享 `SettingsFieldRow`（视觉真源 `setting-row.module.css`）与共享卡面包装；草稿 + 宿主表单底部唯一保存入口；`writable=false` 或 `saving` 时禁用；`enabled` 字段在草稿为 `false` 时说明位切到假态说明键；恢复默认沿用共享文字按钮；样式只跟已保存的 `enabled`
  取值走（写入被接受后快照推新，effect 纠偏、幂等）。
- **读值口径**：入口在 apply 期读一次 `configForms.get(NS).getSnapshot()`，取到 `value` 即作初值，scope、方法或 `value` 缺一即回退 `CONFIG_DEFAULTS`；此后样式由卡内开关命令式同步，不订阅快照、不在渲染期重读。设置卡注册不依赖该快照，缺值时页面按字段默认值成页。
- **历史键**：v0.1.0 只有 `enabled` 一个键；后续版本增列过其它开关与显示方式键，均在对应能力下线时从 schema、字段表与字典键中移除。本包现在只读 `enabled`，`settings.yaml` 里残留的旧键不参与读取、不阻断加载、不迁移也不改写。

## 3 源码与测试布局

- **源码路径**（`packages/dsh-ui-plus/`）：
  - Host 入口与进程侧 schema：`src/host/index.ts`、`src/host/behaviors/config.ts`；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`
  - 共享值面与默认值：`src/shared/config.ts`
  - Client 入口与装配：`src/client/index.ts`
  - 样式开关与选择器表：`src/client/behaviors/styles.ts`、`src/client/behaviors/ui-plus.module.css`
  - 设置卡：`src/client/components/settings/register.ts`、`src/client/components/settings/ui-plus-fields.ts`、`src/client/components/settings/settings-card.tsx`
  - 字典：`src/client/i18n/index.ts`
- **测试路径**（`packages/dsh-ui-plus/tests/`）：
  - `tests/client/behaviors/styles.spec.ts`（jsdom）：激活类名契约、开关接线、静态样式表文本契约、DOM 选择器语义探针；jsdom 若缺 Selectors-L4 复杂 `:not()` 支持，选择器 DOM 探针用例自动 `it.skipIf`，此时仅余样式文本级断言。
  - `tests/host/behaviors/config.spec.ts`（schema 与值面，含残留旧键不改变 `enabled` 的兼容用例）；`tests/client/components/settings/register.spec.ts`、
    `tests/client/components/settings/register-render.spec.ts`、`tests/client/components/settings/ui-plus-fields.spec.ts`、
    `tests/client/components/settings/settings-card.spec.tsx`；`tests/client/i18n/locales.spec.ts`、`tests/locale-meta.spec.ts`、
    `tests/smoke.spec.ts`（入口装配：字典注册、样式开关生效、设置卡注册、快照缺失回落默认值）；替身存 `tests/stubs/ui-primitives.ts`。
- **测试环境**：vitest，默认 node 环境；需要 DOM 的 spec 以文件头 `@vitest-environment jsdom` 切换。
