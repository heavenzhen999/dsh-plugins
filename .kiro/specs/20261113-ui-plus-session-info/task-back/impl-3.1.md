---
STATUS: READY_FOR_REVIEW
TASK: 3.1 徽章样式补复制位与三段宽度
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-3.1.log
---

## 变更摘要

- 唯一源码改动 `src/client/components/badge/badge.module.css`：容器 `max-width` 260px → 360px，给三段行（`provider · model　effort`，见 `formatModelLine`）留位；截断与 `flex` 规则不变，不靠删既有规则换宽度。
- 插件标记锚点保留：容器规则仍是 `.badge[data-dsh-plugin='ui-plus']`，图标 / 文字 / 复制位后代规则同锚点；属性锚点也是产物取证的稳定标记（类名哈希跨 DSH 升级不稳定）。
- 最右复制位 `.badgeCopy` 与隐藏播报位 `.badgeLive` 规则体原样可用：前者保持 `>` 直连（design 要求按钮作容器直接子节点）与 reset / `:hover` / `:focus-visible` 三段，后者保持 sr-only（`position:absolute` + 1×1 + `clip-path: inset(50%)`，不用 `display:none` / `visibility:hidden`）。
- 两处注释口径就地改写：复制位从「只有 session id 徽章渲染、模型徽章不放按钮」改为需求 4.1「模型徽章应当提供复制动作」（3.2 承接渲染）；播报位的「需求 4.4」纠正为 4.8（辅助技术可见），表头 `3.2 / 3.3` 改 `3.2 与后续调整`（本 spec 无 3.3 票）。
- 零 `!important`、无 `:global(.dsh-plugin-shared-*)` 复制；未改设置卡样式表、组件渲染与复制交互（3.2 承接）、入口门控（4.1 承接）。

## 证据明细

- 改前基线：`node scripts/check-repo.mjs styles` RC=0；`build` RC=0；`lib/client.js` 内 `data-dsh-plugin` 7 处、类名全集 `badge / badgeCopy / badgeIcon / badgeLive / badgeText`（`p3PX0G_*`）、`max-width:260px`。
- 改后门禁：`node scripts/check-repo.mjs styles` RC=0（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。该段实测五子项判据 = 非 `.module.css` / 名为 `styles` 的目录 / 运行时 `<style>` 注入 / 复制共享 chrome / `!important`；**不校验锚点 class 是否存在**，故「锚点保留」由源码与产物两侧各自取证，不能只凭门禁绿。
- 构建产物包含本表：`pnpm -C packages/dsh-ui-plus build` RC=0；`lib/client.js` 内 `max-width:360px`（对比改前 260px）、`p3PX0G_badgeCopy{color:inherit;cursor:pointer;opacity:.55;…}`、`p3PX0G_badgeLive{clip-path:inset(50%);…}`、`data-dsh-plugin` 7 处、类名全集 5 个。
- 用例：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` RC=0，`Test Files 14 passed (14)` / `Tests 178 passed (178)`，与前序一致（未减少、未放宽）。
- 类型与格式：`pnpm -C packages/dsh-ui-plus typecheck` RC=0（无输出）；`npx oxfmt --check packages/dsh-ui-plus/src/client/components/badge/badge.module.css` RC=0（printWidth 120）。
- 改动面：`git status --porcelain -uall` 仅 `packages/dsh-ui-plus/src/client/components/badge/badge.module.css`（1 改）；未改 `tasks.md`、未创建提交；`.log` 命中 `.gitignore:15 *.log`，不入库。
- 取证瑕疵（已在 log 内注明）：首次 build 的取证行因 shell 变量与中文括号粘连显示为 `RC=��`，同 log 内「[改后·补] build 退出码复核」段给出重跑 RC=0 与构建日志全文，证据链可顺读。
- 结论：需求 4.1 的样式侧前提（徽章提供可渲染的复制位、播报位与三段宽度预算）已就位；复制文案与交互属 3.2，入口门控属 4.1，本票未越界。
