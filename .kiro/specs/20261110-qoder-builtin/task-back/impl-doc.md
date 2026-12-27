---
STATUS: DONE
TASK: doc
RC: 0
EVIDENCE: task-back/impl-doc.md
---

## 变更摘要

- 只改两份文档，就地改写、未另加补丁段落；未动 `src/**`、`tests/**`、版本号、`dsh-git-worktree` 包、根 `README.md`、`tasks.md`，未创建提交。
- `packages/dsh-open-in-editor/README.md`：首段 blockquote（补工作区行注入与两处路径口径）、「功能」列表（首条补内置 Qoder 行 + 新增「Qoder 内置行」「两处复制行」两条）、「### 使用」（改写步骤 2、新增步骤 3 讲工作区行菜单）、「### 安全模型」（区分会话头解析与工作区行直接取值）、配置表 `workspaceMenuItems` 说明（`无顺序语义` → 渲染顺序 = 清单顺序）。
- `docs/limits/open-in-editor.md`：在既有小节「已知功能缺口（不修的理由）」末尾并入 4 条（缓存不自愈、无设置开关、无品牌图标、工作区行不继承位置替代），未新造小节。
- 验证：`pnpm fmt` RC=0（仅本任务两份文件变更）、`check-standards.mjs` RC=0、本包测试 28 文件 / 484 用例全绿 RC=0。
- 用户裁决相关：`dsh-git-worktree` 不提版本；其弹窗多一行复制行只在 README 用一句带过（消费 `openInEditorMenu` 缺省 `showCopyPath`），该包文件零改动。

## 证据明细

每条表述对应的实现位置：

