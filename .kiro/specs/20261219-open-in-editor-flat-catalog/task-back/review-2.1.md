---
VERDICT: APPROVED
TASK: 2.1
EVIDENCE: task-back/review-2.1.md
---

## 机械检查

- 工作区状态：`git status --porcelain` 仅 17 个已跟踪改动——源码 4 个（`src/shared/editor-catalog.ts`、`src/host/behaviors/locator.ts`、`src/client/menu/icon-paths.ts`、`src/client/i18n/index.ts`）与测试 13 个（`locales` / `app-labels` / `editors-api` / `icon` / `open-in-app-menu` / `service-face` / `visible-editors` / `workspace-menu-contribution` / `editors-core` / `locator` / `routes/editors` / `shared/editor-catalog` / `protocol`），另有未跟踪的 `task-back/impl-2.1.md`；无 `tasks.md` 改动，未提交。
- 单元测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC 0，`Test Files 34 passed (34)`、`Tests 597 passed (597)`。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC 0（`tsc --noEmit`）。
- 仓库门禁：`node scripts/check-repo.mjs` → RC 0（`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 占位标记 / 密钥：本包 `src` / `tests` 检索 `TBD|TODO|FIXME|HACK|XXX` 与密钥模式均无匹配；`git diff --check` RC 0。
- 运行时敏感静态检查：本次仅新增纯数据分支（`fixed` 定位器）与月录/文案数据，无新增依赖、无 type-only 值引用、无未解析全局；typecheck 与全包测试实测通过。
- RED 阶段：`task-back/impl-2.1.log` L1–L1892 记录 RED 命令 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`，`Test Files 10 failed | 24 passed (34)`、`Tests 37 failed | 560 passed (597)`、RC=1，失败项含名册 35 项/官方顺序、`terminal` 专属线稿、`fixed` 定位器与 `terminal` 标签等；中间绿测（L1902 起）随后只剩旧分组胜者预期，与状态报告一致。

## 判断检查

