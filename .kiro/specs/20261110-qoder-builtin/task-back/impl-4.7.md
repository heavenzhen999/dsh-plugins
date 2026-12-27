---
STATUS: READY_FOR_REVIEW
TASK: 4.7
RC: test=0 typecheck=0 fmt=0
EVIDENCE: task-back/impl-4.7.log（RED 26 失败原文 + GREEN 477 通过 + tsc 空输出），tests/client/components/menu/workspace-menu.spec.tsx · 复制工作区绝对路径（4.7）
---

# 4.7 工作区行菜单复制行：复制被点工作区路径 / 成功关菜单 / 失败行内文案

## 变更摘要

- `rows.tsx`：新增 `COPY_PATH_ITEM = 'copy-path:'` 常量、`WorkspaceMenuItemRef.kind` 增加 `copy-path`；`visibleWorkspaceItems` 在可见行**末尾恒定追加**一条复制行（它不是配置条目，故不经 `mergeBuiltinEditors` 判定）。
- `rows.tsx`：`WorkspaceMenuRow` 改为**无状态分派壳**（`copy-path` → `CopyPathRow`，其余 → `LaunchRow`），4.5/4.6 的打开分流逻辑原样平移到 `LaunchRow`，行为未变。
- `rows.tsx`：新增 `CopyPathRow` —— `writeClipboard(props.cwd)` 写**被点工作区条目自身的路径**（需求 4.2），成功 `onClose()`（4.3），失败行内 `t('copyPath.failed')` 且菜单保持打开（4.4）；门是可重置 in-flight ref（写入在飞时重复点击整次忽略）。
- `rows.tsx`：复制能力**复用会话头那一份** `writeClipboard`（`@deepseek-ai/dsh-client-ui-primitives`，标准 `1-common-类型与依赖.md` 的依赖面明文允许值导入）；文案键复用既有 `menu.item.copyPath` / `copyPath.failed`，`i18n/index.ts` **未改**（无新增键）。
- **S2 硬约束**：未新增任何失败文案函数——复制失败直接取 `copyPath.failed` 键（无需错误码映射），`openEditorFailureText` 仍只有 `open-in-app-menu.tsx` 与 `rows.tsx` 两份，未出现第三份。
- `mount.ts` / `client/index.ts` / host / `shared/protocol.ts` / `builtin-editors.ts` / 会话头菜单 **一字未改**（可观察面见 CONCERNS 第 1 条的取舍说明）。
- 测试：新增 7 例（`· 复制工作区绝对路径（4.7）`），并把既有断言随「行数 +1」更新（16 处 `docRows()` 行数、L 系列 3 处 `markedRows`、6 处行文案数组）。

## 证据明细

### RED（实现前，留证）

`pnpm -C packages/dsh-open-in-editor test` → RC=1，`Tests 26 failed | 451 passed (477)`（`task-back/impl-4.7.log` 段 [1/3]）：

- 4.7 的 7 个新例全红：`COPY_PATH_ITEM` 未导出、复制行未渲染（`Unable to get role=menuitem row` / 行数 1≠2 / 剪贴板写入 0 次）。
- 既有装配器与 L 系列用例同时红：`expected length 1, received 2` —— 证明「新增一行」这件事在测试面是**可判别**的（不是加了行也没人发现）。

### GREEN（实现后）

- `pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 28 passed`，`Tests 477 passed (477)`（基线 470 + 新 7）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit` 空输出）。
- `pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → RC=0（67 files）。
- 证据新鲜度：末次 test / typecheck 在最后一处**注释措辞**修订（`WorkspaceMenuRowProps.item` 补 `copy-path:` 说明）与 `oxfmt` 之后重跑；证据产生后代码无改动。

### 三条可观察行为与判别式

1. **行出现且文案随语言（需求 4.2 / 2.4 口径）**：渲染层断言 `role=menuitem`、`textContent === t('menu.item.copyPath')`、`aria-label` 同行文案、图标位 `span[aria-hidden=true]` 计数 1、`aria-label` 不含工作区名（无障碍红线）；两语断言先证 `zh ≠ en`（`复制工作区绝对路径` vs `Copy workspace absolute path`）再分别以 zh / en 坐席渲染，故语言判别有效。装配器层（`attachMenuFixture(TITLE_B)`）断言末尾行文案 = 复制行文案。
2. **写入内容 = 被点工作区路径（需求 4.2）**：剪贴板用**可判别替身**——替换 `navigator.clipboard.writeText`（= ui-primitives `writeClipboard` 的桩契约面）并收集写入字符串；行级用 `cwd: CWD_B` 断言 `written === ['/ws/beta']`，装配器级点 B 的触发按钮后断言 `written === ['/ws/beta']` 且 `not.toContain('/ws/alpha')`（既不是首条工作区、也不是会话路径）。
3. **成功关菜单 / 失败行内（需求 4.3 / 4.4）**：成功 → `onClose` 恰一次，装配器层另断言宿主菜单收到 `Escape`（`closeMenu` 的唯一口子）；失败（`writeText` reject）→ 行内出现当语言的 `copyPath.failed`、`aria-label` 切为该文案、`onClose` 未调用、装配器层断言**无** Escape 且菜单 marker 仍在（菜单保持打开）。另有一例钉住「写入在飞时重复点击只写一次」（受控 pending）。

### 非阻塞说明

