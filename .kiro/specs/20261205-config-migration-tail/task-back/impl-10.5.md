---
STATUS: DONE
TASK: 10.5
RC: 0
EVIDENCE: task-back/logs/impl-10.5-baseline.log; task-back/logs/impl-10.5-verify.log; task-back/logs/impl-10.5-check-repo-baseline.log; task-back/logs/impl-10.5-check-repo.log; task-back/logs/impl-10.5-readme.diff
NOTE: `pnpm check:repo` 为 RC=1（1 处），与开工基线同因：`packages/dsh-figma-mcp/src/shared/config.ts` 的 `R-1-CM-RT-14` 假阳性（`BRIDGE_VERSION` 与包版本字面量撞数），不属本票。
---

# 回执：10.5 根 README 与共享包文档口径

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| 根 `README.md` | 包清单表改 4 行（ui-plus / figma-mcp / open-design-mcp / plugin-shared），「跨包契约：设置卡视觉契约」整节就地重写为「跨包契约：按包配置页」，按宿主按包配置槽口径叙述 |
| `docs/limits/plugin-shared.md` | **本票未改动**：开工时工作树里该文件已由 5.2（三份 CSS 收敛为一份）与 10.2（版本与限制行同步）改到目标口径，本票只做一致性与份数核对（见下节） |
| `task-back/logs/impl-10.5-*.log`、`impl-10.5-readme.diff` | 本票命令原始输出与 README 最终 diff（只在 `logs/` 下，不入库） |

只动根 `README.md` 与 `task-back/**`；未改 `tasks.md`、未 `git add` / `git commit`，未碰其他包文件。

## 根 README 改写前后对照

### 包清单描述

改前：

```
| …dsh-ui-plus… | 插件（纯 client） | …显示方式三值 + 总开关，配置走「Heaven 插件」Tab） |
| …dsh-figma-mcp… | 插件（host+client） | Figma 读写：本机 Figwright 桥 + 5 个 figma_* 原生工具 + 设置卡 |
| …dsh-open-design-mcp… | 插件（host+client） | Open Design MCP：粘贴配置 → 注册 servers.open-design + 端点自动探测 + 设置卡与连接测试 |
| …dsh-plugin-shared… | 源码直出共享库 | 本仓各插件包共用的 host / client 工具、设置卡壳，与聚合设置 Tab 容器 / 宿主席位协商，无产物、构建期内联 |
```

改后：

```
| …dsh-ui-plus… | 插件（纯 client） | …显示方式三值 + 总开关，配置在包详情页按包配置槽） |
| …dsh-figma-mcp… | 插件（host+client） | Figma 读写：本机 Figwright 桥 + 5 个 figma_* 原生工具 + 包详情页配置卡 |
| …dsh-open-design-mcp… | 插件（host+client） | Open Design MCP：粘贴配置 → 注册 servers.open-design + 端点自动探测 + 包详情页配置卡与连接测试 |
| …dsh-plugin-shared… | 源码直出共享库 | 本仓各插件包共用的 host / client 工具、按包配置页注册器与字段行，无产物、构建期内联 |
```

### 「跨包契约」节（整节重写，旧文不保留）

改前（节首与要点摘录）：

```
## 跨包契约：设置卡视觉契约

迁移后本仓各消费包的设置卡渲染在**本仓聚合 Tab 容器**（「Heaven 插件」页）内，容器沿用官方
`ul.cards` 的间距与内衬（`display:flex; gap:10px`）。
容器与官方 `ConfigurablePluginsTab` **同规格**：根节点即 `ul`（有卡）/ `p`（空态），**无页头**；
Tab 标题与空态文案（zh/en）由 shared 经**共享 NS** `dsh-plugin-shared-settings-tab` 代注册自持…
**历史前提**：官方 keyed 槽（`settings.plugin.item`）是**裸槽**，卡壳只能由插件自己画…
- 卡壳 = `<li>`（不是 `<section>`；宿主容器是 `<ul>`）+ `0.5px solid var(--dsw-alias-border-l4)`
- 卡头 `padding:14px 16px; gap:12px`；卡体…；footer 同规格。
- **卡头元信息**：标题行必须带上插件展示名与版本号，即 `名称（PluginName）v版本`（例：`费用面板（CostPanel）v0.14.0`）…
- **共享 `Select` 的触发器是共享控件**：…
```

改后（节选；适用对象名单原文保留 8 个包名，此处以 `…` 省略）：

