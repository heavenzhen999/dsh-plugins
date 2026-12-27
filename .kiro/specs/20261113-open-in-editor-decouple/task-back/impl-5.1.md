---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要

1. 新建 `src/client/components/menu/editors-api.ts`：`listInstalledEditors(signal?)` + `openEditor(editorId, path, signal?)` + `resetEditorsApiCache()`；路径只取 `shared/protocol.ts` 的 `OPEN_IN_EDITOR_API.editors` / `openEditor`，模块内无 `/open-in-app/` 字面量。
2. 记忆化语义照旧 `apps-api` 已验证行为：成功（含空表）才缓存、失败返 `[]` 不缓存可重试、并发单飞、`signal` 只作用于本次等待（已 abort 立即得 `[]`）。
3. 载荷校验：条目三字段皆字符串且 `id` 属名册（`editorSpecOf` 判定），否则丢弃；非数组按空表。
4. 打开失败抛 `Error`，message 为 `open-editor: HTTP <status> (<code>) detail=<json>`，供消费方 `openEditorFailureText` 正则取码转行内文案。
5. 新建 `tests/client/components/menu/editors-api.spec.ts`（16 例）：路由钉值 + 只发两条路径 + 源码无官方前缀 + 缓存四态 + 错误码。
6. 删除 `src/client/components/menu/apps-api.ts`、`tests/client/components/menu/apps-api.spec.ts`。

## 证据明细

RED（先写 spec，`task-back/impl-5.1.log:1337-1339`）：`Cannot find module '../../../src/client/components/menu/editors-api.ts'`，`RC=1`。

GREEN（单文件）：`npx vitest run tests/client/components/menu/editors-api.spec.ts --maxWorkers=1` → `RC=0`，`Tests 16 passed (16)`。

包级 test：`RC=1`；新 spec 全绿，10 个文件因 import 已删的 `apps-api` / `commands/*` 加载失败（预期中间态，见下）。失败清单：`tests/behaviors/index.spec.ts`、`tests/client/behaviors/session-path.spec.ts`、`tests/client/client-index.spec.ts`、`tests/client/components/menu/{open-in-app-menu,service-face,workspace-menu,service}.spec.*`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/smoke.spec.ts`。

包级 typecheck：`RC=2`，52 条 `error TS`，全部落在以下待改文件，**无一条指向 `editors-api.ts` 或其 spec**：

- `apps-api` 已删：`src/client/components/menu/open-in-app-menu.tsx`(28)、`src/client/components/workspace-menu/rows.tsx`(42)、对应两个 spec 的 import/mock。
- `run` 路由已删：`src/client/components/menu/run-api.ts`(25)、`tests/client/components/menu/service-face.spec.tsx`、`open-in-app-menu.spec.tsx` 的 `OPEN_IN_EDITOR_API.run`。
- `commands/*` 已删：`tests/behaviors/index.spec.ts`、`tests/smoke.spec.ts`、`client-index.spec.ts`、`session-path.spec.ts`。
- 配置键收敛：`open-in-editor-settings-card.tsx` 的 `customCommands` / `workspaceMenuItems`、`settings-card.spec.tsx`。

`pnpm lint`：`RC=0`。`pnpm fmt:check`：首轮 `RC=1`（新 spec 一处），`oxfmt` 后 `RC=0`（562 文件全通过）；格式化后复跑单测仍 16 passed、lint `RC=0`。

## 遗留与承接

1. `src/client/components/menu/open-in-app-menu.tsx`：仍 `import { listOpenInApps, openInAppIconUrl, openWithApp } from './apps-api.ts'`（第 28 行），删文件后 typecheck 红 → **任务 8** 改接 `listInstalledEditors` / `openEditor` 与本地图标。
2. `src/client/components/workspace-menu/rows.tsx`：仍 import `openInAppIconUrl, openWithApp`（第 42 行）→ **任务 8**（行装配改本包数据面；`cmd:` 分支随任务 7.3 一并去）。
3. `src/client/components/settings/open-in-editor-settings-card.tsx`：`listOpenInApps` 探测改 `listInstalledEditors`，并删勾选组（15 条 TS 错误）→ **任务 6.1**。
4. `src/client/components/menu/run-api.ts`：引 `OPEN_IN_EDITOR_API.run`（已删除）→ **任务 10.1**（文件本体随自定义命令面删除）。
5. `tests/client/components/menu/apps-api` 的消费方测试（`open-in-app-menu.spec.tsx` / `workspace-menu.spec.tsx` / `service-face.spec.tsx` / `settings-card.spec.tsx`）：mock 与 import 待随各自涉及的票改 #1–#3；`tests/behaviors/index.spec.ts`、`tests/smoke.spec.ts`、`tests/client/client-index.spec.ts`、`tests/client/behaviors/session-path.spec.ts` 随 `commands/*` 删除由 **任务 10.1** 收口。
6. 本票未动消费方接线，属规格允许的中间态；`apps-api.ts` 的图标 URL（`OPEN_IN_APP_ICON_PREFIX`）随文件删除，图标改走任务 4.2 的本地表由 **任务 8** 接线，无遗漏调用点。
