---
VERDICT: APPROVED
TASK: 3.4
RC: 0
EVIDENCE: 落盘验证证据 `task-back/impl-3.4.log` R2 段（L192-215 RED `缺少作用域化的顶层段分隔线规则`、`Tests 1 failed | 292 passed`、RC=1；L217-219 typecheck RC=0；L251-262 test 24 files / 293 passed、RC=0；L263-268 oxfmt RC=0）；评审实测 `pnpm exec oxfmt --check`（2 个改动文件）→ RC=0；`git diff`（2 文件，+37/-3）；`git status --porcelain`（仅 2 个改动 + 未跟踪 impl-3.4.md / review-3.4.md，HEAD 仍 `e68f6c2`）；02 正式屏 `~/Workspaces/open-design-workspace/dsh-plugins/02-open-design-mcp.html:455-485`、`assets/settings-form.css:149-166,411-426`；design.md:256-283；ui-design.md:44-54
---

## 首评结论

首评 REJECTED，唯一必改项 F1：`settings-card.module.css:19` 原用裸属性选择器 `[data-config-section] + [data-config-section]` 落线。属性选择器不被 CSS Modules 模板化，是一条全局规则；`dsh-figma-mcp` 两段（`figma-mcp/.../settings-card.tsx:78,96`）带同属性会被一并命中，违反 design.md:260「作用域只覆盖相邻顶层块」与 :281「选择器不得泄漏到其它页面或卡片外节点」，也偏离 design.md:268 / :199 的 `.sections` / `.section` 口径。另列 F2（样式断言只锁规则块、不锁选择器，外溢不可见；`CARD_CSS` 依赖 `process.cwd()`）为建议项。其余实质结论首评即已核实成立：线唯一且只在验证段顶边、`gap 20→0` 对齐稿面 `gap 0`、12/12 对称有实据、0.5px + `--dsw-alias-border-l2` 同共享层、边界零外溢、RED 真实。

## 复评：F1–F2 逐条

- **F1 关闭（必改项已改）**：`settings-card.module.css:20-21` 现为 `.sections > .section + .section { border-top: 0.5px solid var(--dsw-alias-border-l2) }`——两个类都由 CSS Modules 作用域化，`>` 限定直属子段、`+` 限定紧跟在前一段之后，作用域只在卡内；声明（0.5px / token）一字未动。全文件已无属性选择器（`grep -n data-config-section` 只命中测试里的 DOM 查询，属结构断言用，非样式规则）。`settings-card.tsx` 零改动，`.sections` / `.section` 两个类本就挂在 `<div>` 与两处 `<section>` 上（`settings-card.tsx:107,108,124`），未借「改 JSX」为由。
- **F2 关闭（建议项已收紧）**：`settings-card.spec.tsx:273` 的正则改为匹配作用域选择器，`expect(rule, '缺少作用域化的顶层段分隔线规则')` 使「删规则」「改回属性选择器」两种回归都会红；`:275` 新增反向断言 `expect(CARD_CSS).not.toMatch(/\[\s*data-config-section\s*\]/)`，把首评那类外溢钉死。`0.5px` / `var(--dsw-alias-border-l2)` / `gap: 0` 三条取值断言保留（`:276-278`）。`CARD_CSS` 仍按 `process.cwd()` 定位样式文件——仅在以包目录为 cwd 时成立（本仓文档命令即如此），换 cwd 会在模块加载期抛错，属提示项，不阻塞。
- **F3 关闭**：`settings-card.module.css:18-19` 注释改写为「走本模块的 `.sections` / `.section` 两个类，由 CSS Modules 作用域化，不外溢到同属性节点；只落在 `.sections` 的直接子段且紧跟在前一段之后」——在作用域选择器下这句话为真，原先「段内嵌套不命中」的强断言不再依赖「今天恰好没有嵌套」。
- **F4 无变化（首评 FYI）**：`spec.tsx:253` 用例标题改写仍与 HEAD 版函数体逐行等价，无断言删减；写死 `0.5px` 与 token 与 02 几何表 `.cfg-div`「上 0.5px」（`02-open-design-mcp.html:479-484`）及 Figma 3.2 的测试先例（`figma-mcp/tests/.../settings-card.spec.tsx:363`）一致，可接受。

## FINDINGS

