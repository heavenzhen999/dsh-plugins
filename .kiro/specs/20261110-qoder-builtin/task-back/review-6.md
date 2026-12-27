---
VERDICT: APPROVED
TASK: 6
RC: 0
---

# 任务 6 评审 · Validation：跨菜单与跨插件一致性

## 机械检查（自跑，非采信回执）

- 改动面：`git status --porcelain` 仅 `tests/client/components/menu/open-in-app-menu.spec.tsx`、`tests/client/components/menu/service-face.spec.tsx` 两个测试文件（+ 未跟踪的 `task-back/impl-6.md`）；diff `+198 −1`，新增 `it(` 共 6 个（2 + 4），与「478 → 484」一致。
- Tests：`pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`28 files / 484 tests passed`。
- Typecheck：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`（无输出）。
- TBD/TODO/FIXME/HACK/XXX：改动文件 0 命中；密钥模式：0 命中。
- Boundary：WITHIN —— 未改 `packages/dsh-git-worktree`（仅只读 `grep`），未改 host / 协议 / 名册 / `tasks.md`。

## 逐条核查

1. **需求 4.1（行 55）回归**：新组 `open-in-app-menu.spec.tsx:780-830`。首例只给 `sessionId`（真·会话头口径），`lookupWorktreePath → /wt/session-copy`，会话 cwd 回落值 `/cwd/fallback`，两者**可判别**；断言点击前 `clipboard.last === ''`、点击后 `=== WORKTREE_HIT`、随后 `cardOpen() === false`（覆盖 4.3）。写空串、写回落 cwd、写行级 path 三种错误实现都会红。次例补失败态（`copyPath.failed` + 菜单保持，覆盖 4.4），并断言走会话 cwd 通道（无 worktree 命中，`beforeEach` 的 `setWorkspacePathDeps({})` 隔离成立）。
2. **需求 6.1（行 74-76）证据水位**：服务面用例经真 cordis 树 `root.get(OPEN_IN_EDITOR_MENU_SERVICE).OpenInAppMenu` 取组件渲染，非自制替身。四例分别覆盖：只给 `path`（其余走契约缺省）→ `[qoder, cursor, copyPath]` 全序；**消费方实传三项**（对照 `worktree-manager-modal.tsx:634-636` 的 `path` + `showCopyPath={false}` + `onError`）→ 同形 Qoder 行且无 vscode 残留；复制行点击 → 写该 `path` 且关菜单；剪贴板被拒 → 行内提示且保持打开。**如实记录水位**：消费方固定 `showCopyPath={false}`，故工作区管理弹窗内**不会**渲染复制行；本任务证据证明的是「服务面同形能力可达且 Qoder 行同形」，弹窗内复制行可见性未证（实现者已在 CONCERNS 上报，交 7.1 裁决，本任务不据此驳回）。
3. **四 props 冻结（编译期硬约束成立）**：`service-face.spec.tsx:47-57` 三条 `Assert<Equal<...>>`（键集恒为契约四 + 包内两、契约四全可选、`ComponentProps<Face>` 恒等）；`tsconfig.json` 的 `include` 含 `tests/**`，故 `tsc --noEmit` 即门禁。**亲自变异**：给 `OpenInAppMenuProps` 加第 7 键 `injectedClipboard` → `typecheck RC=2`，`TS2344: Type 'false' does not satisfy the constraint 'true'` @ `service-face.spec.tsx(54,34)`；随后按备份复原，`git status` 归位。
4. **「无生产改动、无实现缺口」成立**：`src` 零改动；组件内部 `loadBuiltinEditors` 在挂载 effect（`open-in-app-menu.tsx:401`）+ `mergeBuiltinEditors`（431）驱动可见列表，编辑器状态不经 props；复制行走平台 `writeClipboard`，渲染门为 `showCopyPath !== false`（588-590）。未发现为过测试而放宽实现的痕迹（无新 props、无导出扩面、无测试专用分支）。
5. **变异自检**：亲自复现 2 次 —— M2（复制成功不 `setOpen(false)`）→ `RC=1`，`3 failed | 63 passed`，命中新 4.1 例、新服务面复制例与既有 A11b；M4 见上条。M1（摘 qoder 合并）、M3（`writeClipboard('')`）未亲自复现，但同类断言（全序 `[qoder, ...]`、`written === [path]`）在 M2 失败集中与新例断言上已见判别力。
6. **边界审计**：无跨界耦合外溢；证据全部落在 open-in-editor 包内测试，消费方只读引用，未把下游行为推入上游或反向。

## FINDINGS

- **S1（Suggestion）**：四 props 冻结的类型锁落在 `tests/**`（靠包级 `typecheck` 生效）。可接受（`include` 已覆盖），但在 `src/client/components/menu/service.ts` 或 `open-in-app-menu.tsx` 落一处同义 `satisfies` 会让「改 props 即红」与实现同处一地，也防未来某 tsconfig 排除测试目录时门禁静默失效。
- **FYI（非本任务缺陷）**：需求 6.1 中「复制行」在 `dsh-git-worktree` 工作区管理弹窗内当前不可见（消费方固定 `showCopyPath={false}`）；本任务证明的是服务面同形可达 + Qoder 行同形，弹窗口径待 7.1 裁决。
- **FYI**：RED 阶段不适用（本任务为纯证据补正，无生产改动）；以变异自检替代，已复现 M2 / M4 两次。

## REMEDIATION

无（APPROVED）。S1 为可选改进，不阻断验收。

## SUMMARY

只补证据、无生产改动：会话头复制行回归用例有判别力（变异可转红），服务面经真实服务与消费方实传 props 证得同形 Qoder 行，四 props 冻结是可被新键打红的编译期约束；弹窗内复制行可见性属 7.1 待裁口径，不计本任务缺陷。
