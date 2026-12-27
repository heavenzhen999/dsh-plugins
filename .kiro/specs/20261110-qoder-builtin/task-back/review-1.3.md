---
VERDICT: APPROVED
TASK: 1.3
RC: 0
---

## 评审摘要

机械检查（独立执行，不复用实现者日志）：
- Tests：PASS — `pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 24 passed (24)` / `Tests 366 passed (366)`，落盘 `/tmp/review-1.3-test.log`。
- Static checks：PASS — `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit` 无输出），`/tmp/review-1.3-tsc.log`。
- TBD/TODO/FIXME/HACK/XXX：CLEAN（两个新增文件全文通读，无占位标记）。
- Secrets：CLEAN。
- Boundary：WITHIN — 改动面仅 `packages/dsh-open-in-editor/src/behaviors/core/editors.ts` 与 `packages/dsh-open-in-editor/tests/behaviors/editors-core.spec.ts` 两个新增文件（`git status --porcelain` 无其它改动，`git diff` 为空），两者路径均在 design.md 行 106 的 Directory Structure 计划内。
- Boundary audit：CLEAN — 不 import `node:child_process`、不碰路由/client/组合根；对协议层只 import 类型（editors.ts:14-20），依赖方向 `shared → behaviors` 未被反转。
- RED phase：VERIFIED（impl-1.3.md 行 16：实现前 `pnpm test` RC=1、`Cannot find module '../../src/behaviors/core/editors.ts'`，其余 354 例仍通过；与我实测的 366 例差额 12 例一致）。

## 重点核查（逐条结论）

1. **是否真复用既有启动层与观察窗：是。** `editors.ts:21` 从 `./exec.ts` import `isMissingExecutable` / `launchDetached` / `LaunchOutcome` / `LaunchRequest`；`editors.ts:77` 的默认 launch 即 `launchDetached(request)`，模块内无 `spawn`、无 `node:child_process`。观察窗（`LAUNCH_WATCH_MS = 1200`，`exec.ts:13`）、detached/unref/stderr 摘要（`exec.ts:47-107`）全部由既有层承担，失败形态经 `LaunchOutcome` 原样映射，没有第二份 spawn 实现。
2. **探测判据：符合 design/research 唯一指定机制。** `editors.ts:66-73` `defaultResolveExecutable` 调 `ctx.subprocess.resolveExecutable(command)`，空串/非字符串归 null；fail-open 为双层 catch（`66-73` 与 `80-86`），`detect` 内 `resolved === null` 直接剔除（`88-96`），返回空表不抛错、无缓存字段、每次现探（符合 design.md 行 221「探测不缓存」）。需求 1.3 由 D2（返回 null → `[]`）与 D3（解析抛错 → `[]`）两个独立用例钉住。
3. **错误码：无新增。** 仅用 `protocol.ts:92-101` 的既有 9 码：`entry-not-found` + `detail.name`（`editors.ts:99`）、SSH `launch-failed` + `reason:'ssh-session'`（`101`）、解析失败 `command-not-found` + `detail.tried`（`103`、`114`）、观察窗早退 `launch-failed` + `exitCode`/`stderr`（`107-110`）、其余 spawn 失败 `spawn-failed`（`116`）。逐条对齐 design.md 行 255 与「错误处理」表行 313-320，亦符合 research.md 行 80-84「不新增错误码」。`EditorLaunchError`（`40-49`）与既有 `CommandError`（`command.ts:23-26`）同形，未自造第二套错误语义。
4. **SSH 语义：满足需求 3.4。** `editors.ts:101` 的 `isSsh()` 判定位于 `102` 的 `probe` 与 `104` 的 `launch` 之前——先拒绝、不探测、不 spawn；L3 用 `probes` 与 `launched` 长度均为 0 做机械断言。SSH 判定本体用 `launchedThroughSsh(launchEnvironmentOf(ctx))`（`78`），与 design.md 行 207 的 P0 依赖一致。
5. **测试判别力：足够，无空壳。** 12 例：T1（表不变量）、D1-D4（已装含 resolved 路径 / 未装空表 / 抛错 fail-open / 不缓存）、L1-L7。任务要求的四种结果各有独立用例——L1 成功（断言 `args: []`、`cwd` 透传、回载荷）、L2 未知 id（断言未探测未启动）、L3 SSH（同上）、L4 观察窗早退（断言 `exitCode: 3` 与 `stderr` 摘要）；另有 L5-L7 补足三类失败映射。每例均断言具体行为或具体副作用计数，不存在「不断言」的用例。全部经 `EditorInternals` 注入替身，不真实 spawn、不读 PATH、不依赖本机安装 Qoder——与 design.md 行 325-328 测试策略及 research.md 行 65「测试用注入替身」一致。
6. **边界：未越界。** 未改 `src/index.ts`、`src/routes/**`、`src/client/**`、`src/shared/protocol.ts`，未动官方 open-in-app 相关文件，未勾 `tasks.md`，与回执「未注册路由、未提交」相符。

## 非阻塞发现

- **S1（Suggestion）默认接线未被任何用例覆盖。** 测试 harness 用 `{} as Context` 且注入三件替身（spec 行 29-39），因此 `defaultResolveExecutable`（真实 `ctx.subprocess`）、`launchedThroughSsh(launchEnvironmentOf(ctx))`、`launchDetached` 三条生产默认绑定若被改坏，本 spec 不会变红。这是 spec 明文认可的注入策略（research 行 65）所致，不属本任务缺陷；建议 2.1/2.2 的路由集成测试或 `index.ts` 装配测试兜住。
- **S2（Suggestion）launch 侧「解析抛错」分支未被单独钉住。** L5 走的是「返回 null」，抛错→`command-not-found` 的等价分支只由 detect 路径（D3）覆盖。
- **S3（Suggestion）两处可读性/一致性。** `editors.ts:95` 的 filter 回调参数名 `probe` 遮蔽了同名函数（正确性无影响）；ENOENT 后未做 `command.ts:126` 那种「单条重探」，直接归 `command-not-found`，与 design 不冲突，但两条命令路径语义略有差异。

## 结论

任务 1.3 的四项可观察行为（探测已装/未装、启动成功/未知编辑器/SSH/观察窗早退）与需求 1.1、1.3、3.4 均有实现与可失败单测支撑；启动层与观察窗确为复用而非重写；未新增错误码、未越界。批准。
