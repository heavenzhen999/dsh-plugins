---
VERDICT: APPROVED
TASK: 4.1
RC: 0
---

# review-4.1 · 组装与注入（`_Boundary: PluginComposition_`）

评审对象：tasks.md 4.1「把两条路由与运行时接进组合根，开关门控与既有路由一致」。
独立取证：自跑 `git status --porcelain` / `git diff`、自读源码与测试、自跑三条验证命令。实现者报告只作上下文。

## 一、机械检查

| 检查 | 结果 |
| --- | --- |
| 测试 | PASS — `pnpm -C packages/dsh-open-in-editor test` RC=0，27 文件 / 417 例全过 |
| typecheck | PASS — `pnpm -C packages/dsh-open-in-editor typecheck` RC=0，`tsc --noEmit` 无诊断 |
| 仓库门禁 | PASS — `node scripts/check-repo.mjs` RC=0，「扫描 18 段 / 10 包」通过 |
| 占位标记 | CLEAN — 六个改动文件 `TODO/TBD/FIXME/HACK/XXX` 零匹配 |
| 密钥 | CLEAN — 无 `sk-*` / `api_key=` / `password=` / `secret=` 模式 |
| 边界 | WITHIN — 改动面：`src/index.ts`、`src/routes/index.ts`、`src/routes/run.ts`、`tests/routes/index.spec.ts`（新增）、`tests/routes/run.spec.ts`、`tests/behaviors/index.spec.ts` |
| 边界审计 | CLEAN — `git status` 中 client 侧与 `packages/host/open-in-app` 零改动；`tasks.md` 改动属父控制器账 |
| RED 阶段 | VERIFIED — `task-back/impl-4.1.log` 首段 9 例红，含三条欠账对应用例（可达性用例、面清单 path 用例、`detect` 计数用例） |

## 二、重点核查逐条结论

1. **门禁真绿**：RC=0 自跑复核。`scripts/check-repo.mjs:555-568` 对 `R-2-CM-PKG-7` 做**双向**一致性检查（动作文件未进清单 / 清单指向不存在的动作文件），RC=0 即两向皆空。人工核对：`src/routes/` 下动作文件 = `run.ts`、`editors.ts`、`open-editor.ts`（`index.ts` 被门禁排除在动作文件计数外，见 `:513-514`），`src/routes/index.ts` 的导入恰为这三者，无漏登、无悬空指向。

2. **装配真实性**：`src/index.ts:100` 为 `makeEditorRuntime(ctx)`——单实参、零 internals，探测走 `defaultResolveExecutable(ctx)` → `ctx.subprocess.resolveExecutable`，启动走 `exec.ts` 的 `launchDetached`，SSH 判据走真实 `launchedThroughSsh(launchEnvironmentOf(ctx))`（对照 `behaviors/core/editors.ts:75-88`）。非替身、非空壳。运行时在 `apply` 闭包顶部建一次（寿命 = fiber，design.md「EditorRuntime · Integration」:221），不在 `sync` 内重建。门控：`src/index.ts:114` 的 `menuInjectionEnabled(config)`（`showMenuItems ∨ showWorkspaceMenu`，`:62-64`）是**唯一**门；`src/index.ts:117-122` 一个 `makeRoutes` 调用拿全三条 route，一个 `disposers` 循环全摘——三条 path 同一注册点、同一摘除路径，不存在第二条 gating 分支。

3. **`RouteDeps` 单一定义**：`grep -rn 'interface RouteDeps' src` 仅 `routes/run.ts:31` 一处；`routes/index.ts` 只有 `export type { RouteDeps } from './run.ts'` 再导出，无第二份。`run.ts` 的 diff 逐行核对：新增内容仅 `import type { EditorRuntime }`、注释、以及 `editorRuntime: EditorRuntime` 一个字段，无逻辑改动。`/run` 不消费该字段属「共享注入面」的既定形状（design.md:126 逐字要求 `{ dirExists, runtime, editorRuntime }`），非越界。

4. **既有断言语义**：`tests/routes/run.spec.ts` 的 `toHaveLength(1)` 改为 `expect(routes.map(r => r.path)).toEqual([OPEN_IN_EDITOR_API.run, .editors, .openEditor])`——按面清单真实内容（协议端点常量）断言三条 path，不是换成另一个魔数；`invoke` 同时改为按 path 取 `/run`，消除下标 0 假设。`tests/behaviors/index.spec.ts` 注册次数改为 `FACE_ROUTE_COUNT`（= `FACE_PATHS.length`，`FACE_PATHS` 由协议三端点常量组成），且另一用例补了「register 收到的 path 必属 `FACE_PATHS`」，次数断言与 path 断言互为约束。

5. **组合用例判别力**：三条欠账各有独立用例，且断言落在行为面——① `tests/routes/index.spec.ts:156` 同实例连续两次 GET → `detect` 2 次、`ctxResolve` 2 次、两次均 200 + `cache-control: no-store`（若闭包内加记忆即红）；② `:187` 未知 `editorId` 经真实 `makeEditorRuntime` → 400 `entry-not-found`，`ctxResolve` 与 `launch` 双零调用（若校验顺序倒置即红）；③ `tests/behaviors/index.spec.ts:200` 两开关同关 → 三条 path 挂载态转不可达、单开一个 → 全部恢复，判据是挂载表可达性而非数组长度。替身仅限三项必须避开的真实副作用（`launch` 不 spawn、`launchedThroughSsh` 与宿主 SSH 环境解耦、`ctx.subprocess.resolveExecutable` 不依赖本机是否装 Qoder），被考核的 `detect`、路由守卫、`makeRoutes` 组合、`apply` 门控全部真实执行——没有把被考核行为本身 mock 掉。

6. **边界**：路由内部逻辑（`editors.ts` / `open-editor.ts`）未在本次 diff 中改动（属前置任务未跟踪新文件）；client 侧、官方 `open-in-app` 零改动；`src/index.ts` 头部注释更新为三路由描述属装配点文档同步，非行为漂移。

## 三、发现

1. **Suggestion（非阻塞）** — `tests/behaviors/index.spec.ts` 的「三条一起不可达」以 `makeFakeContext` 的 `mounted` Set 逼近宿主 `webServer.register` 契约（register 返回 disposer，跑后不可达）。这是对该契约的最小行为模拟，与包内既有 `/run` 开关测试同一水位，可接受；若后续要「真实 HTTP 不可达」级证据，可在集成层补一次起真实 webServer 的冒烟。不影响本任务验收。

2. **FYI** — 组合用例把 `launchedThroughSsh` 注入为 `() => false` 以避免宿主 SSH 环境干扰，故需求 3.4 的 SSH 分支不在本文件重测（归 2.2 的 spec）；4.1 对 3.4 的承载证据是**装配点不传 internals**（`src/index.ts:100`），即生产路径必然走真实判据，这比测试替身更强，判定为已覆盖。

3. **FYI** — 需求 1.1 中「位置等于 VSCode 在官方名册中的位置」属 client 合并层，不在 `PluginComposition_` 边界；本任务只对「装配后 `/editors` 可达且返回 `{ id:'qoder', name:'Qoder', resolved }`」负责，已由组合用例证明。

## 四、一句话总结

组合根以真实 `makeEditorRuntime(ctx)` 单次装配、经唯一 OR 门与唯一 `disposeRoutes` 路径接入三条路由，三条评审判定的欠账均有行为级独立证据且门禁全绿，边界干净，予以通过。
