---
STATUS: DONE
TASK: 9.6
RC: 0
EVIDENCE: task-back/logs/impl-9.6-pre-scan.log; task-back/logs/impl-9.6-post-scan.log; task-back/logs/impl-9.6-test.log; task-back/logs/impl-9.6-typecheck.log; task-back/logs/impl-9.6-fmt.log; task-back/logs/impl-9.6-lint.log; task-back/logs/impl-9.6-diff.log
---

# 回执：9.6 dsh-session-notification 样式收敛

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css` | `.actionButton` 的 `border-radius: 14px` → `16px`（`:72`）；文件头契约注释就地改写一句，说明圆角按六档取值、除圆角外的数值仍为契约原文（净 +0 / −0 行，仅 2 行文字替换） |

未改组件结构、未改 JSX / 类名映射 / 其余字号声明（`:51` / `:60` / `:76` 三处 `font-size: 12px` 均在档内，保持原值）、未改 tests、未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。

## 取值映射

| 位置 | 原值 | 新值 | 依据 |
| --- | --- | --- | --- |
| `notifications-section.module.css:72`（`.actionButton` 圆角） | `14px` | `16px` | 圆角六档 `4/8/12/16/20/28`；14 距 12 与 16 等距 → 按等距取大取 `16px`。该值同时是宿主 `--dsw-radius-lg` 的声明值（`deepseek-harness/packages/client/ui-theme/src/styles/base.css:21`），档位与宿主 token 一致 |
| `notifications-section.module.css:7–8`（契约注释） | 「真实渲染值（dense capsule 28px）。数值为契约原文，不得擅改」 | 「真实渲染值（dense capsule，高 28px）；圆角按六档就近取 16px。除圆角外的数值为契约原文，不得擅改」 | 原注释把 14px 一并归入「不得擅改的契约原文」，收敛后该句失实；就地改写，避免后来者把 16px 当残留回退到 14px |

**形态选择**：写成字面量 `16px`，不用 `var(--dsw-radius-lg)`。理由：① 本文件既有的尺寸声明（`height: 28px`、`padding`、`font-size`）全部是字面量 px，仅颜色用宿主 alias token，沿用同一写法；② 票面写「取 `16px`（`--dsw-radius-lg` 声明值）」，取字面量最贴合票面；③ 扫描器虽已能解析不带兜底的 `var()`，但字面量与档位表逐值对应，复核时不必再解析变量。带兜底的 `var(--x, 16px)` 不采用（历史解析口径对带兜底的圆角有误判风险，见 9.3 回执疑点）。

## 扫描器前后读数

| 时点 | 命令 | 读数 |
| --- | --- | --- |
| 开工前 | `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/dsh-session-notification` | `css=1 font-size=3 radius=1 violations=1`，`✗ …notifications-section.module.css:72 border-radius: 14px → 14px`，**RC=1**；与 `design-tiers-baseline.md:88–89 / :130–131` 基线逐字一致（`impl-9.6-pre-scan.log`） |
| 收工后 | 同上 | `css=1 font-size=3 radius=1 violations=0`、`档位外声明：0 处`，**RC=0**（`impl-9.6-post-scan.log`） |

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/dsh-session-notification` | **RC=0**，violations=0 | `task-back/logs/impl-9.6-post-scan.log` |
| `pnpm -C packages/dsh-session-notification test` | **RC=0**，`Test Files 18 passed (18)`、`Tests 261 passed (261)`（与基线 18 文件 / 261 用例一致，无增删） | `task-back/logs/impl-9.6-test.log` |
| `pnpm -C packages/dsh-session-notification typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `task-back/logs/impl-9.6-typecheck.log` |
| `pnpm exec oxfmt --check packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css` | **RC=0**，`All matched files use the correct format.`（1 文件） | `task-back/logs/impl-9.6-fmt.log` |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-session-notification/src/client/settings` | **RC=0**（零输出） | `task-back/logs/impl-9.6-lint.log` |
| `git diff -- packages/dsh-session-notification` | 本票只改 CSS 的两处 hunk；同包其余文件差异为 9.1 / 9.2 等前序任务在本 worktree 的未提交产物 | `task-back/logs/impl-9.6-diff.log` |

## 边界与疑点

1. **同包其它未提交改动不属本票**：`git status` 显示 `src/behaviors/config.ts`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/index.ts`、`tests/client/client-inject.spec.ts`、`tests/client/index.spec.ts` 同处 dirty，均为本 spec 前序任务（9.1 / 9.2）的产物；本票未触碰，`test` / `typecheck` 的读数是在这些改动并存的工作区里取到的（全绿）。
2. **注释口径**：原文件头把 14px 与 28px 一并写成「契约原文，不得擅改」。票面要求把圆角收到 16px，故只把「除圆角外」限定进该句，并在同句补「圆角按六档就近取 16px」的取值依据；控件高度 28px、内边距、字号等契约值一字未动。
3. **C-BTN 与宿主按钮的偏差仍存在**：`.actionButton` 仍是包内自有 `<button>`（28px 高 + 0.5px 边框 + 12px 字），没有迁到宿主 `Button`。这是既有实现形态，票面只要求档位收敛，未要求改结构；研究笔记（`notes/research-03-std.md:105`）里「建议改宿主 `Button`」属另一议题，本票不承接。
4. **等距取大口径**：票面明确 14 距 12 与 16 等距时取大 → 16px；本票未另立判据，直接依票面执行。若后续 9.7 全仓复算出现其它 14px 半径，按同一规则处理。
