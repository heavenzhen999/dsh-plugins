---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 1
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- 只改脚部一条规则：选择器换为设计契约 S1 `.armed :has(> [data-slot='sidebar.footer.action']):not([class*='collapsed'] *)`，前导 `.armed `、单引号、`:has(>` 与既有 `:not()` 段按契约写全。
- 该规则上方注释就地改写：理由改为「槽锚点是按钮排容器的直接子元素，故从容器侧用 `:has(>` 命中」，并保留提问框横向按钮排不受影响、宿主未渲染锚点时静默不生效两点；未并列保留旧选择器或旧理由。
- 声明文本逐字未动（`flex-direction: column;` 与 `gap: 4px;`）；规则 1（logo 行）与规则 2（New Session）逐字未动；文件头注释未动。
- 全文已无 `footArea` ／ `footerActions` 两个字符串（含注释）；`.armed ` 前缀仍 3 处、规则 3 条；无 `!important`、无硬编码 hash；关闭态仍靠 `.armed` 整表失效（C2 未改）。
- 未改测试、文档、`tasks.md`，未提交。测试 1 条失败**仅**为旧脚部选择器文本断言，按 spec 任务顺序由 2.2 替换/退役，属预期中间态。

## 证据明细

| 项 | 值 |
| --- | --- |
| 改动文件 | `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css`（`4 insertions(+), 4 deletions(-)`，仅该文件在工作区变更） |
| 测试命令 | `pnpm -C packages/dsh-ui-plus test`（串行执行，未附加过滤参数） |
| 测试 RC | `1` |
| 失败读数 | `Test Files 1 failed \| 8 passed (9)`、`Tests 1 failed \| 104 passed (105)`（基线为 9/9、105/105） |
| 失败条数 | `1` |
| 失败用例名 | `tests/client/behaviors/styles.spec.ts > 静态样式表文本契约（源文件直读） > carries the footer-action stacking rule (07 · 一插件一排 · 行距 4px)` |
| 失败原因 | `AssertionError: expected <样式表全文> to contain '[class*=\'footArea\']:not([class*=\'collapsed...`，即唯一的旧选择器文本断言；2.2 按票面「文本断言把脚部选择器换为新形态」承接 |
| 类型检查命令 | `pnpm -C packages/dsh-ui-plus typecheck` |
| 类型检查 RC | `0`（除命令回显 `$ tsc --noEmit` 外无诊断） |
| 日志 | `/tmp/impl21-test.log`、`/tmp/impl21-typecheck.log`（系统临时目录，不入仓） |
| 现场核对 | `grep -c 'footArea\|footerActions'` = `0`；`grep -c '^\.armed '` = `3`；`grep -c '!important'` = `0`；硬编码 hash = `0`；规则行号仍为 7 / 12 / 23 |

## 边界与偏差

- 文件面：仅上述一个 CSS 文件 + 本回执文件，未越界。
- 无偏差：选择器文本与设计 C1／S1 逐字一致；声明、条数、前缀、折叠态 `:not()` 段均按票面保持。
- 本任务按 spec 分工不触发独立红绿循环（测试同步归 2.2），故无 RED／GREEN 输出；给出的测试读数仅作中间态取证。