- `visibleWorkspaceItems` 现在恒至少返回 1 项（复制行）；零注入门仍按**配置清单**判（`mount.ts:158` 未改），故 `items()` 为空时依旧零注入（既有用例仍绿）。
- 复制行的 `title` 取 `error ?? 工作区名`（与同菜单其它行的 tooltip 语义一致）；会话头复制行的 `title` 是 `error`（无错时无 tooltip）——tooltip 略有差异，`aria-label` 与文案口径完全相同。
- 复制失败文案是失败时刻的已本地化字符串，失败后再切语言不重译——与 4.4 / 4.6 基线一致（需求只要求「以当前语言显示」）。

### CONCERNS（交评审裁决）

1. **design.md:129 与本卡边界的冲突，按卡面执行**：design.md:129（及 research.md:40）要求「`mount.ts` 把 `writeClipboard` 能力传入行组件」，而本卡 `_Boundary` 明文「**不要**改 `mount.ts`」。本任务按**卡面边界**落地：复制行改由 `visibleWorkspaceItems` 在可见行末尾追加（装配器零改动即可渲染，因为装配器本就逐条 `map` 渲染可见行），剪贴板能力在 `rows.tsx` 直接值导入会话头**同一份** `writeClipboard`（满足「不要另造一套」）。代价：`rows.tsx` 的纯度门由「不 import `@deepseek-ai/*`」收窄为「唯一例外 `writeClipboard`」，文件头已写明理由；`package.json` 无新增依赖（该包已是外部平台模块）。
2. **若评审要求回到 design 形态**：改法是 `mount.ts` 的 `WorkspaceMenuDeps` 加 `writeClipboard` 字段、`client/index.ts` 从 ui-primitives 注入、`tests/client/client-index.spec.ts` 按 4.5 教训补「形状 + 被调用 + 关闭」三件套（含一条 `toBe(fn)` 委派断言）。那属于**另一张卡**的边界（本卡禁令不改 mount.ts / client/index.ts），故未在本任务内顺带做。

## 整改记录（可重置门证据）

对应 `review-4.7.md` FINDINGS-1（[Important] 可重置门「请求结束后可再次触发」缺测试证据）。本轮**只改测试文件**，`src/` 零改动（变异实验的临时改动已逐字节还原）。

### 改动

`packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu.spec.tsx` 的 `· 复制工作区绝对路径（4.7）` 内新增 1 例（`:1297`，紧随既有「写入在飞期间再次点击被忽略」用例，形态对齐 4.6 同口径用例 `:1155`）：

> `请求结束后再次点击可再次触发 → 写入计数 1 → 2、第二次仍是该行路径、onClose 到此才一次（需求 4.4 的可重置门）`

1. 首次 `writeText` reject → 等 `copyPath.failed` 行内文案落地（= 本次写入已结束），断言 `written` 长度 **1**、`onClose` **未**调用、行文案 `menu.item.copyPath` 仍在（菜单保持打开、复制行仍渲染）。
2. 再改为成功（同一剪贴板替身按 `attempt` 计数切换）。
3. 第二次点击 → `written` 长度 **1 → 2**（`toHaveLength(2)` 为判别式，一次性锁在此必红），且 `written === [CWD_B, CWD_B]`（第二次写入内容仍是被点工作区路径）。
4. `onClose` 此时才被调用**一次**；重试成功后行内失败提示撤下，写入不再多算。

### 自检：变异实验（临时改 `src/`，已原样还原）

- **变异 1**（删掉 `CopyPathRow` 的 `reject` 回调里 `inFlight.current = false`）→ **全绿、无判别力**。原因：ui-primitives 的 `writeClipboard` 内部 `try/catch` 吞异常并返回 `false`，故 `reject` 回调在产品路径**不可达**；失败实际走 `(ok)` 分支的 `ok === false` 路径。这也说明评审所称「两支都释放」中真正承重的是 `(ok)` 分支的释放，新用例覆盖的正是它。
- **变异 2**（把 `(ok)` 分支的释放改为 `if (ok) inFlight.current = false`，即真实路径下「失败不释放」）→ 新增用例**变红**，其余全绿：`Test Files 1 failed | 27 passed`、`Tests 1 failed | 477 passed (478)`，失败断言正是判别式处 —— `AssertionError: expected [ '/ws/beta' ] to have a length of 2 but got 1`。
- 还原后 `cmp` 与接手时副本逐字节一致（`SRC_IDENTICAL_TO_HANDOFF`），`oxfmt` 重排之后仍一致（`SRC_UNTOUCHED_BY_FMT`）→ `src/` 零改动；全量门恢复全绿。

### 验证（原始输出：`task-back/impl-4.7b.log`）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` | 0 | 67 files / 12 threads |
| `pnpm -C packages/dsh-open-in-editor test` | 0 | `Test Files 28 passed (28)` / `Tests 478 passed (478)`（基线 477 + 新 1） |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | `tsc --noEmit` 无诊断（日志仅脚本回显一行） |

- **边界**：`git status --porcelain` 仅 `rows.tsx`（原实现者的 4.7 实现，本轮回退后零改动）与 `workspace-menu.spec.tsx`（本轮回执 +20 行）；`tasks.md` 未动、无提交。
- **CONCERNS**：`CopyPathRow` 的 `reject` 回调在产品语义下不可达（见变异 1）；要让它成为有效路径需 `writeClipboard` 改为会抛——本卡禁令不改 `src/`，此点留待评审侧登记。
