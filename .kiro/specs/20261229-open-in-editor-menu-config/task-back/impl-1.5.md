---
STATUS: READY_FOR_REVIEW
TASK: 1.5
RC: typecheck=0 test=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.5.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.5-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts`（修改）：内部 `probeEditors` 增加可选 `signal` 并透传给 `fetch`（`undefined` 时不带该键，保持既有请求形状）。
- 同文件新增 `refreshInstalledEditors(signal?)` —— 绕过模块级缓存重新 GET `/editors`；成功且过滤后非空 → 更新缓存并返回该数组；成功但空表 → 返回 `[]` 并保留旧缓存（与失败可区分）；失败（非 2xx / 网络错 / 非法 JSON）或调用侧中止 → 返回 `null`，不抛错、不清空缓存；传入已 aborted 的 signal 时不发请求直接 `null`；响应校验继续复用 `isEditorStatus`，名册外 id 与类型不符条目一律丢弃。
- `listInstalledEditors` 的缓存写入加一道守卫：在途结果只有在缓存仍为空时才回写，避免强制刷新写入新缓存后被更早发出的旧响应晚到覆盖。其余语义（空表不写缓存、并发单飞、`signal` 只作用于本次等待、abort 得 `[]`）不变。
- `packages/dsh-open-in-editor/tests/client/components/menu/editors-api.spec.ts`（修改）：新增 11 条用例，覆盖缓存命中下仍发新请求并刷新缓存、请求面（路由 / accept 头 / signal 透传）、成功空表、三类失败返回 `null` 且旧缓存保留、无缓存时失败不写缓存、非法条目过滤后写缓存、过滤后全空、卸载中止（`AbortError` → `null` 且缓存不变）、结果已到达但已中止不写缓存、已 aborted 的 signal 不发请求、旧响应晚到不覆盖新缓存。
- 边界：仅改 `_Boundary: EditorsApi_` 的实现与测试两文件；未接线设置卡（3.3）与菜单贡献，未引入 feature flag，未改 `tasks.md`，未创建提交，未改共享包。

## 证据明细

- TDD RED：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.5-red.log`；先落测试（spec mtime `19:48:23`）、实现未写，`vitest run tests/client/components/menu/editors-api.spec.ts --maxWorkers=1` RC=1，`Test Files 1 failed (1)` / `Tests 11 failed | 28 passed (39)`（日志内 `Start at 19:48:28`，早于实现文件首版 mtime `19:49:54`）；失败签名统一为 `TypeError: refreshInstalledEditors is not a function`（11 条），既有 28 条仍绿，证明新增用例非空转且未回归既有读面。
- TDD GREEN：补上实现后同命令 RC=0，`Test Files 1 passed (1)` / `Tests 39 passed (39)`（`Start at 19:49:12`）；类型收窄修正后复跑仍 `39 passed (39)`（`Start at 19:50:17`）。
- `pnpm -C packages/dsh-open-in-editor typecheck`：首轮 RC=2，报 `TS2367`（前置 `signal?.aborted === true` 守卫已把可选链收窄为 `false | undefined`，其二处同形比较被判无重叠）；改为真值判定后 RC=0，无输出。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；37 个测试文件 36 通过、689 条用例 686 通过。3 条红点全在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（「字段数 = 配置项数 = 2」「字段名与包内配置键逐字一致」「默认值表两键全 true」），属 1.2 扩键遗留、由 3.2 / 3.3 的 `fields.ts` 接线承接，本票边界外且未越界修改。
- 静态自查：两个改动文件 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0；`pnpm check:repo` RC=0（扫描 6 项通过；首次误按 `scripts/check-repo.mjs` 路径调用得 MODULE_NOT_FOUND RC=1，已按 `package.json` 的 `scripts/check/r-repo/index.mjs` 重跑通过，两段输出与 RC 均已落盘）。两份日志内宿主绝对路径按仓规范改写为 `~/...`。
- 可观察完成：缓存命中场景下拉取仍由缓存直供（并发单飞语义不变）；强制刷新成功后缓存更新，随后读取命中新值且不再发请求；失败返回 `null` 时旧缓存仍可读、菜单不受影响；成功空表返回 `[]`，设置卡据此可区分「探测成功但无软件」与「探测失败」（3.3 接线）；中止路径不写缓存、不抛错。
