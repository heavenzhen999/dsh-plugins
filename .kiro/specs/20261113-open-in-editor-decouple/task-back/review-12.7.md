---
STATUS: DONE
TASK: 12.7
RC: 0
EVIDENCE: task-back/review-12.7.md
---

## 评审摘要

- VERDICT: APPROVED（0 Critical / 0 Important / 3 Suggestion / 2 FYI）。
- 机械：包内套件 488/488 绿（`/tmp/t-12.7.log`，18:05:39，晚于最后一次文件改动 18:05:28）；`tsc --noEmit` RC=0；`oxfmt --check` 三文件 RC=0；TBD/SECRETS CLEAN。
- 边界：仅 3 个既有测试文件 + `task-back/{icons-manual,impl-12.7}.md`，源码零改动，在 `_Boundary: 集成面（三处菜单）_` 内。
- 自证性成立：硬期望 `['cursor','qoder','zed']` 可由名册（`cursor`:86、`vscode`:87、`zed`:90）+ 终端族剔除（`ghostty`）+ qoder 顶替 vscode 位独立推出，不是照抄当前输出；三处投影都比同一份 `resolveVisibleEditors` 输出，service-face 在渲染前 `expect(shared.visible).toEqual(EXPECTED)` 硬钉。
- 共用点核实：三处均走 `resolveVisibleEditors` + `EditorIcon`（`open-in-app-menu.tsx:370,440`；`rows.tsx:186,203`；`client/index.ts:182` → 同一 `OpenInAppMenu`）。
- 人工核验可信：三张 PNG 真实存在、128×128 RGBA，本人 `read_image` 复核确为 VS Code / Finder / Terminal 应用自身图标，与 md 逐项描述一致；`xcode-select -p` = CommandLineTools、Qoder 未装，md 如实记缺项，未伪造五行全绿。
- Suggestion：631 行默认态期望依赖同组 600 行 it；「截图落 md」未真正落盘，只留 `/tmp` 路径与描述且 `extract.ts` 未入库；`impl-12.7.md` 的 `EVIDENCE` 指向自身。
- RED：N/A（本票零源码改动的集成/证据票，无行为可先红）。

## 证据明细

### 边界与 diff

`git status --porcelain -uall`：

```
 M packages/dsh-open-in-editor/tests/client/components/menu/open-in-app-menu.spec.tsx
 M packages/dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx
 M packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu.spec.tsx
?? .kiro/specs/20261113-open-in-editor-decouple/task-back/icons-manual.md
?? .kiro/specs/20261113-open-in-editor-decouple/task-back/impl-12.7.md
```

`git diff --stat`：3 files changed，95 insertions(+)，7 deletions(-)。无 `src/**` 改动。

### 断言自证性逐条

- `service-face.spec.tsx:598` `EXPECTED = ['cursor','qoder','zed']`；`:635` 渲染前 `expect(shared.visible).toEqual(EXPECTED)`。
- 该期望与名册一致：`EDITOR_ORDER` = `cursor`(86) → `vscode`(87) → `zed`(90)，`ghostty`(108) 属 `TERMINAL_FAMILY`；`mergeBuiltinEditors` 把已装的 qoder 合入 vscode 原位。
- `:642/:656` 两处行文案 == `shared.visible.map(tOf)`；`:647` 会话头图像地址 == `[...shared.visible.map(iconUrl), null]`；`:659-660` 服务面 == 会话头。
- 默认态硬期望在同组 `:603`（`shared.current === 'zed'`）与 `:605-607`（替代层隐藏记忆 → 回落首个）覆盖同一输入。
- 工作区行：`workspace-menu.spec.tsx:1444` `INSTALLED` 五 id，`:1447` `expect(shared.visible).toEqual(['cursor','qoder','zed'])`、`:1450` `expect(shared.current).toBe('qoder')` 为本文件内独立硬期望；行 id / `aria-label` / `data-default` 逐项与 shared 比。
- 会话头：`open-in-app-menu.spec.tsx:773` 起，`:779` 行文案、`:790` 图像地址、`:796` `expect(shared.current).toBe('zed')`、`:800` 唯一选中行、`:806-809` 全部 `<img>` 前缀与 `alt=''`。
- 三处都是「与同一份 shared 投影比」，不是「三处互比」；即使三处同时偏移，`EXPECTED` / `current` 硬断言会红。

