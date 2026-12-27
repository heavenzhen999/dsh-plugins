---
VERDICT: APPROVED
TASK: doc
RC: 0
EVIDENCE: task-back/impl-doc.md
---

## 变更摘要

- 只改 `packages/dsh-open-in-editor/README.md` 与 `docs/limits/open-in-editor.md`（`git status --porcelain` 仅此两项 + 回执 `impl-doc.md`），未动 `src/**`、`tests/**`、版本号、`packages/dsh-git-worktree/**`、根 `README.md`、`tasks.md`。
- 逐条把新增表述与实现对照：全部属实，无一处与代码不符（见证据明细）。
- 体例：README 并入既有「功能」列表 / 「### 使用」步骤 / 「### 安全模型」 / 配置表；limits 并入既有「已知功能缺口（不修的理由）」小节，未另开孤立段落。
- 新旧并存：`grep -ni` 两份文档无「Qoder 未支持 / 不支持 / 尚未」类旧说法；沿革测试矩阵行（README:49）未被改动。
- 门禁：`node scripts/check-standards.mjs` RC=0（19 个族登记）；`pnpm -C packages/dsh-open-in-editor test` RC=0（Test Files 28 passed / Tests 484 passed）。
- 5 条 Suggestion（非阻塞）：配置示例仍用 `cmd:Qoder` 演示、复制行「恒有一条」缺零注入限定、主按钮回落未写、limits 第 4 条缺「理由」子句与 VSCode 隐藏未提、沿革矩阵行为 FYI。

## 证据明细

### 1 事实核对（逐句 → 实现）

| 新增表述 | 实现位置 | 结论 |
| --- | --- | --- |
| 存在可执行 `qoder` 时 Qoder 出现、位置 = VSCode 在名册中的位置并顶替 VSCode 行 | `src/behaviors/core/editors.ts:35-37`（内置表唯一行）、`:80-96`（`probe` fail-open，`detect` 失败即不出现）；`src/client/components/menu/builtin-editors.ts:112-128`（`vscodeIndex = base.indexOf(vscode)`，`filter` 掉 vscode 后在同一下标插 qoder） | 相符 |
| VSCode 行只在 Qoder 不可用时可见 | `builtin-editors.ts:116`（无 qoder → 返回 `apps` 同引用）；`open-in-app-menu.tsx:431-434`、`workspace-menu/rows.tsx:183-189` | 相符 |
| VSCode 不在名册 → 落 Cursor 之后；Cursor 也不在 → 列首位 | `builtin-editors.ts:126-127`（`cursorIndex >= 0 ? cursorIndex + 1 : 0`） | 相符 |
| `qoder` 不可用时行为与旧版一致 | `builtin-editors.ts:116`；`rows.tsx:187`（`app:qoder` 另按可用性过滤，未装不渲染） | 相符 |
| 只由 PATH 探测决定，无设置开关 | 配置面仅 `showMenuItems`/`customCommands`/`showWorkspaceMenu`/`workspaceMenuItems`（`src/shared/config.ts:25-60`、`src/behaviors/config.ts:57-58`、`src/index.ts:63`） | 相符 |
| 会话头菜单复制当前会话工作区路径，打开 = 复制同一口径 | `open-in-app-menu.tsx:380`（`resolvedPath`）、`:438`、`:641`（打开用 `resolvedPath`）、`:687-689` → `:513-531`（`copyPath(resolvedPath)`） | 相符 |
| 工作区行菜单复制被点条目自身路径，且不做 `session-path` 解析 | `workspace-menu/mount.ts:141`（`cwd: workspace.path`）、`rows.tsx:75`、`:95-101`、`:319` | 相符 |
| 复制成功关菜单；失败行内当前语言提示并保持打开（两处） | `open-in-app-menu.tsx:517-529`（成功 `setOpen(false)`，失败 `setCopyError(t('copyPath.failed'))` 不关）、`rows.tsx:315-331` | 相符 |
| 复用 `openInEditorMenu` 的消费方不传 `showCopyPath`，按缺省同样带复制行 | `open-in-app-menu.tsx:57`（prop 缺省即渲染，`:588-599`）；`packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:52-54、633-636`（恒不传、只传 `path`） | 相符 |
| 工作区行菜单按 `workspaceMenuItems` 清单顺序（过滤保序）渲染，Qoder 在其原位置 | `rows.tsx:178-192`（`items.filter` 保序，末尾追加 `copy-path`） | 相符（README 配置表同步由「无顺序语义」改为「渲染顺序 = 清单顺序」） |
| 注入需 `showWorkspaceMenu` 打开且清单非空；清单为空则注入整段不发生、复制行随之不出现 | `mount.ts:155`（`deps.enabled()`）、`:158`（`normalizeItems(...).length === 0` 早退）、`:126-141`（只在注入成功路径渲染） | 相符 |
| 探测缓存不自愈（模块级缓存、仅成功写缓存、两处菜单共享、同屏一次请求、需刷新或 `resetBuiltinEditorsCache`） | `builtin-editors.ts:60-71`（`editorsCache`/`editorsInFlight`）、`:91-94`（reset）、`mount.ts:100-104`、`open-in-app-menu.tsx` 同调 `loadBuiltinEditors` | 相符 |
| 无品牌图标：图标走 `/open-in-app/icon/qoder`；取不到时会话头退回通用 app 方块、工作区行只 `display:none` | `apps-api.ts:19,43-46`；会话头 `open-in-app-menu.tsx:561-575` → `:182-192`（`FallbackIcon`）；工作区行 `rows.tsx:214-231`（`onError` 仅隐藏 `<img>`），`:232-245` 的通用 SVG 只服务 `cmd:` 行 | 相符 |
| 打开/复制路径、SSH 拒绝、错误码不新增 | `editors.ts:97-119`（`entry-not-found` / SSH → `launch-failed` / `command-not-found` / `spawn-failed`）；`shared/protocol.ts` 9 码不变 | 相符（README 安全模型段落亦相符） |

