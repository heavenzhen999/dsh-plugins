---
STATUS: DONE
TASK: 3.4
RC: 0
EVIDENCE: task-back/impl-3.4.log
---

## 变更摘要

- 显式派发路由：model=deepseek-v4.1-flash，reasoning_effort=high。
- `settings-card.module.css`：`.sections` 段间距 `gap: 20px → 0`（对齐正式屏 `.cfg-card { gap: 0 }`，不再让 20px 单向留白全落在线的一侧）；新增顶层相邻段分隔线 `.sections > .section + .section { border-top: 0.5px solid var(--dsw-alias-border-l2) }`，线宽与色沿用共享层既有值（与 3.2 Figma 卡同口径，无新 token）。
- 线两侧留白改由两段内部行自身内衬各出一份：参数段末行（共享 `SettingsFieldRow` 字段壳）下内衬 12px，验证段 `ActionRow` 上内衬 12px → 线上 12 / 线下 12，取正式屏 `.cfg-field` / `.cfg-action-row` 的 `padding: 12px 0` 口径。
- 未动卡片 JSX（不加类名、不改节点）、section 数量 / 顺序 / 标记、字段、自动读取与保存链路、单卡无标题行为；未改其他包、未改 `tasks.md`、未提交。
- `settings-card.spec.tsx`：新增两条断言组（顶层恰一条分隔线：只落验证段顶边、参数段无顶线、两段相邻不嵌套；分隔线规则取 0.5px + `--dsw-alias-border-l2`、规则不带单向 margin / padding、`.sections` `gap: 0`）；原「段容器无 padding / 描边」标题按现状改为「无内衬与底色（段边界只余一条分隔线）」，断言未放宽。
- 评审整改 F1：分隔线选择器由裸属性 `[data-config-section] + [data-config-section]`（CSS Modules 下原样输出、是全局规则，会命中 Figma 卡同属性段）改为本模块类选择器 `.sections > .section + .section`，零 JSX 改动即作用域化；同步按 F2 让选择器参与断言（新增「模块内不得出现 `[data-config-section]` 属性选择器」的反向断言）。

目录：变更摘要 L8 · 证据明细 L18 · Status Report L35

## 证据明细

