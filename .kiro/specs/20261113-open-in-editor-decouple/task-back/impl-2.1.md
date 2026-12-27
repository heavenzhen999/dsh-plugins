---
STATUS: DONE
TASK: 2.1
RC: 1
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- `src/behaviors/core/editors.ts`：删自持的 `BUILTIN_EDITORS`/`BuiltinEditorEntry`，改读 `shared/editor-catalog.ts` 的 `EDITOR_ORDER` / `editorSpecOf` / `PATH_TOKEN`；新增 `resolveFirst`（候选序列顺序解析、命中即止）、`expandTemplate`（`{path}` → cwd，函数式替换 `() => cwd`，防 `$&` / `$$` 被当作替换序列）、`displayNameOf`、`asWireId`（线协议收窄点，注释指向 `tasks.md` 2.2 承接）。
- 同文件：`detect` 改为遍历名册全量、逐项按候选序列解析，未装项不出现；`launch` 改为名册校验 → SSH 拒绝 → 序列解析 → 模板展开启动，9 错误码与 detail 形状不变。
- `src/shared/editor-catalog.ts`：仅 `gitbash` 第二候选 `/c/Program Files/Git/git-bash.exe` → `C:/Program Files/Git/git-bash.exe`（死候选修复）+ 说明注释。
- `tests/behaviors/editors-core.spec.ts`：T 组替换为 R 组（名册真源三条），D/L 组重写为名册口径（多候选回退、全量探测、未装缺席），新增 P 组（argv 模板占位）。
- `tests/routes/index.spec.ts`：探测载荷断言改由名册派生（`FIRST_CANDIDATES` / `ALL_CANDIDATES` / `ALL_RESOLVED`），argv 断言改模板展开（同样函数式替换），不硬编码次数；删掉迁移后未使用的 `candidatesOf`。
- `tests/shared/editor-catalog.spec.ts`：候选绝对性断言放宽为三形态（裸名 / POSIX 绝对 / win32 盘符绝对）。

> 目录：变更摘要 L8｜证据明细 L19（测试 L21 / RED L29 / typecheck L38 / 复核结论 L47）｜评审整改逐条处理 L55｜上游移交项处理 L66

## 证据明细

### 测试（`pnpm -C packages/dsh-open-in-editor test`，原始输出 `/tmp/t21r1-test.log`）

- **包级 `RC=1`** —— 回执首段的 `RC` 取本行，不取子集口径。`Test Files 2 failed | 27 passed (29)`、`Tests 24 failed | 484 passed (508)`。
- 本任务三文件全绿（**子集口径，非包级**）：`tests/behaviors/editors-core.spec.ts` 18/18、`tests/routes/index.spec.ts` 7/7、`tests/shared/editor-catalog.spec.ts` 13/13。
- 剩余红点与承接归属一致，未触碰：
  - `tests/client/components/settings/settings-card.spec.tsx` 24 tests / 23 failed（旧四键 `customCommands` / `workspaceMenuItems` 等，6.1 承接）。
  - `tests/smoke.spec.ts` 2 tests / 1 failed，失败行 `smoke.spec.ts:52` `Config({}).workspaceMenuItems` 已不存在（10.1 承接）。

### RED 阶段（原始输出 `task-back/impl-2.1.log`）

在改 `expandTemplate` 之前先落 P2/P3 两条断言，跑 `vitest run --maxWorkers=1 tests/behaviors/editors-core.spec.ts`：

- `RC=1`，`Test Files 1 failed (1)`、`Tests 2 failed | 16 passed (18)`。
- P2（cwd 含 `$&`）：`expected [ '--working-directory=/ws/a{path}b' ] to deeply equal [ '--working-directory=/ws/a$&b' ]` —— 占位符原样回流。
- P3（cwd 含 `$$`）：`expected [ '--working-directory=/ws/a$b' ] to deeply equal [ '--working-directory=/ws/a$$b' ]` —— 丢掉一个 `$`。
- 改成 `arg.replaceAll(PATH_TOKEN, () => cwd)` 后同一命令 18/18 通过（见上节 `editors-core.spec.ts`）。

### typecheck（`pnpm -C packages/dsh-open-in-editor typecheck`，原始输出 `/tmp/t21r1-tc.log`）

- `RC=2`，`error TS` 31 条，按文件聚合全部落在预期的四个承接点：
  - `tests/client/components/settings/settings-card.spec.tsx` 18（TS2353 旧键）
  - `src/client/components/settings/open-in-editor-settings-card.tsx` 10（7×TS7006 / 3×TS2339）
  - `src/index.ts` 2（TS7006 / TS2339）
  - `tests/behaviors/index.spec.ts` 1（TS2353 `customCommands` 不在 `Config`）
