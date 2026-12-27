---
VERDICT: APPROVED
TASK: 4.1
EVIDENCE: task-back/review-4.1.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: 目标三文件 PASS（`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/icon.spec.tsx tests/client/menu/context-menu-icons.spec.tsx tests/client/menu/context-menu-register.spec.ts --maxWorkers=1` 等价于全包运行中 34/34 通过）；全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` RC=1：`Test Files 2 failed | 34 passed (36)`、`Tests 3 failed | 664 passed (667)`，3 项失败已逐条核实为 5.1/5.3 承接的旧消费方 `iconUrl` 断言（见发现 5），无其他回归
  - Typecheck: PASS（`pnpm -C packages/dsh-open-in-editor typecheck` RC=0）
  - Format: PASS（`pnpm exec oxfmt --check packages/dsh-open-in-editor` RC=0，93 files）
  - Repo gate: PASS（`node scripts/check-repo.mjs` RC=0）
  - TBD/TODO grep: CLEAN（改动源码 0 命中）
  - Secrets grep: CLEAN（改动 diff 0 命中）
  - Static checks: PASS
  - Boundary: WITHIN（仅 3 个源码文件 `editor-icon.tsx`/`editor-menu-icon.tsx`/`context-menu-register.ts` 与 3 个对应测试文件 `icon.spec.tsx`/`context-menu-icons.spec.tsx`/`context-menu-register.spec.ts`，加未跟踪的 `task-back/impl-4.1.md`；未改菜单消费方、`editors-api.ts`（`iconUrl` 保留）、配置、路由、文档与 `tasks.md`；未提交）
  - Boundary audit: CLEAN（无跨边界协作、无隐藏依赖；组件不再 import 或调用 `iconUrl`）
  - RED phase: VERIFIED（`task-back/impl-4.1.log` 的 `### RED` 段：目标 3 文件 `Tests 18 failed | 16 passed (34)`、`Test Files 3 failed (3)`、RC=1，失败点直接落在 data URI 渲染 `src`、缺失回落线稿、槽组件 `icon.src` 传递与默认对勾断言；`### GREEN` 同三文件 34 passed、RC=0）

## 机械检查

- `git diff --name-only` 确认仅有上述 6 个文件改动；`git ls-files --others --exclude-standard` 仅 `task-back/impl-4.1.md`；`tasks.md` 无 diff。
- 独立重跑四项验证命令（结果见上）；`node scripts/check-repo.mjs` 与 `typecheck`、`oxfmt --check` 均 RC=0。
- 全包 3 项失败定位到未修改的 `open-in-app-menu.spec.tsx`（L215、L769）与 `service-face.spec.tsx`（L550），断言期望旧 `iconUrl` 生成的 `/api/dsh-open-in-editor/icon/<id>` 图像地址；失败输出显示 `EditorIcon` 未收到 `icon` 时已按 4.1 新契约回落线稿（`img` 为 `null` 或为空数组），属新行为与旧消费方测试的预期差异，不是实现缺陷。

## 判断检查

1. [FYI] `EditorIcon` 与 design「EditorIcon / EditorMenuIcon / context-menu-register」一致：`EditorIconProps` 新增 `readonly icon?: string | null`；默认 `null` 归一为空串后仅非空字符串渲染 `<img src={source}>`，不再 import `iconUrl`、不拼装独立图标地址；缺失/空串或 `onError` 失败走 `iconOf(id)` 随包线稿（名册含 `terminal` 有专属线稿，名册外 id 回 `FALLBACK_ICON`，与 2.1 已落地线稿一致）；`viewBox='0 0 16 16'`、`size`/`className`、`aria-hidden`、描边/填充模式与 `img` 属性均保留；失败态以 `id + '\0' + source` 为键，`id` 或 `icon` 变化即重试图像；无 `console.error`、无空图标位。
2. [FYI] `EditorMenuIcon` 一致：新增 `icon?: string | null` 并透传给 `EditorIcon`（普通与默认变体均传）；`variant` 缺省为 `'regular'`；默认变体仍包裹宿主对勾图标（`IconCheckOutlineRegular` size 8），回落线稿与图像场景均保留对勾（测试断言默认回落时 2 个 `svg`：14 线稿 + 8 对勾）。
3. [FYI] `context-menu-register` 一致：`ContextMenuIconSlotProps` 注释更新；槽组件读取宿主注入的 `icon?.src` 传给 `EditorMenuIcon`，不再依赖注册时自取地址；普通/默认 key 仍由 `editorMenuIconKey(id, variant)` 生成并覆盖 `EDITOR_ORDER` 全量（测试显式断言含 `terminal` 两 key），`CopyPathMenuIcon` 与 disposer 行为未变。
4. [FYI] 测试质量：`icon.spec.tsx`（18 例）覆盖 35 项 data URI `img src` 精确等于传入值、DOM/`fetch` 无独立图标地址请求、缺失（未传/`null`/空串）回落线稿（含 `terminal` 与未知 id 回兜底）、失败回落、失败态随 `icon`/`id` 变化重置；`context-menu-icons.spec.tsx`（10 例）覆盖普通/默认 data URI、缺失与失败回落、默认对勾与无独立请求；`context-menu-register.spec.ts`（6 例）覆盖全名册 key（含 `terminal`）、槽组件普通/默认透传 `src`、未注入/缺 `src`/空串回落线稿且不拼独立地址。未发现删除有效断言或降级为空壳；破坏实现（如去掉 `icon` 透传或改回 `iconUrl`）会令相应用例失败。
5. [FYI] 全包失败确为且仅为 5.1/5.3 范围旧消费方断言：3 项失败分别位于 `open-in-app-menu.spec.tsx`「图标先走本包图标地址…」（L215，期望行与主按钮 `img src=iconUrl(id)`）与「行集合…图标地址 == 共用计算点」（L769，期望 `shared.visible.map(iconUrl)`）、`service-face.spec.tsx`「会话头菜单与服务面…图标面」（L550，期望 `shared.visible.map(iconUrl)`）。这些文件不在 4.1 边界内，其消费方改造与断言更新由 5.1（会话头/服务面测试）及 5.3（跨菜单测试）承接；除这 3 项外 664 例全过（含 `editors-api.spec.ts` 21 例、`workspace-menu-contribution.spec` 等），无其他回归。
6. [Suggestion] 非阻塞：`icon.spec.tsx` 删去了原「空串 id 直接走线稿兜底」用例，而生产侧主按钮在无默认项时仍以 `<EditorIcon id={currentApp ?? ''} size={15} />` 渲染；当前未知 id 用例覆盖同一 `iconOf` 兜底路径，但保留一条 `id=""` 无图标用例可更直接锁住该调用形态。

- REMEDIATION: 无（APPROVED）
- SUMMARY: 任务 4.1 的 `EditorIcon`/`EditorMenuIcon` 内联 data URI 输入、缺失与加载失败线稿/通用兜底、默认对勾保留，以及 `context-menu-register` 宿主 `icon.src` 传递与全名册（含 `terminal`）普通/默认 key 均在边界内正确落地且测试有效；全包 3 项失败已核实仅为 5.1/5.3 承接的旧消费方 `iconUrl` 断言，无其他回归。
- EVIDENCE: task-back/review-4.1.md
