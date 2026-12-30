---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- 未改源码、测试与 `tasks.md`，未提交；本文件是唯一产出。
- **未重跑 3.1 的包级 test/typecheck/build 复核**：直接引用 `task-back/impl-3.1.log` 的 RC（test 90 files / 2142 tests，`TEST_RC=0`；`TYPECHECK_RC=0`；`BUILD_RC=0`）。
  注：`install:local` 阶段二自带一次全量 build（装配 profile 所需，约 00:50 起，产出各包 `lib/`）——这次 build 只作安装前置记录，**不当作 3.1 的 build 证据**。
- 在隔离宿主（`DSH_HOME=/tmp/dsh-verify-qa`，web profile，8 个本仓插件，headless Chromium 驱动 CDP）跑通六条回归路径中的五条：打开前刷新、取消不变更、全部成功关窗并显示新实例、全部失败列表不变并可重试、既有实例通道仍可手动新增（附加载中 / 空态 / 未勾选禁用）。
- 阻断 1 项：**部分失败**（需 ≥2 条候选 + 1 条创建失败，隔离环境只有 1 条官方候选）——如实登记未运行时覆盖，由 3.1 的 `settings.spec.tsx` Q4 覆盖。
- 缺件/偏差 3 项：中文文案未在运行时渲染（宿主 en-US，locale 偏好改写未生效）、弹窗实测宽 380 而稿面样张 480、截图无法落 OD `assets/reports/`（沙箱拒绝写工作区外路径）。
- SC-1 八条全部通过；SC-2 七条通过、第 6 条（480 宽）记偏差。

## 运行时回归记录

环境（可复现命令）：

```
export PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin:$PATH"
export DSH_HOME=/tmp/dsh-verify-qa
pnpm install:local --profile web            # RC=0，8 插件
dsh --profile web --port 0 --no-open        # → http://127.0.0.1:60046/?token=<redacted>
# 访问 token 不记录在本回执与任何附件引用中（含命令行片段一律打码）
```

页面驱动：playwright 的 `chrome-headless-shell`（`--headless=new` 的 Google Chrome 在 DSH 文件沙箱下启动数秒即崩，headless shell 稳定），CDP 直连，1440×900；浅/深用 `Emulation.setEmulatedMedia` 切 `prefers-color-scheme`。收工：终止 dsh（端口已不可达）、关闭 headless shell、删除 `/tmp/dsh-verify-qa` 与浏览器 profile，无残留进程。

| 回归路径 | 运行时结果 | 证据 |
| --- | --- | --- |
| 打开前刷新 | 点击后把 `/state` GET 人为延迟 1500ms：108→1493ms 期间弹窗始终不存在（`dialog=false`），1497ms 后 GET 完成才在 1597ms 出现弹窗；`stateGets=1`（只刷新一次） | `report.json` → `refreshBeforeOpen.timeline` |
| 取消不变更 | 取消后弹窗关闭，`POST=0`，实例数 0→0，空态仍在；既有实例卡 `outerHTML` 逐字节相同（3190 B） | `05-after-cancel-light.png`、`report3.json` → `cardUnchangedAfterCancel:true` |
| 全部成功关闭并显示新实例 | 重试确认后 `POST=1`，弹窗关闭，实例 0→1，成功后 `/state` 重读 1 次，列表出现新卡（`DeepSeek 账号 / Absolute balance / Balance — / Instance name / Limit mode`），侧边栏出现该实例额度条 | `08-sc1-with-instance-light.png`、`22-final-sc1-with-instance-light.png`、`30-sc1-with-instance-light.png` |
| **部分失败重试只处理失败项** | **未运行时覆盖（阻断）**：隔离环境仅 1 条候选（`deepseek-account`），无法造出「1 成功 + 1 失败」；由 3.1 `settings.spec.tsx` Q4（added=2/failed=1、失败行保留勾选、重试只提交失败项）覆盖 | 见「阻断与缺件」 |
| 全部失败列表不变 | 浏览器层向创建 POST 注入 500：弹窗留在原地，`role=alert` 摘要「Nothing was added: 1 failed (DeepSeek 账号). Failed items stay in the list so you can retry.」，失败行仍勾选并带 `Failed` 标记，确认钮恢复可点，实例数保持 0，`POST=1`、失败后不重读（`stateGets=1`） | `06-sc2-allfailed-light.png`、`19-final-sc2-failed-light.png`、`20-final-sc2-failed-dark.png` |
| 已有实例通道仍可手动新增 | 点「Add Config Provider」打开宿主 `Modal`（`data-add-dialog-body`），两个字段 `provider` / `kind` 呈现两级选择占位「Select channel」「Select reading scheme」（未预填、未推断），不可选条目列出「DeepSeek（Credentials cannot be resolved）」；取消后实例数不变、`POST=0` | `10-manual-dialog-light.png`、`report2.json` → `manual` |

