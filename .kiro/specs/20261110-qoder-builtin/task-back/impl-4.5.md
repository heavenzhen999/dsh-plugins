---
STATUS: READY_FOR_REVIEW
TASK: 4.5 工作区行菜单呈现（app:qoder 可渲染 / app:vscode 在 Qoder 可用时不渲染 / 行结构与键盘可达一致 / 语言切换即时）
RC: 0
EVIDENCE: task-back/impl-4.5.log（RED 5 例失败 → GREEN 463 例全绿，tsc RC=0）；task-back/impl-4.5b.log（F1 整改：删接线 → 2 failed | 463 passed RC=1；恢复 → 465 全绿 RC=0，tsc RC=0）
---

## 变更摘要

- `src/client/components/workspace-menu/rows.tsx`：新增纯函数 `visibleWorkspaceItems(items, editors)`。`app:vscode` 的去留**直接取能力层 `mergeBuiltinEditors` 的输出**（不重写合并规则），`app:qoder` 另按需求 2.2 的前置条件「Qoder 可用」过滤；`cmd:` 与其余 `app:` 条目原样保留，隐藏只发生在可见层（配置与官方名册一字未动）。
- `src/client/components/workspace-menu/mount.ts`：装配期 `loadBuiltinEditors()` **取一次**（模块级缓存与另一菜单共用 → 两菜单同屏仅一次探测），结果存局部态并传给行渲染。
- `mount.ts`：行渲染抽成 `renderRows()`（同一条 `items.map`，无按 id 分叉 → 行结构/图标位/键盘可达构造性同形）；「探测落地」与「语言切换」各补一次重算。
- `mount.ts`：零注入门改按**配置清单**判（可见行可能因探测未落地暂为 0，容器仍挂、探测解析后补齐，避免漏挂）。
- `mount.ts`：新增可选 dep `subscribeLocale`——语言切换 → `renderRows()` 按活坐席 `deps.t` 重算文案（需求 2.4）；disposer 摘除订阅。
- `src/client/index.ts`：仅装配点接线，把 `ctx.locale.subscribe`（可选面 + fail-open）接进 `subscribeLocale`；无其它改动。
- 点击行为（4.6：走打开路由、可重置 in-flight 门）与复制行（4.7）**未触碰**；行内一次性 `fired` 锁原样留给 4.6。

## 证据明细

### RED（实现之前，落盘于 `impl-4.5.log` 段 [1]）

`pnpm -C packages/dsh-open-in-editor test` → `Tests 5 failed | 458 passed (463)`，失败均为新写的 4.5 用例：

- `Qoder 可用 → app:vscode 行不渲染`：`expected [ '在 Cursor 中打开', …(2) ] to have a length of 2 but got 3`（vscode 行未被隐藏）
- `Qoder 不可用（探测失败/空表）`：`expected [ '在 Cursor 中打开', …(2) ] to deeply equal [ '在 Cursor 中打开', '在 VS Code 中打开' ]`（未装时 qoder 行仍渲染）
- `Qoder 行与其它编辑器行逐属性同形`：行数 `3`（同上，结构对照前提不成立）
- `切换语言（locale 订阅触发）`：`expected [ '在 Cursor 中打开', '在 Qoder 中打开' ] to deeply equal [ 'Open in Cursor', 'Open in Qoder' ]`（无订阅 → 文案不重算）
- `装配期只探测一次`：`expected [] to have a length of 1 but got +0`（装配期根本没探测）

### GREEN（实现之后）

- `pnpm -C packages/dsh-open-in-editor test` → **RC=0**，`Test Files 28 passed (28)` / `Tests 463 passed (463)`（基线 457 + 本任务 6 例）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=0**（`tsc --noEmit`，无输出）。
- `pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` 已跑。

### 需求 → 实现 → 测试位

| 需求 | 实现位 | 测试位（`tests/client/components/menu/workspace-menu.spec.tsx`） |
| --- | --- | --- |
| 1.2（Qoder 可用时隐藏 vscode 行） | `rows.tsx` `visibleWorkspaceItems`（`mergeBuiltinEditors` 输出判 `visibleApps.has(id)`） | `· 内置编辑器呈现（4.5）> Qoder 可用 → app:vscode 行不渲染` |
| 2.2（清单含 `app:qoder` 且可用时渲染） | `mount.ts` `renderRows()` → `visibleWorkspaceItems` 保留 `app:qoder`；文案 `appDisplayName` + `workspaceRowLabel` | 同 describe > `条目清单含 app:qoder 且 Qoder 可用 → 渲染 Qoder 行`；以及 > `Qoder 不可用（探测失败/空表）` 的负向前置 |
| 2.3（行结构 / 图标位 / 键盘可达一致） | `mount.ts` 单一 `items.map` → 同一 `WorkspaceMenuRow`（`button[role="menuitem"]` + 图标槽 + label span，借用官方 cell 类名） | 同 describe > `Qoder 行与其它编辑器行逐属性同形`（tag/type/role/disabled/图标数/tabindex 逐属性相等；`aria-label` 等于各自行文案；无负 tabindex、非 disabled） |
| 2.4（语言切换即时生效） | `mount.ts` `subscribeLocale` → `renderRows()`；`index.ts` 接 `ctx.locale.subscribe` | 同 describe > `切换语言（locale 订阅触发）→ 已挂行文案即时重算，dispose 后订阅摘除`（zh `在 Qoder 中打开` → en `Open in Qoder`；监听器 1 → dispose 后 0） |

