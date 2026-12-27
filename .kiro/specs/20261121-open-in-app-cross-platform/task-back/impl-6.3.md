---
STATUS: DONE
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.md
---

## 变更摘要

- 三份菜单测试的期望值按**组内去重**重算（判据 = 6.1 已落的 `visibleEditorIds`），三处只读同一份结算，各文件零新增去重逻辑。
- 旧口径断言与措辞（位置替代 / 终端族剔除 / 「泛化终端行让位」/「qoder 顶替」）全部就地改写为需求 7 口径，`ROWS_CURSOR_QODER_PENDING_6_3` 具名占位删除、`rowsFor()` 改为「去重后的可见条数 + 1」。
- 夹具按组语义重排：`[CURSOR, QODER]`（同组 → 只留 cursor）改为 `[ZED, QODER]`（无组竞争者，两行都可见）；新增 `ZED_FIXTURE`；三处同形用同一输入 `IDS=[vscode,qoder,cursor,zed,ghostty]` + 记忆 `zed` → `['vscode','zed','ghostty']` / 默认 `zed`。
- 需求 1.4 第三句的行级承接：`已装集合变化在下次装配生效` 扩为「增行 / 减行」三相，卸载后该行不再出现。
- `src/client/components/menu/icon-paths.ts` 删除不可达的 `terminal` 源条目（6.1 FYI 的就地清理；`ICON_TABLE` 由 `EDITOR_ORDER` 重建，该条目从不出现在导出面）。
- `icon.tsx` 未改（图标兜底用例本就绿，无需触碰）；名册、`visible-editors.ts` 判据、tasks.md、design.md 均未改。
- 包级 `test` 634/634 全绿（31 文件）、`typecheck` RC=0、`fmt:check` RC=0。

## 证据明细

### 1. 24 条逐条转绿（基线分布实为 open-in-app 8 / workspace 9 / service-face 7，合计 24；票面写的 8/7/9 仅两处分组对调）

| # | 基线失败用例（简） | 新口径断言 | 结果 |
|---|---|---|---|
| 1 | 卡片结构 · 图标先走图标地址 / 回落线稿 | 夹具 `[cursor,qoder]`（同组）→ `[cursor,zed]`，两行图像 + 主按钮图像、逐行 `error` 后全落线稿 | 绿 |
| 2 | 终端条件剔除 · 成员逐个成行 | 组内去重：`[cursor,ghostty]`，`iterm` 不出行、退役的 `terminal` 行不出现 | 绿 |
| 3 | Qoder 位置替代 · qoder 可用 | `[cursor,vscode,zed,qoder]` → `[vscode,zed]`，`cursor`/`qoder` 均不出行 | 绿 |
| 4 | Qoder 位置替代 · qoder 不可用 | `[cursor,vscode]` → 只留 `vscode`（同组靠前者占位，非「qoder 兜底」） | 绿 |
| 5 | Qoder 位置替代 · 记忆项被隐藏 | 记忆 `qoder` 被去重掉 → 主按钮回落 `vscode` | 绿 |
| 6 | Qoder 位置替代 · 无记忆顶替首个 | 编辑器组唯一已装项 `qoder` → 主按钮 `qoder` | 绿 |
| 7 | Qoder 位置替代 · 默认项走打开路由 | 同上夹具，`POST open-editor` 体 `{editorId:'qoder'}` | 绿 |
| 8 | 语言即时性 | 夹具改 `[cursor]`（去重后仍可见），三档 `t` 源逐帧重算 | 绿 |
| 9 | 服务面 · 四 props | `[vscode,cursor,qoder]` → `[vscode]` + 复制行，`cursor`/`qoder` 零残留 | 绿 |
| 10 | 服务面 · git-worktree 真实调用 | 同上行集合；末尾行确为复制行 | 绿 |
| 11 | 同形 · 共用计算唯一真源 | `EXPECTED=['vscode','zed','ghostty']`；记忆 `zed`→`zed`，记忆 `cursor`（被去重）→`vscode`，无记忆→`vscode` | 绿 |
| 12 | 同形 · 分歧回归 | `['zed','qoder']` → 名册序 `['zed','qoder']`、默认 `zed`（两处同值） | 绿 |
| 13 | 同形 · 工作区行装配 | 编辑器行 == `EXPECTED`，默认态 `zed`，末行为复制行 | 绿 |
| 14 | 同形 · 会话头 vs 服务面 | 行文案 / 选中态 / `iconSrcs` / 兜底 `iconPaths` 逐项相等 | 绿 |
| 15 | 同形 · 工作区行图标 | 三面 `iconSrcs`、`iconPaths` 逐项相等，行组件同源 | 绿 |
| 16 | 零注入门 · 已装集合变化 | 三相：`[cursor]`→2 行、`+zed,+qoder`→3 行（qoder 被去重）、卸载后回 2 行且该行不出现 | 绿 |
| 17 | 内置呈现 · 已装 Qoder | `[zed,qoder]` → `[Zed,Qoder]`（无组竞争才成行，需求 7.7） | 绿 |
| 18 | 内置呈现 · Qoder 与 VSCode | `[cursor,vscode,qoder]` → 只 `[VS Code]`，`Qoder`/`Cursor` 均不出行（需求 7.2） | 绿 |
| 19 | 内置呈现 · Qoder 未装 | 空表 / 探测失败 → 只剩复制行；`[cursor]` → `[Cursor]`，无 Qoder | 绿 |
| 20 | 内置呈现 · 逐属性同形 | `[zed,qoder]` 两行 `rowShape` 相等、aria 各自正确、键盘可达 | 绿 |
| 21 | 内置呈现 · 语言切换 | `[zed,qoder]` zh/en 两语行文案即时重算，dispose 后订阅归零 | 绿 |
| 22 | 内置呈现 · 装配期只探测一次 | `[zed,qoder]` 两次开菜单同一份结果，`GET /editors` 恰好 1 次 | 绿 |
| 23 | 打开接线 · B 工作区行 | `[zed,qoder]` 的 qoder 行 → `{editorId:'qoder', cwd:'/ws/beta'}` | 绿 |
| 24 | 与另两处菜单同形 | 同一 `INSTALLED` + 记忆 `zed`：行 id / 图标地址 / 默认态 == `['vscode','zed','ghostty']` + `zed` | 绿 |

