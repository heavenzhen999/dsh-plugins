---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-4.1.log
---

# impl-4.1 · 组装与注入（`_Boundary: PluginComposition_`）

## 变更摘要

- `src/routes/index.ts`：面清单组合三条动作路由（run → editors → openEditor），导入集合恰等于 `src/routes/` 下动作文件集合（`R-2-CM-PKG-7`，门禁 `scripts/check-repo.mjs` 的 2 处未登记已收口）。
- `src/routes/run.ts:24`：`RouteDeps` 就地扩为 `{ dirExists, runtime, editorRuntime }`——单一定义，三条动作路由共用；面清单不另立依赖面，以保其 import 集合纯净。
- `src/index.ts`：apply 闭包内装配一次 `makeEditorRuntime(ctx)`（寿命 = fiber，design.md「EditorRuntime · Integration」），注入同一 `makeRoutes` 调用；两条新路由与既有 `/run` 共用同一 OR 门（`showMenuItems ∨ showWorkspaceMenu`）与同一 `disposeRoutes` 摘除路径。
- `tests/routes/index.spec.ts`（新增）：面清单组合 + 真实运行时组合用例（探测不缓存 / 未知 id 零探测零 spawn / 既有 `/run` 仍可达）。
- `tests/routes/run.spec.ts`：`makeDeps` 补 `editorRuntime` 替身；`toHaveLength(1)` 改为按面清单真实内容断三条 path；`invoke` 按 path 取 `/run`（不再假设下标 0）。
- `tests/behaviors/index.spec.ts`：`makeFakeContext` 增挂载表与 `reachable()`；注册次数改为 `FACE_ROUTE_COUNT`（取协议三条端点，不硬编 3）；新增「关闭开关 → 三条路由一起不可达；单开一个 → 全部恢复」可达性用例。

## 证据明细

### 需求 1.1 / 3.4 与设计约束对照

- **1.1**（存在可执行 `qoder` 时列为可用编辑器）：组合后 `GET /api/dsh-open-in-editor/editors` 可达，且经**生产默认解析接线**（不注入 `resolveExecutable`，只给 `ctx.subprocess.resolveExecutable`）探测出 `{ id: 'qoder', name: 'Qoder', resolved: '/usr/local/bin/qoder' }`——`tests/routes/index.spec.ts`「同一实例连续两次 GET」。
- **3.4**（SSH 拒绝本地启动）：装配点不传任何 internals，`launch` 走真实 `launchedThroughSsh(launchEnvironmentOf(ctx))`；组合用例仅把该判据注入为 `() => false` 以与宿主环境解耦，未绕过判据本体。
- **开关门控一致**（design.md「EditorRuntime · Integration」）：同一 `menuInjectionEnabled` OR 门、同一 `ctx.effect` 与同一 `disposeRoutes`，关闭时两条新路由与 `/run` 的可达性同时归零。

### 组合用例（评审判给本任务的证据，均落 `tests/routes/index.spec.ts`）

1. **探测不缓存**：同一面实例连续两次 `GET …/editors` → 真实 `detect` 被调 **2 次**、`ctx.subprocess.resolveExecutable` 被调 **2 次**，两次均 200 且 `cache-control: no-store`（同时兜住 1.3 的 S1：默认接线在真实 ctx 形态下可用）。
2. **未知 `editorId`**：经真实 `makeEditorRuntime` → 400 `entry-not-found`（`detail.name = 'vim'`），解析与 `launch` **零调用**。
3. **两条新路由正向可达**：`POST …/open-editor`（qoder）→ 200 `{ result }`，解析 1 次、`launch` 收到 `{ command, args: [], cwd }`；`POST …/run` → 200（组合未挤掉既有路由）。
4. **开关关闭可达性**（`tests/behaviors/index.spec.ts`）：以 `webServer.register` 挂载表断言三条 path 的 handler 挂载 → 摘除 → 恢复，不是断言数组长度。

### 验证命令（全量输出落 `task-back/impl-4.1.log`）

| 命令 | RC | 关键读数 |
| --- | --- | --- |
| `pnpm -C packages/dsh-open-in-editor test` | 0 | 27 文件 / 417 例全过 |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | `tsc --noEmit` 无诊断 |
| `node scripts/check-repo.mjs` | 0 | 扫描 18 段 / 10 包，通过 |

### RED → GREEN

实现前用同一命令取得失败输出（日志首段）：9 例红，摘要为 `expected [ '…/run' ] to deeply equal [ '…/run', …(2) ]`、`/api/dsh-open-in-editor/editors 应可达: expected false to be true`、`expected "vi.fn()" to be called 3 times, but got 1 times`。

### 越界声明（未做）

未改路由内部逻辑、client 侧、`packages/host/open-in-app`；未改 `tasks.md`；无 git 提交。版本号 lockstep 点位（design.md:131）不属本任务。
