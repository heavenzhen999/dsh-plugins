---
STATUS: READY_FOR_REVIEW
TASK: T06
RC: 2（tests/client 用例 RC=0；typecheck RC=2，余红全在 7 号票文件面）
EVIDENCE: task-back/logs/impl-T06-client.log
---

## 变更摘要

- 改写 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`（历史名保留）为组件页 `FigmaMcpComponentPage` 用例：18 条，覆盖段序 verify/status、零字段行、验证三态、状态四档（含三支灰）、读数计数（挂载 1 + 测试后 1，顺序 status→probe→status）、结果不回填、说明块 5 行 + 端口 3055、恒等 `t` 证无硬编码、真实取数面三态。
- 改写 `tests/client/components/settings/register.spec.ts`：4 条，断言只注册 `plugins.row.config`、key = `<包名>#<行 id>`、locale = NS、无 order/id/tab、bundle 槽 0 条、`view:'page'` 渲染组件页 / `'summary'` 单行、`form` 不被读取、`getApi` 渲染期懒取、幂等与重注册。
- 删除 `tests/client/components/settings/figma-mcp-fields.spec.ts`（模块已由 5 号票删除）。
- `card-api.spec.ts`：快照夹具收敛为 6 字段并加键集断言（`enabled` 不存在）。
- `locales.spec.ts`：分支对删 3 支旧灰档、新增 `statusNotMounted*`；新增 10 个删键负例；zh/en 键集相等保留。
- 两条 RC：`tests/client` RC=0（4 文件 / 33 用例）；`typecheck` RC=2（29 错，全在 7 号票面）。
- 零残留读数：`grep -rn 'figma-mcp-fields\|SettingsFieldRow\|保存' packages/dsh-figma-mcp/tests/client | wc -l` = **0**（另 `it.skip`/`todo` = 0；oxlint 0、oxfmt 0）。

## 证据明细

**RED（旧断言自然红，5 号票后）**：`impl-T06-red.log`
- `figma-mcp-fields.spec.ts`：`Cannot find module '../../../src/client/components/settings/figma-mcp-fields.ts'`。
- `figma-mcp-settings-card.spec.tsx`：`Failed to resolve import ".../figma-mcp-fields.ts"`。
- `locales.spec.ts`：`AssertionError: zh:undefined`（`KEY.statusSnapshotPending` 等已删键）。
- `register.spec.ts`：`TypeError: registerSettingsCard is not a function`。

**GREEN（本票面）**：`impl-T06-client.log`
- `Test Files 4 passed (4)` / `Tests 33 passed (33)`，RC=0。
- 运行命令：`pnpm -C packages/dsh-figma-mcp exec vitest run tests/client --maxWorkers=1`。

**typecheck 余红（非实现缺陷、非本票面）**：`impl-T06-typecheck.log`
- RC=2，29 条，全部落在任务 7 的文件面，本票明确不得触碰：
  `tests/tools/index.spec.ts` 22、`tests/tools/tool-registry.spec.ts` 2、`tests/routes/index.spec.ts` 4、`tests/bundle-entry-id.spec.ts` 1。
- 最小复现：`pnpm -C packages/dsh-figma-mcp typecheck` → 上述 4 文件报错；`tests/client/**` 与 `src/**` 零错误。
- 归因：T03/T04 已删 `apply` 的 config 入参、`BridgeStatusSnapshot.enabled` 与 `insert.config`，宿主侧用例由 7 号票承接（tasks.md:87-90 逐条对应）；T06 侧 typecheck 承接点（旧 `figma-mcp-fields` import 与字段行断言）已清零。
- 处置建议：本票不越界；7 号票完成后 `typecheck` 应转 0，届时复核即可。

**实现缺陷疑点**：无（断言的每一条行为在 5 号票实现中均存在，未修改 `src/**`）。