结论：新增说法与实现逐条对齐，**无 Important/Critical 级事实错误**。

### 2 既有体例

- README：首段 blockquote 改写、功能列表首条扩展 + 两条新条目（作为既有列表的后续项）、`### 使用` 步骤 2 改写 + 步骤 3 新增、`### 安全模型` 单句补充分号、配置表 `workspaceMenuItems` 单元格内改；无孤立新小节。
- limits：4 条新条目全部并入既有 `## 已知功能缺口（不修的理由）`（第 32–35 行既有条目之后），未新造小节，形态与既有「要点 + 括注理由」一致。

### 3 无新旧并存

- `grep -ni "未支持|不支持|暂无|尚未"`：仅命中第 32–33 行原有的 shell 语义 / 占位符限制（与本 feature 无关），无 Qoder 旧说法。
- 唯一「旧做法」残留：README `## 配置` 的 YAML 示例仍用自定义命令演示 Qoder（见 Suggestion 1）。

### 4 沿革行

- README:49「19 个文件 / 265 用例（v0.9.0 实测，2026-09-19）」未被改动（diff 无此段），符合任务要求。

### 5 门禁与边界

- `node scripts/check-standards.mjs > /tmp/review-doc-std.log 2>&1` → `RC=0`，`check:standards通过（19 个族登记）`。
- `pnpm -C packages/dsh-open-in-editor test > /tmp/review-doc-test.log 2>&1` → `RC=0`，`Test Files 28 passed (28)` / `Tests 484 passed (484)`。
- 占位标记 / 密钥抽查：两份文档无 `TBD|TODO|FIXME|HACK|XXX`，无凭据。
- 边界：`git status --porcelain` = `M docs/limits/open-in-editor.md`、`M packages/dsh-open-in-editor/README.md`、`?? .kiro/specs/20261110-qoder-builtin/task-back/impl-doc.md`（回执产物）。

### 6 Findings（Suggestion）

1. **README `## 配置` 示例（行 138–151）仍以自定义命令演示 Qoder**：`workspaceMenuItems: [app:cursor, cmd:Qoder]` + `customCommands: [name: Qoder, command: qoder]`。照抄会同时得到内置 Qoder 行与同名自定义命令行；示例亦未出现 `app:qoder`（工作区行 Qoder 的唯一入口）。建议示例改用 `app:qoder`，自定义命令示例换用别的名字或命令。
2. **README 功能列表「两处复制行」条**称「在注入行末尾同样恒有一条」，未带零注入门限定：默认 `workspaceMenuItems: []` 时工作区行菜单一条注入行都没有（`mount.ts:158`）。`### 使用` 步骤 3 与 limits 条目已说明该前置条件，建议 bullet 内补「注入生效时」。
3. **主按钮回落未记**：Qoder 顶替 VSCode 后，记忆中的 VSCode 不在可见列表 → 主按钮回落可见列表首项（`open-in-app-menu.tsx:446`，需求 5.1/5.2）。属本 feature 引入的用户可见变化，README `### 使用` 未提，建议补一句。
4. **limits 「工作区行菜单不继承 Qoder 的位置替代」条**只讲顺序，未说明「VSCode 行在两处仍会因 Qoder 可用而隐藏」（`rows.tsx:183-189`，需求 1.2），易被读成工作区行仍显示 VSCode；且该条未给「不修的理由」子句，与该节其余条目（均带括注理由）略异。
5. **FYI**：README:49 测试矩阵现为 28 文件 / 484 用例的上一轮实测数（已标注 v0.9.0 与日期，不构成误导），本任务按沿革处理未改，符合要求。