```
## 跨包契约：按包配置页

各消费包的配置卡注册到宿主按包配置槽 `plugins.bundle.config`，渲染在**包详情页描述与行列表之间**；同一插件的配置入口只有包详情页这一处。注册经 shared 的 `registerBundleConfigPage` 一次完成：取配置命名空间、造表单模型、包装卡组件、注入槽位。

**适用对象**：本仓 8 个带按包配置页的插件包（…）；其余包不得复述本节，只链接本节。

- **注册项四样**：包名（槽 key，逐字等于 npm 包名）、配置命名空间（= profile 条目 id）、字段规格表、卡组件。槽 key 与命名空间不同名，两者的映射只在注册入口出现一次。
- **重复注册**：`plugins.bundle.config` 是 keyed 槽，同一包名第二次注册直接抛错；注册器在入口按 `ctx` 去重，重复调用返回同一个注销函数。
- **卡序由宿主决定**：注册项不带 `order` 或其它排序字段，卡在详情页的位置由宿主决定；页头与插件展示信息由宿主详情页提供，包内不自绘卡头、展示名或版本行，也不写排序值。
- **卡面**：宿主注入面 `view` / `t` 与注册期表单模型到卡 props 面（`state` / `actions` / `t`）的映射由 shared 的 `PluginConfigPage` 在注册点完成，卡组件不直接解构宿主注入对象。`summary` 视图只渲染一行摘要，`page` 视图渲染整页；字段行一律用 shared 的 `SettingsFieldRow`（宿主字段组件 + 同级「恢复默认」文字按钮），保存的唯一入口是宿主表单底部操作行，卡内不出第二枚保存键。
- **文案**：宿主的 `t` 由注册项的 `locale`（= 配置命名空间）合成；包内字典与共享通用层 `SHELL_TEXT` 合并为同一命名空间（标题、描述的默认值即在该层），包内不再持有页面容器级的标题与空态键。
- **视觉真源只有一份**：共享视觉落在 `packages/dsh-plugin-shared/src/client/components/base/setting-row.module.css`，消费包经 `classes.ts` 导出的类名复用；不得在自身 `.module.css` 里以 `:global(.dsh-plugin-shared-*)` 复制整段 chrome，由
  [packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts](packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts)
  守卫，分叉即红。
- **共享 `Select` 的触发器是共享控件**：外貌（36px 胶囊 / `--dsw-alias-bg-module-platform` /
  `min-width:112px`，按中文四字标签标定）由 `packages/dsh-plugin-shared/src/client/components/base/select.tsx` 的 inline
  基础样式统一给出，消费包只许用 `className` 追加约束，**不得各自复刻**（2026-09-11 实测：
  交给消费包时一处没传 `className`，直接渲染成浏览器默认的 `2px outset` 灰按钮）。
  下拉缺省 = 官方设置行口径：`align="end"` + `portal` + 非 dense 行距。
```

改写依据（逐条对过源码与标准）：注册项四样与 keyed 槽语义取自 `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`；`view` / `summary` 分支与保存行取自 `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`；字段行出处已逐包核实（8 包均用 `SettingsFieldRow` 或 `createBooleanOnlySettingsCard`）；位置与卡序口径对齐 `docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-1` / `R-2-CL-CFG-5`。`Select` 一条除把错误的仓内路径 `dsh-plugin-shared/src/client/select.tsx` 修正为 `packages/dsh-plugin-shared/src/client/components/base/select.tsx` 外原文保留。

## `docs/limits/plugin-shared.md` 份数核对（本票未改动该文件）

开工时该文件已是「一份」口径（5.2 收敛、10.2 同步版本行），本票复核实况：

| 项 | 读数 |
| --- | --- |
| `grep -nE "三份\|两份"` | 0 行 |
| 「一份」表述 | 4 行：`:5` 本库唯一一份共享组件的 `.module.css`、`:14` 本库一份 `components/setting-row.module.css`、`:17` 共享包唯一一份 `.module.css`、`:29` 共享视觉统一由本库一份 module 自持 |
| `packages/dsh-plugin-shared/src` 下 `*.css` 实况 | 恰 1 份：`client/components/setting-row.module.css` |
| 守卫钉值 | `packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts:89`「src 下的 .css 清单只有 setting-row.module.css」 |

## 禁词与份数读数（改写后）

| 判据 | 命令 | 读数 |
| --- | --- | --- |
| 根 README 10.5 禁词：`Heaven 插件` / `聚合 Tab` / `settings.plugins.tab` / `heaven.plugins.settings.item` / `卡壳` / `SettingsCardShell` | `grep -nE "…" README.md` | **0 命中** |
| 根 README 广义聚合面标记：`聚合` / `Tab` / `ConfigurablePluginsTab` / `settingsTab` / `heaven.plugins` / `PLUGINS_SETTINGS` | `grep -nE "…" README.md` | **0 命中** |
| 根 README 旧子槽名与旧聚合符号 | 同上，含注释全文 | **0 命中** |
| `docs/limits/plugin-shared.md` 「三份」「两份」 | `grep -nE "三份\|两份"` | **0 命中**；「一份」4 处 |
| 共享源 CSS 份数 | `find packages/dsh-plugin-shared/src -name '*.css'` | **1 份** |

