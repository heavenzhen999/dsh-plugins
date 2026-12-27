---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: /tmp/impl-4.1-red.log /tmp/impl-4.1-green.log /tmp/impl-4.1-tsc.log /tmp/impl-4.1-green2.log /tmp/impl-4.1-tsc2.log /tmp/impl-4.1-lint.log /tmp/impl-4.1-tsc3.log /tmp/impl-4.1-green3.log
---

# impl-4.1 · 端到端发声与静默验证

## 变更摘要

**新增测试（仅 `tests/`，`src/**` 零改动）**

- `tests/client/e2e-playback.spec.ts`（8 例）：真实 cordis 树 + 真实 client `apply` + 真实 `startEngine` + 真实 `statusFrameOf`；唯一替身是播放出口 `sounds.ts` 的 `playKindSound` spy（其余 sounds 导出保留空实现，locale 接线与设置卡照常加载）。
  - E1：首帧只基线不发声 → `running` true→false 恰好一次 `play('completed', { volume: 42 })`（类别 + 配置音量齐备）→ 同态重复帧不再发声。
  - E2a / E2b：question / approval 挂起边各自恰好一次、类别正确（`{ volume: 80 }`）。
  - S1 子代理 origin / S2 列表行缺失（unknown）/ S3 行 `enabled:false`（completed 静默、question 仍响，需求 3.1）/ S4 `sessionStatus` 缺失（不启动引擎、不读列表）四例 `playKindSound` 零调用；S5 `webServer` 缺失：对照组证明 `apply` 经 `register` 恰好注册一次，缺失形态（`register` 非函数）不注册、不抛、无新增注册调用（需求 6.3）。
  - 每例由 `trackUncaught()`（process 级 `uncaughtException` / `unhandledRejection` 监听）在 afterEach 断言零未捕获异常。
- `tests/client/e2e-resolution.spec.ts`（5 例）：真实 `sounds.ts`（不 mock）+ 真实 engine / 帧构建 / 装配；仅 mock IndexedDB 边界的 `custom-audio.getCustomAudio`，AudioContext / fetch 用全局替身。
  - P1 上传命中 → decode 1 次、start 1 次、语音请求 0 次（上传优先，需求 3.4）。
  - P2 上传缺失 → 恰好一次 `/dsh-session-notification/voice?kind=completed&lang=en`，start 1 次（内置语音路径）。
  - P3 上传解码失败 → 零语音请求、零播放源（不回退、不降级，任一步失败静默）。
  - P4 语音取字节 404 → 零播放源、零抛出。
  - P5 `webServer` 缺失 → host 不注册路由且不抛 + 浏览器侧语音请求 reject → 零播放源、零未捕获异常（需求 6.3）。
- `tests/stubs/session-notification-assembly.ts`：装配替身（真实 cordis 树挂真实 client `apply`；`slots` / `locale` / `sessions` / `uiSession` / `configForms` 最小结构替身 + `flushAsync` + `trackUncaught`），供两个 e2e spec 复用；不 mock engine / status-frame / sounds，不引入新依赖（仅 cordis + vitest）。

**判据分工说明（webServer 缺失）**

`webServer` 缺失不是引擎侧静默路径（引擎仍会分派），静默发生在播放链层：故 S5 断言 host 层零注册，P5 用真实播放链断言零 `bufferSource.start`。其余四条静默路径（子代理 / 未知来源 / 行关闭 / 状态面缺失）在引擎分派层断言 `playKindSound` 零调用。

## 证据明细

**RED（先写测试；装配替身尚未创建）**

- `pnpm -C packages/dsh-session-notification test` → `RC=1`，`Test Files 2 failed | 13 passed (15)` / `Tests 190 passed (190)`
  - 失败关键行：`Error: Cannot find module '/tests/stubs/session-notification-assembly.ts' imported from .../tests/client/e2e-playback.spec.ts`（e2e-resolution.spec.ts 同源）
  - 既有 13 个测试文件 190 例在 RED 阶段全绿（未触碰既有测试）。
  - 行为级说明：RED 首跑失败于装配替身缺失（尚非断言级）。替身补齐后，若实现缺失 `running` 边分派，E1 的 `toHaveBeenCalledTimes(1)` / `toHaveBeenCalledWith('completed', { volume: 42 })` 必红；若解析优先级反转（先取内置语音），P1 的 `expect(fetchEnv.calls).toHaveLength(0)` 必红；若上传解码失败降级到语音，P3 的同一断言必红。

**GREEN（补装配替身）**

- `pnpm -C packages/dsh-session-notification test` → `RC=0`
  - `Test Files 15 passed (15)` / `Tests 203 passed (203)`
  - 新增：`tests/client/e2e-playback.spec.ts (8 tests)`、`tests/client/e2e-resolution.spec.ts (5 tests)`
- `pnpm -C packages/dsh-session-notification typecheck` → `RC=0`（`tsc --noEmit`）
- `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-session-notification` → `0 warnings and 0 errors`（`no-as-never` 门禁：三处 `as never` 与一处 `as unknown as` 已改为直接传真实 `Context` 子类型 / 真实类构造器，未加 disable/ignore）

**范围与约束**

- 未改实现代码（`git status --porcelain` 仅 3 个新增测试文件）、未改 `tasks.md`、未提交。
- 分支：`worktree/auto-e916763f`。
