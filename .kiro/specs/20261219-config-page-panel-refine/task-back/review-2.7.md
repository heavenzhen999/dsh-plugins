---
VERDICT: APPROVED
TASK: 2.7
RC: 0
EVIDENCE: Open Design run `bfc5710d-6794-4d08-a186-f129516dbd15`（`artifactPaths ["07-cost-panel.html"]`、`artifactCount 1`、`deliverableValid true`、`web-syntax@1` = `pass`、`createdAt→terminalAt` 209 s、`agentId amr`）；`~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html`（1379 行 / 73,134 B / mtime 12-28 17:29）；本评审自测渲染 1440 与 390 的 DOM 读数；`assets/reports/_/07-verify-shots/` 7 张
---

# 评审：任务 2.7 · 成本面板正式屏同步

本次派发显式 model=`deepseek-v4.1-flash`、reasoning_effort=`high`。

## 独立核对（自取自算，不转述实现者报告）

1. **任务与边界原文。** `tasks.md:64-70` 要求「经 Open Design MCP 将 07 页浅 / 深配置节改为共享卡片与卡内『配置』标题，只在刷新频率字段与刷新动作行之间落一条顶层分隔线并更新几何表；供应商实例卡、额度路由等复合块保持既有外观且内部不叠加新线；不手改 HTML」，`_Boundary: Open Design 稿面 07_`、`_UI: SC-6_`。`design.md:345-346` 把成本面板的分隔线限定为「刷新频率字段行之后的顶层 `ActionRow`」，并明确 `instanceFields` / 实例列表 / `route-panel` 的 `.panel` 保持既有样式；`design.md:49` 规定 Open Design MCP 是正式稿的唯一写入通道。`ui-design.md:113-120` 的 SC-6 七条即核对判据。

2. **产物确实变了，且只改本页。** OD 项目 `git status --porcelain` 只有 `M 06-open-in-editor.html`（任务 2.6 既有未提交产物，mtime 16:57）、`M 07-cost-panel.html`（本票，mtime 17:29）、两份既有报告与两份新增 brief / verify-shots；`assets/*.css`、`00`–`04`、`08`、`09`、`screens.md`、`proto/**` 无改动，`git status -- porcelain -- '*.css'` 计数 0。本票 run 窗口为 17:28:04 → 17:31:34，与 07 的 mtime 自洽；06 的 mtime 早于本 run，不可能由本票产生。

3. **基线我自己复算。** 以 `git show HEAD:dsh-plugins/07-cost-panel.html`（1350 行）为基线对当前 1379 行做 `difflib` 段级比对：**前 151 行逐字节相等**（页头 + A 节整段），**末 560 行逐字节相等**（C 表余下、D 节、E 节四弹窗、页脚），全部改动落在 base 152–790（即两个 `section[data-plugin-config]` 内部）与几何表 797–820 的 24 行插入。净变化 1350→1379 行、70,905→73,134 B。

4. **两画布结构。** `section[data-plugin-config]` 各 1 个，浅色节唯一卡 `div.cfg-card`（152 行）＋两个卡外 `div.pkg-extra`；深色节唯一子节点就是卡（558 行）。卡内子节点顺序（实测 DOM）：`pkg-section-title.cfg-panel-title`（153 / 559，`firstChild` 成立）→ `cfg-form` → `cfg-group-title`（PROVIDER）→ 5 张 `inst-card`（深色 1 张 `is-broken`）→ `spec-btn-row`（新增 Config Provider / 快速添加）→ `pkg-extra`（额度路由）→ `cfg-footer`（唯一「保存」），与 SC-6 要点 2 自顶向下逐项对齐。标签 151 / 152 / 153 / 170 / 456 / 557 / 558 / 559 / 576 / 711 / 797 逐行抽读与实现者报告一致。

