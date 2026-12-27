---
VERDICT: APPROVED
TASK: 4.7
RC: test=0 typecheck=0
---

# 4.7 评审 · 工作区行菜单「复制工作区绝对路径」行

## 机械检查

| 项 | 结果 |
| --- | --- |
| Tests | PASS `pnpm -C packages/dsh-open-in-editor test` RC=0，`Test Files 28 passed (28)` / `Tests 477 passed (477)` |
| Typecheck | PASS RC=0（`tsc --noEmit` 空输出） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（rows.tsx / spec.tsx 均 0 命中） |
| 硬编码密钥 | CLEAN |
| Boundary | WITHIN —— `git status --porcelain` 仅 `rows.tsx`、`tests/client/components/menu/workspace-menu.spec.tsx` |
| Boundary audit | CLEAN（见 §3「`visibleWorkspaceItems` 语义变更」） |
| RED 阶段 | VERIFIED —— `impl-4.7.log` 段 [1/3]：`Tests 26 failed \| 451 passed (477)`，新增 7 例全红且既有行数断言同时红 |

## 1. spec 冲突裁决（design.md:129 vs 本卡边界）

**结论：不构成对已批准 design 的实质偏离，不要求回到注入形。**

实测比对（三方口径，非实现者自述）：

1. `research.md:92-96` 明文规定落点是 `rows.tsx`：「`rows.tsx` 增加 `copy-path` 行（`role=menuitem`），点击 `writeClipboard(workspace.path)`，成功 `onClose()`、失败行内 `rowError`」。**即由行组件直接调 `writeClipboard`**，与本次实现一致。
2. `design.md` 「使用点」节（行 257-288 段内）对 `mount.ts` 的规定只有一句：「装配期取一次内置编辑器状态并传给行组件；不改变注入时序与判别式」——**未提 `writeClipboard`**。只有行 129 的文件结构计划表要求 `mount.ts` 注入 `writeClipboard`。
3. 会话头既有先例（`src/client/components/menu/open-in-app-menu.tsx:22`）：`writeClipboard` 同样是**值导入**，由组件内 `copyPath()`（同文件 513-531）直接调用，未经 `mount.ts`/`client/index.ts` 注入。design 从未要求改这一处。

故 design 内部对同一件事有两处表述（行 129 要注入 / 使用点节 + research 说行组件直调），本实现选择的是**多数派且含既有先例**的口径。值导入与会话头先例**逐字同构**：同为 `void writeClipboard(target).then(ok => { inFlight=false; if(ok){close;return} setError(t('copyPath.failed')) }, () => { inFlight=false; setError(t('copyPath.failed')) })`，连门释放时机、双分支、文案键全同。

可测性判据（本卡真正要护的东西）已实证达成：4.7 测试以 `navigator.clipboard.writeText` 替身收集写入字符串，可注入 reject 与受控 pending，故「写入内容 = 被点路径」「失败行内」「在飞抑制」三者均可判别。剪贴板桩就是 ui-primitives `writeClipboard` 的契约面，注入与桩在这里等价可测。

→ 判 FYI + Suggestion（§5 第 2 条），**不构成 REJECTED 理由**。

## 2. 六条重点核查

| # | 项 | 结论 |
| --- | --- | --- |
| 1 | 行出现与文案 | PASS。`visibleWorkspaceItems` 在可见行末尾 `return [...visible, { kind: 'copy-path', id: '' }]`，恒定末尾一条；文案键 `menu.item.copyPath` / `copyPath.failed` 均为既有键，`i18n/index.ts` 未改（`git status` 无该文件，`KEY.copyPathFailed`/`menuItemCopyPath` 已在 99/101 行）。zh/en 双坐席断言先证两值不同再分别渲染，语言判别有效。 |
| 2 | 写入内容正确 | PASS。装配器 `mount.ts:141` 传 `cwd: workspace.path`（既有装配线，未改）；行级 `cwd: CWD_B` → `written === [CWD_B]`；装配器级点 B → `written === [CWD_B]` 且 `not.toContain(CWD_A)`，反向断言到位。 |
| 3 | 成功/失败语义 | PASS。成功 `onClose()` 恰一次 + 宿主收 `Escape`；失败 `setError(t('copyPath.failed'))`、`onClose` 未调、无 `Escape`、marker 仍在、行内 `<span className={css.rowError}>` 显示当前语言文案（zh/en 双坐席）。`aria-label` 失败态取失败文案，仍不含工作区名（红线守住）。 |
| 4 | **可重置门** | **FAIL —— 见 FINDINGS-1。**在飞重复点击被忽略有断言（`written` 长度 1）；「请求结束后可再次触发」**无任何断言**。 |
| 5 | S2 约束 | PASS。`openEditorFailureText` 仍只有 `open-in-app-menu.tsx:246` 与 `rows.tsx:277` 两份，无第三份。复制失败直接取键，未新增文案函数。 |
| 6 | 边界 | PASS。`mount.ts` / `client/index.ts` / host / `shared/protocol.ts` / `builtin-editors.ts` / 会话头菜单一字未改（`git status` 仅 2 文件）。 |

## 3. `visibleWorkspaceItems` 语义变更（非阻塞）

该函数现在**恒返回 ≥1 项**。实测唯一调用方 `mount.ts:129`，零注入门在 `mount.ts:158` 按 `normalizeItems(deps.items()).length === 0` 判，不经可见行数——零注入门未被破坏，既有用例仍绿。函数头注释已写明追加行为，本卡范围内可接受。

## 4. FINDINGS

