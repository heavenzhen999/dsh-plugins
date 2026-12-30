---
STATUS: DONE
TASK: 1.5
RC: test=1 typecheck=0
EVIDENCE: task-back/impl-1.5.log, task-back/impl-1.5-red.log
---

# 任务 1.5 评审回执

评审对象：`_Boundary: EditorsApi_`、`_Requirements: 3.7, 3.8, 6.1_`、`_Depends: 无_`。改动集为两文件工作区修改：`packages/dsh-open-in-editor/src/client/components/menu/editors-api.ts`（+23/−4）、`packages/dsh-open-in-editor/tests/client/components/menu/editors-api.spec.ts`（+150/−1），`git diff` 无暂存、无提交、无其它未跟踪源码（`.kiro/specs/**` 为未跟踪的规格产物）。

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.5
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/editors-api.spec.ts --maxWorkers=1` RC=0，`Test Files 1 passed (1)` / `Tests 39 passed (39)`；同日独立复跑 `pnpm -C packages/dsh-open-in-editor typecheck` RC=0，无输出。全包套件按落盘证据 `task-back/impl-1.5.log` 为 RC=1：37 文件 / 36 通过、689 用例 / 686 通过，3 条红点全在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（「字段数 = 配置项数 = 2」「字段名与包内配置键逐字一致」「默认值表两键全 true」）。该 spec 只 import `FIELDS` / `CONFIG_DEFAULTS` / i18n（第 1–12 行），`src/client/components/settings/fields.ts` 与本票两文件零引用关系，判定为 1.2 扩键遗留、由 3.2 / 3.3 的 `fields.ts` 接线承接，与本票无因果关系。）
  - TBD/TODO grep: CLEAN（两文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 api key / secret / token / password / bearer 字面量；新增用例仅含 `data:image/png;base64,` 占位串，属既有 `DATA_URI` 常量）
  - Static checks: PASS（独立复跑 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两文件 RC=0；`pnpm check:repo` 依据 impl 证据 RC=0「扫描 6 项」；typecheck 独立复跑 RC=0。无 type-only import 当值使用、无新增运行时敏感依赖）
  - Boundary: WITHIN（2 文件：`src/client/components/menu/editors-api.ts` + 其 spec；`src/client/index.ts`、`src/shared/**`、`src/host/**`、两个菜单贡献、`src/shared/protocol.ts`、`docs/**`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（刷新入口只落在 `EditorsApi` 一个模块；未把设置卡的加载/空/错误态、表格草稿、挂载门搬进数据面，未让菜单贡献感知刷新入口；未引入 feature flag、未改 `/editors` 响应形状、未动 `openEditor`；唯一跨函数影响是 `listInstalledEditors` 内的一道缓存写守卫，属本模块内两个写缓存路径的自洽约束，非跨边界耦合）
  - RED phase: VERIFIED（`task-back/impl-1.5-red.log`；时序 spec mtime `19:48:23` → 红态 `Start at 19:48:28` → 实现 mtime `19:49:54` → 绿态 `Start at 19:50:10`，先测试后实现。红态 `Tests 11 failed | 28 passed (39)`，11 条签名全为 `TypeError: refreshInstalledEditors is not a function`，既有 28 条同批仍绿；绿态 `Tests 39 passed (39)`）
- FINDINGS:
  1. 契约逐字对齐：design「EditorsApi → Contracts」（第 623–628 行）的签名 `refreshInstalledEditors(signal?: AbortSignal): Promise<readonly BuiltinEditorStatus[] | null>` 与实现第 94–96 行一致；design 第 612–614 行三条责任逐一落地——`listInstalledEditors` 缓存读取语义保留（第 63–88 行结构未变）、刷新绕过缓存直连 `probeEditors`（第 98 行）、响应校验继续复用 `isEditorStatus` 过滤（经 `toEditors` 第 34–38 行）。落点与 File Structure Plan 第 169 行一致，未新增文件、未改导出面。
  2. 需求 3.7 / 3.8 / 6.1 各有可观察行为与用例承载：3.7「重新打开设置卡反映最新已装列表」→ 首条用例「缓存已命中仍发新请求」断言两次 `/editors` 请求并把新列表回写缓存（旧缓存 `[qoder]` → 新缓存 `[qoder, cursor]`）；3.8「探测失败不崩溃」→ `null` 且不抛，覆盖非 2xx / 网络错 / 非法 JSON 三类，另有无缓存失败不写缓存一条；6.1「既有能力保持」→ 既有 28 条用例全绿，`openEditor` 与 `isEditorStatus` 未改，请求形状仅在 `signal` 非 `undefined` 时扩展。
  3. 空表与失败的可区分性（`[]` vs `null`）是 3.3「加载/空/错误态」的唯一判据来源，已在缓存两侧钉住：有旧缓存时空表返回 `[]`、旧缓存仍可读；无缓存时失败返回 `null`、其后读取重新探测；过滤后全空按成功空表处理（与 `/editors` 应答形状不一致时的行为一致）。
  4. `listInstalledEditors` 内新增的 `editorsCache === null` 守卫是刷新语义成立的必要条件，不是顺手改：不加守卫时「成功且非空时更新缓存」会被更早发出的在途旧响应晚到覆盖，刷新等于无效。该守卫在无刷新调用时不可达（本模块仅有 `listInstalledEditors` 与 `refreshInstalledEditors` 两处写 `editorsCache`，`openEditor` 第 135–137 行只在已有缓存上重写 `default`，`resetEditorsApiCache` 仅供测试重置），故对 6.1 的既有语义为零影响，且已被「刷新得到的缓存不被更早的在途读取覆盖」用例固化。
  5. 测试非空架子，可被变异击破：把刷新改成 `listInstalledEditors` 会红在「缓存已命中仍发新请求」（少一次请求）；去掉 post-await 的 `signal?.aborted` 再判会红在「结果已到达但调用已中止」；去掉缓存守卫会红在「旧响应晚到」；空表也写缓存会红在「过滤后全空按成功空表处理」；失败返回 `[]` 而非 `null` 会红在三条失败用例；已 aborted 的 signal 不提前返回会红在「已 aborted 的 signal 不发请求」（`calls` 长度 0）。
  6. 请求面断言落在具体字段而非整体快照：路由 `OPEN_IN_EDITOR_API.editors`、`accept: application/json`、`signal` 三处均有用例；`signal === undefined` 时以 spread 形态不带该键（第 43–46 行），既有「init.headers 相等」用例（spec 第 165 行）保持绿，未把可空键写进请求体造成形状漂移。
  7. （Suggestion，非阻塞）中止与失败同为 `null`，下游需区分：design 第 705 行规定 `null` → 设置卡错误态，第 583 行又规定卡片「卸载中止」；若 3.3 直接按 `null` 置错误态，卸载中止会被渲染成「探测失败」。实现已在文档注释里写明「失败或调用侧中止 → 返回 null」，建议 3.3 接线时先判 `signal.aborted` 再进错误态，并补一条「卸载中止不置错误态」用例。
  8. （Suggestion，非阻塞）刷新路径没有单飞：设置卡重复挂载、保存失败重试或 StrictMode 双挂载会并发出多个 `/editors` 请求；菜单侧 `listInstalledEditors` 仍单飞，影响只落在刷新路径。属 3.3 的调用节奏问题，不必在本票加机制；若 3.3 确认会出现并发，再在调用侧合并。
  9. （Suggestion，非阻塞）反向竞态未覆盖且不建议本票收口：刷新成功但空表时不写缓存（既有规则），此时更早发出的在途探测若晚到且非空，仍会写入比刷新更旧的缓存。窗口极窄、且是「空表不写缓存」这条既有规则的结果；要彻底收口需给缓存加代数号，属超出本票的最小必要范围，记录备查即可。
  10. （Suggestion，非阻塞）第 68 行注释只写「非空结果才写缓存；空表不写，下次重新探测」，未解释新增的 `editorsCache === null` 条件。该条件是本票唯一触及既有读面的改动，建议补半句理由（避免刷新写入的新缓存被更早的在途响应覆盖），使后来者不必从用例反推。
  11. （Suggestion，非阻塞）未断言 `signal === undefined` 时 `init` 不含 `signal` 键（现只断 `headers`）；impl 摘要声称「保持既有请求形状」，若要钉住该不变式可加一条 `expect(calls[0]!.init).toEqual({ headers: { accept: 'application/json' } })`。行为上 `undefined` 与缺键等价，故非阻塞。
  12. （FYI）红态为导出缺失型（11 条全 `is not a function`），只能证测试非空转、不能单独证明断言选得对；断言有效性由发现 5 的变异推理补足，这是新 API 任务的固有形态。
  13. （FYI）`tasks.md` 的 1.5 行仍为 `- [ ]`，按「评审通过后由控制器置勾」的流程位；本票台账 `impl-1.5.md` 与本次 `review-1.5.md` 属该任务交付物，按本仓口径应与代码改动同一次提交（`.log` 不入库）。本次评审未改代码、未改 `tasks.md`、未提交。
- REMEDIATION: 无（Suggestion 项可在 3.3 接线时顺手收口或择期补）
- SUMMARY: 刷新入口是 design 契约的逐字实现，3.7 / 3.8 / 6.1 各有可观察行为与用例承载，`[]` / `null` 区分与缓存守卫都有用例钉住，红绿时序与边界、静态门禁干净；全包 3 条红点分属 1.2 扩键遗留并由 3.2 / 3.3 承接，与本票无因果关系。
