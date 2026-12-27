# 调研日志：20261214-config-page-design-alignment

## 范围与方法

功能类型为**扩展**（八个既有插件页 + 共享层），按 `design-discovery-light` 做轻量发现。事实来源有两处：2026-12-14 在 3081 实例上的逐页量测（台账 `docs/todo/20261214-配置页对照设计稿缺陷.md` §7 读数附录），以及源码位点核对。未引入新依赖，无需外部调研。

## 关键发现

1. **共享层是单点**：复位按钮与「偏离默认」判定只有一处（`settings-reset-button.tsx`、`settings-field-row.tsx:375-379`），而布尔壳没有右对齐分支——`G-4` 改一处、六页同时受益。
2. **配置节标题缺失来自宿主槽**：`PluginManagerPage.tsx:819` 的 `<section data-plugin-config>` 内只有 `renderSlot`，包侧与共享层都没补——`G-2` 只能在共享层的包装组件里补。
3. **动作行选错组件**：`ActionRow` 的 `title` 参数被当成段标题渲染（`figma-mcp-settings-card.tsx:177`、`open-design-mcp-settings-card.tsx:224,262`），而稿面要的是「按钮在行首、说明在同行右侧、无标题」——`F-4` / `O-3` 的根因是组件选择而非参数。
4. **open-design 的卡壳是包内自有容器**：`open-design-mcp-settings-card.module.css:3-12` 定义 1px 描边 + 16px 圆角的卡片，八页里唯此一页有盒，删掉即可与其它页一致（`O-5`）。
5. **存在两套写入路径**：七个包走宿主草稿（`draft.resetField` 只改草稿）；cost-panel 的实例字段自带局部 `draft` 且失焦即写、复位直接调写接口（`config-provider-card.tsx:88-120,320-345`）——`C-2` 要把实例字段接回「草稿 + 保存」这一套。
6. **宿主字段高度不一致不是本仓问题**：输入框 36、下拉 34 源于宿主 `.input` 缺 `box-sizing`，本 spec 不改实现（`G-6` 已裁为改稿面）。

## 设计决策（综合）

- **泛化**：`G-4`、`G-5`、`G-2` 同属「共享字段行与配置页包装的形态契约」，合并为一批（批 A），一次改共享层覆盖八页；`F-4` 与 `O-3` 是同一处「动作行用错组件」的两个实例，合并处理。
- **自建与采纳**：不新建字段组件，继续采纳宿主 `ui-primitives` 的字段组件与 `Button` / `Switch`；只在布尔壳补对齐、在配置页包装补标题。
- **简化**：不引入「配置页统一容器」抽象——open-design 的卡壳是**删掉**而不是推广；`C-2` 优先复用宿主 `SettingsFormModel` 已有的草稿能力，不自建草稿层。
- **待验证**：`C-2` 所需的「数组项草稿」能力宿主是否已提供；设计里给出两条路径与判定点（能复用则复用，不能则在包内维护草稿、保存时批量提交）。

## 集成风险与缓解

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| `C-2` 改动触及 cost-panel 写入路径与测试面 | 中 | 设计给出降级路径；tasks 里单列一批，最后做 |
| `G-2` 标题由包侧渲染，宿主将来若自带标题会重复 | 低 | 设计里限定「宿主未提供时补」，并写入收尾复核对点 |
| `W-3` 新增配置键需同步 README / limits / spec | 低 | tasks 里把文档与 spec 同任务绑定，门禁兜底 |

## 待修改文件面（初步，最终以 design.md 的 File Structure Plan 为准）

- 共享层：`packages/dsh-plugin-shared/src/client/components/settings/`（字段行、复位按钮、配置页包装）
- 各包：`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-session-notification`、`dsh-ui-plus`、`dsh-git-worktree`、`dsh-cost-panel` 的 `src/client/components/settings/` 与 `src/client/i18n/`