附带观测（同批）：

- **加载中**：确认后 `Adding…` 禁用、`Cancel` 禁用、候选复选框禁用、列表上方提示「Creating the 1 selected instances, please wait…」，`POST=1`（单次）。证据 `07-sc2-loading-light.png`、`21-final-sc2-loading-light.png`。
- **空态**：成功消费候选后重开弹窗为「No channels available for quick add / Add a config instance manually.」，无确认钮（`confirmCount=0`），仅取消 + 关闭；每次重开都先 `/state`（`stateGets=1`）。
- **未勾选禁用**：取消勾选唯一候选后 `confirmDisabled=true`，重新勾选恢复 `false`。
- **Esc 关闭**：`Escape` 关闭弹窗且 `POST=0`、实例数不变。
- **宽度实测**：宿主 `Modal` 壳 380px（默认宽，无 `width` 入参）。

## SC-1 逐条结论（8 条）

| # | 核对要点 | 结论 | 证据 |
| --- | --- | --- | --- |
| 1 | 浅/深底部同时出现两枚按钮，前者文案保持、不被替换 | 过 | 两枚都在 `data-instance-actions` 行内且同父（`sameParent:true`），文案 `Add Config Provider` / `Quick add`（en 渲染，中文键 `instanceAdd` / `quickAdd`）；`27/28` 浅深截图 |
| 2 | 位于实例列表之后、额度路由段之前；不新增说明、徽章、区块 | 过 | 行是列表末位子节点（`listChildren:['empty','actions']`），`rowBottom=1187 < routeTop=1207`；行内文本只有两枚按钮 |
| 3 | 不依赖候选与实例，始终与手动入口并存可点 | 过 | 0 实例 + 1 候选、0 实例 + 0 候选（空态）两批均 `disabled:false`，入口恒在 |
| 4 | 同一行同一视觉层级，无第二个同权重主行动；不引入新字号/圆角/间距/色值 | 过 | `display:flex; gap:8px; flex-wrap:wrap`；两钮同为 `Button variant=outline size=sm`，字号 12px、圆角 8px（与手动钮一致） |
| 5 | 点快速添加开 SC-2 弹窗；取消/关闭不创建、不改列表与配置 | 过 | 见运行时表「取消不变更」「Esc 关闭」 |
| 6 | 既有实例卡保持原位置原字段，不被改写/删除/重建；新实例回到同一列表 | 过 | 开窗+取消前后卡片 `outerHTML` 逐字节相同；创建后新卡出现在同一 `data-instance-list` 内，字段面与既有卡一致（`30` 截图） |
| 7 | 手动入口仍开既有弹窗，保持通道 + 读数方案两级选择、不预填不推断 | 过 | `fields:['provider','kind']`，占位未选值，弹窗正文写明「The reading scheme is always picked by hand — the plugin does not guess…」 |
| 8 | 浅/深两态实例区边界可辨且无横向溢出 | 过 | `doc scrollW=clientW=1440`、`card/row scrollW=clientW=926`；`28`/`31` 深色截图 |

