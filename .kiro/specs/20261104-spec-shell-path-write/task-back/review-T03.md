---
VERDICT: APPROVED
TASK: T03
---

## 结论摘要

任务 2.1 的实现与 design.md:434-438 的 Service Interface 最终形态逐字一致，diff 严格限于 `settings-card-shell.tsx`（43+/5-）。`commitPath` 把路径引用原样包成 1 条 `set` op、`commitOps` 把整批 op 直交 `runOps`、`statusOf` 经 `normalizeTarget` 归一后与单段字段名同键，三者共用同一结算核。`SettingsPathTarget` 已在源文件 export 且未触碰 `src/client/index.ts`。不动清单五项逐条未变，零用例改动、CSS 面零改动、8 个消费包零改动、无暂存。独立复跑 typecheck RC=0、test RC=0（132 passed），与实现者证据一致。两条 Suggestion 属新增 JSDoc 措辞比 design 承诺更宽，不影响运行正确性。

## 逐条核实

**1. `commitPath` 路径原样 — 通过。** `:326` 为 `runOps([{ op: 'set', path, value: next }])`，`path` 以同一引用透传，无 `join`、无截断、无重排、无 `[path[0]]`、无 `path.join('.')`，连 `[...path]` 复制都没有。`runOps` 内 `filter((op) => op.path.length > 0)`（`:270`）只滤空路径、不改段内容；`pickWriter` 的「单段走 `scope.set`」路由以 `only.path.length === 1` 守卫（`:194`），故 N≥2 的路径必然不被降级为单段名，与需求 1.1 一致；N=1 走 `scope.set` 正是需求 1.3 要求的与 `commit` 逐字等价。

**2. `commitOps` 一批一次 — 通过。** `:334` 为 `runOps(ops)`，直接透传引用，无 `map`、无拆批、无 per-op 独立调用；`pickWriter` 只被调用一次（`:296`），路由 2 为单次 `mutate(ops)`（`:200`）。路由 3（rc.2 私有 `write`，`:201-210`）逐条 `await write(op)` 是 design.md:393 已声明的既有回落形态，非本任务引入，故不构成「拆批」。

**3. `statusOf` 归一 — 通过。** `:340` 为 `marks[pathKey(normalizeTarget(target))] ?? 'idle'`，与 design.md:438 逐字一致。`normalizeTarget`（`:144-145`）对 `string` 返回 `[target]`、对数组原样返回；`pathKey`（`:139-141`）为 `path.join(PATH_SEP)`，单元素 join 不插入分隔符，故 `pathKey(['completed']) === 'completed'`，两者同键成立。

**4. `SettingsPathTarget` 类型 — 通过。** `:39` 为 `export type SettingsPathTarget = string | readonly string[]`，已在源文件 export（2.2 可再导出）。`git diff -- packages/dsh-plugin-shared/src/client/index.ts` 为 0 行，未越出任务卡「不得改 index.ts」的约束。

**5. 不动清单 — 五项逐条未变。** `children` 其余成员（`value`/`commit`/`statusOf`/`disabled`）语义未动，仅新增 `commitPath`/`commitOps`；`value` 仍为 `snapshot.value ?? initialDraft`（`:225`，来源仍 `useSyncExternalStore` `:224`）；`disabled` 仍为 `inFlight || snapshot.writable === false`（`:345-346`）；卸载清定时器与 `mark` 的覆盖同名定时器语义未变（`:239-264` 不在 diff）；`SettingsScopeFace`（`:59-64`）的 `getSnapshot`/`subscribe` 必选、`mutate?`/`set?`/`unset?` 可选，diff 未触及。

**6. 零用例改动 — 通过。** `git diff -- packages/dsh-plugin-shared/tests` 为 0 行。

**7. CSS 面 — 通过。** `*.css` 与 `components/classes.ts` 的 diff 均为 0 行。

**8. 越界 — 无。** `git diff --name-only` 仅 `settings-card-shell.tsx`；8 个消费包 diff 为 0；`git diff --cached` 为空（未 `git add`）；HEAD 仍为 `33fe94c`（未 commit）。

**9. 验证证据 — 复现一致。** `logs/impl-T03-typecheck.log` 与 `logs/impl-T03-test.log` 记录 14 文件 / 132 用例全通过。独立复跑：`pnpm typecheck` RC=0、`pnpm test` RC=0（132 passed）。与证据一致。

**语义点：`statusOf` 的依赖数组正确。** `:341` 依赖为 `[marks]`，未漏。`marks` 每次 `mark` 都经 `{ ...previous, [field]: status }` 新建对象（`:256`），故 `marks` 变即重建 `statusOf` 闭包，行内状态不会读到旧值。`normalizeTarget`/`pathKey` 是模块级纯函数，不入依赖数组是对的。

**风险抽查：新增必选成员的兼容性。** `SettingsCardShellRenderCtx` 新增的 `commitPath`/`commitOps` 无 `?`，但消费方是向 `children` 传函数（`:118`），参数类型变宽不破坏既有实现；`tsconfig.json` 的 `include` 含 `tests/**/*.tsx`，typecheck RC=0 已证明无字面量构造被破坏。

## 发现

**S1（Suggestion）** JSDoc 过度承诺「一批只发一次宿主写请求」→ `settings-card-shell.tsx:86-88`（`commitOps` 注释）→ 在 rc.2 `write` 回落路由（`:201-210`）下实际逐条发 N 次请求，迁移 spec 作者可能据此误判时序/请求数 → 改为「整批交 `runOps`，一次 `mutate`；rc.2 私有 `write` 回落路由逐条发并由最后一次结算代表整批」。

**S2（Suggestion）** JSDoc 与同值过滤语义相抵 → `settings-card-shell.tsx:80-83`（`commitPath` 注释「标量/对象/数组同样原样发写」）→ `runOps` 的 `isDifferentLeaf` 对同值 op 不发写（`:276`，需求 2.1），注释未提此跳过 → 补一句「同值按需求 2.1 跳过发写」。

**S3（FYI）** 两份 log 均无 `RC=` 行，typecheck log 仅 `$ tsc --noEmit`（15 字节），单凭文件无法判定成败 → 已由本次评审独立复跑补足（RC=0/RC=0）；`.log` 被 `.git/info/exclude:11` 排除、不入库，故不阻塞 → 后续任务落盘带 `RC=`。

**S4（FYI）** `git status --porcelain -uall` 共 10 条，多于任务卡「只多出一个文件」的字面 → 其中 9 条为目录外产物：迁移 spec（mtime 20:17）、`sanity-review.md`（20:49）均早于本任务改动（23:03），`task-back/impl-T03.md` 为本任务回执 → 非本任务代码漂移；提交时只追加 `impl-T03.md`，勿混入 `20261104-spec-settings-card-migration/`。

**S5（FYI）** `commitPath`/`commitOps` 无直接断言用例，路径原样性由既有 `runOps` 用例与 typecheck 类型面间接承担 → 任务卡硬性要求「零用例改动」，故非实现者遗漏 → 建议在 2.2 或特性级验证补一条 `commitPath(['a','b'])` 断言路径未被变形的用例。
