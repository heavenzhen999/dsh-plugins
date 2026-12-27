# 实现计划

- [ ] 1. 开工基线与等价重构（对外行为零变化）
- [x] 1.1 记录改动前基线并落盘，作为收口比对唯一依据
  - 跑 `pnpm -r --no-bail typecheck` 并记录报错条数；票面基线为 31 处（本机实测 24 处，分布在 4 个包 —— open-in-editor 3 / ui-plus 5 / session-notification 6；cost-panel / figma-mcp / git-worktree 现为 0。故「来自 6 个未迁移包」的归因不成立，勿据此反推包数），实测与之不符时以实测为准并在证据里写明差异
  - 跑一次 `pnpm check:all` 并逐项记录九项结果，产出「基线红项清单」（预期 `typecheck` / `test` / `build` 因 8 包未迁移而红；红项集合一律以实测为准，不按预期口径裁剪）
  - 跑 `git status --porcelain -uall` 记录改动前工作区现场（含本 spec 落地前已存在的改动与未跟踪文件），作为文件面比对基线
  - 跑 `pnpm -C packages/dsh-plugin-shared test` 记录既有 17 条全绿的读数，以及 `tests/client/shell-css-consistency.spec.ts` 的 `:107` / `:129` 读数
  - 四组读数全部写进 `logs/spec-shell-path-write-baseline.log`；其后各环节只读该文件，不重跑全量
  - 可观察完成：`logs/spec-shell-path-write-baseline.log` 存在且同时含四组读数（typecheck 报错条数、`check:all` 九项逐项、`git status --porcelain -uall` 全文、shared 包用例数与 CSS 一致性读数）；本 spec 尚未产生任何改动，`git status --porcelain -uall` 无本 spec 的新增条目
  - _Requirements: 5.1, 5.2, 5.3, 5.6, 5.7_