### 三处共用点（源码，未改动）

- `src/client/components/menu/open-in-app-menu.tsx:370` `resolveVisibleEditors(installed ?? [], readRememberedApp())`；`:440` `<EditorIcon id={id} size={18} />`；`:503` 主按钮 `size={15}`。
- `src/client/components/workspace-menu/rows.tsx:186` `resolveVisibleEditors(editors, remembered)`（`visibleWorkspaceItems`），`:188` `isDefault: id === current`；`:203` `<EditorIcon id={editorId} size={14} />`。
- `src/client/index.ts:182` 服务面 `createOpenInEditorMenuFace(...)`；该包装层内部渲染同一 `OpenInAppMenu`（`open-in-app-menu.tsx:259,297`），并非另算一份行集合。
- `src/client/components/menu/icon.tsx:53` 单一 `EditorIcon`，`:60` `src={iconUrl(id)}`，失败回落 `icon-paths` 线稿；`editors-api.ts:98` `iconUrl`。

### 人工核验（可复核）

- `/tmp/icons-check/vscode.png`、`finder.png`、`terminal.png` 均在；`file` 报 128×128 8-bit RGBA，`sips` 复核 128×128。
- 本人 `read_image`：vscode = 白底圆角 + 蓝色折叠翅膀 V；finder = 蓝色圆角 + 双色笑脸；terminal = 黑色圆角 + 白色 `>_`。与 `icons-manual.md` 第 13/16/17 行描述逐项一致，确为应用自身图标，非线稿。
- 本机事实核对：`xcode-select -p` → `/Library/Developer/CommandLineTools`（Xcode.app 存在但该行按 12.2 不出现）；`/Applications/Qoder*.app` 不存在、`which qoder` 为空。md 第 14/15 行如实记「不可执行 / 缺项」，未补造。
- `extract.ts` 调 `makeEditorRuntime(..., { platform: 'darwin' })` + `makeIconStore(...).load(id)`，与 host 图标端点同一实现，取图链路可信。

### 机械检查

- 测试：读落盘证据 `/tmp/t-12.7.log`（`RC=0`；`Test Files 27 passed (27)`、`Tests 488 passed (488)`）；证据时间 18:05:39 晚于三个 spec 的最后改动 18:05:28 / 18:03:59，按「新鲜」判据有效，未重跑。
- 类型：`pnpm -C packages/dsh-open-in-editor exec tsc --noEmit` → RC=0（`/tmp/rev127-tsc.log`）。
- 格式：`pnpm exec oxfmt --check <三文件>` → RC=0。
- 占位标记 / 密钥：三文件 grep `TBD|TODO|FIXME|HACK|XXX` 与 `api[_-]?key|secret|token|password|bearer` 均 CLEAN。

### 非阻塞建议

1. `service-face.spec.tsx:644` 的 `selectedText() == tOf(shared.current!)` 属同源自证；本 it 内未钉 `shared.current === 'zed'`，依赖同 describe `:603` 的硬期望。建议把该硬期望下沉到本 it（一行）。
2. 票面写「五行结论与截图落 `task-back/icons-manual.md`」，实际只落了路径 + 尺寸 + 内容描述，PNG 与 `extract.ts` 都在易失的 `/tmp`；建议把提取命令写进 md（可复现）或按仓库二进制策略把 PNG 收进 `task-back/`。
3. `impl-12.7.md` 的 `EVIDENCE` 指向自身，建议改为 `task-back/icons-manual.md` 或落盘日志路径。
4. FYI：service-face 的「会话头 vs 服务面」是同一 `OpenInAppMenu` 的两次渲染（包装层等价性），真正的独立渲染路径（`rows.tsx`）由 `workspace-menu.spec.tsx` 覆盖，两者合起来才构成「三处」。
5. FYI：三处都调用同一 `resolveVisibleEditors`，测试以同一函数输出为期望，属构造性相等；若将来有人把某处改成「另算一份但算法相同」，本组断言不会变红。这是共用点测试的固有边界，不影响本票验收（票面要求的正是三处取同一点）。
