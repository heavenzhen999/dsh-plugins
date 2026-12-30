---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- 零源码改动：本任务只跑四包回归、装载 web 实例与逐屏核对；产物为本回执与未跟踪的 `task-back/impl-4.2.log`，未改 `tasks.md` / `ui-design.md`、未提交。
- 四包回归（未改源码的配置页包）：`dsh-open-in-editor` 34 文件 / 617 用例、`dsh-ui-plus` 9 / 103、`dsh-git-worktree` 44 / 916、`dsh-prompt-hub` 29 / 637，`vitest run --maxWorkers=1` 与 `tsc --noEmit` 八项全 `RC=0`（116 文件 / 2273 用例）；3.1–3.6 改过的四包按其证据复用，未重跑。
- 隔离装载：`~/.dsh-plugins-workspace` 写入被文件沙箱拒绝，改用系统临时目录 `dsh-verify-42` 作 `DSH_HOME`（未触碰真实 `~/.dsh`）；`pnpm install:local --profile web` → `INSTALL_RC=0`，8 包装入 profile `web`；`dsh --profile web --port 0 --no-open` 两轮启动分别打印 `http://127.0.0.1:55386/` 与 `http://127.0.0.1:52316/`（token 在 log 中打码、端口与 URL 结构保留），启动日志降级文案命中 0，两轮实例均已关闭。
- 八屏逐屏核对：卡内「配置」标题 + 卡内底部「保存」8/8 在位；分隔线条数八屏 = 1 / 1 / 3 / 0 / 1 / 1 / 0 / 4，与 `ui-design.md` 当前版本（2026-12-28 人工确认：界面增强 1 字段 0 线、在编辑器中打开 2 字段 1 线）逐屏一致，n-1 规则在八屏全部成立。
- 浅 / 深边界：卡边框像素八屏同值（浅 `rgb(220,221,222)` / 深 `rgb(78,79,80)`），卡内底色浅 `rgb(245,246,247)` / 深 `rgb(53,54,56)`；卡内分隔线像素八屏同值（浅 `rgb(220,221,221)` / 深 `rgb(77,78,80)`）；文档与配置节的横向溢出均为 0。
- 跨包扫描：`border-top|border-bottom` 去 `transparent` 共 18 条命中，扣掉 3 条 `border-bottom: 0` 归零复位后为 15 条带色声明 = 顶层配置节 5 条（同值 `0.5px solid var(--dsw-alias-border-l2)`）+ 配置节内复合块 3 条（成本面板额度路由段，1px `--dcp-line`/`--dcp-line-soft`，按需求 3.6 不动）+ 配置节外 7 条。
- 3.5 F1 复测（修正口径）：线上侧确为 18px = 6px flex gap + 0 高空 hint + 12px 字段壳内衬（控制件底 197 → 线 215）；线下侧 12px 内衬（完成标签盒顶距线 17.3px，多出的 5.3px 是行高 leading）。机制成立（`settings-field-row.tsx` 无条件渲染 `data-settings-field-hint`）；观感判为可接受，**登记为后续项**（`docs/todo/` 落盘交 5.1）。
- 3.3 F1 人工核对：README 链接 `…/figwright/releases/tag/v0.6.0` 与 `BRIDGE_PLUGIN_RELEASE_URL`（`BRIDGE_VERSION='0.6.0'` 拼出）逐字一致；「补测或改 `design.md:306`」交 5.1 裁决。
- 阻断 / 缺件：OD 项目截图目录 `~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/42-verify-shots/` 被沙箱拒绝写入，OD MCP 运行时不可用（`bootstrap-unavailable`），截图与像素数据改落系统临时目录并在下方点名；八屏结论由「截图 + DOM rect + 逐像素」三重证据支撑。

本节目录：逐屏结论 L22-38 ｜ 跨包分隔线取值比对 L39-60 ｜ 证据明细 L61-73 ｜ Status Report L74 起。

## 逐屏结论（SC-1–SC-8）