5. **分隔线唯一性（我自己在浏览器里量，不采信报告读数）。** 1440 视口下全页 `.cfg-div` 计数 **2**（每画布 1），两处都挂在 `cfg-form` 内的「额度刷新」`cfg-action-row` 上，`previousElementSibling` 均为「刷新频率」`cfg-field`、无 `nextElementSibling`；`border-top` 计算值浅色 `rgba(0,0,0,0.1)`、深色 `rgba(255,255,255,0.12)`（声明 0.5px）。卡内其余顶层子块 `border-top` 全为 `0px`，只有 `inst-card` 带 1px（其自身整圈既有边框）。`cfg-footer`：`border-top 0`、`padding-top 16`、`margin-top 0` → 保存之前无线。标题之上、PROVIDER 分组标题之上均无线。

6. **复合块未叠新线、未改外观。** 类计数 cur/base 全等：`inst-card` 6/6、`cfg-row` 26/26、`cfg-list` 6/6、`cfg-form` 8/8、`cfg-footer` 2/2、`cfg-save` 2/2、`spec-btn-row` 2/2、`cfg-group-title` 4/4、`pkg-extra` 4/4；新增仅 `cfg-card` 2/0、`cfg-panel-title` 2/0、`cfg-div` 2/0、`spec-m-8-top` 5/1。块级序列化比对：`cfg-footer` 两处与基线**逐字全等**；额度路由两处与 `spec-btn-row` 两处**只多一个 ` spec-m-8-top` 类**，无内容增删；`cfg-form` 两处**只多一个 ` cfg-div` 类**；`pkg-section-title` 两处**只多一个 ` cfg-panel-title` 类**。CSS 未改（`assets/settings-form.css:413-426` 的 `.cfg-card` / `.cfg-div`、`assets/components.css:1171` 的 `.pkg-section-title.cfg-panel-title`、`assets/app.css:537` 的 `.spec-m-8-top` 均为既有声明），故不存在「新造值」通道。

7. **裁决项：浅色两条稿面标注块移到卡外、section 之内 —— 结论：符合，且内容逐字保留。** 事实：`div.pkg-extra`「同一个实例的四种读数态…」与「删除失败提示行（样张）…」在基线上位于实例列表与新增按钮行之间（属于当时的配置节流水），现在成为 `section` 的第 2、3 个子节点，位于卡片之后（实测卡片 top 968 / 高 3384.8 → 底 4352.8，两块 top 4364 / 4770），渲染图上直接落在页面背景、无卡片边框。判据三条：① SC-6 要点 2 逐项列举的卡内内容不含任何样张或标注块，若继续留在卡内，卡片即承载非配置 UI 的稿面说明，反而越出「配置节自身」范围（需求 1.3 的同向判据）；② 已验收的 03 屏同款口径 —— 任务 2.4 的产物 `03-session-notification.html` 首节子节点即 `['cfg-card','pkg-extra']`，其卡外 `pkg-extra` 恰是同性质的「上传自定义音频的四种状态」状态样张，本票做法与之一致；③ 内容保真 —— 两块 `pkg-extra` 的序列化 innerHTML 与基线**逐字相等**（含 `pkg-label` / `cfg-hint` / 样张表全部行），全页文本多重集差集只有几何表新增 24 行的单元格，`only-base` 为空集，即全页无一处文字丢失。据此裁决：**移位合规，内容未改，无需回退到卡内**；只在 F3 记一条读者歧义建议。

8. **回归（页面其余部分）。** 页头 + A 节前 151 行逐字节相等；两画布之间的过渡段（base 517–554）不在任何改动 hunk 内，逐字未动；末段 560 行逐字节相等，含 C 表余下 18 行、D 节「运行期界面」、E 节「快速添加弹窗」四个样张与页脚。全页文本计数 cur/base 全等：`快速添加` 21/21、`恢复默认` 25/25、`保存` 4/4、`dialog-title` 6/6、`aria-checked` 4/4、`role="alert"` 2/2、`disabled` 36/36 —— 快速添加入口（卡内按钮）与 E 节四弹窗均未回退。

