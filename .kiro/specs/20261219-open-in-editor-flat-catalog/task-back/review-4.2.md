---
VERDICT: APPROVED
TASK: 4.2
EVIDENCE: task-back/review-4.2.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.2
- MECHANICAL_RESULTS:
  - Tests: 目标套件 PASS（`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/editors-api.spec.ts --maxWorkers=1` RC=0，`Tests 31 passed (31)`）；全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1（`Test Files 2 failed | 34 passed (36)`、`Tests 59 failed | 618 passed (677)`），失败全部落在未改动的消费方 `open-in-app-menu.spec.tsx`（44）与 `service-face.spec.tsx`（15），见发现 6
  - TBD/TODO grep: CLEAN（两改动文件 0 命中）
  - Secrets grep: CLEAN（两改动文件 0 命中）
  - Static checks: PASS（`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` RC=0；`node scripts/check-repo.mjs` RC=0）
  - Boundary: WITHIN（仅 `src/client/menu/editors-api.ts` 与 `tests/client/menu/editors-api.spec.ts`，另未跟踪 `task-back/impl-4.2.md`；`tasks.md` 无 diff）
  - Boundary audit: CLEAN（无跨边界协作、无新增隐藏依赖；未改消费方菜单/服务面/配置/路由/文档）
  - RED phase: VERIFIED（`task-back/impl-4.2.log` `### RED` 段：同目标套件 RC=1、`6 failed | 25 passed (31)`，失败点为新 `openEditor` 返回值与载荷校验用例；`### GREEN` 同套件 31/31 通过）

## 机械检查

- `git diff --name-only` 仅两文件，`git diff --cached` 为空，`git status --short` 仅追加未跟踪 `task-back/impl-4.2.md`；`tasks.md` 与 5.x/6.x 文件未被修改，未提交。
- 独立重跑目标测试、全包测试、typecheck、oxfmt `--check` 与 `scripts/check-repo.mjs`，结果如上；目标 31 例与实现日志一致，全包 59 失败/618 通过与实现者报告一致。
- 改动后的 `editors-api.ts` 无新增 type-only import 误用、命名空间缺失、未解析全局变量或新运行时依赖。

## 判断检查

1. [FYI] 列表载荷校验一致：`isEditorStatus` 校验 `id` 属于名册（`editorSpecOf`）、`name`/`resolved` 为字符串、`default` 为布尔、`icon` 为字符串或 `null`；不合法条目（未知 id、类型不符、缺字段、非对象）逐条丢弃；`toEditors` 非数组载荷按空表；过滤后全空返回 `[]` 且按空表不写缓存。符合 design「editors-api」与需求 2.1–2.3。
2. [FYI] 缓存语义保持：`listInstalledEditors` 仅在过滤后非空时写 `editorsCache`，空表/非 2xx/网络错/非法 JSON 不写缓存可重试；并发共享 `editorsInFlight` 单飞；调用方 `signal` 只影响本次等待、不取消共享请求、不污染缓存；`resetEditorsApiCache` 同时清缓存与 in-flight。测试覆盖过滤后非空缓存、过滤后全空不缓存、失败重试、并发单飞、signal abort 与重置。
3. [FYI] `openEditor` 默认标记同步一致：签名改为 `Promise<readonly BuiltinEditorStatus[] | null>`；POST 成功后若已有缓存，则以新数组重写全部条目 `default: entry.id === editorId` 并返回更新列表；无缓存返回 `null` 且不建缓存；非 2xx 走既有错误信封错误、fetch 拒绝/AbortError 直接抛出，均发生在缓存修改之前，不改变缓存；既有请求方法/头/body/`signal` 透传/错误文案保持不变。测试覆盖无缓存返回 `null`、首次成功重写并返回、连续打开改写默认项、非 2xx 与 AbortError 不改缓存、重置后重新探测。
4. [FYI] 测试质量：`editors-api.spec.ts` 共 31 例，未削弱既有断言；原「失败不写缓存」用例被同区的扩展用例（含非法 JSON）承接，其余旧用例保留并仅更新夹具为含 `default`/`icon` 的完整条目；全部新增用例在实现前均处于 RED 或在 RED 中覆盖对应断言，实现被破坏（去掉校验字段、不重写默认标记或失败时改缓存）会令相应用例失败。
5. [Suggestion] 非阻塞：`editors-api.ts` 仍导出 `iconUrl` 且模块头注释仍写「本包三条路由」，`editors-api.spec.ts` 仍保留 `iconUrl` 3 例（L86–104）。design「editors-api」列出删除 `iconUrl` 与 `OPEN_IN_EDITOR_API.icons` 引用，但本任务原文只要求校验与默认缓存同步，且共享常量 `OPEN_IN_EDITOR_API.icons` 属任务 6.1（「删除独立图标 HTTP 路由、其注册项与共享路由常量」「全仓清理……旧图标地址拼装的引用」）的边界，故不判越界；请在 6.1 一并删除 `iconUrl`、对应测试与过时头注释，避免收尾残留旧口径。
6. [FYI] 全包失败核实为 5.1/5.2/5.3 承接的消费方旧测试数据/断言，非数据层回归：两失败文件未在本任务改动；`open-in-app-menu.spec.tsx` 与 `service-face.spec.tsx` 的 `stubFetch` 仍返回仅 `{id,name,resolved}` 的旧条目，被新校验过滤成空表，导致 `open-in-app-menu` 出现仅 `['复制目录']` 或找不到编辑器行文案，`service-face` 在 `installed=[]` 且 `showCopyPath=false` 时按既有逻辑（`open-in-app-menu.tsx:217`）返回 `null` 渲染空 DOM；其中 3 项为 4.1 起既有的旧 `iconUrl` 断言。其余 34 个测试文件（含本任务 31 例及此前各任务单测/路由/存储/组件测试）全过，未发现数据层行为回归。

- REMEDIATION: 无（APPROVED）
- SUMMARY: 任务 4.2 在 `editors-api` 边界内完成新载荷校验、非空缓存/共享请求/失败不缓存语义保持，以及打开成功后重写并返回默认标记更新列表、失败/中止不改缓存与重置辅助，目标 31 例全绿；全包 59 项失败已核实仅为 5.1/5.2/5.3 承接的消费方旧夹具与旧 `iconUrl` 断言，无数据层回归。
- EVIDENCE: task-back/review-4.2.md