1. **[Important] 可重置门的「结束后可再次触发」缺测试证据。** 任务卡明文要求「复制行自身在飞重复点击被忽略且**请求结束后可再次触发**（与 4.6 同口径），不致永久锁死」。4.6 在 `workspace-menu.spec.tsx:1155` 有专门用例「请求结束后再次点击可再次触发 → 打开请求计数 1 → 2」；4.7 的对应 describe 内只有「写入在飞期间再次点击被忽略 → 只写一次」（1279-1295 行），`release()` 后仅断言 `onClose` 一次与 `written` 仍为 1，**没有第二次点击与计数递增**。实现代码本身正确（`inFlight.current = false` 在 `then` 与 reject 两支都释放），但缺可观察证据，违反 `kiro-review` §11「确认测试证明的是所需行为」。
2. **[Suggestion] design.md:129 与 research.md:92-96 / 使用点节表述矛盾**，未在 spec 侧登记。建议在 design.md:129 补注实际口径（行组件直用与会话头同一份 `writeClipboard`），避免后续任务按注入面误解。
3. **[Suggestion/FYI] 复制图标是内联 SVG（`CopyIcon`，14×14 盒），非字面复用会话头的 `IconCopyOutlineRegular`（18px 平台图标）。** design 使用点节的「图标复用既有复制图标」在此是按图形语义 + 借用 `cell.icon` 座位实现的，与 4.5 的 `RowIcon` 14×14 行规格一致；若字面复用会把 18px 图标塞进 14px 行。非阻塞。
4. **[FYI] 复制行 `title` 取 `error ?? 工作区名`**，会话头复制行 `title` 为 `error`（无错无 tooltip）。`aria-label` 与文案口径两处相同，红线无涉。可实现者已在回执登记。

## 复评（整改后）

**结论：驳回项已闭合 → APPROVED。**

### 1. 整改实况（自测）

- `git status --porcelain`：仅 `rows.tsx`、`tests/client/components/menu/workspace-menu.spec.tsx` 两个 M，加两份 task-back 新文件。`rows.tsx` 的 diff 仍为首轮实现的 136 insertions，**整改未动 `src/`**。
- 新用例落在 `· 复制工作区绝对路径（4.7）` 内：「请求结束后再次点击可再次触发 → 写入计数 1 → 2、第二次仍是该行路径、onClose 到此才一次」。首点令 `writeText` reject → 断言失败文案 + `onClose` 未调 + 复制行仍在；第二点 → `written` 长度 2、内容 `[CWD_B, CWD_B]`、`onClose` 此刻恰一次、行内失败提示撤下。断言的正是「门已释放」而非「门存在」。

### 2. 机械门禁（本轮复跑）

| 项 | 结果 |
| --- | --- |
| Tests（基线） | PASS RC=0，`Test Files 28 passed (28)` / `Tests 478 passed (478)`（首评 477 + 新 1） |
| Typecheck | PASS RC=0（`tsc --noEmit` 空输出） |
| 首评已认定的各项 | 未回退：行恒在菜单末尾、写入内容=被点路径（含反向断言）、成功关/失败行内当前语言、S2 无第三份文案函数、边界仅 2 文件，全绿 |

### 3. 变异自检②（本轮亲自复现）

变异：把 `inFlight.current = false` 从 `(ok) =>` 首行移入 `if (ok) {` 内（= 仅在成功时释放门）。

- 变异后：`MUT_RC=1`，`Tests 1 failed | 477 passed (478)`，唯一红项正是新用例，`AssertionError: expected [ '/ws/beta' ] to have a length of 2 but got 1`。
- 还原：`cmp` → `RESTORED_BYTE_IDENTICAL`，`RESTORE_RC=0`，`Tests 478 passed (478)`。

→ 新用例钉的是「门可重置」的真实行为，**不是自证**：变异即红、还原即绿，判别式精确落在第二次写入计数。

### 4. 「① 删 reject 分支释放仍全绿」的裁决

**整改者归因不准确，但「不阻塞」的结论成立。**

- 核验事实：`@deepseek-ai/dsh-client-ui-primitives` 的 `writeClipboard` 签名 `(text: string) => Promise<boolean>`；主路径 `await navigator.clipboard.writeText()` 在 try 内、失败 `return false`。故**「写入被拒」走返回值 `ok === false`，不经 reject**——这半步整改者说对了，也是变异①全绿的真实原因。
- 但「内部 try/catch 使 reject 回调不可达」不成立：`if (navigator.clipboard?.writeText) try {` —— **属性访问在 try 之外**；execCommand 分支的 `document.createElement` / `document.body.appendChild` / `el.select()` 与 finally 里的 `el.remove()` 同样在 try 之外。async 函数体在 try 外抛错即返回 rejected Promise（等价最小复现已验证：`REJECTED: getter-boom`）。
- 故 `CopyPathRow` 的 `() => { inFlight.current = false; ... }` **不是死代码**，它覆盖 `navigator.clipboard` getter 抛 SecurityError、`document.body` 为 null 一类契约外失败。
- **判定：不阻塞，且不建议清理。** 该分支恰好守护本卡「不致永久锁死」的边界——删掉它会在那些宿主上把行永久锁死。平台自身 4 处调用（`lib/index.js:9058/9416/9610/10658`）均为单回调 `.then((ok) =>`，即上游假定不 reject；本仓双回调是在此之上的防御，且会话头 `open-in-app-menu.tsx:526` 同形，口径未因本次整改分叉。
- 建议（Suggestion）：把该分支注释由「失败也释放：同一行可重试」精确为「契约外 reject（clipboard getter / DOM 抛错）也释放」，防后人按「不可达」误删。

### 5. 复评结论

驳回的唯一 Important（可重置门缺「结束后可再次触发」证据）已闭合并经变异实验证实判别力；首评认定的其余各项无回退。**APPROVED**。