9. **几何表三行。** 数据行 18→21，插在「面包屑」之后（797–820，797 行确为 `<tr>`）：「卡内配置标题 / 配置卡 / 顶层分隔线」。把 07 与 06 的同名 `<tr>` 序列化后逐格比对，三行**全等**（`True/True/True`）。表头与 `sec-lede` 未动。

10. **取值与页内样式。** 页内 `<style>` 0、`style="` 0（我另在浏览器侧核算 `document.querySelectorAll('style')` = 0、`[style]` = 0）。卡内衬 `padding 12px 16px`、`border-radius 12px`、`gap 0`、边线 0.5px；标题 20px / 500 / `margin-bottom 12`；`spec-m-8-top` = `margin 8px 0 0` —— 全部来自共用层既有声明，与几何表三行逐格吻合。

11. **渲染与溢出。** 1440：`docW = bodyW = 1440`；卡 508×3384.8（浅）/ 508×1647.2（深）；390（DPR 2、mobile）：`docW = bodyW = 390`，卡 316×3889.4 / 316×2026.9，两卡 `scrollWidth == clientWidth`（314/314）→ 无横向溢出。目检 1440 卡顶与卡底截图：标题在卡内顶部且档位高于 PROVIDER 分组标题，刷新字段与额度刷新行之间一条细线，卡内底部「保存」在卡内收口，卡外两块标注独立成段、可与卡片边界区分。

12. **生成通道（我自己读 run 记录）。** run 记录可读且自洽：`status succeeded`、`exitCode 0`、`artifactPaths ["07-cost-panel.html"]`、`artifactCount 1`、`deliverableValid true`、语法校验 `pass`、`endedWithUnfinishedWork false`。对该 run 的 `events.jsonl`（3055 行 / 41 次 `tool_use`）逐条读：`Read` 10、`Bash` 30、`Write` **1**；那一次 `Write` 写的是 30 行的 python 打补丁脚本（断言 151 / 517 / 554 / 707 行锚点后逐行拼接 `'<div class="cfg-card">'` 等标记），第 15 条 Bash 为 `git checkout -- 07-cost-panel.html && python3 - <<'EOF' …`，其后第 18 条再次以 python 原地改写。即：**实现者侧未写 HTML**（其文件面只有 brief / report / 截图，且 `07` 的 mtime 17:29 早于其 17:37–17:38 的 `write_file` 批次，HTML 不是它写回的），**但本屏版式是 OD run 内的脚本手术产出，不是生成式产出**。这不构成 `design-dispatch` §1 的违规（§1.1 的禁令主体是派发出去的子代理，其未写 HTML；写入仍发生在 OD 会话内，未走第二条通道），但「只经 OD 生成」的字面口径不成立，见 F1。

13. **`design-dispatch` §4 七条逐条（自测，不采信报告）。** ① 取值有来源：过 —— 四个新类全部在共用层既有声明里（§10）；② 主行动唯一：过 —— 每画布卡内仅 1 枚「保存」（`cfg-save` 2/2，一画布一枚），卡外无第二枚同权重主按钮；③ 三态齐全：过（本屏口径） —— 默认（两画布）、载入（读数态表四种态）、错误（删除失败样张 + 深色 `is-broken` 损坏实例卡 + `role="alert"` 2 处）均在位，全页唯一「尚无实例」空态属 D 节额度条而非配置节（基线同样没有，见 F4）；④ 密度够：不适用（本屏是包详情页配置节 + 几何表，几何表 21 行、读数态表 8 行，均满足「表格 ≥8 行」）；⑤ 文案真实：过 —— 归一化文本多重集除几何表新增单元格外与基线全等，无 lorem / 占位词 / 内部术语；⑥ 继承一致：过 —— 卡片 / 标题 / 分隔线与 03、04、06 同源，几何表三行与 06 逐格全等；⑦ 回归：过 —— §3、§8 三重证据（段级逐字节、文本多重集、控件计数）。

