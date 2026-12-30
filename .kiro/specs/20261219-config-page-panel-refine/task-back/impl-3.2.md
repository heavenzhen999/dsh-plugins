---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- 卡渲染树只剩 `params` / `verify` 两段：删除 `[data-guide]` 子树（标题、桌面版要求、导入步骤、下载链接、端口提示）与 `BRIDGE_PLUGIN_RELEASE_URL` 导入；`BRIDGE_PLUGIN_RELEASE_URL` 常量仍保留在 `src/shared/bridge.ts` 供 README（3.3）对照。
- 段边界分隔线：验证段加 `className={css.divider}`，样式模块改为 `.divider { border-top: 0.5px solid var(--dsw-alias-border-l2) }`（线宽与色沿用共享层相邻字段行规则，无新 token）；旧 `.guide*` 四条规则全删。
- 字典：`KEY` 与 zh / en 删除 `guideTitle` / `guideDesktop` / `guideImport` / `guideRelease` / `guidePort`，清理随之失效的 `BRIDGE_VERSION` / `BRIDGE_RELAY_PORT` 导入；`testFail` 中英文改为自包含失败句（保留 `{code}` / `{reason}`，含失败原因与下一步，不引用「使用前置」）。
- 未动探测、保存、恢复默认、状态切换、连接状态句与按钮文案；未改其他包、`docs/standards`、`tasks.md`；无提交。
- 评审整改（F1）：`locales.spec.ts` 新增行按 `oxfmt` 就地换行（仅一处长断言的参数换行），断言语义不变；`oxfmt --check` 对本次 8 个改动文件 RC=0。

目录：变更摘要 L8 · 证据明细 L18 · Status Report L37

## 证据明细

- 派发路由（显式）：model=deepseek-v4.1-flash，reasoning_effort=high。
- RED（测试先改、实现未改）：`pnpm -C packages/dsh-figma-mcp test` → RC=1，`Test Files 5 failed | 15 passed`，`Tests 10 failed | 478 passed`。失败点即新断言（无 `[data-guide]`、段分块仅两段、`.divider` 分隔线、guide 键消失、失败句自包含）。
- GREEN：`pnpm -C packages/dsh-figma-mcp typecheck` → RC=0（`tsc --noEmit` 无输出）；`pnpm -C packages/dsh-figma-mcp test` → RC=0，`Test Files 20 passed (20)`，`Tests 488 passed (488)`。
- 整改复验（R2，F1 后）：`pnpm exec oxfmt --check` 对本次 8 个改动文件 → RC=0（整改前 RC=1，唯一命中 `tests/client/i18n/locales.spec.ts`）；`pnpm -C packages/dsh-figma-mcp typecheck` → RC=0；`pnpm -C packages/dsh-figma-mcp test` → RC=0，`Test Files 20 passed (20)`，`Tests 488 passed (488)`。
- 命令原始输出：`task-back/impl-3.2.log`（RED 段 + GREEN 类型检查段 + GREEN 全量测试段 + R2 复验段，含各自 RC）。
- 改动文件：
  - `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`（删提示块与下载链接导入，验证段加分隔线类）
  - `packages/dsh-figma-mcp/src/client/components/settings/settings-card.module.css`（删 `.guide*`，加 `.divider`）
  - `packages/dsh-figma-mcp/src/client/i18n/index.ts`（删 5 个 guide 键与失效导入，改写 `testFail` 两语言）
  - `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx`（无提示块 / 无下载链接 / 只余两段 / 分隔线类与样式 / 失败句）
  - `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`（分块仅 `params` / `verify`）
  - `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`（字段 → 动作行 → 保存顺序，无提示块）
  - `packages/dsh-figma-mcp/tests/client/components/settings/connection-view.spec.ts`（失败句含下一步、不含「使用前置」）
  - `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts`（guide 键从 KEY / zh / en 消失；`testFail` 占位符锁步与自包含）
- 保留的既有覆盖：连接测试四态与状态机（`settings-card.spec.tsx` 验证段 6 例）、操作行结构、集成保存链路（12 例）、注册落位（4 例）全部保持通过。
- 稿面依据：`01-figma-mcp.html` 浅 / 深 B 节 `cfg-action-row is-split cfg-div`（上 0.5px），共用层 `.cfg-div` 定义见 `assets/settings-form.css:424-426`。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.2
- TASK_BRIEF: Figma 配置卡只剩 params / verify 两段且两段边界一条顶线；卡内无提示块、无下载链接、无 guide 专用键与样式；testFail 中英文自包含失败原因与下一步、保留 {code} / {reason}；卡 / 注册 / 集成 / 连接视图 / 字典测试断言上述结构并保留状态机、操作行与保存覆盖；全包测试与类型检查 RC=0。
- FILES_CHANGED: packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx, packages/dsh-figma-mcp/src/client/components/settings/settings-card.module.css, packages/dsh-figma-mcp/src/client/i18n/index.ts, packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx, packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts, packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx, packages/dsh-figma-mcp/tests/client/components/settings/connection-view.spec.ts, packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts
- REQUIREMENTS_CHECKED: 3.1, 3.2, 3.3, 3.8, 4.1, 4.2, 4.5, 4.6, 5.3
- DESIGN_CHECKED: Components and Interfaces › Figma Client / 提示块移除与失败句（design.md:285-306）, Shared Client / 顶层分隔线规则（design.md:256-283）, Requirements Traceability 3.3 / 4.1 / 4.2 / 4.5 / 5.3（design.md:197-213）
- RED_PHASE_OUTPUT: `pnpm -C packages/dsh-figma-mcp test` → RC=1, Test Files 5 failed | 15 passed, Tests 10 failed | 478 passed（新断言在实现前全红；完整输出见 task-back/impl-3.2.log）
- TESTS_RUN: `pnpm exec oxfmt --check`（8 个改动文件）→ RC=0；`pnpm -C packages/dsh-figma-mcp typecheck` → RC=0；`pnpm -C packages/dsh-figma-mcp test` → RC=0, Test Files 20 passed (20), Tests 488 passed (488)
- CONCERNS: 评审 F1（`locales.spec.ts` 未过 `oxfmt --check`）已就地整改并复验 RC=0，断言语义未变；分隔线用卡片样式模块的 `.divider` 类（对应 01 稿面 `.cfg-div`）而非 `[data-config-section] + [data-config-section]` 属性相邻选择器：属性选择器无法在不留用途的前提下保持 CSS 模块被卡引用，取值仍是共享层既有 0.5px + `--dsw-alias-border-l2`，无新 token；README 旧提示块表述属 3.3，本任务未触；`docs/standards/08-配置页.md:334` 旧引文按交接要求未改。
- BLOCKER: 无
- EVIDENCE: src/client/components/settings/settings-card.tsx（两段渲染 + className={css.divider}）、settings-card.module.css（仅 .divider）、src/client/i18n/index.ts（无 settings.guide.*，testFail 两语言）、tests/client/i18n/locales.spec.ts:93-126（失败句自包含 + guide 键三处消失）、tests/client/components/settings/settings-card.spec.tsx（无提示块 / 无链接 / 分隔线）、register.spec.ts、integration-save.spec.tsx、connection-view.spec.ts；命令输出 task-back/impl-3.2.log
```
