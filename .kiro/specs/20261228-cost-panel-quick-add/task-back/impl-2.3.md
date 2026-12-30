---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- 新增 `packages/dsh-cost-panel/src/host/behaviors/quick-add.ts`（纯函数，无 I/O、不抛错）：官方通道身份白名单 `OFFICIAL_CHANNEL_KINDS`（六条官方 id → 读数方案，不读地址）、官方端点表 `OFFICIAL_ENDPOINT_RULES`（五套方案、Open Design 无地址规则）、`normalizeEndpointBase`、`matchEndpointKind`、`buildQuickAddSuggestions`。
- 官方通道只按 id 映射，地址改写/非法/空值均不影响匹配；自定义通道仅在与规范化后的官方端点按「协议 + 主机 + 路径」精确一致时匹配，命中多套或不确定即省略。
- 候选资格：只遍历候选表；已有任意实例（按 `sourceProviderId`）或匹配不确定的通道省略；输出保持候选顺序，同一 id 至多一条；输入非法（空 id、非数组字段、脏条目）省略或返回空列表而不抛错。
- 新增 `packages/dsh-cost-panel/tests/host/behaviors/quick-add.spec.ts`（52 例）：身份映射、地址改写、各官方端点、尾斜杠/主机大小写/默认端口规范化、协议/查询串/片断/子路径/未知/多命中/空地址/中转与自建网关排除、Open Design 地址永不匹配、已有实例排除、顺序保持、重复与非法输入。
- 未接线到 `/state`（属后续路由任务），未改动既有发现/候选/实例实现与 tasks.md。

## 证据明细

- RED：`vitest run tests/host/behaviors/quick-add.spec.ts` → RC=1，`Cannot find module .../quick-add.ts`（模块未实现，非用例笔误）。
- GREEN（单文件）：52 例全通过 → RC=0。
- 最终门禁（同一份日志尾部）：`pnpm -C packages/dsh-cost-panel typecheck` RC=0；`pnpm -C packages/dsh-cost-panel test` RC=0（89 文件 / 2118 例）；`oxfmt --check` 与 `oxlint --deny-warnings` 对两个改动文件 RC=0。
- 追加仓库级轻量校验（非全量 check:all）：`pnpm check:repo` / `check:code` / `check:test` 均 RC=0。
- 原始输出：`task-back/impl-2.3.log`（RED/GREEN/最终门禁分段落盘，未提交，按约定留在本地）。

## Status Report

- STATUS: DONE
- TASK: 2.3 (P) Host 快速添加匹配规则
- FILES_CHANGED:
  - `packages/dsh-cost-panel/src/host/behaviors/quick-add.ts`（新增）
  - `packages/dsh-cost-panel/tests/host/behaviors/quick-add.spec.ts`（新增）
- TESTS_RUN: `vitest run tests/host/behaviors/quick-add.spec.ts` → 52 passed；`pnpm -C packages/dsh-cost-panel test` → 2118 passed / 89 files，RC=0。
- RED_PHASE_OUTPUT: 见 `task-back/impl-2.3.log` 的 RED 段（模块缺失导致导入失败，RC=1），落盘路径同上。
- TYPECHECK: RC=0（`pnpm -C packages/dsh-cost-panel typecheck`）。
- LINT/FORMAT: `pnpm exec oxfmt --check` / `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 对改动文件 RC=0；`pnpm check:repo` / `check:code` / `check:test` RC=0。
- DISPATCH: model=deepseek-v4.1-flash，reasoning_effort=high（显式派发）。
- BOUNDARY: 仅新建匹配模块与其单测；未改 tasks.md、既有发现/候选/实例实现、`/state` 路由与客户端。
- CONCERNS:
  - 「同一地址命中多套方案」在默认端点表下不可达（各方案主机互不重叠），故通过 `matchEndpointKind` 的规则表参数注入重叠端点用例验证该分支；默认表无重叠另有断言（Open Design 无地址规则）。
  - 官方候选即使未出现在通道快照中仍按身份匹配（符合「只依赖身份」），此为有意行为，未写入测试以固定该边界。
  - 未跑全量 `check:all`、未提交（按派发约束）。
- NEEDS_CONTEXT: 无。
- NEXT_ACTION: 交回控制器评审；后续路由任务在同一份快照上调用 `buildQuickAddSuggestions` 并下发 `quickAddSuggestions`。