## 复评（整改后）

范围：只复评 Suggestion ①②④（③⑤ 按原判不处理）。证据 = 实读 `git diff` + 实现对照；门禁重跑：`check-standards.mjs` RC=0（19 个族登记）、本包 test RC=0（28 文件 / 484 用例）；`git status --porcelain` 仍只有两份文档（另两份 task-back 回执）。

### ① README 配置示例：已落地

- 现状：`workspaceMenuItems: [app:cursor, app:qoder, cmd:nvim]`，`customCommands: [{ name: nvim, command: nvim, args: ['{path}'] }]`。
- `app:qoder` 写法被实现接受：`rows.tsx:196-199`（`parseItem` 认 `app:<appId>`，id 非空即有效）、`rows.tsx:187`（`app:qoder` 仅按可用性过滤）、`rows.tsx:124-131`（`app:qoder` 分流到 `/open-editor`）、`editors.ts:95-119`（id 须属内置表 `qoder`）。
- 不再与内置行冲突：示例中已无名为 Qoder 的自定义命令条目；`cmd:nvim` 指向示例里真实登记的 `nvim` 条目（`cmd:<commandName>` 按名匹配）。
- 追补说明句与实现一致：另登记同名自定义命令确实会多出一条独立的 `cmd:` 行，与内置行不合并。
- 配置键名/类型与 `src/shared/config.ts:19-33`、`src/behaviors/config.ts:55-58` 一致（两个 boolean、`customCommands` array、`workspaceMenuItems` string[]），未凭空造键。
- 遗留（Suggestion，本次整改引入的示例层脱节）：`## 新增命令`（行 112–117）仍写 `/open Qoder` / `/open Qoder "/tmp"`，而示例配置已不再登记名为 Qoder 的条目；建议改为 `/open nvim`，或加一句「条目名以你的 `customCommands` 为准」。`/open` 表本身写明「用已配置的自定义命令条目」，故不构成事实错误，非阻塞。

### ② 零注入门限定（README「两处复制行」条）：已落地

- 现文：「注入生效时（`showWorkspaceMenu` 打开且 `workspaceMenuItems` 非空）于注入行末尾有一条……注入整段不发生（开关关或清单为空）时这条复制行也不出现」。
- 与实现完全对齐：`register.ts:87`（`enabled: value?.showWorkspaceMenu !== false`，默认 true、仅显式 false 关闭）→ `mount.ts:155`；`mount.ts:158`（`normalizeItems(deps.items()).length === 0` 早退）→「清单非空」；`rows.tsx:190-192` → 只在可见行末尾追加复制行。配置项名未写错、门未多写也未漏写。
- 边角（不需改）：清单只剩非法前缀时 `normalizeItems` 得空数组、注入同样不发生；文档「清单非空」按「有效条目非空」读即可，与 `### 使用` 第 3 步、limits 同口径。

### ④ limits 第 4 条补句 + 理由：已落地

- 新增事实句「VSCode 行在两处菜单都会因 Qoder 可用而隐藏……清单里写了 `app:vscode` 也不渲染」与实现一致：会话头 `open-in-app-menu.tsx:427-434`、工作区行 `rows.tsx:182-189` 均以 `mergeBuiltinEditors` 输出为准，`builtin-editors.ts:112-128` 在 qoder 可用时摘除 vscode。
- 「理由」与实际一致：工作区行只把合并结果当集合用（`rows.tsx:183` `new Set(...)`），顺序取自配置清单，故「位置顶替」只对会话头那份固定官方名册生效；文字含「不修」，符合该节「已知功能缺口（不修的理由）」体例，且留在既有 bullet 内、未新造小节。

### 复评结论

①②④ 均按原意见正确落地，未引入新的事实错误或新旧并存；仅新增一条示例层 Suggestion（`/open Qoder` 与示例配置脱节），非阻塞。最终 VERDICT: APPROVED。
