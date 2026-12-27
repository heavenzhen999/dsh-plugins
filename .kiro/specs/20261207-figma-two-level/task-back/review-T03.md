---
VERDICT: APPROVED
TASK: T03
---

## 核验要点（≤10 行）

1. **边界**：`git diff --name-status HEAD` 恰 7 个路径，逐条落在 `_Boundary` 内；`src/index.ts`、`src/behaviors/mount.ts`、`src/client/**`、`tests/client/**`、`tests/routes/**`、`packages/dsh-plugin-shared/**`、`docs/**`、`package.json` / `src/version.ts` 全部 0 改动；无 staged、无提交、无「顺手救红」。
2. **协议 6 字段**：`BridgeStatusSnapshot` 逐字为 `state` / `pluginVersion` / `fileCount` / `boundFile` / `entryPath` / `lastError`，无 `enabled`；`unmounted` 注释已改成「未挂载（未探测 / 启动失败）」，头注 7 → 6 字段同步。
3. **票面可观察完成 vs 实读**：`grep -n 'enabled' src/shared/protocol.ts` 实测 **0 命中**（票面 44 行写「只剩注释命中，字段 0」）。因票面 40 行指定的新注释措辞「未挂载（未探测 / 启动失败）」本身不含 `enabled`，票面判据与自身改写指令互斥；0 命中比判据更严，实质达标 → 非阻塞 FYI。
4. **status 路由**：`const body: BridgeStatusSnapshot = deps.mountStatus()` 直赋，`deps.readConfig()` 与 `{ ...snapshot, enabled }` 已彻底消失，无任何以配置值覆盖字段的路径（需求 4.4 达成）。`route-face.ts:25` 的 `readConfig` 依赖声明仍在，但该文件归 4 号票、本票按边界未碰。
5. **`cordis.patch.yml`**：`config:` 子树删净（`grep -c 'config:'` = 0）；插入行只剩 `id` 与 `name`；`id` 与 `ENTRY_ID` 逐字一致（`heavenzhen999-dsh-figma-mcp`），未漂移。
6. **`tests/shared/protocol.spec.ts`**：断言快照恰 6 键 + 键序逐字 + `not.toContain('enabled')`，并补 `enabled` / `mounted` 两条 `@ts-expect-error` 负例；**无**任何状态路由响应断言，未越界到 7 号票（同文件不双归属）。
7. **config 退场完整性**：`src/shared/config.ts` 只余 `ENTRY_ID` / `PACKAGE_NAME` / `PLUGIN_SHORT` / 5 个 `BRIDGE_*`，`Volatile` import 与 `Config` / `ConfigValues` / `CONFIG_DEFAULTS` 已删；`src/behaviors/config.ts` 与 `tests/behaviors/config.spec.ts` 在 `git status` 中为 `D`。
8. **自己复跑**：`vitest run tests/shared --maxWorkers=1` → `RC=0`（13 passed）；两条 grep 读数与报告一致；`typecheck` → `RC=2`，20 条错误**全部**落在 4/5/6/7 号票文件，本票 4 个边界文件 0 错误（预期中间态成立，非真实缺陷）。

## 证据明细

### 机械检查

| 项 | 结论 |
| --- | --- |
| Tests | PASS — `pnpm exec vitest run tests/shared --maxWorkers=1`，`RC=0`，`tests/shared/protocol.spec.ts` 13 passed |
| TBD/TODO grep | CLEAN — 5 个改动文件 0 命中 |
| Secrets grep | CLEAN — 改动面无密钥/凭据 |
| Static checks | 本包无 lint 脚本；`pnpm typecheck` `RC=2`，错误归因见下（边界内 0） |
| Boundary | WITHIN — 7 个路径全在 `_Boundary` |
| Boundary audit | CLEAN — 无越界、无新增跨边界依赖（`status.ts` 只消费既有 `deps.mountStatus`） |
| RED phase | VERIFIED — `task-back/logs/impl-T03-red.log`：`Tests 1 failed | 11 passed`，失败点 `tests/shared/protocol.spec.ts:143` `expect(mod.CONFIG_DEFAULTS).toBeUndefined()`，实际仍导出 `{ enabled: false }` |

### 真实 diff（`git -c core.quotePath=false diff --name-status HEAD`）

```
M  packages/dsh-figma-mcp/cordis.patch.yml
D  packages/dsh-figma-mcp/src/behaviors/config.ts
M  packages/dsh-figma-mcp/src/routes/status.ts
M  packages/dsh-figma-mcp/src/shared/config.ts
M  packages/dsh-figma-mcp/src/shared/protocol.ts
D  packages/dsh-figma-mcp/tests/behaviors/config.spec.ts
M  packages/dsh-figma-mcp/tests/shared/protocol.spec.ts
```

- 边界外路径计数：0（正则排除 7 个边界路径后 `wc -l` = 0）。
- 版本号相关文件（`package.json` / `src/version.ts` / `CHANGELOG`）改动：0。
- 未跟踪文件仅 `task-back/impl-T03.md`（实现回执），`tasks.md` 未改（勾选归控制器）。

