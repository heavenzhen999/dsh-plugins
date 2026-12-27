---
VERDICT: APPROVED
TASK: 6b
RC: 0
---

# 评审 · 任务 6b（需求 6.1 弹窗显示复制行）

## 变更面（自跑 `git status --porcelain` / `git diff`）

`M` 三件属本任务：`packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx`（+4/−4）、
`packages/dsh-git-worktree/tests/client/components/panels/manager-modal.spec.tsx`（+8/−10）、
`packages/dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx`（+142/−0）。
`M packages/dsh-open-in-editor/tests/client/components/menu/open-in-app-menu.spec.tsx`（+60）按派单口径属任务 6 的证据补全，不计入 6b。
`packages/dsh-open-in-editor/src/**`、host、协议、名册、`requirements.md`、`tasks.md` 均零改动（git status 无命中）。

## 逐条结论

1. **需求 6.1 字面成立（链路自读确认，非依测试）**：弹窗调用点 `worktree-manager-modal.tsx:634-644` 只传 `path` + `onError`，`showCopyPath={false}` 已删；同文件 `:58-63` 的 `OpenInAppMenuLikeProps` 接口已无 `showCopyPath` 字段（旧字段与「固定 false」注释一并删除）。门侧 `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx:588-599` 为 `showCopyPath === false ? [] : [复制行]`，即缺省渲染 → 弹窗行菜单现在渲染复制行。契约方向正确，不是只在测试里成立。

2. **删除彻底、无残留（结论：旧说法 0 命中；`grep showCopyPath` 非空，但命中均为新陈述与守卫本身）**：
   - `grep -rn '不需要复制路径行' src tests` → NO_MATCH（旧说法已清）。
   - `grep -rn 'showCopyPath' packages/dsh-git-worktree` **非空**：`src/.../worktree-manager-modal.tsx:53,636`（新注释：恒不传 → 缺省渲染复制行）、`tests/.../manager-modal.spec.tsx:504,508,1283,1296,1297`（负向守卫）、以及 `lib/types/client/components/worktree-manager-modal.d.ts:5,12`（**构建产物**，仍含旧注释「本场景固定 false（管理弹窗行不需要复制路径行）」）。
   - 判定：`lib/` 已被 `packages/dsh-git-worktree/.gitignore:2` 忽略、不跟踪、随构建重生，不构成入库残留。src/tests 的命中是「不传该字段」这一**新裁决**的陈述与断言本体——断言必须点名该键才能钉住「键不得出现」，故 `grep` 归零与派单第 3 条要求的判别力互斥。**「同一事实新旧并存」不成立**：全仓无任何位置再声称弹窗需要 `false`。
   - `grep '三项'` 的唯一 src 命中 `src/client/components/menu/fork-entry-actions.ts:82` 讲的是 `branch ?? 'create'` / `worktree` / `reuseStaged` 三个**字段**的显示，与本裁决无关，非残留。

3. **测试判别力**：
   - `manager-modal.spec.tsx` **无**正向「菜单里出现复制行」断言（`grep copyPath|复制路径` 该文件零命中）；两例（`:493-509`「行内装配」、`:1283-1297`「C1」）改为**精确键集等于 `['onError','path']`** + `expect(props).not.toHaveProperty('showCopyPath')`。不是「只把键从集合里删掉」——是等值断言加显式缺席守卫。
   - 正向覆盖落在 `service-face.spec.tsx` 6.1 组：`:476` 只给 `path` 走契约缺省 → 断言 `[qoder, cursor, menu.item.copyPath]` + `queryByText(vscode)` 为 null；`:491` 按消费方真实姿势（`path` + `onError`）→ 追加 `rows.at(-1)` **行本体**文案 = `menu.item.copyPath`（不只比条数），三件（Qoder 行在 / vscode 行不在 / 末尾复制行）齐备。
   - 判别力成立：把 `showCopyPath={false}` 改回去 → 上述两例红；把菜单门改成 `showCopyPath === true` → 6.1 组红。
   - 结构性说明：弹窗 spec 的 `OpenInAppMenu` 是**替身**（跨 bundle 禁 import 他包实现，见该文件 `:50-57` 纪律），故「弹窗 spec 内正向渲染真实复制行」不可达；正向证据只能落在 open-in-editor 侧的真实服务面。这是既定设计取舍，不是缺口。

