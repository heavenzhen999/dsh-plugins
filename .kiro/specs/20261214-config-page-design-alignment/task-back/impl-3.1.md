# impl-3.1 回执 · figma 配置卡：启用说明、使用前置提示块、状态句、动作行

- 任务：3.1（行为类：UI 与文案变化；无 feature flag，按 RED → GREEN 走 TDD）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-figma-mcp`；未改共享层、其它包、`tasks.md`；未建提交。

## 改动

- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`
  - 启用字段规格补 `hintKey: KEY.hintEnabled`，始终随字段显示，不再只在 `enabled === false` 时挂载。
  - 使用前置整块改为独立提示块：容器 `.guide`、标题 `[data-guide-title]`（`.guideTitle`）、正文 `[data-guide-body]`（`.guideBody`，含三行前置、Release 链接与端口提示），保留 `[data-guide]` 供既有结构断言定位。
  - 状态说明句移入 `[data-status-row]` 同一行容器（`.statusRow`），用 `[data-status-summary]` + `.summary` 说明档呈现；状态徽章、状态点与说明句同处一行。
  - 验证动作行迁到新 `ActionRow` 契约：去掉 `title`；固定说明恒取 `testHint` 走 `description`；测试进行中/成功/失败/未测试分别交给 `result` + `statusTier`（未测试不渲染结果行；进行中灰、成功绿、失败红），按钮文案恒取 `testButton`。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css`（新增）
  - 承载提示块容器、标题（13px / 500 / primary）与正文（12px / 18px / tertiary）两档样式、链接样式、端口提示间距，以及状态行 flex 同行排布与说明档 `.summary`（12px / 18px / tertiary）。
- `packages/dsh-figma-mcp/src/client/i18n/index.ts`
  - `hintEnabled` zh 改为稿面 01 逐字文案「开启后把本包的工具注册给模型，关闭时从工具列表移除。」，en 同步为「When on, registers this package's tools with the model; when off, removes them from the tool list.」；同步键注释。
- 测试
  - `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`：启用说明改为恒显示断言（含真/假/草稿差异与「在开关下方」）；提示块独立容器、标题/正文分档与 CSS 源断言；状态徽章与说明句同行且用说明档；旧 5 条 `ActionRow` 断言迁到新契约（无标题、按钮行首、固定说明同行、结果行 `[data-action-row-result]` 在动作行下方并带状态点、未测试无结果行）；en 侧文案断言同步。
  - `tests/client/components/settings/integration-save.spec.tsx`：集成链路迁到固定说明与独立结果行三态契约。
  - `tests/client/i18n/locales.spec.ts`：`hintEnabled` 断言改为需求 4.1 的开启注册 / 关闭移除文案。

## TDD 过程

### RED

改完测试、生产代码未动时执行：

```bash
pnpm -C packages/dsh-figma-mcp exec vitest run tests/client/components/settings/figma-mcp-settings-card.spec.tsx tests/client/i18n/locales.spec.ts tests/client/components/settings/integration-save.spec.tsx --maxWorkers=1
```

结果：`RC=1`，`Test Files 3 failed (3)`，`Tests 3 failed | 14 passed (17)`。失败均为功能缺失：卡规格因新增 `figma-mcp-settings-card.module.css` 尚不存在而整文件失败；`locales.spec.ts` 的 `hintEnabled` 仍是旧文案；`integration-save.spec.tsx` 两条断言显示测试中/失败时固定说明被结果句顶替、缺少独立结果行。全文：`task-back/red-3.1.log`。

### GREEN

实现后先跑定向用例：

```bash
pnpm -C packages/dsh-figma-mcp exec vitest run tests/client/components/settings/figma-mcp-settings-card.spec.tsx tests/client/i18n/locales.spec.ts tests/client/components/settings/integration-save.spec.tsx --maxWorkers=1
```

结果：`RC=0`，`Test Files 3 passed (3)`，`Tests 40 passed (40)`。全文：`task-back/green-3.1-targeted.log`。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp test` | 0 | `Test Files 19 passed (19)` / `Tests 476 passed (476)` | `task-back/test-3.1.log` |
| `pnpm -C packages/dsh-figma-mcp typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-3.1.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（730 文件） | `task-back/oxfmt-check-3.1.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-3.1.log` |

## 需求与设计核对

- 需求 4.1：启用字段恒带说明（`hintKey`），zh 逐字为稿面 01「开启后把本包的工具注册给模型，关闭时从工具列表移除。」，显示在字段开关下方；用例覆盖 enabled 真 / 假 / 草稿差异及字段内位置；`locales.spec.ts` 锁文案。
- 需求 4.2：使用前置为独立提示块（`.guide` 带 padding/border/background），标题与正文分别为 `.guideTitle` / `.guideBody` 两档，标题不在正文节点内；用例断言 DOM 分档与 CSS 源。
- 需求 4.3：状态徽章与说明句同在 `[data-status-row]` 直接父子行容器内，说明句用 `.summary` 说明档（12px/18px/tertiary，与共享说明档同值）；`readStatus` 在所有状态分支断言父节点与 class。
- 需求 5.4：测试结果句由 `ActionRow` 渲染为 `[data-action-row-result]` 独立一行（`role="status"`，位于固定说明之后），进行中灰点、成功绿点、失败红点，未测试不渲染；集成链路断言同契约。
- 设计 `Components and Interfaces → 包内 → figma 配置卡`、`File Structure Plan` 的 figma 行、`Requirements Traceability` 4.1–4.3 / 5.1–5.4。

## CONCERNS

- 为避免越界修改共享包 README 的使用方清单（`R-2-CM-SHARE-4`），状态说明句未复用 `classes.desc` 类名，改为包内 `.summary` 保持与说明档相同的视觉取值（12px / 18px / `--dsw-alias-label-tertiary`）；后续若共享层登记 figma 消费方，可再统一。