- 本任务改动的 5 个文件零 TS 错误（整改后复跑同口径，文件聚合不变）。

### 复核结论（未改实现）

- **达成任务要求**：四条验收路径齐备——未知 id（L1）、名册内未装（L2）、命中（L3/L4）、SSH 拒绝（L5）；探测面全量已解析、未装缺席、空表合法（R1/R2/D4）。
- **无半截实现与 TODO**：两处源文件 `grep -n 'TODO\|FIXME\|XXX'` 无命中；`BUILTIN_EDITORS` / `BuiltinEditorEntry` 在 `src/`、`tests/`、`docs/` 内零残留（仅 `lib/` 构建产物与历史 spec 回执提及，前者是未重建的编译输出、后者是历史记录，均不属本任务范围）。
- **无越界改动**：`src/` 仅两文件且均在 `EditorRuntime` / `EditorCatalog` 边界内；测试改动三个文件全部落在任务卡的可观察完成面。
- **缓存口径**：任务正文「沿用模块级缓存」按既有分工落地——名册是模块级冻结常量，host 探测本身不缓存（每请求现探），模块级记忆化 + 并发单飞在 client 的 `loadBuiltinEditors`。与 `routes/index.spec.ts` 既有「探测不缓存」断言、`design.md` 135/494 的既有模式一致。
- **`expandTemplate` 的替换序列缺陷已修**：原实现 `replaceAll(PATH_TOKEN, cwd)` 第二参数为字符串，`$&` / `$$` / `` $` `` / `$'` 会被当作替换序列（`/ws/a$&b` → `/ws/a{path}b`、`/ws/a$$b` → `/ws/a$b`）。现为 `replaceAll(PATH_TOKEN, () => cwd)`，逐字保留；`editors-core.spec.ts` P2/P3 钉住，RED 输出见 `task-back/impl-2.1.log`。官方 `host/open-in-app/src/resolver.ts:668-672` 仍是字符串参数、有同样缺陷，此处有意与其分歧（正确性优先，不回退）。

## 评审整改逐条处理

对应 `task-back/review-2.1.md` 的「整改要求（REJECTED）」六条：

1. **删 `candidatesOf`（Critical，lint 门禁）**：`tests/routes/index.spec.ts` 删除该未使用函数，`pnpm lint` 实测 **RC=0**。
2. **`expandTemplate` 改函数式替换**：`src/behaviors/core/editors.ts` 改为 `replaceAll(PATH_TOKEN, () => cwd)`；`editors-core.spec.ts` 新增 P2（`$&`）/ P3（`$$`）两条断言。RED 输出 `task-back/impl-2.1.log`（2 failed | 16 passed），修复后 18/18。
3. **补 RED 证据**：`task-back/impl-2.1.log` 已落盘（77 行原始输出），`## 证据明细` 的「RED 阶段」节引其 RC 与失败条数。
4. **首段 `RC` 改包级口径**：首段 `RC: 1`；三文件子集口径（18/18、7/7、13/13）移入 `## 证据明细` 的测试节并标注「子集口径，非包级」。
5. **`asWireId` 注释指向 2.2 票**：注释改写为引用 `tasks.md` 2.2 的条目原文（`BuiltinEditorId` 扩到名册全量 id 值域、更名 `EditorId`、`_Boundary_` 含 `protocol.ts`），并说明 2.2 落定后删掉本函数。
6. **`protocol.ts` 的 `name` 注释**：不在本任务边界（`_Boundary: EditorRuntime_`），不改 `protocol.ts`；由 `tasks.md` 2.2 承接（该票明列「修正 `BuiltinEditorStatus.name` 的注释口径」）。本任务在 `displayNameOf` 的注释里注明该注释口径与实现相反、修正归属 2.2，不留误导。

## 上游移交项处理

### a. xcode 的 `xcode-select` 动态探测

**结论：常量面无法承载，本任务未在 host 层补探测，属需登记的能力缺口。**

- 现状：`editor-catalog.ts:164-174` 为「正式版 bundle → Xcode-beta bundle → `/usr/bin/xed` 兜底」的静态近似，对 Beta 安装与默认路径已覆盖。
- 官方对照：`host/open-in-app/src/resolver.ts` 的 `xcode` locator 走 `xcode-select -p` → bundle → 启动 `xed`，`fallbackLaunch` 为 `open -a <bundle>`，支持自定义 `xcode-select` 路径。
- 判定：动态探测需要一次子进程调用，`EditorCatalog` 的定位是零 IO 纯常量面（design.md 已批准），本任务改的是 `EditorRuntime` 的解析表读取，未引入 exec 探测。自定义 `DEVELOPER_DIR` / 非标准路径的 Xcode 因此仍漏识别。
- 建议：作为已知缺口登记进 `docs/limits/open-in-editor.md`（该文件由文档任务改写，本任务不动）；若要保留能力，需另开一票在 host 层为 `xcode` 加 `xcode-select -p` 前置探测。