采集口径：headless Chrome（`--no-sandbox --in-process-gpu`）+ CDP；浅色用 `Emulation.setEmulatedMedia` 把 `prefers-color-scheme` 置 light，深色置 dark 后同页重拍；分隔线判据 = 卡内 `border-top` 可见（非 transparent）、非 `dashed`、非表单控件自身边框；取值一律引 ① `card` 的 `getComputedStyle`，② 截图逐像素（DPR=1，视口坐标即像素坐标），不引旧采集的 `dividers[].border`。八屏判据脚本同名同版，无逐屏特调；表中「期望」列取 `ui-design.md` 当前工作区版本（含 2026-12-28 收口行）。

| 屏 | 包 | 分隔线浅/深 | 期望 | 线 y（浅色） | 结论 | 要点 |
|---|---|---|---|---|---|---|
| SC-1 | Figma MCP | 1/1 | 1 | 395.2 | 过 | 线在「启用」与「连接测试」之间；首项之上、保存之上 0 条；卡内无「使用前置」提示块与链接；「包含的组件」「来源信息」各 1 处在卡外；页内保留 1 处 Figwright release 链接（README）；连接测试为标题行 + 状态句（「状态未知：桥还没启动…」）+ 唯一「测试」按钮 |
| SC-2 | Open Design MCP | 1/1 | 1 | 395.2 | 过 | 同一条线位；卡内只有启用字段 + 连接测试行 + 保存，无配置 JSON / 同步按钮；「恢复默认」仅 1 处（启用）；失败句当场给下一步（「未配置：没有读取到 Open Design 的安装信息 · 先启动 Open Design，再点「测试」重试」），自动读取路径在场 |
| SC-3 | 声音提醒 | 3/3 | 3 | 214.7 / 347.7 / 480.7 | 过 | 顺序 音量 → 完成 → 提问 → 授权（3 条线的前驱行依次为 音量 / 完成 / 提问）；组内「试听」「上传」与所属开关同组、无组内线；音量行保滑块 + 80% 读数 + 恢复默认，无说明句 |
| SC-4 | 界面增强 | 0/0 | 0 | — | 过 | 卡内单字段（`enabled`），无字段间线、首项之前与保存之前亦无线；契约于 2026-12-28 按代码现状收口为「1 字段 0 线」，实测一致；「恢复默认」1 处、无覆盖徽章 |
| SC-5 | 在编辑器中打开 | 1/1 | 1 | 374.2 | 过 | 卡内两字段（覆盖会话打开菜单、工作区菜单打开行）一条线，n-1 成立；契约同日收口为「2 字段 1 线」，实测一致；「恢复默认」2 处、无覆盖徽章 |
| SC-6 | 成本面板 | 1/1 | 1 | 269.7 | 过 | 顶层唯一一条在「刷新频率」与「刷新」动作行之间；额度路由段与实例卡内部的 1px `--dcp-line` 线属复合块既有外观，按需求 3.6 不动；「尚无实例」+「新增 Config Provider」+「尚无路由条目」+「新增条目」俱在 |
| SC-7 | 提示词库 | 0/0 | 0 | — | 过 | 单字段卡，首项之前、末项之后、保存之前均无线；「恢复默认」1 处、无覆盖徽章 |
| SC-8 | Git工作树 | 4/4 | 4 | 211.2 / 320.2 / 429.2 / 538.2 | 过 | 五行四线，顺序 worktree 徽章 →「⋯」菜单分叉入口 → 分叉会话继承 worktree → 新建会话页武装入口 → 侧栏「Worktree 管理」行；首行之上 0 条；5 处「恢复默认」、无覆盖徽章 |

需求 4「保持既有分隔线、不新增不减少」与收口后的 `ui-design.md` 期望条数 → 八屏 8/8 成立，无残留差异。SC-4 / SC-5 的原稿面差异由用户裁决（2026-12-28）按代码现状收口，契约侧由控制器同轮修改 `ui-design.md` / `design.md` / `tasks.md` 的期望条数，本任务不改这三份文档。

## 跨包分隔线取值比对

