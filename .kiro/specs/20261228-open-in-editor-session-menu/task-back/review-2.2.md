---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2.md
---

## 评审摘要

任务 2.2 的改动与 design `SettingsCopyAndLocaleMeta` 文案表逐字一致，改动仅限边界内 4 个产物文件与 3 个对应测试文件，配置键、默认值、保存语义与设置卡结构均未动，旧「覆盖官方」/`Override` 展示口径已从展示文案与元数据中移除。独立复跑单包测试（35 files / 645 tests）与 typecheck 均 RC=0；RED 证据在 `impl-2.2.log` 中可核实。残留的旧语义仅存在于本任务边界外的源码注释（`fields.ts:10`、`settings-card.tsx:22`、`client/index.ts:157`），不阻塞本任务，但需由后续任务承接。

## 证据明细

- 改动面（`git status --porcelain` / `git diff HEAD`）：
  - 边界内：`packages/dsh-open-in-editor/src/client/i18n/index.ts`、`packages/dsh-open-in-editor/locale/zh.json`、`packages/dsh-open-in-editor/locale/en.json`、`packages/dsh-open-in-editor/package.json`（仅 `description` 字段，版本号/导出/脚本未动）。
  - 测试同步：`tests/client/i18n/locales.spec.ts`（新增 L1j）、`tests/locale-meta.spec.ts`（期望更新 + 无旧口径断言）、`tests/client/components/settings/settings-card.spec.tsx`（新增逐字断言）。
  - 未改动的边界文件：`fields.ts`、`settings-card.tsx`、配置键与保存逻辑文件、`pkg.version`。
- design 文案表逐字核对（design.md:581-586）：
  - `settings.showMenuItems.label`：zh `会话菜单打开方式` / en `Session menu Open with` —— 一致。
  - `settings.showMenuItems.description`：zh/en 均与表内逐字一致（zh「在会话头「更多」菜单与会话行菜单提供本包的「打开方式」子菜单（已装编辑器与「复制目录」）；…」、en `Show this plugin's Open with submenu …`）。
  - `settings.description`：zh「控制会话「更多」菜单与会话行菜单是否显示本包的打开方式入口，以及工作区行菜单是否显示本包的打开菜单。」/ en `Control whether the session More menu and session row menu show this plugin's Open with entry, and whether the workspace row menu shows this plugin's open menu.` —— 一致。
  - `locale/{zh,en}.json` `meta.description`：与表内逐字一致；`package.json.description` 与 `locale/en.json` meta 描述逐字一致。
- 不变项核验：`git diff` 仅改字符串字面量与测试断言，未触及 `KEY` 定义、默认值、`config`/`fields` 读取保存逻辑、设置卡 JSX 结构；中英文键集对称由既有 L1d（`locales.spec.ts:108-147`）与 `satisfies Record<OpenInEditorKey, string>` 锁定。
- 机械检查：
  - Tests: `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0（35 files passed / 645 tests passed）。
  - Typecheck: `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit`）。
  - TBD/TODO grep：改动 7 文件 0 命中（CLEAN）。
  - Secrets grep：改动仅文案字面量，无密钥/凭据（CLEAN）。
  - Boundary: WITHIN（4 个源/元数据文件在 `SettingsCopyAndLocaleMeta` 文件映射内，3 个测试文件属任务要求的断言同步）。
  - Boundary audit: CLEAN（未新增跨边界协作、未改动其它组件）。
- RED 证据：`task-back/impl-2.2.log` 记录实现前 `3 failed files / 4 failed tests`（`Expected "会话菜单打开方式" / Received "覆盖会话打开菜单"` 等），与任务验收对应；随后同文件记录 GREEN `35 passed / 645 passed`。
- 旧口径残留检查：目标产物（i18n 展示文案、locale meta、package 描述）无「覆盖」/`Override` 命中；渲染出的设置卡 `document.body.textContent` 断言不含「覆盖」。
- 发现（Suggestion，非阻塞，越界不属本任务）：`packages/dsh-open-in-editor/src/client/components/settings/fields.ts:10`、`settings-card.tsx:22` 与 `src/client/index.ts:157` 的源码注释仍用「会话头打开菜单覆盖 / 覆盖会话菜单开关」旧语义表述；design 的 `File Structure Plan`（design.md:153）已标 `settings/{fields.ts,settings-card.tsx}` 为「仅注释同步，无行为变化」，但当前 tasks.md 无任务显式承接，建议在后续任务（如 3.1 或文档收口）一并同步，避免注释与实现脱节。
