---
STATUS: READY_FOR_REVIEW
TASK: T01
RC: 0
EVIDENCE: task-back/logs/baseline-T01.log
---

## 变更摘要

1. `pnpm install --frozen-lockfile` RC=0（Already up to date，node_modules 已在位）。
2. 四条读数全部符合票面期望：行槽使用数 0；shared 注册器 2 行 / 1 个（`plugins-config-slot.ts:87` 声明 + `client/index.ts:68` 转出）；协议 `enabled` 命中 `:45` 字段 + `:30` 注释；`config.enabled|values.enabled` 共 2 处（`mount.ts:51`、`:144`，无 `config.enabled` 命中）。
3. 宿主三处契约全部「一致」，未触发 BLOCKER：`slot-contract.ts:167`、`PluginManagerPage.tsx:711`（逐字 `{ view: 'page', form }`）、`config-ledger.ts:36-38`（`${bundle}#${rowId}`）。行号与票面完全吻合，无漂移。
4. 共享导出面五项均可复用：`registerBundleConfigPage`（外层去重/disposer 语义可照抄，但槽 key 取包名、不支持 `#rowId`，不能复用本体）、`ConfigPageTranslate`、`configPageText`、`TAG_TONE_OF_TIER`、`DOT_STATE_OF_TIER`。
5. rowId 三方逐字一致：patch insert id = `ENTRY_ID` = design 期望值 `heavenzhen999-dsh-figma-mcp`。
6. 未改任何产品源码 / spec 文件 / 宿主文件，未建提交。

## 证据明细

- 票面宿主路径 `apps/web/packages/client/ui-plugin-manager/src/` 不存在，实际为 `packages/client/ui-plugin-manager/src/client/`（rg 定位，已写入日志 §3）。
- 读数命令原文与实读结果见 `task-back/logs/baseline-T01.log` §2（六条命令的 `$` 原文 + `RC`）。
- 宿主摘录：`slot-contract.ts:160-167`（槽语义 + 声明）、`slot-contract.ts:26-31`（`PluginConfigViewProps`）、`PluginManagerPage.tsx:688/706/711/822`、`config-ledger.ts:36-38`。
- 共享导出面：`plugins-config-slot.ts:47-59 / 62-69 / 87 / 105 / 114-120`；`plugin-config-page-text.ts:59 / 68`；`status-tier.ts:16 / 25 / 37`；转出位 `client/index.ts:42 / 68-78 / 86-91`。
- 行槽 key 形态：`heavenzhen999-dsh-figma-mcp#heavenzhen999-dsh-figma-mcp`。
- 失败项：无。