采集方式：对 `packages/*/src` 全量 CSS 机械扫描 `border-top|border-bottom` 并剔除 `transparent`（18 条命中，其中 3 条是 `border-bottom: 0` 归零复位，故带色声明 15 条），再按「顶层分隔线 / 配置节内复合块 / 配置节外」三档归类。

A. 顶层配置节分隔线（5 条，逐字同值，是本任务唯一比对口径）

| 出处 | 选择器 | 声明 |
|---|---|---|
| `dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css:33` | `[data-settings-field-row] + [data-settings-field-row]` | `border-top: 0.5px solid var(--dsw-alias-border-l2)` |
| `dsh-figma-mcp/…/settings-card.module.css:8` | `.divider` | 同上 |
| `dsh-open-design-mcp/…/settings-card.module.css:21` | `.sections > .section + .section` | 同上 |
| `dsh-session-notification/…/settings-card.module.css:16` | `.rows > * + *` | 同上 |
| `dsh-cost-panel/…/settings-card.module.css:17` | `.card > [data-action-row]` | 同上 |

B. 配置节内复合块的既有内部线（3 条，按需求 3.6 保留、不作顶层口径判定）：`dsh-cost-panel/…/settings/route-panel.module.css:53`（`border-top: 1px solid var(--dcp-line-soft)`）、`:265`（`border-bottom: 1px solid var(--dcp-line)`）、`:356`（`border-top: 1px solid var(--dcp-line)`）；token 值浅 `#e4e4e7` / `#efefed`、深 `#2e2e35` / `#26262c`。

C. 配置节外（7 条，非本特性引入、不计入比对）：`dsh-cost-panel/…/panels/instance-dialog.module.css:37,70,145`（弹窗，1px `--dcp-line*`）、`dsh-plugin-shared/…/base/setting-row.module.css:12`（1px `var(--dsw-alias-border-l2)`，非配置节行组件）、`dsh-git-worktree/…/panels/worktree-panel.module.css:173` 与 `worktree-manager-modal.module.css:22,200`（面板 / 弹窗）。

- 结论：**顶层分隔线同一口径、同一形态、无第二套取值**（A 组 5 条宽度 / 样式 / 色 token 三元组逐字相同）；B 组属 SC-6 复合块既有外观，需求 3.6 明确不动；C 组在配置节外。`dsh-ui-plus`、`dsh-prompt-hub`、`dsh-open-in-editor` 三包自身零分隔线声明，全部走 A 组共享规则。
- 渲染取证：声明 `0.5px` 在 DPR=1 下按 1 物理像素满覆盖着色；浅色分隔线 `rgb(220,221,221)` = 黑 10% 叠卡底 `rgb(245,246,247)`，深色 `rgb(77,78,80)` = 白 12% 叠 `rgb(53,54,56)`，八屏同值；卡边框像素浅 `rgb(220,221,222)` / 深 `rgb(78,79,80)`，八屏同值。
- 勘误：上一轮回执引用过采集字段 `dividers[].border`，该字段混入了浏览器取整后的计算值与 SC-6 的输入框 / 虚线空态边框，不能当浅色取值证据；本版已改为引 `card` 计算样式与截图逐像素。

## 证据明细