### b. Windows 裸名候选依赖 PATH 能否命中

**结论：能命中，但仅在 PATH 命中时成立；与官方差距是「不新增识别能力」下的既定取舍。**

- 实测依据：`@deepseek-ai/dsh-subprocess` 的 `resolveExecutable` 对裸名走 `executableCandidates`（`PATH` 分段 × `PATHEXT` 展开，win32 且 `extname` 为空时展开 `.COM;.EXE;.BAT;.CMD`），逐个 `stat` + `access(X_OK)`，命中即返回绝对路径。
- 因此 `Code.exe`、`studio64.exe`、`idea64.exe` 这类裸名在 Windows 上**只要所在目录在 PATH 就能解析**，这是可用的降级路径，不是死候选。
- 差距：官方对 VS Code / Cursor / JetBrains 走 `appPaths`（注册表 `App Paths`）、`installRecord`（Uninstall 记录扫描）、`scan`（版本目录扫描），这些安装方式的目录通常**不在 PATH**，故本表命中率低于官方。任务正文要求「不新增识别能力」，未越界实现注册表扫描。
- 建议：与 a 一并登记为已知缺口；对用户可见的影响是「装在非 PATH 目录时该行不出现」，属 fail-open 静默缺席，不报错。

### c. `explorer` 的 `shell-open` 语义在本包路径下是否正确

**结论：不正确，本包路径无法表达 `shell-open`，退化为 `explorer.exe <path>` 直接 spawn。**

- 现状：`editor-catalog.ts:114-118` `explorer` = candidates `['explorer', 'explorer.exe']` + args `[PATH_TOKEN]`，经 `launchDetached` 的 `spawn` 拉起，属 `argv` 通道。
- 官方对照：`host/open-in-app/src/catalog.ts:17-24` 的类型注释明确写 `shell-open` 是「把目录交给 OS shell 的 open 动词，走 `dsh-native-command` 的 path opener —— 文件管理器用的就是这条通道，因为直接 `explorer.exe <dir>` spawn **不能可靠弹窗**」；`:192-201` explorer 即为 `kind: 'fixed'` + `launch: { kind: 'shell-open' }`。
- 判定：`EditorSpec` 模型只有 `candidates + args`（无 launch 通道字段），这是 design.md 已批准的模型限制，非本任务缺陷。后果是 Windows 上点「文件资源管理器」可能不弹窗（进程早退在观察窗内 → 报 `launch-failed`，或静默无窗）。
- 影响面：仅 Windows 文件管理器行；`finder` 走 `open -a Finder <path>` 不受影响（macOS `open` 本身就是 shell open 通道）。
- 建议：登记到 `docs/limits/open-in-editor.md` 的「已知功能缺口」；若要修，需在 `EditorSpec` 增 `launch` 通道字段并接 `dsh-native-command` 的 path opener，属模型层改动，超出 2.1 边界。

### d. `gitbash` 第二候选的死候选问题是否已修

**结论：已修，且注释与断言同步收口。**

- 改动：`editor-catalog.ts:291-296` 第二候选由 `/c/Program Files/Git/git-bash.exe` 改为 `C:/Program Files/Git/git-bash.exe`。
- 正确性实测：`path.win32.isAbsolute('C:/Program Files/Git/git-bash.exe')` = `true`，`subprocess-local` 对绝对路径走 `[command]` 直接 `stat` + `access`，语义正确；旧写法 `path.win32.resolve('/c/...')` 落成 `\c\Program Files\...`（当前驱动器根下的 `c\` 目录），恒 miss。
- 断言同步：`tests/shared/editor-catalog.spec.ts` 的「候选一律为裸名或绝对路径」放宽为三形态判定（裸名 / POSIX 绝对 / `^[A-Za-z]:\/` 盘符绝对），失败信息仍带 id 与候选原文，避免对 `C:/...` 给出假红。
- 残留风险（不属本项）：macOS / Linux 上该候选项含 `/` 且非 POSIX 绝对，`resolveExecutable` 会 throw「relative path」，被 `probe` 的 catch-all 吞为「未装」——该项前有裸名 `git-bash.exe`，且这两个平台本无 git-bash，故无不利影响，仅多一次 throw 开销。
