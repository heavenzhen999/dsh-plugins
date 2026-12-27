```yaml
STATUS: READY_FOR_REVIEW
TASK: 4.3 会话头菜单呈现与默认选择（_Boundary: OpenInAppMenu_）
RC: test=0 typecheck=0
EVIDENCE: task-back/impl-4.3.log（RED 7 failed → GREEN 452 passed + tsc 0）
```

## 变更摘要

- `src/client/components/menu/open-in-app-menu.tsx`：挂载 effect 内 `loadBuiltinEditors(controller.signal)` 取回内置编辑器（探测中/失败均为 `[]`），新增 `builtinEditors` state。
- 可见列表改由合并结果驱动：`visible = mergeBuiltinEditors(名册过滤后的 named, builtinEditors)`（design.md「使用点」）；隐藏只在可见层，官方名册与用户配置未动（research.md 决策）。
- 主按钮默认选择沿用 `visible.find(记忆) ?? visible[0]`，并把需求 5.1/5.2/5.3 的三条规则写成语义注释（记忆项被隐藏即天然回落首项）。
- 图标：qoder 行与主按钮复用既有 `openInAppIconUrl` + `FallbackIcon` 槽，不新增品牌资源（404 → 兜底 SVG）。
- 未动点击语义（仍与官方行同形调用 `launch` 占位），4.4 才接 `openBuiltinEditor`/写记忆——已在 `onSelect` 处注明。
- `tests/client/components/menu/open-in-app-menu.spec.tsx`：`stubFetch` 增 `editors` 路由（含 `'fail'`），`beforeEach` 增 `resetBuiltinEditorsCache()`；新增 describe「内置编辑器合并呈现（4.3）」9 例。
- 未改 host / 协议 / `builtin-editors.ts` / 工作区行菜单 / `tasks.md`；无 git 提交。

## 证据明细

**RED（实现前）**：`pnpm -C packages/dsh-open-in-editor test` → RC=1，`Tests 7 failed | 444 passed (451)`，失败 7 例全在新 describe 内（qoder 行出现 / vscode 行消失、行结构同形、图标兜底、键盘可达、5.1 记忆命中、5.2 记忆项被隐藏回落、5.3 无记忆首项、2.4 语言即时性）；「qoder 不可用 → vscode 行照旧」一例实现前即通过（保护既有行为）。

**GREEN**：`pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 28 passed (28)`、`Tests 452 passed (452)`（基线 443 + 新增 9）；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。

**逐条验收（新增 9 例，均在 `tests/client/components/menu/open-in-app-menu.spec.tsx` 的 4.3 describe 内）**：

1. 需求 1.2 / 2.1 / 1.1：`apps: ['cursor','vscode','zed']` + qoder 可用 → 卡片行 = `Cursor / Qoder / Zed / 复制行`，且 `queryByText(vscode 文案)` 为 `null`（qoder 落在 vscode 原下标）。
2. 需求 1.3：`editors: 'fail'`（探测失败/空表）→ 行 = `Cursor / VSCode / 复制行`，无 qoder 行。
3. 需求 2.3（行结构）：qoder 行与 cursor 行 `rowShape`（tag / type / role / disabled / aria-haspopup / aria-keyshortcuts）逐属性相等，证明同一 `officialItems` 映射与同一 icon 槽。
4. 需求 2.3（图标兜底）：主按钮出现 `img[src="/open-in-app/icon/qoder"]`，`fireEvent.error` 后该 img 消失、`data-testid="open-in-app-icon-fallback"` 出现（复用既有 `FallbackIcon`，无新增品牌资源）。
5. 需求 2.3（键盘可达）：qoder 行为原生 `button[type=button][role=menuitem]`、非 disabled、不自设 `tabindex`（与官方行同一自然焦点序），`focus()` 后 `document.activeElement` 命中该行。
6. 需求 5.1：记忆 = `qoder` 且仍在可见列表 → 主按钮 `aria-label` = 「用 Qoder 打开」。
7. 需求 5.2：记忆 = `vscode`（被 qoder 顶替隐藏）→ 主按钮回落可见首项 `cursor`。
8. 需求 5.3 / 1.4：`apps: ['vscode','cursor']` + qoder 可用（qoder 顶替首位）且无记忆 → 主按钮指向 `qoder`。
9. 需求 2.4：卡片打开期间 `rerender` 换 `t` 源 → 复制行文案即时变 en（真实两语差异），qoder 行文案随新 `t` 重取（`app.qoder` 两语同形为 `Qoder`，故另以带语言标记的替身证明「取自当前 `t` 而非快照」）。

**边界与欠账说明**：

- 点击语义严格留给 4.4：本任务未接 `openBuiltinEditor`、未在成功后写记忆、未改失败态；qoder 行点击仍是与官方行同形的 `launch` 占位调用（带注释标明归属）。
- 组件测试跑在 `tests/stubs/ui-primitives.ts` 的 `Menu` 替身上（`vitest.config.ts` 的 `stubs: ['ui-primitives']`），该替身只渲染 `entry.label`、不含 icon 槽与 roving focus 键盘实现；故「图标兜底」按组件自有标记面（主按钮 icon 槽 + `FallbackIcon`）钉住，「键盘可达」按原生 button 语义与「与官方行同形」钉住，真实平台 Menu 的 ArrowUp/Down 序号由平台包提供且本任务未改。
- 4.3 评审继受 4.2 的 L1g 欠账：`app.qoder` 中英同值，故行级语言即时性用「换 `t` 源 + 替身标记」证明机制，而非真实两语差异（真实差异由同用例的复制行文案承接）。