- RED（先改测试、样式未改）：`pnpm -C packages/dsh-open-design-mcp test` → RC=1，`Test Files 1 failed | 23 passed`，`Tests 1 failed | 292 passed`；唯一失败即新断言 `缺少顶层段分隔线规则: expected null not to be null`。
- GREEN：`pnpm -C packages/dsh-open-design-mcp typecheck`（`tsc --noEmit`）→ RC=0，无输出；`pnpm -C packages/dsh-open-design-mcp test` → RC=0，`Test Files 24 passed (24)`，`Tests 293 passed (293)`。
- 格式自查：`pnpm exec oxfmt --check` 对本次 2 个改动文件 → RC=0（`All matched files use the correct format.`）。
- 评审整改 R2（F1 + F2）：
  - R2 RED（先改断言、样式仍是裸属性选择器）：`pnpm -C packages/dsh-open-design-mcp test` → RC=1，`Tests 1 failed | 292 passed`，失败句 `缺少作用域化的顶层段分隔线规则`——证明新断言确实锁住选择器形态，F1 类外溢在测试里可见。
  - R2 GREEN：`pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0；`pnpm -C packages/dsh-open-design-mcp test` → RC=0，`Test Files 24 passed (24)`，`Tests 293 passed (293)`；`pnpm exec oxfmt --check`（2 个改动文件）→ RC=0。
- 命令原始输出：`task-back/impl-3.4.log`（RED 段 + GREEN 类型检查段 + GREEN 全量测试段 + R2 RED 段 + R2 GREEN 段，各含 RC）；`.log` 不纳入提交。
- 改动文件：
  - `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.module.css`（段间距归零 + 作用域化的顶层段分隔线规则）
  - `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`（读样式模块原文 + 两条分隔线断言 + 选择器作用域反向断言；一处用例标题按现状改写）
- 保留的既有覆盖：两段结构（`parameters → verify`、互不嵌套、每段恰一处、无状态段、无段标题）、单卡无标题、唯一「恢复默认」、只读 / 保存中 / 行关不可用态、连接测试四态与状态机、测试前重读安装信息与保存读取失败句，全部保持通过（全包 293 例）。
- 稿面依据：`02-open-design-mcp.html` 浅色卡 `cfg-action-row is-split cfg-div`（顶层分隔线只挂在后续块上）；共用层 `.cfg-card { gap: 0; padding: 12px 16px }`（`assets/settings-form.css:413-421`）、`.cfg-div { border-top: 0.5px solid var(--line-soft) }`（同文件 424-426）、`.cfg-field` / `.cfg-action-row { padding: 12px 0 }`（`assets/components.css:1217-1225`）。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.4
- TASK_BRIEF: Open Design 配置卡按已同步 02 正式屏在参数段与验证段的顶层边界补一条分隔线（0.5px、取共享层边界色），section 间距对齐稿面使线两侧留白相等；分隔线选择器必须作用域在本卡 `.sections` / `.section` 内，不外溢到其它卡片；卡片 JSX、section 数量 / 顺序、字段、自动读取与保存链路、单卡无标题行为不变；本包测试补分隔线结构与样式断言并保留既有字段 / 状态回归；全包测试与类型检查 RC=0。
- FILES_CHANGED: packages/dsh-open-design-mcp/src/client/components/settings/settings-card.module.css, packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx
- REQUIREMENTS_CHECKED: 3.1, 3.2, 3.3, 3.8, 5.2, 5.3
- DESIGN_CHECKED: Components and Interfaces › Open Design Client / section 分隔线与间距对齐（design.md:148）, Shared Client / 顶层分隔线规则与作用域边界（design.md:256-283）, Requirements Traceability 3.2 / 5.2（design.md:197-213）, UI 契约 SC-2（ui-design.md:44-54）
- RED_PHASE_OUTPUT: `pnpm -C packages/dsh-open-design-mcp test` → RC=1, Test Files 1 failed | 23 passed, Tests 1 failed | 292 passed；整改断言 RED → RC=1, Tests 1 failed | 292 passed, 失败句「缺少作用域化的顶层段分隔线规则」（完整输出见 task-back/impl-3.4.log）
- TESTS_RUN: `pnpm exec oxfmt --check`（2 个改动文件）→ RC=0；`pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0；`pnpm -C packages/dsh-open-design-mcp test` → RC=0, Test Files 24 passed (24), Tests 293 passed (293)
- CONCERNS: 评审 F1 已整改——分隔线改用卡内既有类 `.sections > .section + .section`，由 CSS Modules 作用域化，零 JSX 改动；F2 同步收紧断言（选择器参与匹配 + 模块内不得出现 `[data-config-section]` 属性选择器），并以整改 RED 证明该断言能拦住外溢。F2 提示项（`CARD_CSS` 用 `process.cwd()` 定位样式文件）保留：本仓命令以包目录为 cwd，换 cwd 会在模块加载期报错而非静默放过，属可接受形态。线两侧 12px / 12px 依赖两段内部行自身内衬（共享层 `ActionRow` 与字段壳同值），未在本包追加 margin / padding，避免再次出现单向留白。`.log` 未纳入版本库（`.gitignore` 的 `*.log`）。
- BLOCKER: 无
- EVIDENCE: src/client/components/settings/settings-card.module.css（`.sections` gap 0 + `.sections > .section + .section` 分隔线）、tests/client/components/settings/settings-card.spec.tsx（顶层恰一条线 / 参数段无顶线 / 作用域选择器与规则取值 / 无属性选择器 / 无单向间距）、命令输出 task-back/impl-3.4.log
```