## SC-2 逐条结论（8 条）

| # | 核对要点 | 结论 | 证据 |
| --- | --- | --- | --- |
| 1 | 默认态：标题「快速添加」、关闭钮、引导句、候选行含复选框+通道名+方案名、默认全选、底部取消+添加选中项 | 过 | 标题 `Quick add`、关闭钮 `aria-label="Close"`、引导句逐字等于 `quickAddLead`（en）、行文本 `DeepSeek 账号 — DeepSeek`、`checked:true`、`Cancel` / `Add selected`；候选 1 行而非样张 5 行属宿主发现结果差异（见「缺件」） |
| 2 | 空态两句文案、不出现「添加选中项」，只留取消与关闭 | 过 | `emptyText` 两行、`confirmCount=0`、取消可用、关闭钮在；`09`/`23`/`24` 截图 |
| 3 | 加载中：列表仍可见、复选框禁用、上方处理中提示、主按钮「添加中…」禁用、取消禁用 | 过 | 见运行时表「加载中」；`21-final-sc2-loading-light.png` |
| 4 | 错误态：失败摘要告警、失败行保留勾选+「失败」标记、确认可再点 | 过（全部失败变体） | 摘要走 `quickAddAllFailed` 模板、`role=alert`、行内 `Failed` 标记 + `checked:true`、确认可用；部分失败变体未运行时覆盖（3.1 Q4） |
| 5 | 候选行只呈现可确定匹配的通道与方案，无凭据/阈值/地址字段，不出中转或地址不确定的自定义通道 | 过 | 行内输入只有 `checkbox`；`/state` 的 `quickAddSuggestions` 仅 `deepseek-account`，`providerUnavailable` 单列 `deepseek-official`（no-credentials）不进取候选 |
| 6 | 宽 480 对话框样张、不覆盖改写背景、浅/深清晰可辨且无横向溢出 | **偏差** | 宿主壳实测 380×H（`width:380px`，无 max-width），稿面样张 `.dialog.spec-w-480`；背景未被改写、`scrollW=clientW=380`、浅深均可辨。功能面无缺陷，宽度与稿面不一致 |
| 7 | 未勾选任何候选项时确认禁用；打开/重开时已成功通道不再出现 | 过 | 取消勾选 → `confirmDisabled:true`，恢复勾选 → `false`；创建成功后重开为 0 行空态 |
| 8 | 取消/关闭不产生实例或配置变更；只有确认才逐条创建，创建期间保持处理中并阻止重复提交 | 过 | 取消/Esc `POST=0`；确认每项 1 次 `POST`；加载中确认+取消+复选框全禁用（重复提交被同一闸挡住） |

## 阻断与缺件

1. **阻断（运行时未覆盖）**：部分失败重试路径。成因：隔离 profile 只有 1 条官方候选（`deepseek-account` 账号类直接可选；`deepseek-official` 因无凭据被列为不可选），无法造出「≥1 成功 + ≥1 失败」；未改源码、未写真实凭据。覆盖归属：3.1 `settings.spec.tsx` Q4（`quickAddPartialFailure` 文案、失败行保留、重试只提交失败项）。
2. **缺件（文案语言）**：运行时宿主为 `en-US`，弹窗与入口渲染英文；改写 `platform_localePreference` 为 `zh-CN` / `zh` 后 `html lang` 仍为 `en`、界面仍英文（宿主语言开关未在隔离环境生效）。中文文案由 zh 字典承载并与英文逐条同键（`已自动识别可快速添加的通道。请选择要添加的实例。`、`暂无可快速添加的通道`、`请通过手动添加配置实例。`、`取消`、`添加选中项`、`添加中…`、`正在创建选中的 {count} 个实例，请稍候…`、`失败`、`添加失败：{failed} 项全部未添加（{channels}）。…`），由 3.1 已跑的 `copy-audit.spec.ts`（分母 107）守门；本次 SC 核对按英文实渲染语义逐条判定。
3. **缺件（截图存放）**：`~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/32-verify-shots/` 创建被沙箱拒绝（`Operation not permitted`，工作区外不可写），截图留在系统临时目录 `/tmp/qa/shots/`，回执点名如下；如需入 OD 资产目录须由有写权限的会话搬运。
4. **偏差（非阻断）**：弹窗宽 380（宿主 `Modal` 默认）vs 稿面样张 480；样张 5 行候选 vs 运行时 1 行候选（取决于宿主发现结果，非实现缺陷）。二者均由 2.4 既有实现与宿主组件决定，本任务不改源码。