### 2. 三处同形断言逐项相等（去重后）

- 同一输入：`[vscode, qoder, cursor, zed, ghostty]`（编辑器组三项 + 无组项 `zed` + 命令行组 `ghostty`），记忆 = `zed`。
- 结算输出：`visible = ['vscode','zed','ghostty']`、`current = 'zed'`（编辑器组留名册最靠前的 vscode，命令行组留 ghostty）。
- 会话头：`open-in-app-menu.spec.tsx:791-792` 显式钉该字面量，并在 `:796-811` 断言行图像地址 = `iconUrl(visible)`、前缀为本包图标路由、`alt` 恒空。
- 服务面：`service-face.spec.tsx:602` 的 `EXPECTED` 同值，`:607` 默认项 `zed`，`:663-664` 断言服务面与会话头的 `iconSrcs` / 兜底 `iconPaths` 逐项相等。
- 工作区行：`workspace-menu.spec.tsx:1462` 同字面量，`:1481` 默认项 `zed`，`:1473-1484` 行图像地址 == `iconUrl(visible)` 且默认标记只落一行。
- 三处都是**读** `resolveVisibleEditors`，测试文件内零第二套去重/替代逻辑（`visible-editors.ts` 未改）。

### 3. 图标兜底用例（需求 6 第 2 条的客户端承接点）

- `icon.spec.tsx` 15/15 绿：`:135` 图像加载失败改渲染该 id 线稿、`:148` 未知 id 404 → 回**随包** `FALLBACK_ICON`（非空框、非隐藏）、`:162` 任何状态下 `img` 与线稿二者其一恒存在。
- 菜单面同源用例 `open-in-app-menu.spec.tsx:233` 亦绿：编辑器行与主按钮都先 `<img src=iconUrl(id)>`，逐行 `error` 后全部改线稿、`img` 计数归零而每行仍有 `svg path`。
- `icon.tsx` 未改动（兜底分支本就满足）；`icon-paths.ts` 仅删不可达的 `terminal` 源条目，`ICON_TABLE` 键集 ≡ `EDITOR_ORDER` 的既有断言仍绿。

### 4. 票面验收逐条核实

| 票面条目 | 核实 |
|---|---|
| 三处行集合 / 默认态 / 图标面按去重口径重算 | 三份 spec 的期望值全部重算（见 §2），无一处保留旧判据 |
| 图标组件兜底既有用例保持绿 | `icon.spec.tsx` 15/15 + 菜单面 `:233` 绿（见 §3） |
| 三份菜单测试与图标组件测试全绿 | open-in-app 52 / workspace 51 / service-face 19 / icon 15，全部通过 |
| 三处同形断言去重后仍逐项相等 | 三处同一输入同一输出，逐项相等（见 §2） |
| Requirements 5.3 / 5.5 / 6.2 / 7.1 | 5.3 打开失败行内提示（`open-in-app-menu.spec.tsx:521`、`workspace-menu.spec.tsx:1185`）绿；5.5 在飞重复点击忽略（`:560` / `:1215`）绿；6.2 兜底图形（见 §3）绿；7.1 组内去重（§2）绿 |

### 5. 最终门禁（worktree 内，最后一次门禁后代码零改动）

- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 31 passed (31)` / `Tests 634 passed (634)`（基线 24 failed / 610 passed 归零）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit` 无输出）。
- `pnpm fmt:check` → RC=0（569 文件全部符合格式）。
- 自审：三份菜单测试 + `src/client/components/menu/**` 内 `位置替代` / `终端族剔除` / `replacedByQoder` / `PENDING_6_3` / `让位` / `顶替` 命中 **0**；`tests/client/components/menu/**` 内 `skip` / `only` / `TODO` / `FIXME` / `TBD` 命中 **0**。
- 改动文件仅 4 个：3 份菜单 spec + `src/client/components/menu/icon-paths.ts`；无 git 提交。

## 遗留 / CONCERNS

- **6.2 Important（本票未处理，须 8.1 登记）**：两处调用点仍只在挂载 / 装配期各探一次——
  - `open-in-app-menu.tsx:340-351` 的 `useEffect` 依赖数组为 `[]`，同一挂载内反复开卡片不重探；
  - `workspace-menu/mount.ts:244` 在 `install()` 时取一次，`builtinEditors` 为该次装配的快照。
  - api 层（`editors-api.ts:65-79`）已满足「非空才缓存、空表可重试」，但需求 4.2「下次打开**菜单**时重新重新识别」在同一挂载内**不可端到端观察**，只能在重挂载 / 刷新页面后观察。修法属行为改动（探测时机），超出本票 `_Boundary: 菜单测试面, EditorIcon`，故按票面「或显式登记 8.1」路径交主控。
- **6.1 FYI 已就地清理**：`icon-paths.ts` 的 `terminal` 源条目删除（不可达，`ICON_TABLE` 由 `EDITOR_ORDER` 重建），无需 8.1 再登记。
- 需求 1.4 第三句的行级覆盖以「重置模块级缓存 = 刷新页面的新 JS 上下文」模拟（`workspace-menu.spec.tsx:499-527` 的注释已写明该等价关系）。
