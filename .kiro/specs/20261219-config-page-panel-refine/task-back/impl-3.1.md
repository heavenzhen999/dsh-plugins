---
STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 共享包装层 `PluginConfigPage`：有可显示项时输出唯一 `div[data-config-card]`，卡内依次为 `h4[data-config-section-title]`（文案仍走 `settings.configSection` 与 `configPageText`）与既有页面节点（宿主 `SettingsForm` 或回退页）；无可显示项（字段为空 / 只有 `group`）保持早退，既无标题也无卡片。
- 共享样式 `plugin-config-page.module.css`：新增 `.card`（flex 列、gap 0、padding 12 16、`--dsw-alias-bg-module-platform` 底、0.5px `--dsw-alias-border-l2` 边、`--dsw-radius-md` 圆角）与标题独立档位 `.sectionTitle`（20/28/500、margin 0 0 12）；选择器只有本模块类，不外溢到宿主元素或同页其它小节标题。
- 测试 `plugin-config-page.spec.tsx`：删除旧首节点（`startsWith('<h4')`）与旧档位固定值断言，改为行为断言——有项卡片与标题首项 / 回退分支同卡 / 无项无卡无标题 / 只读展示项仍成卡 / 整页仅一个标题且文案走 `t` 并先于页内其它节点 / 摘要视图不套卡 / 保存行与只读提示在卡内 / 卡片与标题各用独立类且样式选择器只命中自身。
- 未改宿主表单、保存按钮位置语义、注册接口、配置字段与导出面；未触碰 cost-panel 与其它包的文件。

## 证据明细

### 取值来源（不新造 token）

- 正式屏 `01-figma-mcp.html` 几何表：卡内配置标题 `.pkg-section-title.cfg-panel-title` = `20 / 500`、行高 28、`margin 0 0 12`；配置卡 `.cfg-card` = `padding 12 16`、边框 0.5px、圆角 12、`gap 0`。
- 共用层 `assets/settings-form.css`：`.cfg-card` 底 `--module-bg`、边 `--line-soft`、圆角 `--radius`；`assets/tokens.css` 给 `--module-bg` 标注宿主 `--dsw-alias-bg-module-platform`、`--radius: 12px`、`--line-soft: rgba(0,0,0,0.1)` / 深色 `rgba(255,255,255,0.12)`。
- 宿主 `ui-theme` 实测取值（`app.asar`）：`--dsw-radius-md: 12px`；`--dsw-alias-bg-module-platform` = 中性 bluish-60（浅 `#f5f6f7`）/ bluish-800（深）；`--dsw-alias-border-l2` = `#0000001a` / `#ffffff1f`，与 `--line-soft` 两态逐值一致，故卡片取这三支宿主 alias，未新增 token 或字面色值。

### 命令与 RC

| 阶段 | 命令 | RC |
|---|---|---|
| RED（实现前） | `pnpm -C packages/dsh-plugin-shared exec vitest run tests/client/components/settings/plugin-config-page.spec.tsx --maxWorkers=1` | 1（5 failed / 36 passed，失败均为新增卡片用例） |
| GREEN 首轮 | `pnpm -C packages/dsh-plugin-shared test -- --maxWorkers=1` | 1（1 failed：测试内选择器解析把 CSS 头注释当选择器） |
| GREEN 复跑 | 同上 | 0（22 files / 324 tests passed） |
| 类型检查 | `pnpm -C packages/dsh-plugin-shared typecheck` | 0 |
| 格式 | `pnpm exec oxfmt --check <三文件>` | 0 |
| 静态检查 | `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <三文件>` | 0 |

- 修 GREEN 首轮失败只动测试解析（先剥 CSS 注释再取选择器），未放宽任何断言。
- 测试文件经 `pnpm exec oxfmt` 统一格式后重跑测试与类型检查，均为 RC=0（日志末段第三批）。
- 完整命令输出（含 RED 失败用例清单与尾部计数）在 `task-back/impl-3.1.log`，共 212 行；RC 行号：153 / 156 / 164 / 166 / 201 / 204。

### 改动文件

- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`（+3 −3）
- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.module.css`（+16 −4）
- `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx`（+91 −59）

## Status Report

- STATUS: DONE
- SUMMARY: 共享包装层新增卡片容器，标题进卡顶并升为独立档位；无项路径保持不渲染标题与卡片；宿主表单、保存 / 放弃 / 只读语义与注册接口未变。
- TESTS: `pnpm -C packages/dsh-plugin-shared test -- --maxWorkers=1` RC=0，324 passed（RED 阶段 5 failed 已转绿）。
- TYPECHECK: `pnpm -C packages/dsh-plugin-shared typecheck` RC=0。
- EVIDENCE: `task-back/impl-3.1.log`（RC 与失败清单）、本节表格。
- FILES: 上述三个共享包文件；无其它包改动（`git status --porcelain` 仅此三处）。
- CONCERNS:
  1. 「放弃」分支由宿主 `SettingsForm` 在卸载时执行（宿主无放弃控件，替身不模拟卸载清理），包装层 `onDiscard` 接线未改，既有「挂载生命周期」用例继续通过；故未新增放弃用例。
  2. 卡片只包配置节自身（标题 + 页面节点），各包卡内顶层分隔线留给 3.2–3.9；共享层未新增通用分隔线类。
  3. `.card` 与 `.sectionTitle` 类名由 CSS Modules 哈希，不外泄给消费包。
- MODEL: 显式派发 model=deepseek-v4.1-flash，reasoning_effort=high。