14. **SC-6 七条。** ① 卡片 + 卡内顶部「配置」标题在首项之前：过（§4；页头与画布标题在未改动区，档位未变）；② 卡内顺序：过（§4 实测序列与列举逐项对齐）；③ 只有刷新字段与刷新动作行之间一条线、首项前 / 动作行后 / 保存前无线：过（§5 计算值与兄弟位置）；④ 实例卡、额度路由不叠新线：过（§6）；⑤ 实例卡增删、草稿保存、删除失败提示保持既有位置与行为：过（§6 / §8；空列表样张本屏基线即无，见 F4）；⑥ 刷新 / 保存 / 删除失败状态与「恢复默认」不变：过（`disabled` 36/36、`role="alert"` 2/2、`恢复默认` 25/25，CSS 未改）；⑦ 浅 / 深边界可辨且无横向溢出：过（§11）。

15. **机械项。** 改动面 `TBD|TODO|FIXME|HACK|XXX|lorem` 计数 0；密钥模式计数 0；边界 = OD 稿面 07 及其 brief / report / 截图，`Boundary` 内；仓库工作树无源码改动（`git status --porcelain` 仅 `task-back/impl-2.7.md` 未跟踪）；按派发要求未重跑门禁（纯设计任务、无源码改动），RED 阶段与静态检查不适用。

## FINDINGS

- **F1 · FYI（生成口径，需控制器确认，不阻塞）**：run `bfc5710d…` 的 `events.jsonl` 显示本屏由 OD 代理在 run 内以 `git checkout -- 07-cost-panel.html` 重置后，用 1 个 `Write` 写出的 python 补丁脚本（第 10 条）与两次 `python3 - <<'EOF'` 原地改写（第 15、18 条）完成，`tool_use` 仅 `Read 10 / Bash 30 / Write 1`。故「经 Open Design MCP 生成」在本屏的实际含义是「OD 会话内脚本改写」，不是生成式产出；实现者自身未写 HTML（文件面与 mtime 均可核）。同一模式在已通过的 2.6 run（`0f5ebed0…`：`Read 5 / Bash 11 / Write 1`，Bash 含直接改写 `06-open-in-editor.html` 的 python 片段）中已存在并获批，故本票不按新违规处理。请控制器在 2.8 / 2.9 派发时明确该模式是否可接受 —— 若要求必须生成式产出，则 2.6 / 2.7 的验收口径需一并复议。
- **F2 · Suggestion（run 内的破坏性动作未登记）**：第 15 条 Bash 以 `git checkout -- 07-cost-panel.html` 起手。本票该文件当时无未提交改动，无损失；但这是「OD 代理可覆盖工作区文件」的口子 —— 若某屏存在未提交改动，同样的命令会静默丢弃。实现者报告未记录该动作。建议在 OD 派发口径里写明 run 内禁止 `git checkout` / `reset` 覆盖工作区文件，并在回执里登记任何回退动作。
- **F3 · Suggestion（样张自述位置与本体位置不一致）**：`07` 浅色「删除失败提示行（样张）」自述「位置：实例列表之后、新增按钮之前」，但该块本体现位于卡片之外、保存之后（`top 4770`）。句意在描述真实组件的落点、本身未改，因此不算 SC-6 违例；建议在 2.10 统一口径时给这类卡外样张加一句「样张置于卡外以便阅图」，或把该行 caption 改为指向卡内位置，避免读者把它读成本体位置。
- **F4 · FYI（空态覆盖是基线缺口，非本票回退）**：SC-6 状态覆盖列了「空（无供应商实例）」，但 07 两个画布都只渲染 1–5 张 `inst-card`，配置节内无空列表样张；全页唯一「尚无实例」（995 行）在 D 节「额度条 · 空态」，属运行期界面而非配置节。基线（HEAD）同样没有，故本票没有可回退节点、也没有新增缺口；若要求补齐，属新增覆盖项，建议登记到 2.10 或单开票，不在 2.7 范围内追责。
- **F5 · FYI（几何表「顶层分隔线 `.cfg-div`」行在本页终于有实元素）**：本页 `class="cfg-div"` 计数 2（两处真实动作行），与 `review-2.6.md:25`（F2）指出的「01–06 该行无对应元素」不同 —— 07 的这一行是有元素背书的。2.10 统一口径时不要把本页一起当作「伪登记」删掉；正确处置是让 01–06 的行表述与真实选择器对齐（或明确该行描述的是共享相邻规则），07 保持现状。
- **F6 · FYI（实现者登记项 1、2 的前提，延续 2.6 的 F3）**：页内 `plug-tag` 仍为 `v0.12.0` 而包版本 0.1.1，与 `review-2.6.md:26` 已裁决的结论一致 —— 页内版本标签本就不映射仓库包版本，八个包全是 0.1.1 而各页标签各异，故这不是本屏引入的不一致，无需为它安排整改任务；实现者的「留 2.10」处理可接受。

