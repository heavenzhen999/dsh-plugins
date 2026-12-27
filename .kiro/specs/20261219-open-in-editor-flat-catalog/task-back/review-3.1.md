---
VERDICT: APPROVED
TASK: 3.1
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS (`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=0，35 files / 624 tests)
  - Typecheck: PASS (`pnpm -C packages/dsh-open-in-editor typecheck` RC=0)
  - Repo gate: PASS (`node scripts/check-repo.mjs` RC=0)
  - Format: PASS (`pnpm exec oxfmt --check packages/dsh-open-in-editor` RC=0)
  - TBD/TODO grep: CLEAN (0 matches)
  - Secrets grep: CLEAN (0 matches)
  - Static checks: PASS
  - Boundary: WITHIN（`src/shared/protocol.ts`、`src/host/routes/editors.ts`、`route-deps.ts`、`index.ts`，以及 8 个测试文件的最小夹具同步与 `task-back/impl-3.1.md`；未改 `tasks.md`、未改 `src/index.ts`、`open-editor.ts`、客户端源码或旧图标路由）
  - Boundary audit: CLEAN
  - RED phase: VERIFIED（`task-back/impl-3.1.log` 的 `### RED` 段：目标两文件 `Test Files 1 failed | 1 passed (2)`、`Tests 13 failed | 39 passed (52)`、条目键集缺 `default`/`icon`、并行取图与 data URI 断言失败，RC=1）
- FINDINGS:
  1. [FYI] 共享契约与 design「Data Models / Logical Data Model」一致：`BuiltinEditorStatus` 新增 `readonly default: boolean` 与 `readonly icon: string | null`；`protocol.spec.ts` 同步五字段类型断言、JSON 往返示例与载荷示例，未削弱任何原有类型断言；`OPEN_IN_EDITOR_API.icons` 按任务边界保留至 6.1，注释 34→35 项与任务 1.1 已落地的名册一致。
  2. [FYI] 列表装配与 design「EditorsRoute / 列表读取流程 / Error Handling」一致：实时 `editorRuntime.detect()` 与 `lastOpenedStore.read()` 并行发起；探测抛错归为空表 `200` 且不再取图；最近打开标识仅用 `editor.id === lastOpenedId` 精确匹配，无记录、记录不在列表、读取抛错或依赖缺席时全部 `default=false`，无「回退首项」逻辑；`read()` 抛错被路由内 catch 归一为 `null`（同时 `LastOpenedStore` 自身契约也不 reject）。
  3. [FYI] 图标内联与 design 一致：私有纯函数 `toIconDataUri(icon: IconPayload | null): string | null` 按 `data:${contentType};base64,...` 拼装；`IconPayload.contentType` 类型本身限定为 `'image/png' | 'image/svg+xml'`，路由不经手其他媒体类型；对每个已探测条目并行调用 `iconStore.load(id)`，逐项 catch（含同步抛出）返回 `null`，单项失败不拖垮其余条目，任何情况下不返回 5xx、不写 `console.error`。
  4. [FYI] 响应状态语义保持：`guardRoute(..., GET_GUARD)` 的 403/405 围栏、`NO_STORE`（`cache-control: no-store`）、`200 { editors }` 与空表合法语义未变；既有围栏/响应头/三平台探测断言均保留，新增测试覆盖五字段形状、默认项精确匹配/无记录/记录不在列表/读取抛错、PNG 与 SVG data URI、图标不可得/抛错/同步抛错与并行发起（并行用例串行实现时 `releasedWithStarts` 必为 1 而失败，可有效守护并行行为）。
  5. [FYI] 测试夹具同步最小且未削弱既有断言：仅因 `BuiltinEditorStatus` 新增必填字段，在 `open-in-app-menu.spec.tsx`、`service-face.spec.tsx`、`visible-editors.spec.ts`、`workspace-menu-contribution.spec.ts`、`icons.spec.ts`、`index.spec.ts` 补 `default:false, icon:null`；`editors.spec.ts` 中原「内部形状不上线」用例改写为五字段键集并继续拦截 `launch`/内部 `icon` 来源泄漏，未删减既有 405/403/no-store/三平台用例。
  6. [Suggestion] 两处 `lastOpenedStore?: LastOpenedStore` 为过渡可选：3.1 不动组合根 `src/index.ts`，若设必填会使既有 `makeRoutes` 调用在 typecheck 失败；`makeRoutes` 用条件展开转发（规避 exactOptionalPropertyTypes）。该形态不破坏 3.2，3.2 接通组合根后可按 design 的 P0 口径将依赖收紧为必填；当前缺席降级行为与需求 2.8 一致。
- REMEDIATION: 无（APPROVED）
- SUMMARY: 任务 3.1 的共享契约扩展、列表默认项精确匹配与失败空表、图标并行取图转 data URI 及既有响应/围栏语义完整落在边界内，独立验证命令全绿。
- EVIDENCE: task-back/review-3.1.md