### 设计对齐与既有缺口说明

- design.md「使用点 · mount.ts：装配期取一次内置编辑器状态并传给行组件」：`mount.ts` install 内单次 `loadBuiltinEditors()`，缓存语义完全复用任务 3 的能力层（成功才缓存 / 失败可重试 / 并发单飞），本任务不重复探测也不改合并规则。
- design.md 需求可追溯性 2.4「i18n 键 + locale 订阅」：订阅点在 `mount.ts`（`WorkspaceMenuDeps.subscribeLocale`），来源是组合根 `src/client/index.ts` 的 `ctx.locale.subscribe`。该文件本任务只加 8 行接线（locale 订阅传参），未触碰 host / 协议 / `builtin-editors.ts` / 会话头菜单——因「有 dep 无生产调用方」即属假路径，故按最小接线落地，请评审确认此边界归属。
- 「行结构与键盘可达」仍是**构造性同形**（单一 `map`、无按 id 分叉），与 tasks.md:132 对 4.3 的裁定同口径：`tests/stubs/ui-primitives.ts` 的 Menu 替身不渲染 icon 槽、无 roving focus，实机点位由 7.1 特性级校验承接。
- 可见行暂为 0（例如只配 `app:vscode` 且 Qoder 可用）时仍会挂一个空 mount 容器（`role=presentation`，无可见内容）；这是「探测落地后补齐」的必要条件，不改变既有 marker 幂等语义。

## 整改记录（F1）

只做评审 F1 一条（生产接线 `ctx.locale.subscribe → subscribeLocale` 无测试证据、正向分支零执行）。F2 / F3 / F4 按评审「不阻塞」未动。

**改了什么（仅 1 个文件，`tests/client/client-index.spec.ts`）**

- `makeCtx` 的 fake locale 补 `subscribe`（与既有 `makeBindableScope.subscribe` 同形的**真实**语义）：订阅者推进 `localeSubscribers`，返回的退订函数从其中移除；新增 `omitLocaleSubscribe` 选项复现「宿主裁剪 locale」形态（照 `tests/client/components/menu/service-face.spec.tsx` 的裸 locale fake）。
- `makeCtx` 增加返回字段 `localeSubscribers`，使断言落在「订阅面确实被调用」而非只断言调用形状。
- 新增 **S8h**（正向）：`deps.subscribeLocale` 为函数 → 调用后 `localeSubscribers` 长度 1 且元素即传入的 `fn` → 返回值为可调用退订 → 调用后长度回到 0。这同时钉住「委派到 `ctx.locale.subscribe`」与「拿到的是订阅面返回的真实退订，不是 `subscribeLocale` 自己的 `() => {}`」。
- 新增 **S8i**（裁剪）：`omitLocaleSubscribe: true`（locale 无 `subscribe`）→ `apply` 不抛、`subscribeLocale(fn)` 返回可调用的 no-op 退订、`localeSubscribers` 为 0、无 `console.error`。
- `src/client/index.ts` **未改**（`git diff --stat` 仍是评审时同一 9 行：4 行注释 + 5 行接线），删行自检后按原样恢复。

**删行自检的失败输出摘要**（完整见 `task-back/impl-4.5b.log` 段 [B]，未删减：`/tmp/impl-4.5b-red.log`）

临时删掉 `src/client/index.ts` 里 `subscribeLocale,` 一行 → `pnpm -C packages/dsh-open-in-editor test`：

```
FAIL  tests/client/client-index.spec.ts > 工作区行菜单注入装配 > S8h: 装配把 locale 覆盖层订阅接上（正向：委派到 ctx.locale.subscribe + 拿到真实退订）
      AssertionError: expected 'undefined' to be 'function' // Object.is equality
FAIL  tests/client/client-index.spec.ts > 工作区行菜单注入装配 > S8i: locale 面被裁剪（无 `subscribe`）→ subscribeLocale 返回 no-op 退订、不抛
      AssertionError: expected [Function] to not throw an error but 'TypeError: deps.subscribeLocale is no…' was thrown
      Tests  2 failed | 463 passed (465)
```

即：删掉接线 → 由 `465 全绿` 变为 `2 failed | 463 passed`，`RC=1`。评审描述的「删除后 463 例仍全绿」已不再成立。

**恢复后（oxfmt 已跑，最终状态）**

- `pnpm -C packages/dsh-open-in-editor test` → **RC=0**，`Test Files 28 passed (28)` / `Tests 465 passed (465)`（基线 463 + 本次整改 2 例）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=0**（`tsc --noEmit` 无输出）。
- 需求 2.4 在生产侧（组合根接线）现有一条可判别断言：接线缺失即红，裁剪形态另有独立降级用例。