4. **无副作用**：`pnpm -C packages/dsh-git-worktree test` → RC=0，`Test Files 40 passed / Tests 939 passed (939)`；`pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 28 passed / Tests 484 passed (484)`；`pnpm -C packages/dsh-git-worktree typecheck` → RC=0（`tsc --noEmit` 无输出）。同名入口无冲突：弹窗 header 复制按钮文案 `managerCopyPath = '复制绝对路径'`（复制仓库根 `cwd`），菜单行文案 `menu.item.copyPath = '复制工作区绝对路径'`（复制该行 checkout 路径）——文案与目标均不同，且 939 例全绿反证无同名查询歧义。

5. **边界**：WITHIN。仅 3 个文件落在 6b 面内，`packages/dsh-open-in-editor/src/**` 零改动，未触碰 host / 协议 / 名册 / `requirements.md` / `tasks.md`。

6. **历史文档（结论：不属应改项，FYI）**：`历史计划归档` 仍记 `showCopyPath={false}`（如 `tasks/queue-status.md:97`、`tasks/fix-review.md:78-79,163`），属**已收口的历史计划与裁决记录**，按本仓「历史不追溯」惯例（`kiro-heaven-custom`「历史 spec 不追溯」、`AGENTS.md` 的 `docs/todo/` 差异登记机制）不回填。若要指向新裁决，正确载体是 `docs/todo/<日期>-<主题>.md` 或本 spec 的 `task-back/`，改写历史计划会毁掉裁决沿革。

## 发现

1. `FYI` — `lib/types/.../worktree-manager-modal.d.ts` 仍留旧注释与 `showCopyPath?: boolean`。属 gitignore 内构建产物、不跟踪，重新构建即消失；若本地排查时读 `lib/` 会看到过时契约，建议排查一律读 `src/`。
2. `Suggestion` — `worktree-manager-modal.tsx:52-54` 措辞「本模块只声明自己用到的两项：`sessionId` 属会话场景，`showCopyPath` 本场景**恒不传**」中，冒号后枚举的恰是**未声明**的两项，与前半句读起来有轻微张力；改成「四项中只声明 `path` / `onError`；`sessionId` 属会话场景、`showCopyPath` 恒不传」会更直。
3. `FYI` — 6.1 组 `:491` 是「消费方真实 prop 姿势」在**真实服务面**上的重放，并未挂载真实 `WorktreeManagerModal`；端到端「弹窗 → 菜单」无单测覆盖，受跨包禁 import 约束，属既定取舍。
4. `FYI` — 复制行文案 `'复制工作区绝对路径'` 在弹窗场景复制的是 worktree checkout 路径而非工作区根，字面与场景略偏；但 6.1 要求「与另两处**同形**」，共用同一行文案正是需求所指，不改。

## 机械检查

- Tests: PASS（gwt RC=0 939/939；oie RC=0 484/484）
- TBD/TODO grep: CLEAN（改动文件无新增占位标记）
- Secrets grep: CLEAN
- Static checks: PASS（gwt typecheck RC=0；oie typecheck 见实现者回执 RC=0，本轮复跑未重复）
- Boundary: WITHIN
- Boundary audit: CLEAN（无隐藏依赖、无跨边界协作新增；消费侧仍走结构类型 + holder 惰性解析，未 import 他包实现）
- RED phase: VERIFIED（diff 方向自证：被删旧断言为「键集恰三项 + `showCopyPath === false`」，新断言在旧代码上必然失败；实现者记 `Tests 2 failed | 937 passed`）

## 一句话总结

弹窗已不再抑制复制行、接口字段与旧说法一并清除，两包 1423 例全绿且正/负向守卫互补，判别力成立；仅余构建产物与措辞类 FYI，不构成阻塞。