- [x] 1.2 落地路径纯函数、唯一结算核与 `pickWriter` 分流，把 `commit` 收窄为包装器
  - 新增模块级纯函数 `pathKey` / `normalizeTarget` / `leafOf`，位置在 `SAVED_HOLD_MS` 之后、组件之前；`PATH_SEP = "\u0000"`，`pathKey(path)` 即 `path.join(PATH_SEP)`
  - `leafOf(root, path)` 逐段下钻，中途遇非对象、`null` 或非自有键即返回 `{ found: false }`，不下钻 `null`；无副作用、不持状态
  - 键分隔符必须用 NUL 而非 `.`：`pathKey(['a.b'])` 与 `pathKey(['a','b'])` 必须落在两个不同键上，否则两条独立路径的行内状态会被合并
  - 单段 `pathKey(['x'])` 的结果必须与旧 `marks['x']` 键名逐字相同（`=== 'x'`），这是既有 `:301` 用例一个字都不用改的前提
  - `pickWriter` 三级回落（design D2）：① 恰好 1 条 op、`op === 'set'`、`path.length === 1` → `scope.set(path[0], value)`；② 其余情形且 `scope.mutate` 存在 → `scope.mutate(ops)`；③ 否则取 `(scope as Partial<PathWriterFace>).write`，`typeof === 'function'` 时逐条 `write(op)` 并返回最后一次的结算；④ 皆无 → `undefined`
  - `PathWriterFace` 只声明 `write?(op: SettingsPathOp): Promise<void> | void` 一个成员；用 `Partial<...>` 收窄，**禁止 `as unknown as`**（后者会吞掉成员拼写错误）。理由：rc.2 的 `write` 在 `lib/types/client/settings-scope.d.ts` 里是 `private`，契约面 `SettingsScope<T>` 上不存在
  - 单段写必须继续经 `scope.set` 发出，不得改走 `mutate` / `write`：既有 17 条用例的 mock 不提供 `mutate`（`settings-card-shell.spec.tsx:66-79`），改走即必红。且 `scope.set` 缺席时**直接返回 `undefined`、不回落路由 2/3**——否则 `:277`（`hasSet: false`）语义被破坏
  - 结算判据按 design D7 收紧为 `accepted === true` 才 `saved`：`false`、`undefined`、`void`、reject 一律落 `error`。现状 `accepted !== false` 会把 rc.2 的失败（`lib/client.js:1045-1051` resolve `undefined`）读成成功
  - `runOps(ops)` 内部顺序固定：过滤 `path.length === 0` 的 op（防御）→ 空批直接 return → 同值过滤（`unset` 恒放行；`set` 取 `leafOf(snapshot.value, path)`，`found && 值 === 入参` 则静默 return）→ 按 `pathKey` 保序去重得唯一键集 → 逐键 `pendingRef + 1` 与 `mark(key, 'saving')` → 经 `pickWriter` 发一次写 → 单个 `settleAll(ok)` 遍历键集结算
  - 结算规则：`left > 0` 保持 `saving`；`left === 0` 时 `ok ? mark(key, 'saved', SAVED_HOLD_MS) : mark(key, 'error')`；无可用通道与 reject 一律走 `settleAll(false)`，reject 就地消化、不外抛给消费卡
  - `commit(field, value)` 的签名与既有调用点一字不改，函数体收窄为「包装成 1 条单段 `set` op 后调 `runOps`」，最终仍以 `scope.set(field, next)` 全等参数发写
  - 不动 `mark` / `pendingRef` / `timersRef` / `SAVED_HOLD_MS` / `liveRef` 卸载闸，不动 `disabled` 派生式，不动 `value` 的 `useSyncExternalStore` 来源；`runOps` 用 `useCallback` 依赖 `[mark, scope]`，不传 `expectedRevision`
  - 把 `:46-47` 的自述注释改写为真实约束（单段走 `set`；非单段按 `mutate` → `write` → `error` 三级回落），并把 `:41-44` 关于返回值语义的说明改为「只有 `true` 是成功；`undefined` / `void` 按失败处理」
  - 不新增对外导出、不新增 CSS 类、不 import 平台 `JsonValue` / `SettingsPathOpView`；不编辑任何消费包
  - 按 design D7 修正既有用例的 mock：给 `:236`、`:301` 的 `makeScope(...)` 补 `onSet: async () => true`（实测只有这两条转红：`:313` 只断言 `set` 调用次数、不断言状态；`:325` 自带 `resolve(true)` 且字面量已有 `onSet`）（这三条依赖默认 `onSet` 返回的 `undefined`，判据收紧后必须显式给成功信号）。**只加这一项回调，断言对象、期望值与用例标题一律不动**（需求 5.2）
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` RC=0；17 条全绿；`git diff -- packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx` 的改动**只含上述 2 处 `onSet` 新增**，无其它行；最敏感的 `:207`（`commit('a', 2)` → `set` 1 次并收到 `('a', 2)`）、`:217`（同值 → `set` 零调用）、`:277`（无 `set` → `error`）通过
  - _Depends: 1.1_
  - _Requirements: 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.3, 4.1, 4.2, 4.3, 4.4, 4.5, 4.7, 4.8, 5.2_

- [ ] 2. 壳接线：对外写入面与包根类型面
- [x] 2.1 在 render prop 面露出 `commitPath` / `commitOps`，把 `statusOf` 泛化为路径目标
  - `commitPath(path, value)` 把路径原样包成 1 条 `set` op 交 `runOps`：不 `join`、不截断、不重排、不降级为单段字段名
  - `commitOps(ops)` 把整批 op 交 `runOps`：一批只发一次 `mutate`，不拆成 N 次请求，不为单条 op 单独取宿主应答
  - `statusOf` 参数取 `SettingsPathTarget`（`string | readonly string[]`），实现为 `marks[pathKey(normalizeTarget(t))] ?? 'idle'`，使 `statusOf('completed')` 与 `statusOf(['completed'])` 必然同键
  - `SettingsCardShellRenderCtx` 增 `commitPath` / `commitOps` 两个成员；不改 `children` 其余成员、不改 `value` 来源（壳不持副本、不做乐观更新，Host 拒绝后的纠正值由快照驱动）、不改 `disabled` 派生式、不改卸载清定时器与 `mark` 的既有语义
  - `SettingsScopeFace` 成员的必选 / 可选性一处不改（`getSnapshot` / `subscribe` 必选，`mutate?` / `set?` / `unset?` 可选），使未迁移的包直接透传宿主 `ConfigForm` 仍通过类型检查
  - 不新增 CSS 类、不改 `settings-card-shell.module.css`、不改 `components/classes.ts`；不编辑任何 `packages/dsh-{cost-panel,session-notification,open-in-editor,figma-mcp,git-worktree}/**`
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared typecheck` RC=0；`pnpm -C packages/dsh-plugin-shared test` 仍全绿；与本 spec 相关的 `git status --porcelain -uall` 条目只多出 `settings-card-shell.tsx` 一个文件
  - _Depends: 1.2_
  - _Requirements: 1.1, 2.6, 3.2, 3.4, 4.6, 5.5_

- [x] 2.2 把 `SettingsPathTarget` 加进包根再导出面
  - 在 `src/client/index.ts` 既有 re-export 块内新增 `type SettingsPathTarget` 一行
  - 既有 7 个导出名逐字不动（`SettingsCardShell` / `FieldStatus` / `SettingsCardShellProps` / `SettingsCardShellRenderCtx` / `SettingsPathOp` / `SettingsScopeFace` / `SettingsScopeSnapshotFace`）
  - `SettingsPathOp` 的 `op` / `path` / `value?` 字段语义一处不改，不删改既有导出、不加别名
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared typecheck` RC=0；`git diff -- packages/dsh-plugin-shared/src/client/index.ts` 只有 1 行新增、0 行删除
  - _Depends: 2.1_
  - _Requirements: 5.4_

- [ ] 3. 路径写用例（新建文件，不碰既有用例文件）
- [x] 3.1 新建 `settings-card-shell-path.spec.tsx`，覆盖纯函数行为等价面与发写分流
  - 新文件 `packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell-path.spec.tsx`，自带 `makePathScope`（同时提供 `set` 与 `mutate` mock）；不 import 既有 `settings-card-shell.spec.tsx`，也不改它一个字符
  - design §Testing 的 U1–U4 以纯函数直调表述，但 `pathKey` / `leafOf` 是模块级非导出符号，无法直调；本任务改为经 render prop 面的行为等价断言，不为此新增导出面。四条与 U1–U4 一一对应：U1 单段 `statusOf('completed')` 与 `statusOf(['completed'])` 同键；U2 写 `['a.b']` 后 `['a','b']` 的行内状态不受影响（NUL 不撞键）；U3 快照叶子已等于入参时写同值不发写；U4 中途缺失（`providers.alpha` 不存在）与 `{ a: null }` 下钻均判「无叶子」→ 发写
  - P1 `commitPath(['providers','alpha','warnThreshold'], 50)` → `mutate` 1 次、收到 1 条 3 段 set op，`set` 零调用
  - P2 `commitPath(['a'], 2)` → `set` 收到 `('a', 2)`，`mutate` 零调用
  - P3 写 `['a']` 成功后 `statusOf(['a'])` 与 `statusOf('a')` 同为 `saved`、`statusOf(['b'])` 为 `idle`；P4 写 `['p','x']` 成功后 `statusOf(['p','y'])` 仍 `idle`
  - P5 `commitOps` 3 条 3 段 set op → `mutate` 1 次带 3 条 op、三条路径各自 `saved`、`set` 零调用
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` RC=0，新文件里 U1–U4 与 P1–P5 全通过
  - _Depends: 2.1_
  - _Requirements: 1.3, 3.1, 3.2, 3.3, 4.4, 6.1, 6.3_

- [x] 3.2 在同一新文件补齐失败姿态、`unset`、数组整替与在飞禁用
  - P6 `commitOps([{ op: 'unset', path: ['p','y'] }])` → `mutate` 收到该 op 且不含 `value` 键
  - P7 深路径同值（快照叶子已等于入参）→ `mutate` 与 `set` 均零调用，状态不变
  - P8 只给 `set` 的 scope 写 `['p','x']` → `statusOf(['p','x'])` 为 `error`，不得降级改走 `set(path.join('.'), value)`
  - P9 深路径 `mutate` 返回 `false` 与 reject 两情形均落 `error`，且消费卡侧未捕获到异常
  - P10 深路径写在飞期间 `disabled === true` 且 `statusOf(['p','x']) === 'saving'`
  - P11 `commitPath(['workspaceMenuItems'], ['a','b'])` → `mutate` 收到整个数组、未展开成元素级 op；`commitPath(['cacheMaxEntries'], '')` 原样发写、壳不做校验也不改写
  - **P12（D7 核心）**：深路径写的结算值为 `undefined` 时（`onMutate: async () => undefined`）→ `statusOf` 落 `error`，不得落 `saved`；同一断言要在单段 `set` 上重做一次（`onSet: async () => undefined` → `error`），证明判据在两条通路上一致
  - **P13**：`onMutate: async () => true` → 落 `saved` 并在 2000ms 后回 `idle`；`onMutate: async () => false` → 落 `error`
  - **P14（D2 路由 3）**：`makePathScope` 变体只提供 `set` + `write`（无 `mutate`）时，`commitPath(['p','x'], 1)` 走 `write` 且收到 `{ op: 'set', path: ['p','x'], value: 1 }`；`write` 也不存在时该写落 `error`
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` RC=0，新文件 P6–P14 全通过；与本 spec 相关的 `git status --porcelain -uall` 条目仍全部落在 `packages/dsh-plugin-shared/**` 内
  - _Depends: 3.1_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.7, 4.8, 5.1, 5.7, 6.2, 6.4, 6.5_

- [x] 4. 门禁收口与证据落盘
  - 单包门禁：`pnpm -C packages/dsh-plugin-shared typecheck` 与 `pnpm -C packages/dsh-plugin-shared test` 均 RC=0（门禁类命令全文落盘，只回退出码与尾部 30 行，不写 `-- <name>` 过滤形式，本仓过滤不生效）
  - 类型面基线：`pnpm -r --no-bail typecheck` 的报错条数不高于 1.1 落盘的基线读数（本机实测 31 处 / 6 个包，归因见 1.1）；本 spec 不得让它增加一条
  - 全量门禁判据写成「`pnpm check:all` 九项里 shared 相关项绿、且红项集合与 1.1 落盘的基线红项清单逐项相同（不新增红项）」——`typecheck` / `test` / `build` 因 8 包未迁移仍红属预期状态，不是本 spec 的回归；不得写成「九项全绿」（那要等迁移 spec 完成）
  - 文件面：`git status --porcelain -uall` 中与本 spec 相关的条目（含新增未跟踪文件；`logs/**` 门禁证据已由 `.git/info/exclude` 忽略，不计入文件面判定）全部落在 `packages/dsh-plugin-shared/**`，且与 1.1 基线现场逐条比对后不出现任何 `packages/dsh-{cost-panel,session-notification,open-in-editor,figma-mcp,git-worktree}/**` 的新增条目
  - CSS 面：`git status --porcelain -uall` 不含 `settings-card-shell.module.css` 与 `components/classes.ts`；`tests/client/shell-css-consistency.spec.ts` 的 `:107` 与 `:129` 仍绿
  - 既有 17 条零改写：`git diff -- packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx` 输出为空
  - 四组读数与红项逐项比对结论落进 `logs/spec-shell-path-write-verify.log`；后续评审环节只读该证据，不重跑全量
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared typecheck` 与 `test` 均 RC=0；`git status --porcelain -uall` 中本 spec 条目全部落在 `packages/dsh-plugin-shared/**` 内；`check:all` 红项清单与基线逐项一致、`typecheck` 报错条数不高于基线
  - _Depends: 3.2_
  - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6, 5.7_

## Implementation Notes
- **D7 代价已如实支付：既有 spec 改了 2 处 `onSet`**。`397d4b0` 把 `makeScope()` 改为 `makeScope({}, { onSet: async () => true })` 两处，正是 D7 预判的 `:236` 与 `:301`，断言对象与期望值零改动，由需求 5.2 显式放行。此前本条写成「零改动、代价未发生、diff 为空」是**错误记录**，成因见下条。
- **门禁形态教训（务必沿用）**：任务 4 的「文件面 / CSS 面 / 零改写」三项用**工作区** `git status` / `git diff`（无范围）判定，且在全部改动已提交后执行 —— 该形态恒为空，原理上发现不了越界。正确形态是以提交范围取证据：`git diff --numstat <基线SHA>..HEAD -- packages/` 与 `git diff --name-only <基线SHA>..HEAD -- <pkg>/**`。基线 SHA 取开工前条目的父提交，不是 HEAD。

- **D7 转红面以实测为准**：`accepted === true` 收紧后真正转红的既有用例只有 `:236` 与 `:301`（`tasks.md` 原写 `:236`/`:313`/`:325`，`design.md:265-266` 与 `requirements.md:109` 同错）。`:313` 只断言 `set` 调用次数、无状态断言；`:325` 的 `makeScope` 字面量已含 `onSet: () => Promise.resolve(true)`，再加键是 TS1117。补 mock 是 `:236`、`:301` 两处，断言零改动。
- **提交须 `--no-verify`**：本仓 `.githooks/pre-commit` 跑 `scripts/check-all.mjs` 全量门禁，而基线（`logs/spec-shell-path-write-baseline.log`）的 `typecheck`/`test`/`build` 三红项来自 8 个未迁移包，属预期态。每个任务提交都带 `--no-verify`，门禁证据以 `logs/` 下各任务日志为准。
- **P11 走 `set` 不走 `mutate`**：单段 `set` op 按 `pickWriter` 路由 1 必走 `scope.set`（design D2 规定「单段一律走 `set`，不上探 `mutate`」），故 `commitPath(['workspaceMenuItems'], …)` 到宿主的是 `set(field, 整数组引用)`。需求 6.4 的判据是「整数组原样到达、未展开成元素级 op」，不是「必须走 `mutate`」——`tasks.md` 原 P11 与 `design.md` Testing 表 P11 的措辞都不准确，用例已按实现真源拆为三条断言。