- **F1（已关闭）** 全局属性选择器外溢到 Figma 卡 → 改为 `.sections > .section + .section`，作用域化完成（Important → RESOLVED）。
- **F2（已关闭）** 样式断言不锁选择器、无反向断言 → 已加作用域正则与禁属性选择器断言（Suggestion → RESOLVED）；`CARD_CSS` 的 cwd 依赖保留为提示项。
- **F3（已关闭）** 注释强于事实 → 已随选择器改写为准确表述（FYI）。
- **F4（FYI，无问题）** 用例标题如实改写、取值写死有稿面与先例支撑。

## REMEDIATION

无阻断项。后续仅作提示：`settings-card.spec.tsx:25-28` 按 `process.cwd()` 读样式原文，需要非包目录 cwd 运行测试时改为按 `import.meta.url` 定位；不影响本次验收。

## 已核实成立（复评无变化）

- **落线位置与条数**：渲染树 `parameters → verify` 两段相邻且互不嵌套，线只挂验证段顶边（`spec.tsx:262-269`），首段之前不命中、段内不命中 → 需求 3.1 / 3.2 / 3.3 与 ui-design.md SC-2 第 3 条成立。
- **间距对齐与对称留白**：`.sections` `gap: 0`（`settings-card.module.css:7`）与正式屏 `.cfg-card { gap: 0 }`（`assets/settings-form.css:413-421`）一致；线两侧 12 / 12 有实据——字段壳 `padding: 12px 0`（`settings-field-row.module.css:23-30`，与宿主 `.field` 同值）、`ActionRow` `.row { padding: 12px 0 }`（`action-row.module.css:7-13`），同稿面 `.cfg-field` / `.cfg-action-row` 的 `padding: 12px 0`（`settings-form.css:154-159`、`02-open-design-mcp.html:463-469`）。
- **取值口径**：0.5px 与 `--dsw-alias-border-l2` 与共享层 / Figma 卡同形同 token，未引入新 token、未在共享层新增通用类（需求 3.8、design.md:258-261）。
- **边界**：只有 `settings-card.module.css` 与 `settings-card.spec.tsx`（+ 未跟踪回执），卡片 TSX 零改动（section 数量 / 顺序 / 属性、字段、自动读取与保存链路、单卡无标题行为未动），未改其它包、未改 `tasks.md`（3.4 仍 `[ ]`）、未提交（HEAD `e68f6c2`）；需求 5.2 / 5.3 由未改的 TSX 与全包 293 例通过背书。
- **证据新鲜度**：R2 的最后改动、日志（20:06:31）、回执均晚于 F1 整改时刻；RED（先收紧断言、CSS 未改）RC=1 唯一失败点即新断言，GREEN typecheck RC=0、test RC=0（24 files / 293 passed），oxfmt 日志 RC=0 且评审独立复跑 RC=0。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.4
- MECHANICAL_RESULTS:
  - Tests: PASS（读落盘证据 `impl-3.4.log` R2：typecheck RC=0；test RC=0，24 files / 293 passed；RED RC=1 属实，未重跑全仓门禁）
  - TBD/TODO grep: CLEAN（2 个改动文件 0 命中）
  - Secrets grep: CLEAN
  - Static checks: PASS（typecheck RC=0 取自 R2 证据；oxfmt 评审复跑 RC=0）
  - Boundary: WITHIN（`settings-card.module.css`、`settings-card.spec.tsx`）
  - Boundary audit: CLEAN（选择器已局限本模块 `.sections` / `.section`；全文件无属性选择器，不再命中 `dsh-figma-mcp` 段；未引入跨包依赖）
  - RED phase: VERIFIED（`impl-3.4.log:192-215`，失败点即新增的作用域选择器断言）
- FINDINGS: F1 已关闭（选择器作用域化）；F2 已关闭（断言锁选择器 + 反向断言）；F3 已关闭（注释改写准确）；F4 无问题（标题改写无断言删减、取值写死有稿面与先例）
- REMEDIATION: 无阻断项；仅登记 `CARD_CSS` 的 cwd 依赖为提示
- SUMMARY: 分隔线改为卡内局部类作用域选择器、断言同步锁住选择器并禁属性选择器，线落点 / 取值 / 间距 / 边界与正式屏及 design 一致，证据真实且新鲜，任务 3.4 通过。