## REMEDIATION

无强制整改项（VERDICT: APPROVED）。三条非阻塞建议：

1. F1：控制器在 2.8 / 2.9 派发前明确「OD run 内脚本改写」是否合规；若判定不合规，须与 2.6 一并复议，不得只追究本票。
2. F2：把「run 内禁止 `git checkout` / `reset` 覆盖工作区文件、任何回退动作须在回执登记」写进后续派发口径。
3. F3 / F4 / F5 / F6：全部并入任务 2.10 的统一口径（卡外样张说明、「空态样张」是否补齐、几何表 `.cfg-div` 行在 01–06 的表述、页内版本标签口径），本票不展开。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.7
- MECHANICAL_RESULTS:
  - Tests: N/A（纯设计稿同步，无源码改动；按派发要求不重跑门禁）
  - TBD/TODO grep: CLEAN（`07-cost-panel.html` 命中 0）
  - Secrets grep: CLEAN（0）
  - Static checks: SPOT_CHECKED（页内 `<style>` 0 / `style="` 0；类计数与块级序列化对照基线；无新造取值）
  - Boundary: WITHIN（OD 稿面 `07-cost-panel.html` + 其 brief / report / verify-shots；共用层与其它屏无改动）
  - Boundary audit: CLEAN（未把下游行为推入共享层；未新增跨屏耦合；卡外 `pkg-extra` 与 03 已验收口径一致）
  - RED phase: N/A（设计稿任务，无测试先行）
- FINDINGS:
  1. F1 FYI — run 内为脚本改写而非生成式产出（OD 代理第 10 条 `Write` 写的是补丁脚本，第 15 / 18 条用 python 原地改写；实现者未写 HTML），同模式已在 2.6 获批，需控制器确认口径。
  2. F2 Suggestion — 第 15 条 Bash 以 `git checkout -- 07-cost-panel.html` 起手，属未登记的破坏性动作（本票无损失）。
  3. F3 Suggestion — 删除失败样张自述位置与本体位置（卡外、保存之后）不一致，属阅图歧义而非 SC-6 违例。
  4. F4 FYI — 配置节无「无实例」空态样张，基线即无，非本票回退。
  5. F5 FYI — 几何表 `.cfg-div` 行在本页有真实元素（2 处），2.10 统一口径时不要随 01–06 一并删除。
  6. F6 FYI — 页内 `v0.12.0` 与包 0.1.1 非本屏引入的不一致（延续 `review-2.6.md` F3 结论）。
- REMEDIATION: 无强制项；F1 交控制器裁决，F2 进后续派发口径，F3–F6 并入 2.10。
- SUMMARY: 07 页浅 / 深配置节已按 SC-6 收进共享卡片、标题在卡内首项之前、唯一顶层分隔线落在刷新字段与额度刷新动作行之间、复合块与卡外标注块内容逐字未变、几何表三行与 06 逐格一致、页外内容与快速添加入口零回退，产物确由 Open Design run 产出（实现者未写 HTML），唯 run 内实为脚本改写而非生成式产出，留作控制器口径裁决，任务准予通过。