### 协议与注释

`src/shared/protocol.ts:43-56` 六字段声明序即键序：
`state`(45) / `pluginVersion`(47) / `fileCount`(49) / `boundFile`(51) / `entryPath`(53) / `lastError`(55)。
`:30` 注释 `unmounted`：`` `unmounted`：未挂载（未探测 / 启动失败）； `` —— 与票面措辞逐字一致。
头注 `:38`：「6 字段，键序即本声明序」。

### 路由（需求 4.4）

`src/routes/status.ts:22-23`：`const body: BridgeStatusSnapshot = deps.mountStatus()` → `writeJson(res, 200, body)`。
全文件 0 处 `readConfig`、0 处 `...` 展开、0 处字段赋值；`grep -rn 'readConfig' src/routes` 仅 1 命中，在 `routes/shared/route-face.ts:25`（4 号票面，本票禁改）。

### patch 与 id 逐字

`cordis.patch.yml:8-9`：`- id: heavenzhen999-dsh-figma-mcp` / `name: '@heavenzhen999/dsh-figma-mcp'`。
`patch_id == ENTRY_ID` 比对结果 `ID_MATCH=yes`（行槽 key 的 `rowId` 不会静默失败）。
`grep -c 'config:'` = 0（RC=1）。

### 用例面

`tests/shared/protocol.spec.ts:74-86`：6 键 + `join(',')==='state,pluginVersion,fileCount,boundFile,entryPath,lastError'` + `not.toContain('enabled')`。
`:88-100` / `:102-114`：`enabled` 与 `mounted` 两条多余键负例（`@ts-expect-error`），两者合成后 typecheck 未出现 `TS2578 unused directive`，即负例真实生效。
`:152-160`：`CONFIG_DEFAULTS` 不再导出的运行期断言（RED→GREEN 的主证据）。
无 `makeStatusRoute` / `FIGMA_MCP_ROUTES.status` 调用式响应断言 → 路由断言未入库本票。

### typecheck 归因（`RC=2`，20 条 `error TS`）

| 文件 | 条 | 承接票 |
| --- | --- | --- |
| `src/index.ts`（23/24/58） | 3 | 4（`behaviors/config.ts` 与 `Config` 旧引用） |
| `src/behaviors/mount.ts:195`（`BridgeStatusSnapshot` 仍有 `enabled`） | 1 | 4 |
| `src/client/components/settings/figma-mcp-fields.ts:19`、`figma-mcp-settings-card.tsx:146` | 2 | 5 |
| `tests/client/components/settings/*.spec.tsx`、`card-api.spec.ts`、`figma-mcp-fields.spec.ts` | 8 | 6 |
| `tests/behaviors/mount.spec.ts`、`tests/routes/index.spec.ts`、`tests/tools/*`、`tests/bundle-entry-id.spec.ts` | 6 | 7 |

**本票边界文件**（`src/shared/config.ts`、`src/shared/protocol.ts`、`src/routes/status.ts`、`tests/shared/protocol.spec.ts`）错误数 = **0**（按行首 `file(line,col)` 归因，而非按错误文本里出现的模块路径计）。

### 发现

1. **FYI（票面自相矛盾，不改代码）**：`tasks.md:44` 判据写「只剩注释命中（字段 0）」，而 `:40` 要求的新注释「未挂载（未探测 / 启动失败）」不含 `enabled`；照 `:40` 执行必然得到 0 命中。实测 0 命中，属**比判据更严**的达标，不驳回。建议后续单独修订票面判据措辞，避免下一位实现者/评审者据「注释命中」误判为缺项。
2. **FYI（预期中间态，已由编排段承接）**：T03 提交点线上 `BridgeStatusSnapshot` 仍会多出 `enabled` 第 7 键——不是 `status.ts` 覆盖出来的，而是 `src/behaviors/mount.ts:195` 的 `status()` 仍返回 `enabled`（4 号票）。路由层已无覆盖路径，需求 4.4 在路由侧成立；整条 wire 面要到 4 号票落定才真正 6 字段。
3. **FYI（RED 形态）**：6 字段是类型面变更，vitest 不做类型检查，RED 只体现在「值面仍导出 `CONFIG_DEFAULTS`」这条运行期断言上；字段数的 RED 由 `@ts-expect-error` 在改动后才生效（改动前会报 `TS2578`）。属该类变更的合理证据形态，不构成驳回。
4. **FYI（归属边界，不双归属）**：`tests/shared/protocol.spec.ts` 末尾新增「配置值面退场」用例，测的是 `src/shared/config.ts` 导出面（本票边界内、需求 4.1 的承载），不是 7 号票的 schema/路由断言，无重复归属风险。

### 结论

本票真实改动严格在 `_Boundary` 内，六字段协议、`unmounted` 新语义、路由无覆盖、patch 只留 `id`/`name` 且 `id` 未漂移、config 值面与两个文件退场均逐条可复核；用例 RC=0，typecheck 红点全在承接票。`APPROVED`。
