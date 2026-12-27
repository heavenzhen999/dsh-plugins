---
STATUS: APPROVED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3.md
---

## 变更摘要

- 版本面实测一致：本包五处（`package.json` / `src/version.ts` / `tests/version.spec.ts` / `README.md` / `docs/limits/prompt-hub.md`）均为 `0.17.0`，五处之外无 `0.16.0` 残留；共享包四处（`package.json` / `tests/version.spec.ts` / `README.md` / `docs/limits/plugin-shared.md`）仍为 `0.17.0`，`git diff` 未触及共享包与 `src/version.ts` 字面量，全仓无 `0.18.0`。
- limits 就地改写到位：依赖面表 9 行，新增「输入区浮层槽」「槽探针锚点」「删除确认弹窗」三行，删除 composer 卡片锚点与 CSS 变量降级行；旧的「贴视口底降级」「composer 卡片实测」措辞零残留；`[data-composer-card]` 只出现在「剪藏选区排除」行并注明不参与浮层定位。
- README 功能面改述到位：删「骨架期（v0.1.0）」「宽度按 composer 卡片实测」，改为浮层槽挂载 + 探针实测 + 新增删除确认条目；骨架节序未破坏（`R-1-CM-DOC-5`）。
- 文档事实逐条回源码核对：槽常量/条目 id `prompt-hub-overlay`/order 12、探针三项矩形 + ResizeObserver + 捕获滚动、宿主 `Modal` headless 与 `data-modal-autofocus` 在「取消」、`resolveReturnFocus` 回退触发按钮、剪藏三点判根与三类排除选择器，全部与实现一致。
- RED 证据有效：`version.spec.ts` 期望 `0.17.0` 而常量仍 `0.16.0`，`1 failed | 633 passed`。
- 边界无溢出：改动恰为本任务 5 个文件；`tasks.md`、共享包、`scripts/**` 均未动；无 `TBD/TODO/FIXME`、无密钥。
- 独立复跑（评审者本机，非采信实现者日志）：`typecheck` RC=0、`test` RC=0（30 文件 / 634 用例）、`oxlint` RC=0、`oxfmt --check` 四文件与 limits RC=0、`node scripts/check-repo.mjs` RC=0（25 段 / 9 包）。
- 三条非阻塞建议记入 FINDINGS，不阻断接受。

## 证据明细

### 复跑命令（评审者本机，日志在 worktree `tmp/review-3.3/`）

| 命令 | RC | 结论 |
| --- | --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | 0 | PASS |
| `pnpm -C packages/dsh-prompt-hub test` | 0 | PASS（Test Files 30 passed、Tests 634 passed） |
| `npx oxlint --config .oxlintrc.json --deny-warnings packages/dsh-prompt-hub` | 0 | PASS（0 warnings / 0 errors） |
| `npx oxfmt --check`（4 个改动文件 + limits） | 0 | PASS |
| `node scripts/check-repo.mjs` | 0 | PASS（扫描 25 段 / 9 包） |

### 关键核对点

- 五处版本：`rg -n '0\.(16|17|18)\.0'` 覆盖五文件——仅 5 行 `0.17.0`，`0.16.0` / `0.18.0` 零命中；共享包四处单独核对仍为 `0.17.0` 且 `git diff --name-only` 不含共享包任何文件。
- 旧口径残留：`rg '--dsh-composer-card|--dsh-chat-content|贴视口底|composer 卡片实测|骨架期'` 在两个文档零命中；`data-composer-card` 仅命中剪藏排除行。
- 语义核对（`src/`）：`register.ts:15/18/145-147`（id / order 12 / 槽名）、`behaviors/panel-anchor.ts:37-70`（getBoundingClientRect + ResizeObserver + 捕获 scroll）、`delete-confirm-modal.tsx:31/48`（headless Modal、取消带 autofocus）、`register.ts:111-120`（回焦回退触发按钮）、`clip-action.ts:10-22,170-183`（三点判根与排除集）。
- RED：`task-back/impl-3.3.red.log` 显示 `Received: "0.16.0"` 与 `1 failed | 633 passed`，与任务版本断言相关。
- 非阻塞建议：① `docs/limits/prompt-hub.md:34`「该槽只有本包一个条目」属现状计数式陈述（`规范维护.md` §6.7），且与 `:14` 的 order 12 事实重复；② 同文件 `:15` 与 `:30` 对「探针无有效几何即不渲染」同一后果两处陈述；③ `README.md:38`「文案与按钮顺序不变」是相对旧实现的比较式表述，宜直接写当前形态（「删除」在前、「取消」在后）。
- 本次评审未改实现代码、未改 `tasks.md`、未提交。
