---
VERDICT: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3.md
---

## 评审摘要

任务 1.3 的实现与 design `ContextMenuIconRegistry`（`design.md:497-529`）逐项一致，且全部改动位于 `_Boundary: ContextMenuIconRegistry` 的承载面内：`context-menu-register.ts` 新增 `OPEN_WITH_MENU_ICON_KEY = 'dsh-open-in-editor.open-with'`，并在 `iconEntries()` 末尾追加复用既有通用兜底图形的注册项（`slotComponentOf('', 'regular')` → `EditorMenuIcon` 空 id/regular → `iconOf('')` 返回 `FALLBACK_ICON` 线稿，未新增图片资产），设计要求「或等价线稿」满足；既有编辑器普通/默认变体与复制目录 key 未变，disposer 仍回收注入与全部 key。测试同步了期望 key 集合，新增父动作 key 渲染兜底线稿用例（无 `img`、`svg` viewBox `0 0 16 16`、路径数等于 `iconOf('')`），并保留原有变体与 disposer 回收断言。独立复跑测试与类型检查均通过，无阻塞发现，批准。

## 证据明细

- 真实 diff（工作区未提交，仅 2 个文件，均为任务允许面）：
  - `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`：新增导出 `OPEN_WITH_MENU_ICON_KEY`；`iconEntries()` 在复制目录项后追加 `{ key: OPEN_WITH_MENU_ICON_KEY, component: slotComponentOf('', 'regular') }`；头部与函数 JSDoc 同步描述。与 `design.md:506-508` 规定一致：key 名称、前缀 `dsh-open-in-editor.`、复用空 id/regular 兜底形态、无新图片资产、不改变既有 key、disposer 回收不变。
  - `packages/dsh-open-in-editor/tests/client/components/menu/context-menu-register.spec.ts`：`expectedKeys()` 追加 `OPEN_WITH_MENU_ICON_KEY`；key 集合用例断言字面量 `dsh-open-in-editor.open-with` 并保留 terminal 普通/默认与 copy-path 断言；新增「打开方式父动作 key 渲染通用的兜底线稿」用例；disposer 用例沿用 `expectedKeys().reverse()` 覆盖新 key 回收。
- 兜底图形链路核查：`EditorMenuIcon` regular 分支委托 `EditorIcon`；`iconOf('')` 经 `EDITOR_ICONS[''] ?? FALLBACK_ICON` 返回 `FALLBACK_ICON`（3 条 `stroke` 路径），`querySelectorAll('path').length` 断言与渲染结果一致，证明不是空架子。
- 独立机械验证（评审者自跑，输出落盘 `/tmp/review13-test.log`、`/tmp/review13-typecheck.log`）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1`：RC=0；Test Files 34 passed (34)，Tests 618 passed (618)。
  - `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0；`tsc --noEmit` 无错误。
- 静态检查：diff 中 TBD/TODO/FIXME/HACK/XXX 与密钥/凭据模式 grep 无命中；改动为常量、组件注册与测试，无运行时敏感模式（无 type-only 当值用、无新增依赖）。
- 边界与边界审计：改动文件恰为 `ContextMenuIconRegistry` 承载文件与对应测试；未引入 `SessionMenuContribution` 逻辑、未改共享契约或其它包、未改 `tasks.md`、无跨边界隐藏依赖。与 design `Modified Files`（`design.md:193`）及 `Testing Strategy`（`design.md:696`）落点一致。
- RED 阶段证据：`task-back/impl-1.3.log` 记录实现前 `context-menu-register.spec.ts` 3 failed / 615 passed，失败点为缺少 `OPEN_WITH_MENU_ICON_KEY`（收到 `undefined`），与验收标准直接相关，证据成立。
- 验收标准覆盖：新增父动作 key 与通用线稿注册 ✅；同步测试覆盖新增 key 渲染、既有编辑器普通/默认变体与复制目录 key 不变、disposer 回收 ✅；图标测试与类型检查通过 ✅。
- 发现：无 Critical / Important / Suggestion。仅 FYI：测试对 `iconOf('').d.length` 的断言依赖 `FALLBACK_ICON` 当前 3 条路径，未来其形态变动时该断言需同步，属设计 `Implementation Notes` 已登记风险的常规测试耦合，非缺陷。
