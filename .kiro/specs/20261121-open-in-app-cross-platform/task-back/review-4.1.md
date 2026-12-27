---
VERDICT: APPROVED
TASK: 4.1
ROUND: 1
---

## 核查摘要

独立核实（未采信自述）：`git diff` 面只有 `src/behaviors/core/editors.ts` + `tests/behaviors/editors-core.spec.ts`，名册 / 定位器 / 路由 / 图标零改动 → 边界 WITHIN（`_Boundary: EditorRuntime_`）。

机械结果（本机实测，log 在 /tmp）：

| 项 | 结果 |
|---|---|
| 单文件 `editors-core.spec.ts` | RC=0，`Tests 20 passed (20)` |
| 包级 `test` | RC=1，`39 failed / 577 passed`（基线同样命令：`67 failed`） |
| `typecheck` | RC=2，13 条（基线 26 条；新增恰 3 条，见 FINDINGS F3） |
| `fmt:check` | RC=0 |
| 占位标记 / 密钥 | 零命中 |
| RED 证据 | 复制成立：新 spec × 旧实现 → RC=1，`15 failed / 5 passed`（与落盘一致） |

票面四条逐条实测：

1. macOS 命中应用包：`launch` 请求实测为 `{command:'open', args:['-a', <bundle>, <展开后 cwd>]}`（L2，RC=0）。启动形态取自 `located.editor.launch`，本层不再推导「包内可执行」——旧 `macExecutable` / `spawnCommandOf` / `spec.candidates` 在包内 `src`+`tests` 全量 grep 零残留（仅 `editor-catalog.ts` 的 `file` 定位器自带 `candidates` 字段，属名册既有形状，非旧启动路径）。
2. 非 macOS：`{command: <解析出的可执行路径>, args:[cwd]}` 直接拉起（L3），无 `open` 包装。
3. `{path}` 展开：L4 覆盖 `$&` / `$$` 两个会被 `replaceAll` 字符串模式吃掉的字符；本人另用临时探针（已删）实测 cwd 含空格 → `--working-directory=/ws/a b` 逐字保留（RC=0）。多占位符：`expandTemplate` 对每个 arg 做 `replaceAll`，名册内无「单 arg 双占位」样本，语义上等价成立。
4. SSH 先于任何解析：L5 断言 `probes/existsChecks/developerChecks/launched` 全空。**变异验证**：把 `isSsh()` 判定移到 `newPass().resolve()` 之后 → L5 立刻变红（`expected [ …(2) ] to deeply equal []`），其余 19 条仍绿；还原后 md5 校验一致。即该断言真能守住顺序，不是摆设。

签名逐字对照 design.md:537-544：`detect(): Promise<readonly ResolvedEditor[]>`、`launch(editorId: string, cwd: string): Promise<OpenEditorResult>`、`iconSourceOf(editorId: string): Promise<IconSource | null>` —— 三行与设计文本逐字相同（editors.ts:69/71/73）。

3.1 契约：`detect()` 内 `const pass = newPass()` 后 `Promise.all(EDITOR_ORDER.map(id => pass.resolve(id)))`，实例在入口建一次；win32 下 R6 用计数注入断言 `runCalls === 3`（每轮 3 次注册表查，与 35 行数无关），第二次 detect 再 3 次 → 一轮一实例、不复用上一轮。本人复核代码路径与计数断言一致。

错误面：`EditorLaunchError` 实调码仅 `entry-not-found` / `command-not-found` / `launch-failed` / `spawn-failed`（均属 9 码内），`protocol.ts` 未改一字节；detail 形状逐条对旧实现一致（`{name}` / `{tried}` / `{reason:'ssh-session'}` / `{exitCode,stderr}` / `{reason}`），观察窗早死与 ENOENT→`command-not-found{tried:[command]}` 逻辑与旧实现同文。`detect()` 不抛（每定位器内部 catch，R5 用必抛解析验空表）；`launch()` 只抛 `EditorLaunchError`（`launchDetached` 恒 resolve，非拒绝）。

## FINDINGS

F1（+1 新红点的性质：判为「既有假绿被揭穿」，**非本票回归**，不驳回）
- 红点：`tests/routes/index.spec.ts > 真实 ctx 下解析为 null（未装）→ 200 空表`。
- 该测试文件本票未改（`git status` 只有两文件）。失败断言是 `:204 expect(asked).toHaveLength(ALL_CANDIDATES.length)`，其 `ALL_CANDIDATES` 由已退役的 `EditorSpec.candidates` 派生 → 恒为 `[]`（同一文件 `:118/:121` 的 TS2339 在基线就已存在）。
- 基线通过是巧合：旧实现读退役字段即抛，被 fail-open 吞掉，`ctxResolve` 零调用（0 === 0）；新实现真走 28 条 linux `cli` 定位器 → `28 ≠ 0`。
- 生产行为未退化：该用例前两条断言（200 + `{editors: []}`）本次**通过**，失败点仅在陈旧的「调用次数」派生物。
- 归属成立：路由测试面属 5.2（tasks.md:102-106「三份路由测试全绿」），4.1 的边界是 EditorRuntime，就地改它才是越界。

F2（3 条新 typecheck 归属核实：成立，无「本可就地解决却推给下游」）
- `src/routes/editors.ts:51`（`ResolvedEditor[]` → `BuiltinEditorStatus[]`）：线字段投影，tasks.md:94 明确 5.1「探测路由把内部结果映射为线字段」；路由文件不在 4.1 边界。
- `tests/behaviors/icons.spec.ts:95` 与 `:224`（假 detect 回 `{id,name,resolved}` 不满足 `ResolvedEditor`）：图标面的测试替身，4.2 自有面。三条均在边界外，4.1 就地改即越界。净差 26 → 13 与实测一致。

F3（Suggestion）回执计数写成「`editors-core.spec.ts` 28 条全绿」，实测该文件共 **20** 条（落盘 `impl-4.1.md:23-24` 也写 20）。建议上游汇报口径与落盘对齐；不影响结论。

F4（FYI）中间态线上形状：`routes/editors.ts` 目前把 `detect()` 结果原样塞进载荷，`launch` / `icon` 会随线上行外泄——直到 5.1 做投影。这是 `typecheck` 那条 TS2322 正是标记的**已知中间态**，与 tasks.md 1.5 的中间态约定一致，本票不以此驳回。

F5（FYI）L5 未注入「解析必抛」的 `resolveExecutable`；但计数门（零 probe / 零 exists / 零 xcode 查询）+ 上述变异验证已足以区分顺序错误（顺序错误会落到 `command-not-found` 而非 `launch-failed`），无需改。

F6（FYI）`routes/index.spec.ts` 走真实 `existsSync` / 真实 `readFile`，跨平台宿主上有宿主依赖风险；5.2 重写该文件时应顺手改成全注入夹具。

## SUMMARY

边界、契约、四条验收、9 码错误面、3.1 单实例契约均经独立实测与变异验证成立；唯一新增红点是陈旧夹具揭穿的既存假绿，归 5.2，非本票回归 → APPROVED。