## 证据明细

- 截图：`/tmp/qa/shots/`，`ls | wc -l` = **31 张**。关键 8 张：
  - `27-sc1-entry-empty-light.png`、`28-sc1-entry-empty-dark.png` — 0 实例：入口行紧跟空态列表、额度路由段在其下、浅/深
  - `30-sc1-with-instance-light.png`、`31-sc1-with-instance-dark.png` — 1 实例：新实例卡 + 入口行同区、浅/深
  - `16-final-sc2-default-light.png`、`17-final-sc2-default-dark.png` — 默认态（标题/关闭/引导句/候选行/两枚脚钮）
  - `19-final-sc2-failed-light.png`、`20-final-sc2-failed-dark.png` — 全部失败态（告警 + `Failed` 标记）
  - 其余 23 张（按编号，过程或被遮挡者已注明）：`01`/`02` SC-1 初测（`01` 被宿主 Preview Notice 遮挡，仅作过程）、`03`/`04` 默认态首轮、`05` 取消后、`06` 全部失败首轮、`07` 加载中首轮、`08` 成功新建、`09` 空态首轮、`10` 手动弹窗、`11` 带实例深色、`12` 空态深色、`13` 未勾选禁用、`14`/`15` 候选在场弹窗浅/深（当时页面在 `/sign_in`，仅作过程）、`18` 未勾选禁用终版、`21` 加载中终版、`22` 成功后实例区、`23`/`24` 空态终版浅/深、`25`/`26` 复测入口（被宿主 Get started 遮挡，仅作过程）、`29` 弹窗叠在滚动后的实例区
