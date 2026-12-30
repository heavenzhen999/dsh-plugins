---
STATUS: DONE
TASK: 1.6
RC: host-spec=0 full-package=1 typecheck=0
EVIDENCE: task-back/impl-1.6.log, task-back/impl-1.6-red.log
---

# 任务 1.6 评审回执

评审对象：`_Boundary: HostCompositionRoot_`、`_Requirements: 3.7, 3.8, 4.4, 6.1_`、`_Depends: 无_`。改动集为两文件工作区修改：`packages/dsh-open-in-editor/src/host/index.ts`（+14/−38）、`packages/dsh-open-in-editor/tests/host/behaviors/index.spec.ts`（+47/−80）；`git diff` 无暂存、无提交，其余未跟踪项均为 `.kiro/specs/**` 规格产物与 `task-back/*.log`。

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.6
- MECHANICAL_RESULTS:
  - Tests: PASS（本票目标套件独立复跑 `npx vitest run tests/host/behaviors/index.spec.ts --maxWorkers=1` RC=0，`Test Files 1 passed (1)` / `Tests 10 passed (10)`；typecheck 独立复跑 RC=0，仅 `$ tsc --noEmit` 一行。全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` 独立复跑 RC=1：37 文件 / 36 通过、688 用例 / 685 通过，3 条红点全在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（「字段数 = 配置项数 = 2」「字段名与包内配置键逐字一致」「默认值表两键全 true」）。该 spec 只读 `CONFIG_DEFAULTS`（1.2 扩键后已四键）与 `fields.ts` 的 `FIELDS`（本票零改动，`git status` 对 `src/client/**`、`tests/client/**` 为空），输入面与本票 diff 无交集，判定为 1.2 扩键遗留、由 3.2 / 3.3 接线承接，与本票无因果关系）
  - TBD/TODO grep: CLEAN（两文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 api key / secret / token / password 字面量；改动只涉及路由注册与用例宿主桩）
  - Static checks: PASS（独立复跑 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两文件 RC=0，无诊断；`pnpm check:repo` 独立复跑 RC=0「check:repo通过（扫描 6 项）」；`_config` 未使用参数命名与仓内先例一致——`dsh-prompt-hub/src/host/index.ts:54`、`dsh-session-notification/src/host/index.ts:18`、`dsh-ui-plus/src/host/index.ts:16` 同形。运行时敏感项已核：`ctx.effect` 回调内做注册，实际执行时机见发现 4）
  - Boundary: WITHIN（2 文件：`src/host/index.ts` + `tests/host/behaviors/index.spec.ts`，均列于 design「Modified Files」第 163、176 行；`src/client/**`、`src/shared/**`、`src/host/routes/**`、`src/host/behaviors/**`、`docs/**`、`locale/**`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（只删门控与重判，未把设置卡/表格/草稿等下游行为塞进组合根；未新增依赖、未引入 feature flag、未加跨边界协作；`/editors` 与 `/open-editor` 的 handler、载荷与校验逻辑一行未动——`makeRoutes` 调用点只是从 `sync()` 内部平移到常驻 effect，参数集逐字不变）
  - RED phase: VERIFIED（`task-back/impl-1.6-red.log`；时序可由 mtime 与日志时间戳交叉验证：测试文件 mtime `20:02:08` → 红态 `Start at 20:02:13`（`Tests 3 failed | 7 passed (10)`）→ 实现文件 mtime `20:04:03` → 最终绿态 `Start at 20:04:13`（`Tests 10 passed (10)`）。红态 3 条签名与本票要改的行为一一对应：`expected [ 'loader/volatile-update' ] to deeply equal []`（仍在订阅 volatile）、三开关全关仍为 `register` 0 次、`Config` 全关取值仍 0 次；既有 7 条同批保持绿，说明红点不是编译或桩崩塌）
- FINDINGS:
  1. 契约逐字对齐：design「HostCompositionRoot」（第 668–670 行）三条责任全部落地——`menuInjectionEnabled` 的 OR 门与 `loader/volatile-update` 重判被整体删除（`src/host/index.ts` 现全文 56 行，不再有 `VolatileUpdateBus` 接口与 `sync`）；`makeRoutes` 挪进单个 `ctx.effect(..., 'open-in-editor: routes')`，注册一次、卸载时按 disposers 顺序释放；`editorRuntime` / `iconStore` / `lastOpenedStore` 三处装配与 `last-opened-store` 幂等关闭 effect 原样保留（第 27–42 行）；模块根 `export { Config }` 未动（第 23 行）。第 679 行「`apply(ctx, config)` 签名不变」成立：arity、`Config` 类型与调用约定未变，仅参数名改 `_config` 以规避 `no-unused-vars`（见机械检查）。
  2. 需求 3.7 / 3.8 / 4.4 / 6.1 各有可观察行为与用例承载：3.7 / 3.8 在本票只承担「探测通道不被开关关掉」这一半（设置卡的加载/空/错误态属 1.5 与 3.3），由「三个开关全关 → 两条路由仍全部注册且可达」用例钉住；4.4「全部关闭时设置卡仍可访问」的宿主侧同一条用例覆盖，客户端侧（设置卡仍注册、可重新开启）属 4.1；6.1「既有能力保持」由同文件未改动的 4 条存储/打开/列表用例复验——存储单次装配、`openCalls()` 不因开关变化而增加、`closeCalls()` 在卸载时恰为 1。
  3. 释放顺序正确且是本票真实风险点：effect 注册顺序为「store 关闭 effect → routes effect」，cordis 按收集逆序释放（`@deepseek-ai/cordis@4.0.4` `lib/index.js:1169-1245` 的 `disposables.splice(0).reverse()`），故卸载时先摘路由、再关存储，路由不会在 teardown 期间触到已关闭的句柄；测试夹具 `unload`（spec 第 271–275 行）同为逆序，与生产语义一致。这条顺序若被后人调换，会把「打开中请求 + 关闭句柄」的竞态引回来，而现有用例不会报警——记录备查。
  4. 注册时机经真实运行时核对，而非只信任桩：桩的 `effect` 会同步调用回调（spec 第 254–265 行），若生产 `ctx.effect` 是延迟执行，把注册搬进 effect 体就会把「apply 返回即注册」变成「fiber 启动后才注册」，进而让后续任何在 apply 后立刻打路由的调用方失败。实读 cordis 4.0.4：`effect()` 内 `task = this._execute(runner)` 同步执行 runner（`lib/index.js:1245` 起），`_execute` 直接 `runner.execute.call(this)`（第 1136 行），故注册仍在 `apply` 内同步完成，与改造前 `sync()` 的时序一致。
  5. 测试具备判别力（非空架子）：红态已证「不再订阅 volatile」与「三开关全关仍注册」两例能把旧实现打红；按变异推理，若把注册重新包回 `if (menuInjectionEnabled(config))`，「三开关全关」与「Config 全关」两例立刻红；若重新 `ctx.on('loader/volatile-update', ...)`，「不再订阅」例立刻红；若删掉 effect 返回的 cleanup，「插件卸载 → 两条路由被释放」例红（`disposersOf(register)` 会停在 0）。
  6. （Suggestion，非阻塞）「重复卸载幂等」这条断言的幂等性由夹具提供而非本实现：桩 `effect` 内部用 `disposed` 标志守卫（spec 第 254–265 行），第二次 `unload()` 根本不会二次调用 cleanup；生产侧幂等由 cordis 的 effect wrapper 保证。也就是说该条现在验证的是「桩没有二次释放」。若要真正守护本实现不重复释放，可把断言换成每两条路由的 dispose mock 各只被调用一次（如卸载两次后 `expect(disposers[0]!.mock.calls.length).toBe(1)`）。
  7. （Suggestion，非阻塞）「开关值变化不再重挂路由：注册次数与可达性都不变」单独看不具判别力——旧实现下也没有 `emit` 通道，改开关值同样不会触发重挂，该条在红态即为绿（见 red log）。它的价值只是回归护栏，判别责任由发现 5 里的两条承担；若担心「有人重新装上订阅但只在别处触发」，可再补一条「apply 后对同一 fake 触发任意事件/推进微任务，注册次数仍为 2」的护栏。
  8. （FYI）落盘日志只保留最终一轮：impl 摘要引用的 `Start at 20:03:18` 绿态已被 `20:04:13` 的最终绿态覆盖，现存 `impl-1.6.log` 内无该条。最终态绿证完整（targeted 10/10、全包 RC=1、typecheck RC=0、oxlint RC=0），RED 日志也完整保留，故不构成证据缺口；但按「时间戳逐条对账」读日志的人会对不上摘要里的那一行。
  9. （FYI）`packages/dsh-open-in-editor/lib/index.js` 仍含 `loader/volatile-update` 字样，属过期构建产物：`.gitignore:5` 的 `lib/` 规则已忽略（`git check-ignore` 确认），不会入库，下次 `build` 自动刷新，不是本票缺陷。
  10. （FYI）`docs/limits/open-in-editor.md`、`docs/projects/internal-contracts/open-in-editor.md` 仍在描述旧的「按菜单开关摘挂」口径。design「Modified Files」未把文档列进本票，文档同步由 4.2 承接，故此处未越界修改是正确处置；但 4.2 必须改掉，否则 5.1 的跨任务一致性核对会在这里挂。
  11. （FYI）删除 `ctx.on` 后宿主半区不再持有任何配置驱动订阅，需求 6.5「不残留监听、观察者或陈旧结果」在本票范围内是结构性的（无处可残留）；对应地，宿主半区也无法再对设置变化做出任何反应——这正是设计意图（设置只影响客户端菜单与设置卡），已由 design 第 670 行的「影响」说明背书。
  12. （FYI）`tasks.md` 的 1.6 行仍为 `- [ ]`，按「评审通过后由控制器置勾」的流程位；本次评审未改代码、未改 `tasks.md`、未提交。
- REMEDIATION: 无（两处 Suggestion 属测试断言强度，可在 4.3 回归任务顺手收口，不阻断本票）
- SUMMARY: 路由于宿主组合根常驻挂载、释放顺序与存储/图标装配语义保持一致，四个需求点各有可观察用例承载，`_config` 改名不破契约且合仓内先例，红绿时序与边界、静态门禁均干净；全包仅余 3 条 1.2 遗留的下游字段表红点，与本次 diff 无交集。