1. **名册 35 项与顺序（需求 1.1）**：脚本核对 `EDITOR_ORDER` 为 35 项、无重复、末位 `qoder`（索引 34）、`cursor` 索引 3 在 `vscode` 索引 4 之前、`terminal` 索引 29；前 34 项与测试自持的官方 34 项副本（`cursor` 在 `vscode` 前、含 `terminal`）逐项相等且 `Object.isFrozen`。`cursor`/`vscode` 的规格随 id 一起对调（`Cursor.app`/`Cursor.exe`/`cursor.desktop` 归 `cursor`，`Visual Studio Code.app`/`code.exe`/`code.desktop` 归 `vscode`），未错配数据；其余 32 项规格 diff 为零。
2. **macOS `terminal` 固定定位器（需求 1.4）**：`terminal` 规格仅声明 `darwin: [{ kind: 'fixed', bundlePath: '/System/Applications/Utilities/Terminal.app' }]`、`args: [PATH_TOKEN]`，`win32`/`linux` 未声明；`Locator` 联合与 `labelOf` 增加 `fixed`，`attempt` 直接返回 `{ kind: 'bundle', path: locator.bundlePath }`（不探测文件系统），`launchOf` 沿用既有 darwin bundle 分支产出 `open -a <bundle> <args>`，`iconOf` 按 `.app` 后缀产出 `{ kind: 'app-bundle', path }`。测试三层覆盖：`locator.spec.ts` 断言 darwin 命中 `bundle`、启动形态、图标来源且 `expectNoProbes` 全零，win32/linux 返回 `{ ok:false, tried: [] }` 且零探测；`editors-core.spec.ts` 断言运行时 `launch('terminal', '/ws/terminal')` 实际调用 `open -a ... /ws/terminal`、解析值为固定包路径且未以 `exists` 探测该包路径；`editor-catalog.spec.ts` 断言仅 darwin 声明、`fixed` 路径字面值及 win32/linux 未声明。
3. **线稿 / 中英文案 / 派生标签覆盖 35 项（需求 3.4 / 5.2）**：`icon-paths.ts` 新增 `terminal` 形状（`TERMINAL_BOX` + 提示符路径），测试断言 `EDITOR_ICONS` 键集与名册逐项相等、35 项均可绘制、每项与 `FALLBACK_ICON` 不同形，且 `terminal` 具专属线稿。`i18n` 的 `KEY`/`zh`/`en` 增加 `app.terminal`（zh `终端`、en `Terminal`），测试按 34 项官方文案逐字镜像 + `app.qoder` 锁定 35 项键集、中英文键集对称且全部落在字典内。`app-labels` 由 `EDITOR_ORDER` 派生 35 项 `app.<id>` 键，测试锁定前 34 项官方顺序 + 末位 `qoder`、`appLabelKeyOf('terminal') === 'app.terminal'`、35 项键在 zh/en 均存在。状态报告所称 35 项覆盖率属实。
4. **旧分组消费者与边界遵守**：源码仅改上述 4 个文件，未提前删除或改造 6.1 退役面——`EditorGroup` / `EditorSpec.group` / `groupOf` / `TERMINAL_FAMILY`、`visible-editors.ts`（含 `REMEMBERED_APP_KEY`）、`src/host/routes/icons.ts` 与 `makeIconsRoute`、`OPEN_IN_EDITOR_API.icons` / `iconUrl`、`showWorkspaceEditorRows` 配置字段与文案均保留，包级 typecheck 与 34 个测试文件全绿证明旧消费者仍可编译运行。旧分组相关测试只做了名册变化的合法预期同步：`cursor` 先于 `vscode` 所以编辑器组去重胜者变为 `cursor`（`visible-editors` / `open-in-app-menu` / `service-face` / `workspace-menu-contribution` 等）；`terminal` 按任务要求带过渡期 `terminal` 分组标记，故泛化终端回到名册并参与旧组内去重；`editors-api.spec` 的 34→35 与协议测试值域长度同步亦属必然。未发现越界推进 2.2/3.x/4.x/5.x/6.1 或删除旧断言。
5. **测试质量与断言严格度**：改动测试均为对行为（返回形状、顺序、探测次数、启动 argv、图标来源、文案键集、线稿形状）的直接断言，无占位/TODO/空壳；RED 日志证明新测试在修改前断言具体失败，移除实现会再次失败。原「剔除例外后比对」「31 项保持原序」等测试被替换为更严格的「前 34 项与官方顺序逐项相等 + 末位 qoder」；`editor-catalog.spec` 的终端族测试改为同时锁定 `TERMINAL_FAMILY` 冻结 8 项与 `idsInGroup('terminal')` 9 项（含 `terminal`），风险未见放宽。

### 发现

- FYI（非阻塞）：`open-in-app-menu.spec.tsx` 中 `it.each(TERMINAL_FAMILY)` 从「单个具体终端独立成行」改为「与 `terminal` 同装按名册序去重」；独立成行仍由 `visible-editors.spec.ts`（`warp`）等覆盖，且新用例能捕获组内去重被破坏，不构成守护缺口。
- FYI（非阻塞）：过渡期内 `groupOf('terminal') === 'terminal'` 而 `TERMINAL_FAMILY` 仍为原 8 项、不含 `terminal`；这是任务要求「`terminal` 沿用终端分组标记 + 旧元数据保留到 6.1」的暂态，测试已显式锁定该暂态，待 6.1 统一退役。
- FYI（非阻塞）：`src/shared/protocol.ts:17` 注释仍写「名册全量 34 项」，属既有注释且协议文件不在本任务边界（留 3.1 同步），非本次改动引入。

## 结论

名册 35 项与官方 34 项顺序、macOS `terminal` 固定定位语义、`terminal` 专属线稿与中英文案、派生标签覆盖均符合任务 2.1 与 design 约定；旧分组消费者与 6.1 退役面完整保留，边界内改动无越界，RED 证据与实测测试、类型检查、仓库门禁全绿。`VERDICT: APPROVED`，无需整改（REMEDIATION: 无）。
