---
STATUS: READY_FOR_REVIEW
TASK: 6
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-6.log
---

## 变更摘要

- 只改测试，**无生产改动**：服务面已能渲染出 Qoder 行与复制行（编辑器状态由组件内部 `loadBuiltinEditors` 探 `/editors`，复制走平台 `writeClipboard`），不构成实现缺口。
- `tests/client/components/menu/open-in-app-menu.spec.tsx`：新增 `· OpenInAppMenu · 会话头复制行（4.1 回归）`（2 例）——会话头只给 `sessionId`，点击复制行写入**会话工作区路径**（worktree 命中 ≠ 回落 cwd）并关菜单；失败态保持打开 + 行内当前语言提示。
- `tests/client/components/menu/service-face.spec.tsx`：新增 `· 服务出口面 · 跨插件一致性（需求 6.1）`（4 例）——只传冻结四 props 时 Qoder 行在 / vscode 行不在 / 复制行在末尾；git-worktree 弹窗实传三项时同形 Qoder 行；复制行点击写目标路径并关菜单；写剪贴板被拒 → 行内提示且保持打开。
- 同文件新增**四 props 冻结**编译期断言（`_PropsKeySetFrozen` / `_ContractAllOptional` / `_FacePropsFrozen`）：键集恒为「契约四 + 包内两」，冒第 7 个键即 `typecheck` 红。
- 同文件补 harness：`stubFetch` 支持 `/editors` 探测路由；新增 `stubClipboard()`（jsdom 无 `navigator.clipboard`，默认「成功但不留痕」，断言写入内容必须装可读回实现）；`beforeEach` 加 `resetBuiltinEditorsCache()`、`afterEach` 清剪贴板替身。
- 例数 478 → 484（service-face 7 → 11，open-in-app-menu 53 → 55）。`pnpm exec oxfmt` 已对 `src` + `tests` 跑过（67 文件，无改）。

## 证据明细

**验收标准 ↔ 断言映射**

| 章节 | 断言位置 | 内容 |
| --- | --- | --- |
| 需求 4.1 | `open-in-app-menu.spec.tsx:780` 组首例 | 会话头（仅 `sessionId`）点复制行 → `writeClipboard('/wt/session-copy')`（会话工作区解析结果，与回落 cwd `/cwd/fallback` 可判别），随后菜单关闭 |
| 需求 4.3 | 同上 | 成功 → `cardOpen() === false` |
| 需求 4.4 | 同组第二例 | `writeClipboard` 返回 false → `copyPath.failed` 行内文案 + 菜单保持打开 |
| 需求 6.1 | `service-face.spec.tsx:471` 第 1 例 | 四 props（只给 `path`）→ `[qoder, cursor, copyPath]` 恰好同形；vscode 行不残留；`/editors` 探测确由组件自身发起（编辑器状态不经 props） |
| 需求 6.1 | 同组第 2 例 | git-worktree 实传 `path` + `showCopyPath=false` + `onError` → 同形 Qoder 行，复制行按契约省略 |
| 需求 6.1 / 4.3 | 同组第 3 例 | 复制行点击 → `navigator.clipboard.writeText('/ws/dsh-plugins')`（能力在组件内部）+ 关菜单 |
| 四 props 冻结 | `service-face.spec.tsx:54-57` 编译期断言 | 键集 = `path`/`sessionId`/`showCopyPath`/`onError` + 包内 `t`/`customCommandNames`；契约四 props 全可选；服务面组件 props 即此套 |

**RED / 判别力证据**（实现已满足 → 以变异自检替代"改实现前失败"）

- M1 摘掉 `mergeBuiltinEditors` 的 `builtinEditors` 入参（qoder 行消失）→ RC=1，新例前两条 + 既有 1.1/1.2/5.x 例齐红。
- M2 复制成功不 `setOpen(false)` → RC=1，`3 failed | 63 passed`，含会话头复制行例与服务面复制行例。
- M3 `writeClipboard(target)` 改 `writeClipboard('')` → RC=1，`6 failed | 60 passed`，含"不写空串"与两处复制行目标路径断言。
- M4 给 `OpenInAppMenuProps` 加第 7 个键 `injectedClipboard` → `typecheck` RC=2（`TS2344: Type 'false' does not satisfy the constraint 'true'`，命中 `_PropsKeySetFrozen`）。
- 四次变异后生产文件一律按备份复原，`git status --porcelain` 仅剩两个测试文件。

**终态实测**

- `pnpm -C packages/dsh-open-in-editor test` → RC=0，`28 files / 484 tests passed`。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（无输出即通过）。
- 未触碰 `packages/dsh-git-worktree`（仅只读核对），未动 host / 协议 / 名册 / `tasks.md`。

**CONCERNS（交 7.1 特性级校验）**

1. 需求 6.1 的「复制行」在 git-worktree 弹窗里**当前不渲染**：消费方 `worktree-manager-modal.tsx:636` 固定 `showCopyPath={false}`。服务面本身同形（第 1、3 例已证），缺的是该消费方选择；改它属另一包边界，本任务只读未动，需 7.1 判定这是否构成 6.1 未满足（是"同形能力可达"还是"必须可见"）。
2. 需求 6.1 的「Qoder 行」在服务面已字节级同形（同一 `officialItems.map` 渲染路径），但 `tests/stubs/ui-primitives.ts` 的 Menu 替身仍不渲染 icon 槽、无 roving focus——与 4.3 记录的键盘可达证据缺口同源，仍应由 7.1 承接。
3. 行序：git-worktree 走行级 `path`，不经 `mergeBuiltinEditors` 的顺序口径差异（4.5 FYI 的"配置清单顺序"）与本任务无关；本任务服务面例断言的顺序是 `apps` 顺序经合并规则后的结果，未新增顺序口径。