- 「Qoder 为内置编辑器、仅由 `qoder` 命令决定」：`src/behaviors/core/editors.ts:35-37`（内置表唯一行 `{ id: 'qoder', command: 'qoder', args: [] }`）、`editors.ts:80-96`（`probe` fail-open；`detect` 对表内每项 `resolveExecutable`，失败即不出现，空表合法）。
- 「顶替 VSCode 的位置、VSCode 行隐藏」：`src/client/components/menu/builtin-editors.ts:112-128`（`base` 中 vscode 的下标处插 qoder）；具体 `119-125`：`vscodeIndex >= 0` → 在 vscode 下标处插 `qoder` 并 `filter` 掉 `vscode`。
- 「未安装时行为与旧版一致（Qoder 不出现、VSCode 行仍在）」：`builtin-editors.ts:116`（`editors` 无 qoder → 返回 `apps` 原样同引用），故 `visible` 与旧版一致（`open-in-app-menu.tsx:431-434`、`workspace-menu/rows.tsx:183-189`）。
- 「VSCode 不在名册时落 Cursor 之后、Cursor 也不在则列首位」：`builtin-editors.ts:126-127`（`cursorIndex >= 0 ? cursorIndex + 1 : 0`）。
- 「两个菜单都有 Qoder 行」：会话头 `open-in-app-menu.tsx:555-578`（`visible` 逐项渲染，含 qoder）；工作区行 `workspace-menu/rows.tsx:178-192`（`visibleWorkspaceItems` 过合并结果 + `app:qoder` 按可用性前置过滤）。
- 「会话头菜单复制当前会话工作区路径」：`open-in-app-menu.tsx:412-421`（`resolveWorkspacePath({ path, sessionId })` → `resolvedPath`）、`:513-531`（`copyPath`）、`:687-689`（`copyPath(resolvedPath)`）。
- 「工作区行菜单复制被点条目自身路径」：`workspace-menu/mount.ts:141`（`cwd: workspace.path`）、`rows.tsx:95-101`（`COPY_PATH_ITEM` 分支 → `path={props.cwd}`）。
- 「两处复制行恒在、成功关菜单、失败行内提示并保持打开」：`open-in-app-menu.tsx:588-599`（`showCopyPath !== false` 缺省渲染）、`:519-529`（成功 `setOpen(false)`；失败 `setCopyPath` 文案保持打开）；`rows.tsx:190-192`（可见行末尾恒追加 `copy-path`）、`:315-331`（同语义）。
- 「复用本菜单的消费方同样带复制行」：`packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:53-54、636`（恒不传 `showCopyPath`，按缺省渲染）。
- 「工作区行按清单顺序渲染（过滤保序）」：`rows.tsx:185-189`（`items.filter(...)` 保持配置顺序，未按合并结果重排）、`:192`（末尾追加复制行）。
- 「注入需 `showWorkspaceMenu` 打开且清单非空」：`workspace-menu/mount.ts:155`（`deps.enabled()`）、`:158`（`normalizeItems(deps.items()).length === 0` → 零注入）。
- 「探测缓存不自愈、仅成功写缓存、并发单飞、可重置」：`builtin-editors.ts:60-71`（模块级 `editorsCache` / `editorsInFlight`，成功才写、失败返回 `[]` 不写缓存允许重试）、`:91-94`（`resetBuiltinEditorsCache`）；两菜单共享同一份缓存：`mount.ts:100-104` 注释 + `open-in-app-menu.tsx:401` 同调 `loadBuiltinEditors`。
- 「无设置开关」：配置面只有 `showMenuItems` / `customCommands` / `showWorkspaceMenu` / `workspaceMenuItems`（README 配置表；`src/index.ts:63` 注册门仅这两个布尔），Qoder 是否出现不经任何配置键。
- 「无品牌图标、图标走官方路由」：`src/client/components/menu/apps-api.ts:43-46`（`${OPEN_IN_APP_ICON_PREFIX}/${appId}`，本包无品牌资源）；会话头兜底 `open-in-app-menu.tsx:561-575` → `FallbackIcon`（`:182-192` 通用 app 方块）；工作区行 `rows.tsx:214-231`（`<img>` `onError` 仅 `display = 'none'`，`232-245` 的通用 SVG 只用于 `cmd:` 行）。
- 「Qoder 行文案随语言切换」：`src/client/components/menu/app-labels.ts:74-76`（第 35 项追加 `qoder`）、`:79-86`；显示名 `src/client/i18n/index.ts:167-168、210`（`app.qoder` = `Qoder`）。
- 「错误反馈复用既有 9 码、SSH 拒绝」：`src/shared/protocol.ts:91-101`（9 值不变）、`editors.ts:97-119`（`entry-not-found` / SSH → `launch-failed` / `command-not-found` / `spawn-failed`）。
- 验证原始输出：`.kiro/specs/20261110-qoder-builtin/task-back/impl-doc.log`（`pnpm fmt` RC=0；`check-standards.mjs` RC=0「19 个族登记」；本包测试 `Test Files 28 passed (28)` / `Tests 484 passed (484)`；`git status` 仅本任务两份文件）。需求章节对齐：需求 1.1–1.4、2.1–2.4、3.1–3.5、4.1–4.4；design.md「需求可追溯性」「组件与接口 · 使用点」「错误处理」。

## 整改记录（评审 Suggestion ①②④）

评审留 5 条 Suggestion，本次只处理与准确性 / 体例直接相关的 ①②④；③（主按钮回落未记）与 ⑤（沿革测试矩阵 FYI）按裁决不动。仍未改 `src/**`、`tests/**`、版本号、`packages/dsh-git-worktree/**`、根 `README.md`、`tasks.md`，未创建提交。全部为就地改写，未新增小节。

### ① README `## 配置` 示例不再用自定义命令演示 Qoder