- 派发路由（显式）：model=deepseek-v4.1-flash，reasoning_effort=high。
- 四包回归原始输出：`task-back/impl-4.2.log` 第 1–425 行（每包 `RC_TEST_*` 与 `RC_TYPECHECK_*` 各 0）。
- web 装载与启动原始输出：log 第 427–458 行（`install:local` 关键行含 `DSH_HOME` / 目标 profile / 三阶段推进 / 8 包清单 / `INSTALL_RC=0`；启动行含 `http://127.0.0.1:55386/` 与 `http://127.0.0.1:52316/`，token 打码；降级命中 0）。
- 八屏分隔线与渲染像素：log 第 459–474 行（逐屏分隔线数、线 y、线上像素、卡边框像素、卡内底色）。
- 3.5 F1 量测：log 第 475–481 行（`_field` rect 135–215 / pad 12-12 / gap 6px、`sliderControl` 底 197、hint 高 0、线上 18px、线下 12px、标签盒顶 231.9）。
- 跨包扫描与归类：log 第 482–500 行（18 命中 / 3 复位 / 15 带色；A 5 / B 3 / C 7 逐文件行号）。
- 截图（16 张，浅 / 深各 1）与像素数据：系统临时目录 `shots42/01-SC-1-*.png` … `08-SC-8-*.png`，配套 `collect3.json`（DOM rect 与计算样式）、`pixels.json`（分隔线逐像素）、`cardborder.json`（卡边框逐像素）。**未落到 OD 项目目录**：`42-verify-shots/` 建目录即被文件沙箱 `Operation not permitted`，`/tmp/od-mcp-call.mjs write_file` 因 OD 运行时 `bootstrap-unavailable` 失败；两者均为环境阻断，非页面不可用。
- 文档面核对：本特性提交对 `packages/*/README.md` 与 `docs/**` 的改动仅 `dsh-figma-mcp/README.md`（2 行，3.3 承接），其余文档零改动。
- 清理：两轮 `dsh web` 实例与 headless Chrome 均已关闭，`lsof -iTCP:<port> -sTCP:LISTEN` 为空；隔离 home 在系统临时目录，未写入 `~/.dsh` 与 `~/.dsh-plugins-workspace`。
- 工作树状态：`git status --porcelain` 显示本回执、评审产出 `review-4.2.md`，以及控制器同轮的 `design.md` / `tasks.md` / `ui-design.md` 改动（2026-12-28 用户裁决：按代码现状收口 SC-4 / SC-5 期望条数）；`.log` 命中 `*.log` 忽略。本任务自身只新增本回执，未改源码、未改上述三份文档。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4.2
- TASK_BRIEF: 复用 3.1–3.6 证据、只跑四包 test/typecheck；隔离 DSH_HOME 装载 8 包到 web profile 并起服务并记录可访问 URL；按 SC-1–SC-8 逐屏核对卡片标题/保存、浅深边界、无横向溢出、分隔线条数与顺序、Figma 无提示块 / README 有下载链接、既有状态未回退；对顶层分隔线做跨包机械比对；结论与截图落盘。
- FILES_CHANGED: 无源码、无脚本、无 tasks.md / ui-design.md；新增 `.kiro/specs/20261219-config-page-panel-refine/task-back/impl-4.2.md`（本回执）与未跟踪的 `impl-4.2.log`。
- REQUIREMENTS_CHECKED: 1.4, 3.4, 3.7, 3.8, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5
- UI_CHECKED: SC-1, SC-2, SC-3, SC-4, SC-5, SC-6, SC-7, SC-8（浅 / 深两态各 1 次）
- RED_PHASE_OUTPUT: 不适用（验证票）。四包既有测试与类型检查在本次运行中全绿，无 RED 事实。
- TESTS_RUN: `dsh-open-in-editor` 617 用例、`dsh-ui-plus` 103、`dsh-git-worktree` 916、`dsh-prompt-hub` 637（合计 116 文件 / 2273 用例），`vitest run --maxWorkers=1` 四绿、`tsc --noEmit` 四绿；完整输出见 `task-back/impl-4.2.log` L1-425。
- CONCERNS: ① SC-4 / SC-5 的原稿面条数差已由用户裁决（2026-12-28）按代码现状收口（界面增强 1 字段 0 线、在编辑器中打开 2 字段 1 线），收口后八屏 8/8 一致，无残留项；② 3.5 F1 机制成立（空 hint 的 6px 以 flex gap 体现，线上 18px / 线下 12px），观感可接受但需登记后续项，`docs/todo/` 落盘交 5.1；③ 截图未落到 OD 项目目录（文件沙箱拒绝写 + OD MCP 运行时不可用），落系统临时目录并在回执点名；④ `design.md:306` 的「README 链接与常量一致」自动断言仍无任务承载，本轮已人工核对一致，补测与否交 5.1。
- EVIDENCE: task-back/impl-4.2.log（四包回归 L1-425、web 装载与 URL L427-458、八屏像素 L459-474、3.5 F1 L475-481、跨包扫描 L482-500）
```