- DOM/网络采样（JSON 原文，可复算每条结论）：共 **7 份** `/tmp/qa/report.json`、`report2.json`…`report7.json`，用途分别为——`report.json`：入口几何 + 打开前刷新时间线 + 默认/取消首轮；`report2.json`：失败/加载/成功/空态/手动弹窗（主证据）；`report3.json`：既有卡片 `outerHTML` 不变 + 删除 + 勾选回退；`report4.json`：候选在场弹窗（页面曾在 `/sign_in`，采集为空，**作废不引用**）；`report5.json`：终版默认/失败/加载/空态（主证据）；`report6.json`：0 实例入口几何；`report7.json`：滚动视口截图批
- 驱动脚本：`/tmp/qa/cdp.mjs`（CDP 封装）+ 9 个场景脚本 `scenario.mjs`（首轮 SC-1/弹窗/失败）、`scenario2.mjs`（失败—加载—成功—空态—手动）、`scenario3.mjs`（卡片不变/删除/勾选）、`scenario4.mjs`（候选在场弹窗）、`scenario5.mjs`（locale 探测）、`scenario6.mjs`（zh 切换试验）、`scenario7.mjs`（终版采集）、`scenario8.mjs`（0 实例入口截图）、`scenario9.mjs`（滚动视口截图）
- 3.1 复用证据（未重跑）：`task-back/impl-3.1.log` 第 110–111 行 `90 passed (90)` / `2142 passed (2142)`，第 115 行 `TEST_RC=0`、第 119 行 `TYPECHECK_RC=0`、第 138 行 `BUILD_RC=0`

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.2
- TASK_BRIEF: 复用 3.1 包级 test/typecheck/build 证据不重跑；在隔离 web profile 做快速添加端到端运行时回归（打开前刷新、取消不变更、全部成功关窗显示新实例、部分失败重试、全部失败列表不变、既有通道手动新增）；按 ui-design.md 的 SC-1/SC-2 逐条核对默认/空/加载中/错误四态、入口并存、无横向溢出与文案真实；运行时不可用或不可覆盖按阻断登记
- FILES_CHANGED: 无（只读源码；仅新增本回执 .kiro/specs/20261228-cost-panel-quick-add/task-back/impl-3.2.md）
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4（运行时路径覆盖 1.1/1.2/1.3/2.7/4.1/4.2/4.3/4.4/4.5/5.1/5.2 的可观察面；3.x 与 4.6 由 3.1 测试证据承担）
- DESIGN_CHECKED: System Flows / 快速添加识别与创建流程（先重读再开窗、成功项本地剔除、失败留窗重试）、Error Handling（创建聚合、提交互斥）、ui-design.md SC-1 要点 1–8 与 SC-2 要点 1–8
- RUNTIME_REGRESSION: 打开前刷新过（延迟 /state 1500ms，弹窗 1597ms 才出现、stateGets=1）；取消不变更过（POST=0、卡片 outerHTML 逐字节相同）；全部成功过（关窗、实例 0→1、成功后再重读 1 次）；全部失败过（注入 500：告警+勾选保留+Failed 标记+确认可重试+列表不变+不重读）；手动新增过（两级选择未预填、取消无变更）；部分失败未覆盖（阻断）
- SC1_VERDICT: 8/8 通过
- SC2_VERDICT: 7/8 通过，要点 6 记偏差（宿主 Modal 实测宽 380 vs 稿面样张 480；无横向溢出、背景未改写、浅深可辨）
- TESTS_RUN: 未重跑 3.1 的包级 test/typecheck/build 复核（按任务约定复用）；引用 impl-3.1.log 的 TEST_RC=0（90 files / 2142 tests）、TYPECHECK_RC=0、BUILD_RC=0；`install:local` 自带的一次全量 build 属装配前置，已记录但不作为 3.1 证据
- ENV_CLEANUP: 已终止隔离 dsh 实例（60046 端口不可达）、关闭 headless shell、删除 /tmp/dsh-verify-qa 与浏览器 profile；未触碰真实 ~/.dsh
- CONCERNS: ① 部分失败路径运行时不可造（仅 1 条候选），断言只能引用 3.1 Q4；② 运行时语言为 en-US，中文文案逐字未在运行时核对（zh 字典 + copy-audit 覆盖）；③ 弹窗宽度与稿面样张差 100px，属宿主 Modal 默认宽；④ 截图无法写入 OD 资产目录（沙箱），证据仅存系统临时目录 `/tmp/qa/shots` 与 `/tmp/qa/report*.json`，保留策略为本次会话临时（随系统清理、不作长期归档）——需长期留存时由根控或评审方在有工作区外写权限的会话迁入 `~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/32-verify-shots/`，或由后续任务按本回执命令重跑复现；⑤ `install:local` 期间的 `pnpm -r build` 是装配前置，不计入 3.1 的 build 证据
- BLOCKER: 部分失败重试路径未运行时覆盖（隔离环境候选不足）
- BLOCKER_REMEDIATION: 需在具备 ≥2 条可用官方通道（含一条会创建失败的通道）的环境重跑该路径；本任务不改源码、不伪造通过
- MISSING: 中文文案运行时渲染证据；截图入 OD 资产目录
- EVIDENCE: task-back/impl-3.2.md（本文件）；截图 /tmp/qa/shots/*.png（31 张）；DOM 采样 /tmp/qa/report*.json；3.1 复用 task-back/impl-3.1.log
```

派发信息：显式派发 model=deepseek-v4.1-flash，reasoning_effort=high。