- 改法：`workspaceMenuItems` 增 `app:qoder` 一行；`cmd:Qoder` + `customCommands: [{ name: Qoder, command: qoder }]` 换成 `cmd:nvim` + `{ name: nvim, command: nvim, args: ['{path}'] }`（换用不与内置编辑器重名的对象）；示例块后补一句说明——`app:qoder` 直接引用内置行，**不需要**再在 `customCommands` 里登记同名命令，再登记只会多出一条同名命令行。
- 代码依据（`app:qoder` 是合法条目写法）：`src/client/components/workspace-menu/rows.tsx:196-199`（`parseItem` 认 `app:<appId>`，仅 id 为空才丢弃）；同文件 `:6-7` 模块头注（内置编辑器的 `app:` 条目即本期的 `app:qoder`，走本包 `/open-editor`，其余 `app:` 走官方路由）、`:124-131`（按 `kind` + `id === QODER_ID` 分流）；`:187`（`app:qoder` 另按可用性过滤，未装不渲染）。
- 冲突事实：`cmd:<name>` 按 `customCommands[].name` 定位（README 配置表；`normalizeItems` 产 `kind: 'cmd'` 后由 `runCustomCommand` 执行），故旧示例会同时得到内置 Qoder 行与同名命令行；且旧示例完全没出现 `app:qoder`——它是工作区行 Qoder 的唯一入口。内置 id 只有 `qoder`：`src/behaviors/core/editors.ts:34-37`（`BUILTIN_EDITORS` 唯一行 `{ id: 'qoder', command: 'qoder' }`）。

### ② README 功能列表「两处复制行」补零注入门限定

- 改法：`在注入行末尾同样恒有一条` → `在注入生效时（showWorkspaceMenu 打开且 workspaceMenuItems 非空）于注入行末尾有一条`，并补「注入整段不发生（开关关或清单为空）时这条复制行也不出现」。
- 代码依据：`src/client/components/workspace-menu/mount.ts:155`（`deps.enabled()` 为假 → 零注入）、`:158`（`normalizeItems(deps.items()).length === 0` → 零注入，注释明确「零注入门按配置清单判，不是过滤后的可见行」）、`:126-141`（复制行只在注入成功路径的 `renderRows` 里产出）；`rows.tsx:190-192`（可见行末尾追加 `copy-path`，注释同口径：清单为空时这一行也不会出现）。
- 一致性：`### 使用` 步骤 3（README:65）与 limits 条目已写该前置条件，本次让功能 bullet 与两者同口径。

### ④ limits 第 4 条补 VSCode 两处隐藏 + 不修的理由

- 改法：该条内补一句「**VSCode 行在两处菜单都会因 Qoder 可用而隐藏**」并给出机制——工作区行同样取 `mergeBuiltinEditors` 的合并结果，`qoder` 可用时 `vscode` 已被摘除，故清单里写了 `app:vscode` 也不渲染；并按该节既有体例补括注「理由」（清单的排序与取舍权归用户显式配置，注入层只做可用性过滤、不重排；再套一次「顶替」会让同一份清单在两张菜单里顺序不一致，用户无从预期——位置替代只是会话头那份固定官方名册的副作用，不修）。
- 代码依据：`src/client/components/menu/builtin-editors.ts:112-128`（`:116` 无 qoder → 原样同引用返回；`:119-125` 有 qoder → 在 vscode 下标插 qoder 并 `filter` 掉 vscode；`:126-127` vscode 不在 → 落 cursor 之后 / 列首）；`workspace-menu/rows.tsx:182-189`（`visibleApps` 取自合并结果 → `app:vscode` 被过滤；`:187` 另按可用性保留 `app:qoder`）；会话头同调合并：`src/client/components/menu/open-in-app-menu.tsx:29、427-434`。
- 体例对齐：该节标题即「已知功能缺口（不修的理由）」，其余条目均带括注理由（如 limits:35），本条此前缺理由子句。

### 验证（原始输出：`task-back/impl-doc2.log`）

- `node scripts/check-standards.mjs` → RC=0（`check:standards通过（19 个族登记）`）
- `pnpm -C packages/dsh-open-in-editor test` → RC=0（`Test Files 28 passed (28)` / `Tests 484 passed (484)`）
- `pnpm fmt` → RC=0；其后 `git status --porcelain` 仍只有 `M docs/limits/open-in-editor.md`、`M packages/dsh-open-in-editor/README.md`（fmt 未越界改文件；`.kiro/.../impl-doc*.md` 与 `*.log` 为跟踪外产物）
- 沿革矩阵行 README:49（19 文件 / 265 用例 · v0.9.0 实测）未改动。