## 沿革位条数读数（改写前后一致）

| 文件 | 判据 | 改前 | 改后 |
| --- | --- | --- | --- |
| 根 `README.md` | `vX.Y.Z` 后接 `起` / `实测` 的条数 | 0 | 0 |
| 根 `README.md` | `实测` 行数（非版本文本，保留原句） | 1（`2026-09-11 实测`） | 1（同一句，随节迁移到 `:125`） |
| `docs/limits/plugin-shared.md` | `vX.Y.Z` 后接 `起` / `实测` 的条数 | 0 | 0 |
| `docs/limits/plugin-shared.md` | `实测` 行数 | 1（`已实测证伪`） | 1（未改动） |

说明：重写删掉的是旧卡头形的「历史前提」「反转早先决策」两段（只服务已废除的卡头契约），不是 `vX.Y.Z 起` / `vX.Y.Z 实测` 一类沿革刻度；唯一一条实测刻度原文保留。

## 版本核对（10.1–10.4 取值）

| 包 | package.json 实测 | 10.1–10.4 票据值 | 根 README 展示位 |
| --- | --- | --- | --- |
| dsh-ui-plus | 0.6.0 | 0.6.0 | 无（清单表无版本列） |
| dsh-prompt-hub | 0.2.0 | 0.2.0 | 无 |
| dsh-cost-panel | 0.14.0 | 0.14.0 | 无 |
| dsh-figma-mcp | 0.6.0 | 0.6.0 | 无 |
| dsh-session-notification | 0.9.0 | 0.9.0 | 无 |
| dsh-git-worktree | 0.15.1 | 0.15.1 | 无 |
| dsh-open-in-editor | 0.13.1 | 0.13.1 | 无 |
| dsh-open-design-mcp | 0.2.1 | 0.2.1 | 无 |
| dsh-plugin-shared | 0.4.0 | 0.4.0 | 无 |

开工时根 README 唯一的包版本展示位是卡头举例 `费用面板（CostPanel）v0.14.0`（10.3 已同步到 0.14.0，取值一致）。该句只服务「卡头带版本号」的旧契约，本次随整节重写一并移除；改写后根 README 不再展示任何包版本，`grep -nE "v?[0-9]+\.[0-9]+\.[0-9]+"` 只剩 Node 引擎版本（`22.20.0` / `^22.19.0 || >=24.0.0`）与 GUI 端口，均不属包版本 lockstep 面。

## 命令读数

| 命令 | 时点 | 读数 | 日志 |
| --- | --- | --- | --- |
| `pnpm check:repo` | 开工前（未改文档） | RC=1，恰 1 处：`packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14` | `impl-10.5-check-repo-baseline.log` |
| `pnpm check:repo` | 收口（最终编辑之后） | RC=1，同为上述 1 处；无新增违规 | `impl-10.5-check-repo.log` |
| 禁词 / 份数 / 沿革位 / 版本字面量读数 | 收口 | 见上表 | `impl-10.5-verify.log` |
| 涉及文件状态 | 收口 | `README.md` 已改；`docs/limits/plugin-shared.md` 仅有开工前其他任务留下的改动，本票未再写入 | `impl-10.5-readme.diff` |

`R-1-CM-RT-14` 是 10.3 升版后的假阳性（`BRIDGE_VERSION` 与包版本字面量撞数），不属本票；本票改动仅为 Markdown，未触碰该判据的判定面。

## 边界与疑点

- 边界：只改根 `README.md` 与 `task-back/**`；未改 `docs/limits/plugin-shared.md`（已达标）、未改 `tasks.md`、未 `git add` / `git commit`、未碰其他包文件。
- 疑点 1（版本展示位移除）：根 README 改写后不再有包版本展示位。依据是卡头契约本身被废除，宿主详情页承担页头与插件展示；需求 12.3 只要求「包清单描述与视觉契约节改写为按包槽口径」，未要求保留版本示例。若评审要求根 README 继续展示版本，需另立展示位（如清单表加版本列），那会新增 9 个 lockstep 点，不在本票边界。
- 疑点 2（旧段删除范围）：旧节的「历史前提」「反转早先决策」两段已随节删除。它们描述的是卡头自绘与裸槽前提，留着会与新口径构成同段新旧并存；`vX.Y.Z 起 / 实测` 类沿革刻度未动。
- 疑点 3（既有缺陷，不在本票面）：根 `README.md` 安装节在开工 HEAD 即存在一段重复粘贴的安装/卸载文本（`:73-77` 附近内容重复），属既有文档缺陷，本票未顺手修，避免越出票面。
- 疑点 4（`Select` 路径修正）：旧文把共享 `Select` 路径写成 `dsh-plugin-shared/src/client/select.tsx`（实际为 `packages/dsh-plugin-shared/src/client/components/base/select.tsx`）。本票在重写该条时一并纠正，未改变视觉契约内容。
