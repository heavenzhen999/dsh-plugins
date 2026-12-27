# 字号 / 圆角档位基线与判定基线（任务 9.x 共用）

判定条款：`docs/standards/2-client-设计稿.md` 的 `R-2-CL-DESIGN-9`（字号）/ `-10`（圆角）。
本族**无判定器**（人工判定），本文件 + `scan-tiers.mjs` 是本 spec 内六张 9.x 票的共用判据落地。

## 档位

- 字号六档（按宿主 `--dsw-font-*-font-size` 的**声明值**取，不按 token 名）：**12 / 13 / 14 / 16 / 20 / 24**；下限 12（`11` 不入档、`12.5` 不入档）；正文档取 13（配置项标签与取值控件内文本）。
- 圆角六档（宿主 `--dsw-radius-*` 全量）：**4 / 8 / 12 / 16 / 20 / 28**；`0` 与 `inherit` 跳过；胶囊（`999px` / `50%`）交宿主组件自带声明，包内不留。
- 宿主源：`~/Workspaces/deepseek-harness/packages/client/ui-theme/src/styles/`（字号 `gradient-shadow-text.css`、圆角 `base.css`）。脚本启动时自校验宿主 token 未漂移，读不到即非零退出。

## 判定命令

```bash
node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/<包名>
```

退出码 0 = 该包档位外声明 0 处。解析口径：px 直接比对；`var(--x)` 逐层解析（包内定义优先，宿主 token 按声明值映射）；`inherit` / `1em` / `0` 跳过；解析不出静态 px（calc / rem / % / 非 1 相对倍数）按档位外判违规。

## 基线（2026-12-05，本 spec 9.x 开工前）

packages/dsh-cost-panel: css=5 font-size=42 radius=15 violations=15
  ✗ packages/dsh-cost-panel/src/client/components/panels/instance-dialog.module.css:54  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:43  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:153  border-radius: var(--dcp-radius-pill) → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:164  border-radius: var(--dcp-radius-pill) → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css:195  border-radius: var(--dcp-radius-pill) → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css:54  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css:68  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:138  border-radius: var(--dcp-radius-pill) → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:181  border-radius: var(--dcp-radius-sm) → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:209  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:230  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:273  border-radius: var(--dcp-radius) → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:325  border-radius: var(--dcp-radius-sm) → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:346  border-radius: var(--dcp-radius-sm) → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-cost-panel/src/client/components/settings/route-panel.module.css:378  border-radius: var(--dcp-radius-sm) → 6px（六档 4/8/12/16/20/28）
packages/dsh-figma-mcp: css=1 font-size=3 radius=0 violations=0
packages/dsh-git-worktree: css=5 font-size=21 radius=14 violations=21
  ✗ packages/dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css:27  border-radius: var(--dsw-radius-md, 8px) → 非静态 px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/menu/fork-entry-menu.module.css:27  border-radius: var(--dsw-radius-md, 8px) → 非静态 px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:42  font-size: 15px; → 15px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:99  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:160  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:171  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:199  font-size: 12.5px; → 12.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:212  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:269  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:314  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:329  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:367  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:373  border-radius: 14px → 14px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:385  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:41  border-radius: 7px → 7px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:56  border-radius: 5px → 5px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:86  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:109  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:158  border-radius: 10px → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:209  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:213  border-radius: 999px → 999px（六档 4/8/12/16/20/28）
packages/dsh-open-design-mcp: css=1 font-size=10 radius=5 violations=4
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:106  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:145  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:213  border-radius: 999px → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:232  border-radius: 50% → 非静态 px（六档 4/8/12/16/20/28）
packages/dsh-open-in-editor: css=2 font-size=2 radius=2 violations=3
  ✗ packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:14  border-radius: 14px → 14px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:27  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css:27  border-radius: var(--dsw-radius-md, 8px) → 非静态 px（六档 4/8/12/16/20/28）
packages/dsh-plugin-shared: css=1 font-size=3 radius=0 violations=0
packages/dsh-prompt-hub: css=4 font-size=18 radius=11 violations=16
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:25  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:57  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:72  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:79  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:94  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:96  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css:122  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.module.css:21  border-radius: 24px → 24px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:136  border-radius: 999px → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:138  font-size: 10px; → 10px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:153  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:162  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:164  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:207  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:223  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css:248  border-radius: 10px → 10px（六档 4/8/12/16/20/28）
packages/dsh-session-notification: css=1 font-size=3 radius=1 violations=1
  ✗ packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css:72  border-radius: 14px → 14px（六档 4/8/12/16/20/28）
packages/dsh-ui-plus: css=2 font-size=1 radius=1 violations=2
  ✗ packages/dsh-ui-plus/src/client/components/badge/badge.module.css:36  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-ui-plus/src/client/components/badge/badge.module.css:40  border-radius: 999px → 999px（六档 4/8/12/16/20/28）
档位外声明合计：62 处

## 现状（2026-12-05，9.1 / 9.2 / 9.3 落盘后；脚本已修 top-level 拆分，`var(--x, Npx)` 不再误判）

```
packages/dsh-cost-panel: css=5 font-size=42 radius=15 violations=0
packages/dsh-figma-mcp: css=1 font-size=3 radius=0 violations=0
packages/dsh-git-worktree: css=5 font-size=21 radius=14 violations=19
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:42  font-size: 15px; → 15px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:99  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:160  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:171  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:199  font-size: 12.5px; → 12.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:212  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:269  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:314  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:329  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:367  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:373  border-radius: 14px → 14px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:385  font-size: 11.5px; → 11.5px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:41  border-radius: 7px → 7px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:56  border-radius: 5px → 5px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:86  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:109  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:158  border-radius: 10px → 10px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:209  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
  ✗ packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:213  border-radius: 999px → 999px（六档 4/8/12/16/20/28）
packages/dsh-open-design-mcp: css=1 font-size=10 radius=5 violations=4
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:106  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:145  border-radius: 6px → 6px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:213  border-radius: 999px → 999px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css:232  border-radius: 50% → 非静态 px（六档 4/8/12/16/20/28）
packages/dsh-open-in-editor: css=2 font-size=2 radius=2 violations=2
  ✗ packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:14  border-radius: 14px → 14px（六档 4/8/12/16/20/28）
  ✗ packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:27  font-size: 11px; → 11px（六档 12/13/14/16/20/24）
packages/dsh-plugin-shared: css=1 font-size=3 radius=0 violations=0
packages/dsh-prompt-hub: css=4 font-size=18 radius=11 violations=0
packages/dsh-session-notification: css=1 font-size=3 radius=1 violations=1
  ✗ packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css:72  border-radius: 14px → 14px（六档 4/8/12/16/20/28）
packages/dsh-ui-plus: css=2 font-size=1 radius=1 violations=0

档位外声明合计：26 处
```
